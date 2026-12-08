import {
  BuilderElement,
  Math as DocxMath,
  MathFraction,
  MathRadical,
  MathRun,
  MathSubScript,
  MathSubSuperScript,
  MathSuperScript,
  TextRun,
  XmlComponent,
  createMathAccentCharacter,
  createMathBase,
} from 'docx';

const FONT_NAME = 'Times New Roman';
const DEFAULT_FONT_SIZE = 26; // 13pt (half-points)

export interface TextRunStyleOptions {
  bold?: boolean;
  italics?: boolean;
  size?: number;
  underline?: boolean;
}

const UNICODE_SUPERSCRIPT_TO_CHAR: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
  'ⁿ': 'n',
};

const UNICODE_SUBSCRIPT_TO_CHAR: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

const CHAR_TO_SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
  n: 'ⁿ',
};

const CHAR_TO_SUBSCRIPT: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

const LATEX_SYMBOL_MAP: [RegExp, string][] = [
  [/\\mathbb\{R\}/g, 'ℝ'],
  [/\\mathbb\{N\}\^\\\*/g, 'ℕ*'],
  [/\\mathbb\{N\}/g, 'ℕ'],
  [/\\mathbb\{Z\}/g, 'ℤ'],
  [/\\mathbb\{Q\}/g, 'ℚ'],
  [/\\le(q)?\b/g, '≤'],
  [/\\ge(q)?\b/g, '≥'],
  [/\\ne(q)?\b/g, '≠'],
  [/\\approx\b/g, '≈'],
  [/\\pm\b/g, '±'],
  [/\\times\b/g, '×'],
  [/\\cdot\b/g, '·'],
  [/\\div\b/g, '÷'],
  [/\\infty\b/g, '∞'],
  [/\\pi\b/g, 'π'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\gamma\b/g, 'γ'],
  [/\\Delta\b/g, 'Δ'],
  [/\\delta\b/g, 'δ'],
  [/\\varphi\b|\\phi\b/g, 'φ'],
  [/\\theta\b/g, 'θ'],
  [/\\omega\b/g, 'ω'],
  [/\\Omega\b/g, 'Ω'],
  [/\\in\b/g, '∈'],
  [/\\notin\b/g, '∉'],
  [/\\subset(eq)?\b/g, '⊂'],
  [/\\cup\b/g, '∪'],
  [/\\cap\b/g, '∩'],
  [/\\setminus\b/g, '\\'],
  [/\\emptyset\b/g, '∅'],
  [/\\forall\b/g, '∀'],
  [/\\exists\b/g, '∃'],
  [/\\Rightarrow\b/g, '⇒'],
  [/\\Leftrightarrow\b/g, '⇔'],
  [/\\to\b|\\rightarrow\b/g, '→'],
  [/\\angle\b/g, '∠'],
  [/\\perp\b/g, '⊥'],
  [/\\parallel\b/g, '∥'],
  [/\\int\b/g, '∫'],
  [/\\sum\b/g, '∑'],
  [/\\prod\b/g, '∏'],
  [/\^\\circ|\\circ\b/g, '°'],
  [/\\sin\b/g, 'sin'],
  [/\\cos\b/g, 'cos'],
  [/\\tan\b/g, 'tan'],
  [/\\cot\b/g, 'cot'],
  [/\\ln\b/g, 'ln'],
  [/\\log\b/g, 'log'],
  [/\\lim\b/g, 'lim'],
  [/\\max\b/g, 'max'],
  [/\\min\b/g, 'min'],
  [/\\left\s*/g, ''],
  [/\\right\s*/g, ''],
  [/\\,/g, ' '],
  [/\\;/g, ' '],
  [/\\quad/g, '  '],
  [/\\\{/g, '{'],
  [/\\\}/g, '}'],
];

/**
 * Loại bỏ các nhãn ghi chú tên chương dạng `[Bất phương trình...]` ở đầu câu hỏi nếu có.
 */
export function stripChapterTagFromStem(text: string): string {
  if (!text) return '';
  return text
    .replace(/^\s*\[[^\]]{3,120}\]\s*/g, '')
    .replace(/^Câu\s+\d+\s*\.\s*\[[^\]]{3,120}\]\s*/i, '');
}

/**
 * Tạo đối tượng OMML `<m:acc>` cho ký hiệu vectơ (`\overrightarrow{AB}`, `\vec{u}`),
 * gạch ngang trên đầu (`\bar{x}`, `\overline{A}`) hoặc góc (`\widehat{ABC}`).
 */
function createOmmlAccent(baseChildren: XmlComponent[], accentChar: string): BuilderElement {
  return new BuilderElement({
    name: 'm:acc',
    children: [
      new BuilderElement({
        name: 'm:accPr',
        children: [createMathAccentCharacter({ accent: accentChar })],
      }),
      createMathBase({ children: baseChildren }),
    ],
  });
}

/**
 * Tạo hệ phương trình / hệ bất phương trình OMML `<m:d>` có dấu ngoặc nhọn `{` bên trái và `<m:eqArr>`.
 */
function createOmmlCasesArray(rowsLatex: string[]): BuilderElement {
  const rowElements = rowsLatex
    .map((r) => r.trim())
    .filter(Boolean)
    .map(
      (rowStr) =>
        new BuilderElement({
          name: 'm:e',
          children: parseMathExpressionToOmml(rowStr),
        })
    );

  return new BuilderElement({
    name: 'm:d',
    children: [
      new BuilderElement({
        name: 'm:dPr',
        children: [
          new BuilderElement({
            name: 'm:begChr',
            attributes: { val: { key: 'm:val', value: '{' } },
          }),
          new BuilderElement({
            name: 'm:endChr',
            attributes: { val: { key: 'm:val', value: '' } },
          }),
        ],
      }),
      new BuilderElement({
        name: 'm:e',
        children: [
          new BuilderElement({
            name: 'm:eqArr',
            children: rowElements,
          }),
        ],
      }),
    ],
  });
}

/**
 * Đọc nhóm ngoặc nhọn `{...}` bắt đầu tại vị trí `startIndex` (nơi `str[startIndex] === '{'`).
 */
function extractBracedGroup(
  str: string,
  startIndex: number
): { content: string; nextIndex: number } | null {
  if (str[startIndex] !== '{') return null;
  let depth = 0;
  let i = startIndex;
  while (i < str.length) {
    if (str[i] === '{' && (i === 0 || str[i - 1] !== '\\')) {
      depth += 1;
    } else if (str[i] === '}' && (i === 0 || str[i - 1] !== '\\')) {
      depth -= 1;
      if (depth === 0) {
        return {
          content: str.slice(startIndex + 1, i),
          nextIndex: i + 1,
        };
      }
    }
    i += 1;
  }
  return {
    content: str.slice(startIndex + 1),
    nextIndex: str.length,
  };
}

/**
 * Đọc một toán hạng ngắn sau `^` hoặc `_` (có thể là `{...}` hoặc một ký tự/số đơn).
 */
function extractScriptArg(
  str: string,
  startIndex: number
): { content: string; nextIndex: number } {
  let i = startIndex;
  while (i < str.length && str[i] === ' ') i += 1;
  if (str[i] === '{') {
    const grp = extractBracedGroup(str, i);
    if (grp) return grp;
  }
  if (str.startsWith('\\circ', i)) {
    return { content: '°', nextIndex: i + 5 };
  }
  if (str.startsWith('\\infty', i)) {
    return { content: '∞', nextIndex: i + 6 };
  }
  if (str.startsWith('\\ast', i) || str.startsWith('\\*', i)) {
    return { content: '*', nextIndex: i + (str.startsWith('\\ast', i) ? 4 : 2) };
  }
  // Đọc tối đa chuỗi chữ số hoặc 1 chữ cái
  if (/[0-9]/.test(str[i] ?? '')) {
    let end = i;
    while (end < str.length && /[0-9]/.test(str[end])) end += 1;
    return { content: str.slice(i, end), nextIndex: end };
  }
  return {
    content: str[i] ?? '',
    nextIndex: Math.min(str.length, i + 1),
  };
}

function replaceSimpleLatexSymbols(input: string): string {
  let s = input;
  s = s.replace(/\\text\{([^{}]*)\}/g, '$1');
  for (const [pattern, rep] of LATEX_SYMBOL_MAP) {
    s = s.replace(pattern, rep);
  }
  // Chuyển dấu trừ ASCII giữa các toán hạng thành dấu trừ toán học chuẩn
  return s;
}

/**
 * Chuẩn hóa các ký tự chỉ số trên/dưới Unicode (như `x²`, `a₁`) hoặc kết hợp vectơ (`u⃗`, `AB⃗`, `x̄`)
 * về dạng cú pháp chuẩn để bộ phân tích OMML tạo đúng `<m:sSup>`, `<m:sSub>`, `<m:acc>`.
 */
function normalizeUnicodeStructuresToLatex(input: string): string {
  let s = input;
  // Ký tự kết hợp mũi tên vectơ \u20D7: gom cụm chữ/số ngay trước \u20D7
  s = s.replace(/([A-Za-z0-9]+)\u20D7/g, (_, base: string) =>
    base.length > 1 ? `\\overrightarrow{${base}}` : `\\vec{${base}}`
  );
  // Ký tự kết hợp gạch ngang trên \u0304
  s = s.replace(/([A-Za-z0-9]+)\u0304/g, (_, base: string) => `\\bar{${base}}`);
  // Các ký tự chỉ số trên Unicode liên tiếp: x² -> x^{2}
  s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ]+)/g, (match) => {
    const converted = match
      .split('')
      .map((c) => UNICODE_SUPERSCRIPT_TO_CHAR[c] ?? c)
      .join('');
    return `^{${converted}}`;
  });
  // Các ký tự chỉ số dưới Unicode liên tiếp: x₁ -> x_{1}
  s = s.replace(/([₀₁₂₃₄₅₆₇₈₉]+)/g, (match) => {
    const converted = match
      .split('')
      .map((c) => UNICODE_SUBSCRIPT_TO_CHAR[c] ?? c)
      .join('');
    return `_{${converted}}`;
  });
  return s;
}

/**
 * Phân tích một biểu thức toán học (LaTeX hoặc Unicode) thành danh sách phần tử OMML của `docx`.
 */
export function parseMathExpressionToOmml(rawExpr: string): XmlComponent[] {
  const expr = normalizeUnicodeStructuresToLatex(rawExpr.trim());
  if (!expr) return [];

  const nodes: XmlComponent[] = [];
  let textBuffer = '';

  const flushTextBuffer = () => {
    if (!textBuffer) return;
    const cleaned = replaceSimpleLatexSymbols(textBuffer);
    if (cleaned) {
      nodes.push(new MathRun(cleaned));
    }
    textBuffer = '';
  };

  /**
   * Tách 1 ký tự hoặc phần tử cơ sở cuối cùng để gắn chỉ số trên/dưới (`^` hoặc `_`).
   */
  const popBaseForScript = (): XmlComponent[] => {
    if (textBuffer.length > 0) {
      // Tìm token cuối cùng trong textBuffer (ví dụ: sin, cos, lim, log, hoặc 1 ký tự/biến)
      const cleanedBuf = replaceSimpleLatexSymbols(textBuffer);
      textBuffer = '';
      const fnMatch = cleanedBuf.match(/^(.*?)(\b(?:sin|cos|tan|cot|log|ln|lim|max|min)|\([^()]+\)|[A-Za-z0-9ΔπαβγφθΩ])$/);
      if (fnMatch) {
        const prefix = fnMatch[1];
        const baseToken = fnMatch[2];
        if (prefix) {
          nodes.push(new MathRun(prefix));
        }
        return [new MathRun(baseToken)];
      }
      return [new MathRun(cleanedBuf)];
    }
    if (nodes.length > 0) {
      const last = nodes.pop()!;
      return [last];
    }
    return [new MathRun('')];
  };

  let i = 0;
  while (i < expr.length) {
    // 1. \begin{cases} ... \end{cases}
    if (expr.startsWith('\\begin{cases}', i)) {
      flushTextBuffer();
      const endTag = '\\end{cases}';
      const endIdx = expr.indexOf(endTag, i + 13);
      if (endIdx !== -1) {
        const body = expr.slice(i + 13, endIdx);
        const rows = body.split(/\\\\/);
        nodes.push(createOmmlCasesArray(rows));
        i = endIdx + endTag.length;
        continue;
      }
    }

    // 2. \frac{num}{den}
    if (expr.startsWith('\\frac', i)) {
      let cursor = i + 5;
      while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
      const numGrp = extractBracedGroup(expr, cursor);
      if (numGrp) {
        cursor = numGrp.nextIndex;
        while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
        const denGrp = extractBracedGroup(expr, cursor);
        if (denGrp) {
          flushTextBuffer();
          nodes.push(
            new MathFraction({
              numerator: parseMathExpressionToOmml(numGrp.content),
              denominator: parseMathExpressionToOmml(denGrp.content),
            })
          );
          i = denGrp.nextIndex;
          continue;
        }
      }
    }

    // 3. \sqrt[deg]{rad} hoặc \sqrt{rad}
    if (expr.startsWith('\\sqrt', i)) {
      let cursor = i + 5;
      while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
      let degreeStr: string | undefined;
      if (expr[cursor] === '[') {
        const closeBracket = expr.indexOf(']', cursor + 1);
        if (closeBracket !== -1) {
          degreeStr = expr.slice(cursor + 1, closeBracket);
          cursor = closeBracket + 1;
        }
      }
      while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
      const radGrp = extractBracedGroup(expr, cursor);
      if (radGrp) {
        flushTextBuffer();
        nodes.push(
          new MathRadical({
            children: parseMathExpressionToOmml(radGrp.content),
            degree: degreeStr ? parseMathExpressionToOmml(degreeStr) : undefined,
          })
        );
        i = radGrp.nextIndex;
        continue;
      }
    }

    // 4. \overrightarrow{...} hoặc \vec{...}
    if (expr.startsWith('\\overrightarrow', i) || expr.startsWith('\\vec', i)) {
      const cmdLen = expr.startsWith('\\overrightarrow', i) ? 15 : 4;
      let cursor = i + cmdLen;
      while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
      const grp = extractBracedGroup(expr, cursor);
      if (grp) {
        flushTextBuffer();
        nodes.push(createOmmlAccent(parseMathExpressionToOmml(grp.content), '⃗'));
        i = grp.nextIndex;
        continue;
      }
    }

    // 5. \overline{...} hoặc \bar{...}
    if (expr.startsWith('\\overline', i) || expr.startsWith('\\bar', i)) {
      const cmdLen = expr.startsWith('\\overline', i) ? 9 : 4;
      let cursor = i + cmdLen;
      while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
      const grp = extractBracedGroup(expr, cursor);
      if (grp) {
        flushTextBuffer();
        nodes.push(createOmmlAccent(parseMathExpressionToOmml(grp.content), '̄'));
        i = grp.nextIndex;
        continue;
      }
    }

    // 6. \widehat{...}
    if (expr.startsWith('\\widehat', i)) {
      let cursor = i + 8;
      while (cursor < expr.length && expr[cursor] === ' ') cursor += 1;
      const grp = extractBracedGroup(expr, cursor);
      if (grp) {
        flushTextBuffer();
        nodes.push(createOmmlAccent(parseMathExpressionToOmml(grp.content), '̂'));
        i = grp.nextIndex;
        continue;
      }
    }

    // 7. Nhóm ngoặc nhọn độc lập `{...}` làm cơ sở cho mũ/chỉ số
    if (expr[i] === '{') {
      const grp = extractBracedGroup(expr, i);
      if (grp) {
        flushTextBuffer();
        const innerNodes = parseMathExpressionToOmml(grp.content);
        nodes.push(...innerNodes);
        i = grp.nextIndex;
        continue;
      }
    }

    // 8. Xử lý chỉ số trên `^` và chỉ số dưới `_` (kể cả kết hợp `_{sub}^{sup}` hoặc `^{sup}_{sub}`)
    if (expr[i] === '^' || expr[i] === '_') {
      // Nếu là ^\circ thì hiển thị trực tiếp ký hiệu độ °
      if (expr.startsWith('^\\circ', i)) {
        textBuffer += '°';
        i += 6;
        continue;
      }
      if (expr.startsWith('^{\\circ}', i)) {
        textBuffer += '°';
        i += 8;
        continue;
      }

      const firstType = expr[i];
      const baseChildren = popBaseForScript();
      const firstArg = extractScriptArg(expr, i + 1);
      let nextIdx = firstArg.nextIndex;

      let subContent: string | undefined = firstType === '_' ? firstArg.content : undefined;
      let supContent: string | undefined = firstType === '^' ? firstArg.content : undefined;

      // Kiểm tra xem ngay sau đó có chỉ số còn lại không (`_...^...` hoặc `^..._...`)
      if (
        nextIdx < expr.length &&
        ((firstType === '_' && expr[nextIdx] === '^') ||
          (firstType === '^' && expr[nextIdx] === '_'))
      ) {
        const secondType = expr[nextIdx];
        const secondArg = extractScriptArg(expr, nextIdx + 1);
        nextIdx = secondArg.nextIndex;
        if (secondType === '_') subContent = secondArg.content;
        if (secondType === '^') supContent = secondArg.content;
      }

      if (subContent !== undefined && supContent !== undefined) {
        nodes.push(
          new MathSubSuperScript({
            children: baseChildren,
            subScript: parseMathExpressionToOmml(subContent),
            superScript: parseMathExpressionToOmml(supContent),
          })
        );
      } else if (supContent !== undefined) {
        nodes.push(
          new MathSuperScript({
            children: baseChildren,
            superScript: parseMathExpressionToOmml(supContent),
          })
        );
      } else if (subContent !== undefined) {
        nodes.push(
          new MathSubScript({
            children: baseChildren,
            subScript: parseMathExpressionToOmml(subContent),
          })
        );
      }
      i = nextIdx;
      continue;
    }

    textBuffer += expr[i];
    i += 1;
  }

  flushTextBuffer();
  return nodes;
}

/**
 * Tạo đối tượng `DocxMath` (`<m:oMath>`) chuẩn Word Equation từ biểu thức toán học.
 */
export function buildOmmlEquation(expr: string): DocxMath {
  const children = parseMathExpressionToOmml(expr);
  return new DocxMath({
    children: children.length > 0 ? children : [new MathRun(expr)],
  });
}

function makePureTextRun(text: string, opts?: TextRunStyleOptions): TextRun {
  return new TextRun({
    text,
    font: FONT_NAME,
    size: opts?.size ?? DEFAULT_FONT_SIZE,
    bold: opts?.bold,
    italics: opts?.italics,
    underline: opts?.underline ? {} : undefined,
    color: '000000',
  });
}

/**
 * Biểu thức chính quy phát hiện các cụm ký hiệu toán học Unicode hoặc LaTeX nằm ngoài `$ ... $`
 * (ví dụ trong Bảng đặc tả, Bảng mô tả hoặc dữ liệu cũ) để tách riêng thành đối tượng Equation `<m:oMath>`,
 * giữ cho văn bản tiếng Việt thuần `Times New Roman` không bao giờ bị lỗi font `□`.
 */
const INLINE_MATH_TOKEN_REGEX =
  /(\\[a-zA-Z]+\{[^{}]*\}(?:\{[^{}]*\})?|[A-Za-z0-9]+\u20D7|[A-Za-z0-9]+\u0304|[A-Za-z0-9ΔπαβγφθΩ]+[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ₀₁₂₃₄₅₆₇₈₉]+|[A-Za-z0-9Δ]+_[A-Za-z0-9]+|[A-Za-z0-9]+\^[0-9n+-]+|[≤≥≠≈±×·÷∞παβγΔδφθωΩ∈∉⊂∪∩∅∀∃⇒⇔→∠⊥∥∫∑∏ℝℕℤℚ√⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻ⁿ₀₁₂₃₄₅₆₇₈₉]+)/g;

function splitPlainTextWithInlineMath(
  segment: string,
  opts?: TextRunStyleOptions
): (TextRun | DocxMath)[] {
  if (!segment) return [];
  // Thay dấu bullet `•` bằng `-` để tránh fallback sang font ký hiệu thiếu chữ tiếng Việt `ư`, `ơ`
  const safeSegment = segment.replace(/•/g, '-');

  const result: (TextRun | DocxMath)[] = [];
  let lastIndex = 0;

  for (const match of safeSegment.matchAll(INLINE_MATH_TOKEN_REGEX)) {
    const matchIndex = match.index ?? 0;
    const matchText = match[0];

    if (matchIndex > lastIndex) {
      const plainPiece = safeSegment.slice(lastIndex, matchIndex);
      if (plainPiece) {
        result.push(makePureTextRun(plainPiece, opts));
      }
    }

    result.push(buildOmmlEquation(matchText));
    lastIndex = matchIndex + matchText.length;
  }

  if (lastIndex < safeSegment.length) {
    const trailingPiece = safeSegment.slice(lastIndex);
    if (trailingPiece) {
      result.push(makePureTextRun(trailingPiece, opts));
    }
  }

  return result;
}

/**
 * Chuyển đổi một chuỗi văn bản có chứa công thức `$ ... $` (hoặc ký hiệu toán học inline)
 * thành mảng kết hợp `TextRun` (tiếng Việt chuẩn Times New Roman 13pt, giữ nguyên khoảng trắng)
 * và `DocxMath` (biểu thức toán học chuẩn Word Equation `<m:oMath>`).
 */
export function buildTextAndEquationRuns(
  rawText: string,
  opts?: TextRunStyleOptions
): (TextRun | DocxMath)[] {
  if (!rawText) return [];
  const results: (TextRun | DocxMath)[] = [];

  // Tách theo cặp dấu `$ ... $`
  const parts = rawText.split(/\$([^$]+)\$/g);
  for (let idx = 0; idx < parts.length; idx += 1) {
    const part = parts[idx];
    if (!part) continue;

    if (idx % 2 === 1) {
      // Phần nằm trong `$ ... $` -> tạo đối tượng Word Equation `<m:oMath>`
      results.push(buildOmmlEquation(part));
    } else {
      // Phần văn bản thường bên ngoài `$ ... $`
      results.push(...splitPlainTextWithInlineMath(part, opts));
    }
  }

  return results;
}

/**
 * Chuyển đổi một biểu thức LaTeX đơn lẻ sang chuỗi Unicode dễ đọc cho giao diện xem trước (Preview) và bản sao thuần văn bản.
 */
function convertSingleMathExprToReadableUnicode(expr: string): string {
  let s = expr.trim();

  // Xử lý hệ phương trình \begin{cases} ... \end{cases}
  s = s.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, body: string) => {
    const rows = body
      .split(/\\\\/)
      .map((r) => convertSingleMathExprToReadableUnicode(r.trim()))
      .filter(Boolean);
    return `{ ${rows.join(' ; ')} }`;
  });

  // Xử lý căn bậc n và căn bậc 2
  for (let loop = 0; loop < 3; loop += 1) {
    s = s.replace(/\\sqrt\[([^{}\]]+)\]\{([^{}]+)\}/g, '√[$1]($2)');
    s = s.replace(/\\sqrt\{([^{}]+)\}/g, (_, rad: string) => {
      const cleanRad = convertSingleMathExprToReadableUnicode(rad);
      return /^[A-Za-z0-9]+$/.test(cleanRad) ? `√${cleanRad}` : `√(${cleanRad})`;
    });
  }

  // Xử lý phân số \frac{a}{b}
  for (let loop = 0; loop < 3; loop += 1) {
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, num: string, den: string) => {
      const cNum = convertSingleMathExprToReadableUnicode(num);
      const cDen = convertSingleMathExprToReadableUnicode(den);
      const wrapNum = /[+\-\s]/.test(cNum) ? `(${cNum})` : cNum;
      const wrapDen = /[+\-\s]/.test(cDen) ? `(${cDen})` : cDen;
      return `${wrapNum}/${wrapDen}`;
    });
  }

  // Xử lý vectơ, gạch đầu, góc
  s = s.replace(/\\overrightarrow\{([^{}]+)\}/g, '$1⃗');
  s = s.replace(/\\vec\{([^{}]+)\}/g, '$1⃗');
  s = s.replace(/\\overline\{([^{}]+)\}/g, '$1̄');
  s = s.replace(/\\bar\{([^{}]+)\}/g, '$1̄');
  s = s.replace(/\\widehat\{([^{}]+)\}/g, '∠$1');
  s = s.replace(/\\text\{([^{}]*)\}/g, '$1');

  for (const [pattern, rep] of LATEX_SYMBOL_MAP) {
    s = s.replace(pattern, rep);
  }

  // Chuyển đổi số mũ ^{...} và ^x
  s = s.replace(/\^\{([^{}]+)\}/g, (_, sup: string) => {
    const cleanSup = sup.replace(/\\circ/g, '°').trim();
    if (cleanSup === '°') return '°';
    const allMapped = cleanSup.split('').every((c) => c in CHAR_TO_SUPERSCRIPT);
    if (allMapped) {
      return cleanSup
        .split('')
        .map((c) => CHAR_TO_SUPERSCRIPT[c])
        .join('');
    }
    return `^(${cleanSup})`;
  });

  s = s.replace(/\^([0-9n+-])/g, (_, ch: string) => CHAR_TO_SUPERSCRIPT[ch] ?? `^${ch}`);

  // Chuyển đổi chỉ số dưới _{...} và _x
  s = s.replace(/_\{([^{}]+)\}/g, (_, sub: string) => {
    const cleanSub = convertSingleMathExprToReadableUnicode(sub.trim());
    const allMapped = cleanSub.split('').every((c) => c in CHAR_TO_SUBSCRIPT);
    if (allMapped) {
      return cleanSub
        .split('')
        .map((c) => CHAR_TO_SUBSCRIPT[c])
        .join('');
    }
    return `_${cleanSub}`;
  });

  s = s.replace(/_([0-9])/g, (_, ch: string) => CHAR_TO_SUBSCRIPT[ch] ?? `_${ch}`);

  return s.replace(/\s{2,}/g, ' ').trim();
}

/**
 * Chuẩn hóa văn bản có chứa công thức `$ ... $` sang Unicode sạch đẹp cho giao diện Preview
 * (KHÔNG cắt khoảng trắng đầu/cuối của chuỗi gốc).
 */
export function formatMathUnicodeForPreview(input: string): string {
  if (!input) return '';
  const withoutTag = stripChapterTagFromStem(input);

  const converted = withoutTag.replace(/\$([^$]+)\$/g, (_, mathInner: string) =>
    convertSingleMathExprToReadableUnicode(mathInner)
  );

  // Nếu còn sót lệnh LaTeX bên ngoài dấu `$` thì chuyển đổi nốt
  if (converted.includes('\\')) {
    return convertSingleMathExprToReadableUnicode(converted);
  }
  return converted;
}
