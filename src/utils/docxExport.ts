import {
  AlignmentType,
  BorderStyle,
  Document,
  Math as DocxMath,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import type {
  ExamConfig,
  GeneratedExamPackage,
  MatrixResult,
  QuestionTableData,
} from '../types/exam';
import {
  TextRunStyleOptions,
  buildTextAndEquationRuns,
  formatMathUnicodeForPreview,
  stripChapterTagFromStem,
} from './mathEqn';
import { formatSemesterRoman, formatVNNumber } from './matrix';

const FONT_NAME = 'Times New Roman';
const FONT_SIZE = 26; // 13pt (half-points)
const SMALL_TABLE_SIZE = 22; // 11pt for dense matrix table so columns never wrap awkwardly

// A4 dimensions in twips: 210mm x 297mm
const A4_WIDTH = 11906;
const A4_HEIGHT = 16838;
// Standard Vietnamese administrative margins: Top 2cm, Bottom 2cm, Left 2.5cm, Right 1.5cm
const MARGIN_TOP = 1134;
const MARGIN_BOTTOM = 1134;
const MARGIN_LEFT = 1417;
const MARGIN_RIGHT = 850;
// Printable width = 11906 - 1417 - 850 = 9639 twips (~17cm)
const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;

const THIN_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '000000',
};

const ALL_BORDERS = {
  top: THIN_BORDER,
  bottom: THIN_BORDER,
  left: THIN_BORDER,
  right: THIN_BORDER,
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const CELL_MARGINS = {
  top: 70,
  bottom: 70,
  left: 90,
  right: 90,
};

/**
 * Chuẩn hóa biểu thức toán học để hiển thị trên giao diện Preview và HTML (không cắt khoảng trắng).
 */
export function normalizeMathUnicode(input: string): string {
  return formatMathUnicodeForPreview(input);
}

/**
 * Tạo chuỗi tên kỳ kiểm tra không bị lặp chữ "HỌC KÌ" (ví dụ: "CUỐI HỌC KÌ I").
 */
export function formatExamPeriodTitle(examType: string, semesterRoman: string): string {
  const upper = (examType.trim() || 'CUỐI HỌC KÌ').toUpperCase();
  if (upper.includes('HỌC KÌ') || upper.includes('HỌC KỲ')) {
    return `${upper} ${semesterRoman}`;
  }
  return `${upper} HỌC KÌ ${semesterRoman}`;
}

/**
 * Tạo `TextRun` thuần văn bản tiếng Việt / nhãn (giữ nguyên 100% khoảng trắng ở đầu và cuối).
 */
function plainRun(text: string, opts?: TextRunStyleOptions): TextRun {
  return new TextRun({
    text,
    font: FONT_NAME,
    size: opts?.size ?? FONT_SIZE,
    bold: opts?.bold,
    italics: opts?.italics,
    underline: opts?.underline ? {} : undefined,
    color: '000000',
  });
}

/**
 * Tạo mảng các phần tử `TextRun` và `DocxMath` (`<m:oMath>` chuẩn Word Equation) từ chuỗi có công thức toán.
 */
function mathRuns(text: string, opts?: TextRunStyleOptions): (TextRun | DocxMath)[] {
  return buildTextAndEquationRuns(text, opts);
}

function makeParagraph(
  children: (TextRun | DocxMath)[],
  opts?: {
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    pageBreakBefore?: boolean;
    keepNext?: boolean;
    indentLeft?: number;
  }
): Paragraph {
  return new Paragraph({
    children,
    alignment: opts?.alignment ?? AlignmentType.LEFT,
    pageBreakBefore: opts?.pageBreakBefore,
    keepNext: opts?.keepNext,
    spacing: {
      before: opts?.spaceBefore ?? 40,
      after: opts?.spaceAfter ?? 80,
      line: 288, // 1.2 line spacing cho công thức toán eqn thoáng đẹp
    },
    indent: opts?.indentLeft ? { left: opts.indentLeft } : undefined,
  });
}

/**
 * Tách các dòng văn bản nhưng bảo toàn khối `\begin{cases} ... \end{cases}` nằm trong `$ ... $`.
 */
function splitLinesPreservingMathBlocks(rawText: string): string[] {
  const cleaned = stripChapterTagFromStem(rawText);
  // Bảo vệ newline bên trong $ ... $ nếu có
  const safeText = cleaned.replace(/\$[^$]+\$/g, (m) => m.replace(/\r?\n/g, ' '));
  return safeText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Tạo các đoạn văn cho câu dẫn đề bài (dòng đầu gắn `Câu X. ` in đậm, các dòng sau xuống dòng thẳng hàng).
 */
function makeQuestionStemParagraphs(
  stemText: string,
  prefixBold: string,
  opts?: { indentLeft?: number; spaceAfter?: number }
): Paragraph[] {
  const lines = splitLinesPreservingMathBlocks(stemText);

  if (lines.length === 0) {
    return [
      makeParagraph([plainRun(prefixBold, { bold: true })], {
        indentLeft: opts?.indentLeft,
        spaceAfter: opts?.spaceAfter ?? 60,
      }),
    ];
  }

  return lines.map((line, idx) =>
    makeParagraph(
      idx === 0
        ? [plainRun(prefixBold, { bold: true }), ...mathRuns(line)]
        : mathRuns(line),
      {
        indentLeft: opts?.indentLeft,
        spaceBefore: idx === 0 ? 60 : 20,
        spaceAfter: idx === lines.length - 1 ? opts?.spaceAfter ?? 60 : 30,
      }
    )
  );
}

/**
 * Tạo khối lời giải chi tiết có tiêu đề in đậm và từng bước lời giải xuống dòng rõ ràng, dễ đọc.
 */
function makeSolutionStepParagraphs(
  solutionText: string,
  headerBold: string,
  opts?: { indentLeft?: number; spaceAfter?: number }
): Paragraph[] {
  const baseIndent = opts?.indentLeft ?? 0;
  const stepIndent = baseIndent + 240;

  // Tách dòng theo `\n` hoặc theo dấu `•` nếu lời giải viết liền trên 1 dòng
  const rawCleaned = stripChapterTagFromStem(solutionText).replace(
    /([^\n])\s*•\s+/g,
    '$1\n• '
  );
  const lines = splitLinesPreservingMathBlocks(rawCleaned);

  const paragraphs: Paragraph[] = [
    makeParagraph([plainRun(headerBold, { bold: true })], {
      indentLeft: baseIndent,
      spaceBefore: 70,
      spaceAfter: 30,
      keepNext: true,
    }),
  ];

  if (lines.length === 0) {
    return paragraphs;
  }

  lines.forEach((line, idx) => {
    const normalizedLine = line.replace(/^•\s*/, '- ');
    paragraphs.push(
      makeParagraph(mathRuns(normalizedLine), {
        indentLeft: stepIndent,
        spaceBefore: 15,
        spaceAfter: idx === lines.length - 1 ? opts?.spaceAfter ?? 80 : 35,
      })
    );
  });

  return paragraphs;
}

/**
 * Tạo bảng 2 cột không viền cho 4 phương án A, B, C, D của Phần I để căn lề thẳng hàng tuyệt đối,
 * không bao giờ bị dính chữ giữa các phương án.
 */
function makePart1OptionsTable(options: {
  A: string;
  B: string;
  C: string;
  D: string;
}): Table {
  const colWidth = Math.floor(CONTENT_WIDTH / 2);
  const optionCellMargins = { top: 25, bottom: 25, left: 180, right: 80 };

  const buildOptionCell = (label: 'A' | 'B' | 'C' | 'D', content: string) =>
    new TableCell({
      width: { size: colWidth, type: WidthType.DXA },
      borders: NO_BORDERS,
      margins: optionCellMargins,
      verticalAlign: VerticalAlign.CENTER,
      children: [
        makeParagraph(
          [plainRun(`${label}. `, { bold: true }), ...mathRuns(content)],
          { spaceBefore: 10, spaceAfter: 20 }
        ),
      ],
    });

  return new Table({
    width: { size: colWidth * 2, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          buildOptionCell('A', options.A),
          buildOptionCell('B', options.B),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          buildOptionCell('C', options.C),
          buildOptionCell('D', options.D),
        ],
      }),
    ],
  });
}

function makeHeaderTable(
  config: ExamConfig,
  subtitleRight: string,
  examCode?: string
): Table {
  const dept = (config.department.trim() || '……………').toUpperCase();
  const school = (config.school.trim() || 'THPT ……………').toUpperCase();
  const semesterRoman = formatSemesterRoman(config.semester);

  const leftColWidth = Math.round(CONTENT_WIDTH * 0.44);
  const rightColWidth = CONTENT_WIDTH - leftColWidth;

  const rightParagraphs: Paragraph[] = [
    makeParagraph([plainRun(subtitleRight.toUpperCase(), { bold: true })], {
      alignment: AlignmentType.CENTER,
      spaceBefore: 0,
      spaceAfter: 30,
    }),
    makeParagraph([plainRun(`NĂM HỌC ${config.schoolYear}`, { bold: true })], {
      alignment: AlignmentType.CENTER,
      spaceBefore: 0,
      spaceAfter: 30,
    }),
    makeParagraph(
      [
        plainRun(
          `Môn: ${config.subject.toUpperCase()} – Lớp ${config.grade} (Học kì ${semesterRoman})`,
          { bold: true }
        ),
      ],
      { alignment: AlignmentType.CENTER, spaceBefore: 0, spaceAfter: 30 }
    ),
    makeParagraph(
      [
        plainRun(`Thời gian làm bài: ${config.duration} phút`, { italics: true }),
        ...(examCode ? [plainRun(`  |  Mã đề: ${examCode}`, { bold: true })] : []),
      ],
      { alignment: AlignmentType.CENTER, spaceBefore: 0, spaceAfter: 0 }
    ),
  ];

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: leftColWidth, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [
              makeParagraph([plainRun(`SỞ GD&ĐT ${dept}`)], {
                alignment: AlignmentType.CENTER,
                spaceBefore: 0,
                spaceAfter: 30,
              }),
              makeParagraph([plainRun(`TRƯỜNG ${school}`, { bold: true })], {
                alignment: AlignmentType.CENTER,
                spaceBefore: 0,
                spaceAfter: 30,
              }),
              makeParagraph([plainRun('──────────────')], {
                alignment: AlignmentType.CENTER,
                spaceBefore: 0,
                spaceAfter: 0,
              }),
            ],
          }),
          new TableCell({
            width: { size: rightColWidth, type: WidthType.DXA },
            borders: NO_BORDERS,
            children: rightParagraphs,
          }),
        ],
      }),
    ],
  });
}

function makeCell(
  text: string,
  opts: {
    width: number;
    bold?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    shade?: string;
    rowSpan?: number;
    columnSpan?: number;
    size?: number;
    useMath?: boolean;
  }
): TableCell {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim());

  return new TableCell({
    width: { size: opts.width, type: WidthType.DXA },
    rowSpan: opts.rowSpan,
    columnSpan: opts.columnSpan,
    verticalAlign: VerticalAlign.CENTER,
    borders: ALL_BORDERS,
    margins: CELL_MARGINS,
    shading: opts.shade
      ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.shade }
      : undefined,
    children: lines.map((line, i) =>
      makeParagraph(
        opts.useMath
          ? mathRuns(line, { bold: opts.bold, size: opts.size ?? FONT_SIZE })
          : [
              plainRun(formatMathUnicodeForPreview(line).replace(/•/g, '-'), {
                bold: opts.bold,
                size: opts.size ?? FONT_SIZE,
              }),
            ],
        {
          alignment: opts.align ?? AlignmentType.CENTER,
          spaceBefore: i === 0 ? 0 : 20,
          spaceAfter: i === lines.length - 1 ? 0 : 20,
        }
      )
    ),
  });
}

function makeQuestionDataTable(tableData: QuestionTableData): (Paragraph | Table)[] {
  if (!tableData.headers?.length) return [];
  const colCount = tableData.headers.length;
  const colWidth = Math.floor(CONTENT_WIDTH / colCount);
  const elements: (Paragraph | Table)[] = [];

  if (tableData.caption) {
    elements.push(
      makeParagraph(mathRuns(tableData.caption, { italics: true }), {
        alignment: AlignmentType.CENTER,
        spaceBefore: 40,
        spaceAfter: 40,
        keepNext: true,
      })
    );
  }

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: tableData.headers.map((h) =>
      makeCell(h, {
        width: colWidth,
        bold: true,
        shade: 'EEF2F6',
        size: SMALL_TABLE_SIZE,
        useMath: true,
      })
    ),
  });

  const bodyRows = (tableData.rows || []).map(
    (rowCells) =>
      new TableRow({
        cantSplit: true,
        children: tableData.headers.map((_, cIdx) =>
          makeCell(rowCells[cIdx] ?? '', {
            width: colWidth,
            size: SMALL_TABLE_SIZE,
            useMath: true,
          })
        ),
      })
  );

  elements.push(
    new Table({
      width: { size: colWidth * colCount, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      rows: [headerRow, ...bodyRows],
    })
  );

  elements.push(makeParagraph([], { spaceBefore: 0, spaceAfter: 60 }));
  return elements;
}

function buildMatrixTable(matrix: MatrixResult): Table {
  const showPart4 = (matrix.partTotals[3] || 0) > 0;
  const activeParts = showPart4 ? ([0, 1, 2, 3] as const) : ([0, 1, 2] as const);
  const numColsCount = activeParts.length * 3;
  const nameCol = Math.round(CONTENT_WIDTH * (showPart4 ? 0.26 : 0.32));
  const scoreCol = Math.round(CONTENT_WIDTH * 0.09);
  const numCol = Math.floor((CONTENT_WIDTH - nameCol - scoreCol) / numColsCount);
  const adjustedNameCol = CONTENT_WIDTH - scoreCol - numCol * numColsCount;

  const headerRow1 = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      makeCell('Nội dung / Chương', {
        width: adjustedNameCol,
        bold: true,
        shade: 'E1F2EF',
        rowSpan: 2,
        size: SMALL_TABLE_SIZE,
      }),
      makeCell('Phần I (Câu)', {
        width: numCol * 3,
        bold: true,
        shade: 'E1F2EF',
        columnSpan: 3,
        size: SMALL_TABLE_SIZE,
      }),
      makeCell('Phần II (Ý)', {
        width: numCol * 3,
        bold: true,
        shade: 'E1F2EF',
        columnSpan: 3,
        size: SMALL_TABLE_SIZE,
      }),
      makeCell('Phần III (Câu)', {
        width: numCol * 3,
        bold: true,
        shade: 'E1F2EF',
        columnSpan: 3,
        size: SMALL_TABLE_SIZE,
      }),
      ...(showPart4
        ? [
            makeCell('Phần IV (TL)', {
              width: numCol * 3,
              bold: true,
              shade: 'E1F2EF',
              columnSpan: 3,
              size: SMALL_TABLE_SIZE,
            }),
          ]
        : []),
      makeCell('Điểm', {
        width: scoreCol,
        bold: true,
        shade: 'E1F2EF',
        rowSpan: 2,
        size: SMALL_TABLE_SIZE,
      }),
    ],
  });

  const headerRow2 = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: activeParts.flatMap(() =>
      ['Biết', 'Hiểu', 'VD'].map((lvl) =>
        makeCell(lvl, {
          width: numCol,
          bold: true,
          shade: 'E1F2EF',
          size: SMALL_TABLE_SIZE,
        })
      )
    ),
  });

  const bodyRows = matrix.selectedChapters.map(
    (ch, chIdx) =>
      new TableRow({
        cantSplit: true,
        children: [
          makeCell(ch.name, {
            width: adjustedNameCol,
            align: AlignmentType.LEFT,
            size: SMALL_TABLE_SIZE,
          }),
          ...activeParts.flatMap((pIdx) =>
            (matrix.cells[chIdx][pIdx] || [0, 0, 0]).map((val) =>
              makeCell(val ? String(val) : '', {
                width: numCol,
                size: SMALL_TABLE_SIZE,
              })
            )
          ),
          makeCell(formatVNNumber(matrix.chapterPoints[chIdx]), {
            width: scoreCol,
            bold: true,
            size: SMALL_TABLE_SIZE,
          }),
        ],
      })
  );

  const totalRow = new TableRow({
    cantSplit: true,
    children: [
      makeCell('Tổng số câu / ý', {
        width: adjustedNameCol,
        bold: true,
        align: AlignmentType.LEFT,
        shade: 'F1F5F9',
        size: SMALL_TABLE_SIZE,
      }),
      ...activeParts.flatMap((p) =>
        (matrix.levelByPart[p] || [0, 0, 0]).map((val) =>
          makeCell(String(val), {
            width: numCol,
            bold: true,
            shade: 'F1F5F9',
            size: SMALL_TABLE_SIZE,
          })
        )
      ),
      makeCell(formatVNNumber(matrix.totalPoints), {
        width: scoreCol,
        bold: true,
        shade: 'F1F5F9',
        size: SMALL_TABLE_SIZE,
      }),
    ],
  });

  const ratioRow = new TableRow({
    cantSplit: true,
    children: [
      makeCell('Tỉ lệ điểm (%)', {
        width: adjustedNameCol,
        bold: true,
        align: AlignmentType.LEFT,
        shade: 'F1F5F9',
        size: SMALL_TABLE_SIZE,
      }),
      ...activeParts.flatMap((p) =>
        (matrix.levelByPart[p] || [0, 0, 0]).map((val) =>
          makeCell(
            matrix.totalPoints
              ? formatVNNumber(val * (matrix.partUnitWeights[p] || 0) * 10)
              : '',
            {
              width: numCol,
              bold: true,
              shade: 'F1F5F9',
              size: SMALL_TABLE_SIZE,
            }
          )
        )
      ),
      makeCell('100%', {
        width: scoreCol,
        bold: true,
        shade: 'F1F5F9',
        size: SMALL_TABLE_SIZE,
      }),
    ],
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [headerRow1, headerRow2, ...bodyRows, totalRow, ratioRow],
  });
}

function buildSpecificationTable(pkg: GeneratedExamPackage): Table {
  const colSTT = 600;
  const colChapter = 1750;
  const colTopic = 1700;
  const colReqs = 3989;
  const colRefs = CONTENT_WIDTH - colSTT - colChapter - colTopic - colReqs;

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      makeCell('TT', { width: colSTT, bold: true, shade: 'E1F2EF', size: SMALL_TABLE_SIZE }),
      makeCell('Chương / Chủ đề', {
        width: colChapter,
        bold: true,
        shade: 'E1F2EF',
        size: SMALL_TABLE_SIZE,
      }),
      makeCell('Đơn vị kiến thức', {
        width: colTopic,
        bold: true,
        shade: 'E1F2EF',
        size: SMALL_TABLE_SIZE,
      }),
      makeCell('Yêu cầu cần đạt theo mức độ nhận thức', {
        width: colReqs,
        bold: true,
        shade: 'E1F2EF',
        size: SMALL_TABLE_SIZE,
      }),
      makeCell('Ký hiệu câu hỏi', {
        width: colRefs,
        bold: true,
        shade: 'E1F2EF',
        size: SMALL_TABLE_SIZE,
      }),
    ],
  });

  const rows = pkg.specificationRows.map((row, idx) => {
    const reqParts: string[] = [];
    if (row.requirementsKnow && row.requirementsKnow.trim() !== '—') {
      reqParts.push(`- Biết: ${row.requirementsKnow}`);
    }
    if (row.requirementsUnderstand && row.requirementsUnderstand.trim() !== '—') {
      reqParts.push(`- Hiểu: ${row.requirementsUnderstand}`);
    }
    if (row.requirementsApply && row.requirementsApply.trim() !== '—') {
      reqParts.push(`- Vận dụng: ${row.requirementsApply}`);
    }
    const reqText = reqParts.length ? reqParts.join('\n') : '—';

    return new TableRow({
      cantSplit: true,
      children: [
        makeCell(String(idx + 1), { width: colSTT, size: SMALL_TABLE_SIZE }),
        makeCell(row.chapter, {
          width: colChapter,
          align: AlignmentType.LEFT,
          bold: true,
          size: SMALL_TABLE_SIZE,
        }),
        makeCell(row.topic, {
          width: colTopic,
          align: AlignmentType.LEFT,
          size: SMALL_TABLE_SIZE,
          useMath: true,
        }),
        makeCell(reqText, {
          width: colReqs,
          align: AlignmentType.LEFT,
          size: SMALL_TABLE_SIZE,
          useMath: true,
        }),
        makeCell(row.questionRefs, {
          width: colRefs,
          align: AlignmentType.CENTER,
          size: SMALL_TABLE_SIZE,
        }),
      ],
    });
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...rows],
  });
}

function buildPart1AnswerTable(pkg: GeneratedExamPackage): (Paragraph | Table)[] {
  if (!pkg.part1.length) return [];
  const chunkSize = 6;
  const tables: (Paragraph | Table)[] = [];

  for (let start = 0; start < pkg.part1.length; start += chunkSize) {
    const chunk = pkg.part1.slice(start, start + chunkSize);
    const labelCol = 1500;
    const itemCol = Math.floor((CONTENT_WIDTH - labelCol) / chunk.length);
    const totalW = labelCol + itemCol * chunk.length;

    tables.push(
      new Table({
        width: { size: totalW, type: WidthType.DXA },
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({
            cantSplit: true,
            children: [
              makeCell('Câu', { width: labelCol, bold: true, shade: 'E1F2EF' }),
              ...chunk.map((q) =>
                makeCell(String(q.number), { width: itemCol, bold: true, shade: 'E1F2EF' })
              ),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              makeCell('Đáp án', { width: labelCol, bold: true, shade: 'F1F5F9' }),
              ...chunk.map((q) =>
                makeCell(q.correctAnswer, { width: itemCol, bold: true })
              ),
            ],
          }),
        ],
      })
    );
    tables.push(makeParagraph([], { spaceBefore: 0, spaceAfter: 60 }));
  }

  return tables;
}

function buildPart2AnswerTable(pkg: GeneratedExamPackage): Table {
  const colW = Math.floor(CONTENT_WIDTH / 5);
  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: ['Câu', 'Ý a)', 'Ý b)', 'Ý c)', 'Ý d)'].map((h) =>
      makeCell(h, { width: colW, bold: true, shade: 'E1F2EF' })
    ),
  });

  const rows = pkg.part2.map((q) => {
    const mapKey = new Map(q.statements.map((st) => [st.key.toLowerCase(), st.isTrue]));
    return new TableRow({
      cantSplit: true,
      children: [
        makeCell(`Câu ${q.number}`, { width: colW, bold: true, shade: 'F1F5F9' }),
        ...(['a', 'b', 'c', 'd'] as const).map((k) =>
          makeCell(mapKey.get(k) ? 'Đúng' : 'Sai', { width: colW, bold: true })
        ),
      ],
    });
  });

  return new Table({
    width: { size: colW * 5, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [header, ...rows],
  });
}

function buildPart3AnswerTable(pkg: GeneratedExamPackage): Table {
  const labelCol = 1500;
  const itemCol = Math.floor((CONTENT_WIDTH - labelCol) / Math.max(1, pkg.part3.length));
  const totalW = labelCol + itemCol * pkg.part3.length;

  return new Table({
    width: { size: totalW, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Câu', { width: labelCol, bold: true, shade: 'E1F2EF' }),
          ...pkg.part3.map((q) =>
            makeCell(`Câu ${q.number}`, { width: itemCol, bold: true, shade: 'E1F2EF' })
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          makeCell('Đáp án', { width: labelCol, bold: true, shade: 'F1F5F9' }),
          ...pkg.part3.map((q) =>
            makeCell(q.answer, { width: itemCol, bold: true, useMath: true })
          ),
        ],
      }),
    ],
  });
}

export async function downloadCompleteExamDocx(
  config: ExamConfig,
  matrix: MatrixResult,
  pkg: GeneratedExamPackage,
  fileNameBase?: string
): Promise<void> {
  const semesterRoman = formatSemesterRoman(config.semester);
  const examPeriodTitle = formatExamPeriodTitle(config.examType, semesterRoman);
  const children: (Paragraph | Table)[] = [];

  // =========================================================================
  // 1. MA TRẬN ĐỀ KIỂM TRA
  // =========================================================================
  children.push(makeHeaderTable(config, `MA TRẬN ĐỀ ${examPeriodTitle}`));
  children.push(
    makeParagraph(
      [
        plainRun(`1. MA TRẬN ĐỀ KIỂM TRA ${examPeriodTitle}`, {
          bold: true,
          size: 28,
        }),
      ],
      { alignment: AlignmentType.CENTER, spaceBefore: 200, spaceAfter: 120, keepNext: true }
    )
  );
  children.push(
    makeParagraph(
      [
        plainRun(
          `Tổng số câu: ${matrix.totalQuestions} câu (Phần I: ${config.part1Count} câu × ${formatVNNumber(config.part1Weight)}đ; Phần II: ${config.part2Count} câu × ${formatVNNumber(config.part2Weight)}đ; Phần III: ${config.part3Count} câu × ${formatVNNumber(config.part3Weight)}đ${config.part4Count > 0 ? `; Phần IV Tự luận: ${config.part4Count} câu × ${formatVNNumber(config.part4Weight)}đ` : ''}). Tổng điểm: ${formatVNNumber(matrix.totalPoints)} điểm.`,
          { italics: true }
        ),
      ],
      { spaceAfter: 100 }
    )
  );
  children.push(buildMatrixTable(matrix));
  children.push(
    makeParagraph(
      [
        plainRun('Phân bổ điểm theo mức độ nhận thức: ', { bold: true }),
        plainRun(
          `Biết ${formatVNNumber(matrix.pointsByLevel[0])} điểm (${config.ratioKnow}%) - Hiểu ${formatVNNumber(matrix.pointsByLevel[1])} điểm (${config.ratioUnderstand}%) - Vận dụng ${formatVNNumber(matrix.pointsByLevel[2])} điểm (${config.ratioApply}%).`
        ),
      ],
      { spaceBefore: 120, spaceAfter: 80 }
    )
  );

  // =========================================================================
  // 2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA
  // =========================================================================
  children.push(
    makeParagraph(
      [
        plainRun(`2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ${examPeriodTitle}`, {
          bold: true,
          size: 28,
        }),
      ],
      {
        alignment: AlignmentType.CENTER,
        pageBreakBefore: true,
        spaceBefore: 0,
        spaceAfter: 140,
        keepNext: true,
      }
    )
  );
  children.push(buildSpecificationTable(pkg));

  // =========================================================================
  // 3. ĐỀ KIỂM TRA DÀNH CHO HỌC SINH
  // =========================================================================
  children.push(
    makeParagraph([], {
      pageBreakBefore: true,
      spaceBefore: 0,
      spaceAfter: 0,
    })
  );
  children.push(
    makeHeaderTable(config, `ĐỀ KIỂM TRA ${examPeriodTitle}`, pkg.examCode)
  );
  children.push(
    makeParagraph(
      [
        plainRun('Họ và tên học sinh: ', { bold: true }),
        plainRun('..........................................................  '),
        plainRun('Lớp: ', { bold: true }),
        plainRun('.............  '),
        plainRun('SBD: ', { bold: true }),
        plainRun('.............'),
      ],
      { spaceBefore: 160, spaceAfter: 140 }
    )
  );

  // Phần I
  if (pkg.part1.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun('PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn. ', { bold: true }),
          plainRun(
            `Thí sinh trả lời từ câu 1 đến câu ${pkg.part1.length}. Mỗi câu hỏi thí sinh chỉ chọn một phương án (${formatVNNumber(pkg.part1.length * config.part1Weight)} điểm).`,
            { italics: true }
          ),
        ],
        { spaceBefore: 100, spaceAfter: 100, keepNext: true }
      )
    );

    pkg.part1.forEach((q) => {
      children.push(
        ...makeQuestionStemParagraphs(q.stem, `Câu ${q.number}. `, {
          spaceAfter: 30,
        })
      );
      if (q.tableData) {
        children.push(...makeQuestionDataTable(q.tableData));
      }
      children.push(makePart1OptionsTable(q.options));
      children.push(makeParagraph([], { spaceBefore: 0, spaceAfter: 40 }));
    });
  }

  // Phần II
  if (pkg.part2.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun('PHẦN II. Câu trắc nghiệm đúng sai. ', { bold: true }),
          plainRun(
            `Thí sinh trả lời từ câu 1 đến câu ${pkg.part2.length}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai (${formatVNNumber(pkg.part2.length * config.part2Weight)} điểm).`,
            { italics: true }
          ),
        ],
        { spaceBefore: 140, spaceAfter: 100, keepNext: true }
      )
    );

    pkg.part2.forEach((q) => {
      children.push(
        ...makeQuestionStemParagraphs(q.stem, `Câu ${q.number}. `, {
          spaceAfter: 40,
        })
      );
      if (q.tableData) {
        children.push(...makeQuestionDataTable(q.tableData));
      }
      q.statements.forEach((st) => {
        children.push(
          makeParagraph(
            [plainRun(`${st.key}) `, { bold: true }), ...mathRuns(st.text)],
            {
              indentLeft: 280,
              spaceBefore: 25,
              spaceAfter: 40,
            }
          )
        );
      });
      children.push(makeParagraph([], { spaceBefore: 0, spaceAfter: 50 }));
    });
  }

  // Phần III
  if (pkg.part3.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun('PHẦN III. Câu trắc nghiệm trả lời ngắn. ', { bold: true }),
          plainRun(
            `Thí sinh trả lời từ câu 1 đến câu ${pkg.part3.length} (${formatVNNumber(pkg.part3.length * config.part3Weight)} điểm).`,
            { italics: true }
          ),
        ],
        { spaceBefore: 140, spaceAfter: 100, keepNext: true }
      )
    );

    pkg.part3.forEach((q) => {
      children.push(
        ...makeQuestionStemParagraphs(q.stem, `Câu ${q.number}. `, {
          spaceAfter: 80,
        })
      );
      if (q.tableData) {
        children.push(...makeQuestionDataTable(q.tableData));
      }
    });
  }

  // Phần IV (Tự luận)
  if ((pkg.part4?.length ?? 0) > 0) {
    children.push(
      makeParagraph(
        [
          plainRun('PHẦN IV. Tự luận. ', { bold: true }),
          plainRun(
            `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${pkg.part4?.length} (${formatVNNumber((pkg.part4?.length ?? 0) * config.part4Weight)} điểm).`,
            { italics: true }
          ),
        ],
        { spaceBefore: 140, spaceAfter: 100, keepNext: true }
      )
    );

    (pkg.part4 ?? []).forEach((q) => {
      children.push(
        ...makeQuestionStemParagraphs(
          q.stem,
          `Câu ${q.number} (${formatVNNumber(q.points || config.part4Weight)} điểm). `,
          {
            spaceAfter: 90,
          }
        )
      );
      if (q.tableData) {
        children.push(...makeQuestionDataTable(q.tableData));
      }
    });
  }

  children.push(
    makeParagraph([plainRun('-------------- HẾT --------------', { bold: true })], {
      alignment: AlignmentType.CENTER,
      spaceBefore: 180,
      spaceAfter: 40,
    })
  );
  children.push(
    makeParagraph(
      [
        plainRun(
          '(Thí sinh không được sử dụng tài liệu. Cán bộ coi thi không giải thích gì thêm.)',
          { italics: true }
        ),
      ],
      { alignment: AlignmentType.CENTER, spaceBefore: 0, spaceAfter: 60 }
    )
  );

  // =========================================================================
  // 4. ĐÁP ÁN
  // =========================================================================
  children.push(
    makeParagraph(
      [
        plainRun(
          `4. ĐÁP ÁN ĐỀ KIỂM TRA ${examPeriodTitle} – MÃ ĐỀ ${pkg.examCode}`,
          { bold: true, size: 28 }
        ),
      ],
      {
        alignment: AlignmentType.CENTER,
        pageBreakBefore: true,
        spaceBefore: 0,
        spaceAfter: 140,
        keepNext: true,
      }
    )
  );

  if (pkg.part1.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun(
            `PHẦN I. Trắc nghiệm nhiều phương án lựa chọn (${formatVNNumber(config.part1Weight)} điểm/câu)`,
            { bold: true }
          ),
        ],
        { spaceBefore: 80, spaceAfter: 60, keepNext: true }
      )
    );
    children.push(...buildPart1AnswerTable(pkg));
  }

  if (pkg.part2.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun(
            `PHẦN II. Trắc nghiệm đúng – sai (${formatVNNumber(config.part2Weight)} điểm/câu)`,
            { bold: true }
          ),
        ],
        { spaceBefore: 100, spaceAfter: 40, keepNext: true }
      )
    );
    children.push(
      makeParagraph(
        [
          plainRun(
            `Thang điểm mỗi câu: Đúng 1 ý được 0,1 điểm; đúng 2 ý được 0,25 điểm; đúng 3 ý được 0,5 điểm; đúng cả 4 ý được ${formatVNNumber(config.part2Weight)} điểm.`,
            { italics: true }
          ),
        ],
        { spaceBefore: 0, spaceAfter: 80, keepNext: true }
      )
    );
    children.push(buildPart2AnswerTable(pkg));
  }

  if (pkg.part3.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun(
            `PHẦN III. Trắc nghiệm trả lời ngắn (${formatVNNumber(config.part3Weight)} điểm/câu)`,
            { bold: true }
          ),
        ],
        { spaceBefore: 140, spaceAfter: 60, keepNext: true }
      )
    );
    children.push(buildPart3AnswerTable(pkg));
  }

  if ((pkg.part4?.length ?? 0) > 0) {
    children.push(
      makeParagraph(
        [
          plainRun(
            `PHẦN IV. Tóm tắt đáp số Tự luận (${formatVNNumber(config.part4Weight)} điểm/câu)`,
            { bold: true }
          ),
        ],
        { spaceBefore: 140, spaceAfter: 60, keepNext: true }
      )
    );
    (pkg.part4 ?? []).forEach((q) => {
      children.push(
        ...makeQuestionStemParagraphs(
          q.answerSummary,
          `Câu ${q.number} (${formatVNNumber(q.points || config.part4Weight)} điểm): `,
          { spaceAfter: 60 }
        )
      );
    });
  }

  // =========================================================================
  // 5. HƯỚNG DẪN CHẤM CHI TIẾT
  // =========================================================================
  children.push(
    makeParagraph(
      [
        plainRun(`5. HƯỚNG DẪN CHẤM CHI TIẾT – MÃ ĐỀ ${pkg.examCode}`, {
          bold: true,
          size: 28,
        }),
      ],
      {
        alignment: AlignmentType.CENTER,
        pageBreakBefore: true,
        spaceBefore: 0,
        spaceAfter: 140,
        keepNext: true,
      }
    )
  );

  if (pkg.part1.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun(
            'PHẦN I. Lời giải chi tiết trắc nghiệm nhiều phương án lựa chọn',
            { bold: true }
          ),
        ],
        {
          spaceBefore: 80,
          spaceAfter: 80,
          keepNext: true,
        }
      )
    );
    pkg.part1.forEach((q) => {
      children.push(
        ...makeSolutionStepParagraphs(
          q.solution,
          `Câu ${q.number} (Chọn ${q.correctAnswer} – Mức độ: ${q.level} – ${formatVNNumber(config.part1Weight)} điểm):`,
          { spaceAfter: 80 }
        )
      );
    });
  }

  if (pkg.part2.length > 0) {
    children.push(
      makeParagraph(
        [plainRun('PHẦN II. Lời giải chi tiết trắc nghiệm đúng – sai', { bold: true })],
        {
          spaceBefore: 140,
          spaceAfter: 80,
          keepNext: true,
        }
      )
    );
    pkg.part2.forEach((q) => {
      children.push(
        makeParagraph(
          [
            plainRun(
              `Câu ${q.number} (${q.chapter} – ${formatVNNumber(config.part2Weight)} điểm):`,
              { bold: true }
            ),
          ],
          {
            spaceBefore: 90,
            spaceAfter: 40,
            keepNext: true,
          }
        )
      );
      q.statements.forEach((st) => {
        children.push(
          ...makeSolutionStepParagraphs(
            st.explanation,
            `Ý ${st.key}) ${st.isTrue ? 'Đúng' : 'Sai'} (Mức độ: ${st.level}):`,
            {
              indentLeft: 200,
              spaceAfter: 50,
            }
          )
        );
      });
    });
  }

  if (pkg.part3.length > 0) {
    children.push(
      makeParagraph(
        [
          plainRun('PHẦN III. Lời giải chi tiết trắc nghiệm trả lời ngắn', {
            bold: true,
          }),
        ],
        {
          spaceBefore: 140,
          spaceAfter: 80,
          keepNext: true,
        }
      )
    );
    pkg.part3.forEach((q) => {
      children.push(
        ...makeSolutionStepParagraphs(
          q.solution,
          `Câu ${q.number} (Đáp số: ${formatMathUnicodeForPreview(q.answer)} – Mức độ: ${q.level} – ${formatVNNumber(config.part3Weight)} điểm):`,
          { spaceAfter: 90 }
        )
      );
    });
  }

  if ((pkg.part4?.length ?? 0) > 0) {
    children.push(
      makeParagraph(
        [
          plainRun('PHẦN IV. Biểu điểm và hướng dẫn chấm chi tiết Tự luận', {
            bold: true,
          }),
        ],
        {
          spaceBefore: 140,
          spaceAfter: 80,
          keepNext: true,
        }
      )
    );
    (pkg.part4 ?? []).forEach((q) => {
      children.push(
        ...makeSolutionStepParagraphs(
          q.gradingSteps,
          `Câu ${q.number} (${q.chapter} – Mức độ: ${q.level} – ${formatVNNumber(q.points || config.part4Weight)} điểm):`,
          { spaceAfter: 90 }
        )
      );
    });
  }

  if (pkg.verificationSummary) {
    children.push(
      makeParagraph(
        [
          plainRun('Ghi chú rà soát đối chiếu ma trận – đặc tả: ', { bold: true }),
          ...mathRuns(pkg.verificationSummary, { italics: true }),
        ],
        { spaceBefore: 140, spaceAfter: 60 }
      )
    );
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: FONT_NAME,
            size: FONT_SIZE,
            color: '000000',
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH,
              height: A4_HEIGHT,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: MARGIN_TOP,
              bottom: MARGIN_BOTTOM,
              left: MARGIN_LEFT,
              right: MARGIN_RIGHT,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeBase = (fileNameBase || `Bo_de_Toan_${config.grade}_HK${semesterRoman}`)
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '_');

  anchor.href = url;
  anchor.download = `${safeBase}.docx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escapeHtml(text: string): string {
  return formatMathUnicodeForPreview(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br/>');
}

function renderHtmlQuestionTable(tableData?: QuestionTableData): string {
  if (!tableData || !tableData.headers?.length) return '';
  const caption = tableData.caption
    ? `<p style="text-align:center;font-style:italic;margin:4pt 0">${escapeHtml(tableData.caption)}</p>`
    : '';
  const headers = tableData.headers
    .map(
      (h) =>
        `<th style="border:1px solid #000;padding:4pt 6pt;background:#f1f5f9;text-align:center">${escapeHtml(h)}</th>`
    )
    .join('');
  const rows = (tableData.rows || [])
    .map(
      (r) =>
        `<tr>${tableData.headers
          .map(
            (_, idx) =>
              `<td style="border:1px solid #000;padding:4pt 6pt;text-align:center">${escapeHtml(r[idx] ?? '')}</td>`
          )
          .join('')}</tr>`
    )
    .join('');

  return `${caption}<table style="border-collapse:collapse;width:100%;margin:6pt 0"><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`;
}

/**
 * Sao chép toàn bộ 5 phần dưới dạng HTML giàu định dạng (Times New Roman 13pt, bảng viền chuẩn)
 * để dán trực tiếp vào Google Docs hoặc Microsoft Word không bị lỗi bảng hay font.
 */
export async function copyCompleteExamForGoogleDocs(
  config: ExamConfig,
  matrix: MatrixResult,
  pkg: GeneratedExamPackage
): Promise<boolean> {
  const semesterRoman = formatSemesterRoman(config.semester);
  const examPeriodTitle = formatExamPeriodTitle(config.examType, semesterRoman);
  const dept = escapeHtml((config.department.trim() || '……………').toUpperCase());
  const school = escapeHtml((config.school.trim() || 'THPT ……………').toUpperCase());

  const matrixBody = matrix.selectedChapters
    .map((ch, idx) => {
      const cells = matrix.cells[idx]
        .flatMap((row) =>
          row.map(
            (v) =>
              `<td style="border:1px solid #000;padding:4pt;text-align:center">${v || ''}</td>`
          )
        )
        .join('');
      return `<tr><td style="border:1px solid #000;padding:4pt;text-align:left">${escapeHtml(ch.name)}</td>${cells}<td style="border:1px solid #000;padding:4pt;text-align:center;font-weight:bold">${formatVNNumber(matrix.chapterPoints[idx])}</td></tr>`;
    })
    .join('');

  const specBody = pkg.specificationRows
    .map((row, idx) => {
      const reqs = [
        row.requirementsKnow && row.requirementsKnow !== '—'
          ? `<b>Biết:</b> ${escapeHtml(row.requirementsKnow)}`
          : '',
        row.requirementsUnderstand && row.requirementsUnderstand !== '—'
          ? `<b>Hiểu:</b> ${escapeHtml(row.requirementsUnderstand)}`
          : '',
        row.requirementsApply && row.requirementsApply !== '—'
          ? `<b>Vận dụng:</b> ${escapeHtml(row.requirementsApply)}`
          : '',
      ]
        .filter(Boolean)
        .join('<br/>');
      return `<tr>
        <td style="border:1px solid #000;padding:4pt;text-align:center">${idx + 1}</td>
        <td style="border:1px solid #000;padding:4pt;font-weight:bold">${escapeHtml(row.chapter)}</td>
        <td style="border:1px solid #000;padding:4pt">${escapeHtml(row.topic)}</td>
        <td style="border:1px solid #000;padding:4pt">${reqs || '—'}</td>
        <td style="border:1px solid #000;padding:4pt;text-align:center">${escapeHtml(row.questionRefs)}</td>
      </tr>`;
    })
    .join('');

  const part1Html = pkg.part1
    .map(
      (q) => `<p style="margin:6pt 0 2pt"><b>Câu ${q.number}.</b> ${escapeHtml(q.stem)}</p>
      ${renderHtmlQuestionTable(q.tableData)}
      <table style="border:none;width:100%;margin:2pt 0 6pt 12pt">
        <tr>
          <td style="border:none;width:50%;padding:2pt 4pt"><b>A.</b> ${escapeHtml(q.options.A)}</td>
          <td style="border:none;width:50%;padding:2pt 4pt"><b>B.</b> ${escapeHtml(q.options.B)}</td>
        </tr>
        <tr>
          <td style="border:none;width:50%;padding:2pt 4pt"><b>C.</b> ${escapeHtml(q.options.C)}</td>
          <td style="border:none;width:50%;padding:2pt 4pt"><b>D.</b> ${escapeHtml(q.options.D)}</td>
        </tr>
      </table>`
    )
    .join('');

  const part2Html = pkg.part2
    .map(
      (q) => `<p style="margin:6pt 0 2pt"><b>Câu ${q.number}.</b> ${escapeHtml(q.stem)}</p>
      ${renderHtmlQuestionTable(q.tableData)}
      ${q.statements
        .map(
          (st) =>
            `<p style="margin:2pt 0 2pt 18pt"><b>${st.key})</b> ${escapeHtml(st.text)}</p>`
        )
        .join('')}`
    )
    .join('');

  const part3Html = pkg.part3
    .map(
      (q) => `<p style="margin:6pt 0 6pt"><b>Câu ${q.number}.</b> ${escapeHtml(q.stem)}</p>
      ${renderHtmlQuestionTable(q.tableData)}`
    )
    .join('');

  const html = `<div style="font-family:'Times New Roman',serif;font-size:13pt;line-height:1.45;color:#000">
    <p><b>SỞ GD&amp;ĐT ${dept} – TRƯỜNG ${school}</b></p>
    <h2 style="text-align:center">1. MA TRẬN ĐỀ KIỂM TRA ${escapeHtml(examPeriodTitle)} – TOÁN ${config.grade} (${escapeHtml(config.schoolYear)})</h2>
    <table style="border-collapse:collapse;width:100%">
      <thead>
        <tr>
          <th rowspan="2" style="border:1px solid #000;padding:4pt;background:#e1f2ef">Nội dung</th>
          <th colspan="3" style="border:1px solid #000;padding:4pt;background:#e1f2ef">Phần I</th>
          <th colspan="3" style="border:1px solid #000;padding:4pt;background:#e1f2ef">Phần II (ý)</th>
          <th colspan="3" style="border:1px solid #000;padding:4pt;background:#e1f2ef">Phần III</th>
          <th rowspan="2" style="border:1px solid #000;padding:4pt;background:#e1f2ef">Điểm</th>
        </tr>
        <tr>${'<th style="border:1px solid #000;padding:4pt;background:#e1f2ef">Biết</th><th style="border:1px solid #000;padding:4pt;background:#e1f2ef">Hiểu</th><th style="border:1px solid #000;padding:4pt;background:#e1f2ef">VD</th>'.repeat(3)}</tr>
      </thead>
      <tbody>${matrixBody}</tbody>
    </table>

    <h2 style="text-align:center;margin-top:18pt">2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA ${escapeHtml(examPeriodTitle)}</h2>
    <table style="border-collapse:collapse;width:100%">
      <thead>
        <tr>
          <th style="border:1px solid #000;padding:4pt;background:#e1f2ef">TT</th>
          <th style="border:1px solid #000;padding:4pt;background:#e1f2ef">Chương / Chủ đề</th>
          <th style="border:1px solid #000;padding:4pt;background:#e1f2ef">Đơn vị kiến thức</th>
          <th style="border:1px solid #000;padding:4pt;background:#e1f2ef">Yêu cầu cần đạt</th>
          <th style="border:1px solid #000;padding:4pt;background:#e1f2ef">Ký hiệu câu</th>
        </tr>
      </thead>
      <tbody>${specBody}</tbody>
    </table>

    <h2 style="text-align:center;margin-top:18pt">3. ĐỀ KIỂM TRA DÀNH CHO HỌC SINH (MÃ ĐỀ ${escapeHtml(pkg.examCode)})</h2>
    <p><b>PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn (${formatVNNumber(pkg.part1.length * config.part1Weight)} điểm)</b></p>
    ${part1Html}
    <p><b>PHẦN II. Câu trắc nghiệm đúng sai (${formatVNNumber(pkg.part2.length * config.part2Weight)} điểm)</b></p>
    ${part2Html}
    <p><b>PHẦN III. Câu trắc nghiệm trả lời ngắn (${formatVNNumber(pkg.part3.length * config.part3Weight)} điểm)</b></p>
    ${part3Html}

    <h2 style="text-align:center;margin-top:18pt">4. ĐÁP ÁN</h2>
    <p><b>Phần I:</b> ${pkg.part1.map((q) => `${q.number}.${q.correctAnswer}`).join('  |  ')}</p>
    <p><b>Phần II:</b> ${pkg.part2
      .map(
        (q) =>
          `Câu ${q.number}: ${q.statements
            .map((s) => `${s.key}-${s.isTrue ? 'Đ' : 'S'}`)
            .join(', ')}`
      )
      .join('  |  ')}</p>
    <p><b>Phần III:</b> ${pkg.part3.map((q) => `Câu ${q.number}: ${escapeHtml(q.answer)}`).join('  |  ')}</p>

    <h2 style="text-align:center;margin-top:18pt">5. HƯỚNG DẪN CHẤM CHI TIẾT</h2>
    ${pkg.part1
      .map(
        (q) =>
          `<p><b>Phần I – Câu ${q.number} (Chọn ${q.correctAnswer} – ${q.level} – ${formatVNNumber(config.part1Weight)}đ):</b><br/>${escapeHtml(q.solution)}</p>`
      )
      .join('')}
    ${pkg.part2
      .map(
        (q) =>
          `<p><b>Phần II – Câu ${q.number} (${escapeHtml(q.chapter)}):</b><br/>${q.statements
            .map(
              (s) =>
                `&nbsp;&nbsp;<b>Ý ${s.key}) ${s.isTrue ? 'Đúng' : 'Sai'} (${s.level}):</b><br/>&nbsp;&nbsp;&nbsp;&nbsp;${escapeHtml(s.explanation)}`
            )
            .join('<br/>')}</p>`
      )
      .join('')}
    ${pkg.part3
      .map(
        (q) =>
          `<p><b>Phần III – Câu ${q.number} (Đáp án: ${escapeHtml(q.answer)} – ${q.level} – ${formatVNNumber(config.part3Weight)}đ):</b><br/>${escapeHtml(q.solution)}</p>`
      )
      .join('')}
  </div>`;

  const plainText = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h2|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  try {
    if (
      navigator.clipboard &&
      typeof ClipboardItem !== 'undefined' &&
      window.isSecureContext
    ) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        }),
      ]);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const container = document.createElement('div');
    container.innerHTML = html;
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    document.body.appendChild(container);

    const range = document.createRange();
    range.selectNodeContents(container);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    const copied = document.execCommand('copy');
    selection?.removeAllRanges();
    container.remove();
    return copied;
  } catch {
    return false;
  }
}
