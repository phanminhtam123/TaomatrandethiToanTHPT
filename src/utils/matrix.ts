import type { ExamConfig, Grade, MatrixResult, SavedExam, ValidationMessage } from '../types/exam';

const STORAGE_KEY = 'math_exam_matrix_saved_exams_v1';

/**
 * Chia n theo trọng số (phương pháp phần dư lớn nhất - Largest Remainder).
 */
export function splitByWeights(n: number, weights: number[]): number[] {
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0 || n <= 0) {
    return weights.map(() => 0);
  }
  const raw = weights.map((w) => (n * w) / totalWeight);
  const floored = raw.map(Math.floor);
  const remainder = n - floored.reduce((acc, val) => acc + val, 0);

  raw
    .map((val, idx) => ({ frac: val - floored[idx], idx }))
    .sort((a, b) => b.frac - a.frac)
    .slice(0, remainder)
    .forEach(({ idx }) => {
      floored[idx] += 1;
    });

  return floored;
}

export function formatVNNumber(value: number): string {
  return String(Math.round(value * 100) / 100).replace('.', ',');
}

export function formatVNDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatSemesterRoman(semester: '1' | '2'): string {
  return semester === '1' ? 'I' : 'II';
}

export function getEffectiveWeights(config: ExamConfig): {
  w1: number;
  w2: number;
  w3: number;
  w4: number;
  unitWeights: [number, number, number, number];
} {
  const w1 = Math.max(0.01, Number(config.part1Weight) || 0.25);
  const w2 = Math.max(0.04, Number(config.part2Weight) || 1.0);
  const w3 = Math.max(0.01, Number(config.part3Weight) || 0.5);
  const w4 = Math.max(0.01, Number(config.part4Weight) || 1.0);
  return {
    w1,
    w2,
    w3,
    w4,
    unitWeights: [w1, w2 / 4, w3, w4],
  };
}

/**
 * Chia đều điểm cho mỗi câu trong từng dạng dựa trên số câu đã chọn (n1, n2, n3, n4) sao cho tổng điểm toàn đề = 10,0 điểm.
 * - 'scale-to-10': Giữ tỉ lệ điểm giữa các dạng có số câu > 0 (hoặc theo quỹ điểm chuẩn), nhân hệ số để tổng = 10đ rồi chia đều cho số câu trong từng dạng.
 * - 'equal-part-pools': Chia đều 10 điểm cho các dạng đang có câu hỏi (10 / số dạng), sau đó trong mỗi dạng chia đều cho số câu của dạng đó.
 * - 'equal-all-questions': Chia đều 10 điểm cho tổng số câu toàn đề (mọi câu đều có điểm bằng nhau = 10 / tổng số câu).
 * - 'custom-pools': Chia đều quỹ điểm [P1, P2, P3, P4] do người dùng nhập cho số câu [n1, n2, n3, n4] của từng dạng (w_i = P_i / n_i).
 */
export function dividePointsByQuestionCounts(
  config: ExamConfig,
  mode:
    | 'scale-to-10'
    | 'equal-part-pools'
    | 'equal-all-questions'
    | 'custom-pools' = 'scale-to-10',
  customPools?: [number, number, number, number],
  targetTotalPoints = 10
): {
  part1Weight: number;
  part2Weight: number;
  part3Weight: number;
  part4Weight: number;
  partPools: [number, number, number, number];
} {
  const counts: [number, number, number, number] = [
    Math.max(0, Math.round(config.part1Count || 0)),
    Math.max(0, Math.round(config.part2Count || 0)),
    Math.max(0, Math.round(config.part3Count || 0)),
    Math.max(0, Math.round(config.part4Count || 0)),
  ];
  const { w1, w2, w3, w4 } = getEffectiveWeights(config);
  const currentWeights: [number, number, number, number] = [w1, w2, w3, w4];
  const activeIndices = [0, 1, 2, 3].filter((i) => counts[i] > 0);
  const totalQuestions = counts[0] + counts[1] + counts[2] + counts[3];

  if (activeIndices.length === 0 || totalQuestions === 0) {
    return {
      part1Weight: w1,
      part2Weight: w2,
      part3Weight: w3,
      part4Weight: w4,
      partPools: [0, 0, 0, 0],
    };
  }

  let pools: [number, number, number, number] = [0, 0, 0, 0];

  if (mode === 'custom-pools' && customPools) {
    pools = [
      counts[0] > 0 ? Math.max(0, customPools[0]) : 0,
      counts[1] > 0 ? Math.max(0, customPools[1]) : 0,
      counts[2] > 0 ? Math.max(0, customPools[2]) : 0,
      counts[3] > 0 ? Math.max(0, customPools[3]) : 0,
    ];
  } else if (mode === 'equal-all-questions') {
    const perQuestion = targetTotalPoints / totalQuestions;
    pools = [
      counts[0] * perQuestion,
      counts[1] * perQuestion,
      counts[2] * perQuestion,
      counts[3] * perQuestion,
    ];
  } else if (mode === 'equal-part-pools') {
    const poolPerActivePart = targetTotalPoints / activeIndices.length;
    pools = [
      counts[0] > 0 ? poolPerActivePart : 0,
      counts[1] > 0 ? poolPerActivePart : 0,
      counts[2] > 0 ? poolPerActivePart : 0,
      counts[3] > 0 ? poolPerActivePart : 0,
    ];
  } else {
    // 'scale-to-10': Dựa trên điểm hiện tại của các dạng có câu hỏi, quy chuẩn về tròn 10 điểm
    // và làm tròn quỹ điểm từng dạng đến bội 0,25 hoặc 0,5 đẹp mắt trước khi chia đều cho số câu trong dạng
    const rawPools = counts.map((c, idx) => c * currentWeights[idx]);
    const rawSum = rawPools.reduce((a, b) => a + b, 0);

    if (rawSum > 0) {
      // Làm tròn quỹ điểm từng dạng theo đơn vị 0.5 điểm (20 phần 0.5đ = 10đ) để quỹ điểm mỗi dạng tròn đẹp
      const halfPointUnits = splitByWeights(20, rawPools);
      pools = halfPointUnits.map((u, idx) =>
        counts[idx] > 0 ? Math.max(0.5, u * 0.5) : 0
      ) as [number, number, number, number];
      // Đảm bảo tổng pools bằng đúng targetTotalPoints
      const poolSum = pools.reduce((a, b) => a + b, 0);
      const diff = targetTotalPoints - poolSum;
      if (Math.abs(diff) > 1e-6) {
        const largestActiveIdx = activeIndices.reduce((best, idx) =>
          pools[idx] > pools[best] ? idx : best
        , activeIndices[0]);
        pools[largestActiveIdx] = Number(
          Math.max(0.25, pools[largestActiveIdx] + diff).toFixed(4)
        );
      }
    } else {
      const poolPerActivePart = targetTotalPoints / activeIndices.length;
      pools = [
        counts[0] > 0 ? poolPerActivePart : 0,
        counts[1] > 0 ? poolPerActivePart : 0,
        counts[2] > 0 ? poolPerActivePart : 0,
        counts[3] > 0 ? poolPerActivePart : 0,
      ];
    }
  }

  const nextWeights = counts.map((count, idx) => {
    if (count <= 0) return currentWeights[idx];
    return Number((pools[idx] / count).toFixed(6));
  }) as [number, number, number, number];

  return {
    part1Weight: nextWeights[0],
    part2Weight: nextWeights[1],
    part3Weight: nextWeights[2],
    part4Weight: nextWeights[3],
    partPools: pools.map((p) => Number(p.toFixed(2))) as [
      number,
      number,
      number,
      number,
    ],
  };
}

/**
 * Tự động phân bổ số câu hỏi (n1, n2, n3, n4) dựa trên các loại câu hỏi được chọn (TN, TF, TLN, Tự luận)
 * và thang điểm hiện tại của mỗi loại sao cho tổng điểm bằng đúng 10,0 điểm.
 */
export function autoAllocateCountsByTypes(
  config: ExamConfig,
  enabledTypes: { tn: boolean; tf: boolean; tln: boolean; tl: boolean },
  targetTotalPoints = 10
): {
  part1Count: number;
  part2Count: number;
  part3Count: number;
  part4Count: number;
} {
  const { w1, w2, w3, w4 } = getEffectiveWeights(config);
  const activeCount =
    (enabledTypes.tn ? 1 : 0) +
    (enabledTypes.tf ? 1 : 0) +
    (enabledTypes.tln ? 1 : 0) +
    (enabledTypes.tl ? 1 : 0);

  if (activeCount === 0) {
    return {
      part1Count: config.part1Count,
      part2Count: config.part2Count,
      part3Count: config.part3Count,
      part4Count: config.part4Count ?? 0,
    };
  }

  // Các trường hợp tổ hợp phổ biến theo chuẩn Bộ GD&ĐT khi thang điểm mặc định (0.25, 1.0, 0.5, 1.0)
  const isStandardWeights =
    Math.abs(w1 - 0.25) < 1e-6 &&
    Math.abs(w2 - 1.0) < 1e-6 &&
    Math.abs(w3 - 0.5) < 1e-6 &&
    Math.abs(w4 - 1.0) < 1e-6 &&
    Math.abs(targetTotalPoints - 10) < 1e-6;

  if (isStandardWeights) {
    if (enabledTypes.tn && enabledTypes.tf && enabledTypes.tln && !enabledTypes.tl) {
      // Chuẩn GDPT 2018: 12 TN (3đ) + 4 TF (4đ) + 6 TLN (3đ) = 10đ
      return { part1Count: 12, part2Count: 4, part3Count: 6, part4Count: 0 };
    }
    if (enabledTypes.tn && enabledTypes.tf && enabledTypes.tln && enabledTypes.tl) {
      // Kết hợp đủ 4 loại: 12 TN (3đ) + 2 TF (2đ) + 4 TLN (2đ) + 3 TL (3đ) = 10đ
      return { part1Count: 12, part2Count: 2, part3Count: 4, part4Count: 3 };
    }
    if (enabledTypes.tn && enabledTypes.tf && !enabledTypes.tln && enabledTypes.tl) {
      // 16 TN (4đ) + 3 TF (3đ) + 3 TL (3đ) = 10đ
      return { part1Count: 16, part2Count: 3, part3Count: 0, part4Count: 3 };
    }
    if (enabledTypes.tn && !enabledTypes.tf && !enabledTypes.tln && enabledTypes.tl) {
      // 28 TN (7đ) + 3 TL (3đ) = 10đ
      return { part1Count: 28, part2Count: 0, part3Count: 0, part4Count: 3 };
    }
    if (enabledTypes.tn && enabledTypes.tf && !enabledTypes.tln && !enabledTypes.tl) {
      // 24 TN (6đ) + 4 TF (4đ) = 10đ
      return { part1Count: 24, part2Count: 4, part3Count: 0, part4Count: 0 };
    }
    if (enabledTypes.tn && !enabledTypes.tf && enabledTypes.tln && !enabledTypes.tl) {
      // 24 TN (6đ) + 8 TLN (4đ) = 10đ
      return { part1Count: 24, part2Count: 0, part3Count: 8, part4Count: 0 };
    }
  }

  // Giải thuật tổng quát cho mọi thang điểm tùy chỉnh (w1, w2, w3, w4)
  // Tỉ lệ điểm mong muốn cho các loại được bật: TN (35%), TF (30%), TLN (20%), TL (30%)
  const prefShares = [
    enabledTypes.tn ? 3.5 : 0,
    enabledTypes.tf ? 3.0 : 0,
    enabledTypes.tln ? 2.0 : 0,
    enabledTypes.tl ? 3.0 : 0,
  ];
  const shareSum = prefShares.reduce((a, b) => a + b, 0);
  const weights = [w1, w2, w3, w4];
  const enabledFlags = [
    enabledTypes.tn,
    enabledTypes.tf,
    enabledTypes.tln,
    enabledTypes.tl,
  ];

  // Tìm nghiệm nguyên không âm (n1, n2, n3, n4) gần tỉ lệ mong muốn nhất sao cho tổng điểm = 10
  const idealPoints = prefShares.map((s) => (targetTotalPoints * s) / shareSum);
  const counts = idealPoints.map((pts, idx) =>
    enabledFlags[idx] ? Math.max(1, Math.round(pts / weights[idx])) : 0
  );

  // Điều chỉnh phần chênh lệch điểm vào loại câu có bước điểm nhỏ nhất được bật
  let currentPoints = counts.reduce((sum, c, idx) => sum + c * weights[idx], 0);
  const enabledIndices = [0, 1, 2, 3]
    .filter((i) => enabledFlags[i])
    .sort((a, b) => weights[a] - weights[b]);

  for (let step = 0; step < 200; step += 1) {
    const diff = targetTotalPoints - currentPoints;
    if (Math.abs(diff) < 1e-6) break;

    let changed = false;
    for (const idx of enabledIndices) {
      const w = weights[idx];
      if (diff >= w - 1e-6) {
        counts[idx] += 1;
        currentPoints += w;
        changed = true;
        break;
      }
      if (diff <= -w + 1e-6 && counts[idx] > 1) {
        counts[idx] -= 1;
        currentPoints -= w;
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }

  return {
    part1Count: counts[0],
    part2Count: counts[1],
    part3Count: counts[2],
    part4Count: counts[3],
  };
}

/**
 * Tạo tên đề theo đúng cấu trúc: Đề-Ngày tạo-Lớp
 */
export function buildExamName(
  grade: Grade,
  date: Date = new Date(),
  existingNames: string[] = []
): string {
  const dateStr = formatVNDate(date);
  const baseName = `Đề-${dateStr}-Lớp ${grade}`;
  const existingSet = new Set(existingNames.map((n) => n.trim().toLowerCase()));

  if (!existingSet.has(baseName.toLowerCase())) {
    return baseName;
  }

  let index = 2;
  while (existingSet.has(`${baseName} (${index})`.toLowerCase())) {
    index += 1;
  }
  return `${baseName} (${index})`;
}

export function calculateMatrix(config: ExamConfig): MatrixResult {
  const selectedChapters = config.chapters.filter((ch) => ch.selected);
  const chapterWeights = selectedChapters.map((ch) => Math.max(1, ch.weight || 1));

  const n1 = Math.max(0, Math.round(config.part1Count || 0));
  const n2 = Math.max(0, Math.round(config.part2Count || 0));
  const n3 = Math.max(0, Math.round(config.part3Count || 0));
  const n4 = Math.max(0, Math.round(config.part4Count || 0));

  const { unitWeights } = getEffectiveWeights(config);
  const partTotals: [number, number, number, number] = [n1, n2 * 4, n3, n4];
  const levelRatios: [number, number, number] = [
    Math.max(0, Number(config.ratioKnow) || 0),
    Math.max(0, Number(config.ratioUnderstand) || 0),
    Math.max(0, Number(config.ratioApply) || 0),
  ];

  const ratioSum = levelRatios[0] + levelRatios[1] + levelRatios[2];
  const totalPoints =
    partTotals[0] * unitWeights[0] +
    partTotals[1] * unitWeights[1] +
    partTotals[2] * unitWeights[2] +
    partTotals[3] * unitWeights[3];

  const messages: ValidationMessage[] = [];
  let isValid = true;

  if (selectedChapters.length === 0) {
    messages.push({
      type: 'bad',
      text: 'Chưa chọn nội dung nào. Hãy tích ít nhất một mục bên trái.',
    });
    isValid = false;
  }

  if (Math.abs(ratioSum - 100) > 1e-9) {
    messages.push({
      type: 'bad',
      text: `Tỉ lệ mức độ cộng lại bằng ${formatVNNumber(ratioSum)}%. Cần bằng 100%.`,
    });
    isValid = false;
  }

  if (Math.abs(totalPoints - 10) > 1e-3) {
    messages.push({
      type: 'bad',
      text: `Tổng điểm đang là ${formatVNNumber(totalPoints)}. Cần bằng 10, hãy bấm nút “Chia điểm” hoặc “Phân bổ tự động”.`,
    });
    isValid = false;
  }

  if (isValid) {
    messages.push({
      type: 'ok',
      text: 'Cấu trúc hợp lệ: tổng 10 điểm, tỉ lệ mức độ đủ 100%.',
    });
  }

  // Phân bổ mức độ (Biết, Hiểu, Vận dụng) cho từng phần (0..3)
  const levelByPart: [number[], number[], number[], number[]] = [
    splitByWeights(partTotals[0], levelRatios),
    splitByWeights(partTotals[1], levelRatios),
    splitByWeights(partTotals[2], levelRatios),
    splitByWeights(partTotals[3], levelRatios),
  ];

  // Phân bổ số câu/ý cho từng chương theo trọng số
  const safeChapterWeights = chapterWeights.length ? chapterWeights : [1];
  const perChapterByPart: [number[], number[], number[], number[]] = [
    splitByWeights(partTotals[0], safeChapterWeights),
    splitByWeights(partTotals[1], safeChapterWeights),
    splitByWeights(partTotals[2], safeChapterWeights),
    splitByWeights(partTotals[3], safeChapterWeights),
  ];

  // Phân mức độ lần lượt theo hàng cho từng chương
  const cells: number[][][] = selectedChapters.map(() => [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]);

  ([0, 1, 2, 3] as const).forEach((partIdx) => {
    const remainingLevels = [...levelByPart[partIdx]];
    selectedChapters.forEach((_, chIdx) => {
      let need = perChapterByPart[partIdx][chIdx] || 0;
      const weightsForLevels = remainingLevels.some((x) => x > 0)
        ? remainingLevels
        : [1, 1, 1];
      const preferred = splitByWeights(need, weightsForLevels);

      for (let lvl = 0; lvl < 3; lvl += 1) {
        const take = Math.min(preferred[lvl], remainingLevels[lvl]);
        cells[chIdx][partIdx][lvl] = take;
        remainingLevels[lvl] -= take;
        need -= take;
      }

      for (let lvl = 0; need > 0 && lvl < 3; lvl += 1) {
        const take = Math.min(need, remainingLevels[lvl]);
        cells[chIdx][partIdx][lvl] += take;
        remainingLevels[lvl] -= take;
        need -= take;
      }
    });
  });

  const chapterPoints = selectedChapters.map((_, chIdx) =>
    cells[chIdx].reduce((sum, partRow, partIdx) => {
      const partCount = partRow.reduce((a, b) => a + b, 0);
      return sum + partCount * unitWeights[partIdx];
    }, 0)
  );

  const pointsByLevel: [number, number, number] = [0, 1, 2].map((lvl) =>
    ([0, 1, 2, 3] as const).reduce<number>(
      (sum, partIdx) => sum + levelByPart[partIdx][lvl] * unitWeights[partIdx],
      0
    )
  ) as [number, number, number];

  return {
    selectedChapters,
    cells,
    partTotals,
    partUnitWeights: unitWeights,
    levelByPart,
    chapterPoints,
    pointsByLevel,
    totalPoints,
    totalQuestions: n1 + n2 + n3 + n4,
    levelRatios,
    messages,
    isValid,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildWordMatrixHtml(config: ExamConfig, matrix: MatrixResult): string {
  const school = escapeHtml(config.school.trim() || 'THPT ……………');
  const dept = escapeHtml(config.department.trim() || '……………');
  const year = escapeHtml(config.schoolYear.trim() || '2026 – 2027');
  const semesterRoman = formatSemesterRoman(config.semester);
  const examTypeUpper = escapeHtml(config.examType.toUpperCase());
  const hasPart4 = (config.part4Count || 0) > 0;
  const activePartIndices = hasPart4 ? ([0, 1, 2, 3] as const) : ([0, 1, 2] as const);

  const bodyRows = matrix.selectedChapters
    .map((ch, idx) => {
      const cellsHtml = activePartIndices
        .map((pIdx) =>
          matrix.cells[idx][pIdx].map((val) => `<td>${val ? val : ''}</td>`).join('')
        )
        .join('');
      return `<tr><td style="text-align:left">${escapeHtml(ch.name)}</td>${cellsHtml}<td>${formatVNNumber(matrix.chapterPoints[idx])}</td></tr>`;
    })
    .join('');

  const totalRowCells = activePartIndices
    .map((p) => matrix.levelByPart[p].map((x) => `<td>${x}</td>`).join(''))
    .join('');

  const ratioRowCells = activePartIndices
    .map((p) =>
      matrix.levelByPart[p]
        .map((x) => {
          const pct = matrix.totalPoints
            ? formatVNNumber(x * matrix.partUnitWeights[p] * 10)
            : '';
          return `<td>${pct}</td>`;
        })
        .join('')
    )
    .join('');

  const part4Header = hasPart4 ? '<th colspan="3">Phần IV (TL)</th>' : '';
  const levelSubHeaders = '<th>Biết</th><th>Hiểu</th><th>VD</th>'.repeat(
    activePartIndices.length
  );

  return `<html><head><meta charset="utf-8"><style>
body{font-family:"Times New Roman",serif;font-size:13pt;color:#000}
table{border-collapse:collapse;width:100%}
td,th{border:1px solid #000;padding:4pt 5pt;text-align:center}
th{background:#f1f5f9}
tfoot td{font-weight:bold}
</style></head><body>
<p>SỞ GD&amp;ĐT ${dept} – TRƯỜNG ${school}</p>
<h3 style="text-align:center">MA TRẬN ĐỀ ${examTypeUpper} ${semesterRoman} – ${escapeHtml(config.subject.toUpperCase())} ${config.grade} (${year})</h3>
<p>Thời gian: ${config.duration} phút</p>
<table>
<thead>
<tr>
  <th rowspan="2">Nội dung</th>
  <th colspan="3">Phần I (TN)</th>
  <th colspan="3">Phần II (TF - ý)</th>
  <th colspan="3">Phần III (TLN)</th>
  ${part4Header}
  <th rowspan="2">Điểm</th>
</tr>
<tr>
  ${levelSubHeaders}
</tr>
</thead>
<tbody>${bodyRows}</tbody>
<tfoot>
<tr><td style="text-align:left">Tổng</td>${totalRowCells}<td>${formatVNNumber(matrix.totalPoints)}</td></tr>
<tr><td style="text-align:left">Tỉ lệ (%)</td>${ratioRowCells}<td></td></tr>
</tfoot>
</table>
</body></html>`;
}

export function downloadWordDocument(
  config: ExamConfig,
  matrix: MatrixResult,
  customFileName?: string
): void {
  const html = buildWordMatrixHtml(config, matrix);
  const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const semesterRoman = formatSemesterRoman(config.semester);

  const safeName = customFileName
    ? customFileName.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_')
    : `Ma_tran_Toan${config.grade}_HK${semesterRoman}`;

  anchor.href = url;
  anchor.download = `${safeName}.doc`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function generateExamPrompt(config: ExamConfig, matrix: MatrixResult): string {
  if (!matrix.selectedChapters.length) return '';

  const school = config.school.trim() || 'THPT ……………';
  const year = config.schoolYear.trim() || '2026 – 2027';
  const semesterRoman = formatSemesterRoman(config.semester);
  const { w1, w2, w3, w4 } = getEffectiveWeights(config);
  const hasPart4 = (config.part4Count || 0) > 0;

  const chaptersSummary = matrix.selectedChapters.map((c) => c.name).join('; ');
  const distributionLines = matrix.selectedChapters
    .map((c, idx) => {
      const p4Str = hasPart4 ? `; P.IV (Tự luận) ${matrix.cells[idx][3].join('/')}` : '';
      return `- ${c.name}: P.I ${matrix.cells[idx][0].join('/')}; P.II ${matrix.cells[idx][1].join('/')} ý; P.III ${matrix.cells[idx][2].join('/')}${p4Str} (Biết/Hiểu/VD)`;
    })
    .join('\n');

  const part4Desc = hasPart4
    ? `; Phần IV ${matrix.partTotals[3]} câu tự luận (${formatVNNumber(w4)}đ/câu)`
    : '';

  return [
    'Hãy xây dựng bản đặc tả, đề kiểm tra, đáp án và hướng dẫn chấm theo Chương trình GDPT 2018.',
    `Môn ${config.subject} ${config.grade}, ${config.examType} học kì ${semesterRoman}, ${config.duration} phút. Trường ${school}, năm học ${year}.`,
    `Nội dung: ${chaptersSummary}.`,
    `Cấu trúc: Phần I ${matrix.partTotals[0]} câu nhiều lựa chọn (${formatVNNumber(w1)}đ/câu); Phần II ${matrix.partTotals[1] / 4} câu đúng – sai (${formatVNNumber(w2)}đ/câu); Phần III ${matrix.partTotals[2]} câu trả lời ngắn (${formatVNNumber(w3)}đ/câu)${part4Desc}; tổng ${formatVNNumber(matrix.totalPoints)} điểm.`,
    `Tỉ lệ Biết/Hiểu/Vận dụng: ${matrix.levelRatios.join('/')}%.`,
    'Phân bổ câu theo ma trận:',
    distributionLines,
  ].join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

function normalizeLoadedConfig(cfg: Partial<ExamConfig>): ExamConfig {
  return {
    school: cfg.school ?? '',
    department: cfg.department ?? '',
    schoolYear: cfg.schoolYear ?? '2026 – 2027',
    grade: cfg.grade ?? '12',
    semester: cfg.semester ?? '1',
    examType: cfg.examType ?? 'Cuối học kì',
    duration: cfg.duration ?? 90,
    subject: cfg.subject ?? 'Toán',
    chapters: Array.isArray(cfg.chapters) ? cfg.chapters : [],
    part1Count: cfg.part1Count ?? 12,
    part2Count: cfg.part2Count ?? 4,
    part3Count: cfg.part3Count ?? 6,
    part4Count: cfg.part4Count ?? 0,
    part1Weight: cfg.part1Weight ?? 0.25,
    part2Weight: cfg.part2Weight ?? 1.0,
    part3Weight: cfg.part3Weight ?? 0.5,
    part4Weight: cfg.part4Weight ?? 1.0,
    ratioKnow: cfg.ratioKnow ?? 30,
    ratioUnderstand: cfg.ratioUnderstand ?? 40,
    ratioApply: cfg.ratioApply ?? 30,
  };
}

export function loadSavedExams(): SavedExam[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedExam =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.name === 'string' &&
              item.config
          )
      )
      .map((item) => ({
        ...item,
        config: normalizeLoadedConfig(item.config),
      }));
  } catch {
    return [];
  }
}

export function persistSavedExams(exams: SavedExam[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function cloneExamConfig(config: ExamConfig): ExamConfig {
  return {
    ...normalizeLoadedConfig(config),
    chapters: config.chapters.map((ch) => ({ ...ch })),
  };
}
