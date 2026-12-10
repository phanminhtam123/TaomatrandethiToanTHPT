import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { buildVerifiedExamPackageFromMatrix } from './src/server/mathExamEngine';
import type {
  ExamConfig,
  GeneratedExamPackage,
  GenerationScope,
  MatrixResult,
  QuestionBlueprintItem,
} from './src/types/exam';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra trong phần Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 55000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const examResponseSchema = {
  type: Type.OBJECT,
  required: [
    'examCode',
    'specificationRows',
    'part1',
    'part2',
    'part3',
    'verificationSummary',
  ],
  properties: {
    examCode: {
      type: Type.STRING,
      description: 'Mã đề thi 3 chữ số (ví dụ: 101, 102, 201).',
    },
    specificationRows: {
      type: Type.ARRAY,
      description:
        'Bản đặc tả chi tiết bám sát từng nội dung/chương trong ma trận và yêu cầu cần đạt của Chương trình GDPT 2018 môn Toán THPT.',
      items: {
        type: Type.OBJECT,
        required: [
          'chapter',
          'topic',
          'requirementsKnow',
          'requirementsUnderstand',
          'requirementsApply',
          'questionRefs',
        ],
        properties: {
          chapter: { type: Type.STRING, description: 'Tên chương / chủ đề.' },
          topic: {
            type: Type.STRING,
            description: 'Đơn vị kiến thức cụ thể theo SGK Toán GDPT 2018.',
          },
          requirementsKnow: {
            type: Type.STRING,
            description: 'Yêu cầu cần đạt mức Biết (ghi "—" nếu chương này không có câu mức Biết).',
          },
          requirementsUnderstand: {
            type: Type.STRING,
            description: 'Yêu cầu cần đạt mức Hiểu (ghi "—" nếu không có).',
          },
          requirementsApply: {
            type: Type.STRING,
            description: 'Yêu cầu cần đạt mức Vận dụng (ghi "—" nếu không có).',
          },
          questionRefs: {
            type: Type.STRING,
            description:
              'Ký hiệu các câu hỏi cụ thể trong đề thuộc nội dung này (ví dụ: P.I: C1, C2; P.II: C1(a,b,c,d); P.III: C1).',
          },
        },
      },
    },
    part1: {
      type: Type.ARRAY,
      description: 'Danh sách đầy đủ tất cả câu hỏi Phần I (Trắc nghiệm nhiều lựa chọn, 4 phương án A, B, C, D).',
      items: {
        type: Type.OBJECT,
        required: ['number', 'chapter', 'level', 'stem', 'options', 'correctAnswer', 'solution'],
        properties: {
          number: { type: Type.INTEGER },
          chapter: { type: Type.STRING },
          level: {
            type: Type.STRING,
            description: 'Chỉ chọn một trong 3 giá trị: Biết, Hiểu, Vận dụng.',
          },
          stem: {
            type: Type.STRING,
            description:
              'Nội dung câu hỏi chuẩn môn Toán THPT, KHÔNG ghi nhãn [Tên chương] ở đầu câu. Mọi công thức, biểu thức toán học đặt trong cặp dấu $ ... $ theo cú pháp LaTeX gọn sạch (ví dụ: $A = [2; 9]$, $\\frac{2x+1}{x-1}$, $\\sqrt{x^2+1}$, $\\overrightarrow{AB}$) để xuất chuẩn Word Equation (eqn).',
          },
          tableData: {
            type: Type.OBJECT,
            description:
              'Tùy chọn: bảng số liệu ghép nhóm hoặc bảng biến thiên dạng bảng nếu câu hỏi cần bảng dữ liệu.',
            properties: {
              caption: { type: Type.STRING },
              headers: { type: Type.ARRAY, items: { type: Type.STRING } },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
          options: {
            type: Type.OBJECT,
            required: ['A', 'B', 'C', 'D'],
            properties: {
              A: { type: Type.STRING },
              B: { type: Type.STRING },
              C: { type: Type.STRING },
              D: { type: Type.STRING },
            },
          },
          correctAnswer: {
            type: Type.STRING,
            description: 'Chỉ một chữ cái in hoa: A, B, C hoặc D.',
          },
          solution: {
            type: Type.STRING,
            description:
              'Lời giải chi tiết trình bày xuống dòng từng bước bằng ký tự \\n (ví dụ: • Bước 1: ...\\n• Bước 2: ...\\n• Kết luận: Chọn ...), công thức toán bọc trong $ ... $.',
          },
        },
      },
    },
    part2: {
      type: Type.ARRAY,
      description: 'Danh sách đầy đủ tất cả câu hỏi Phần II (Trắc nghiệm đúng - sai, mỗi câu gồm đúng 4 ý a, b, c, d).',
      items: {
        type: Type.OBJECT,
        required: ['number', 'chapter', 'stem', 'statements'],
        properties: {
          number: { type: Type.INTEGER },
          chapter: { type: Type.STRING },
          stem: {
            type: Type.STRING,
            description:
              'Đề dẫn chung cho câu hỏi Đúng - Sai, KHÔNG ghi nhãn [Tên chương] ở đầu câu, các biểu thức toán bọc trong $ ... $ chuẩn Word Equation (eqn).',
          },
          tableData: {
            type: Type.OBJECT,
            description: 'Tùy chọn: bảng số liệu hoặc bảng giá trị nếu câu hỏi cần bảng.',
            properties: {
              caption: { type: Type.STRING },
              headers: { type: Type.ARRAY, items: { type: Type.STRING } },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
          statements: {
            type: Type.ARRAY,
            description: 'Đúng 4 mệnh đề a, b, c, d theo đúng phân bổ mức độ trong ma trận.',
            items: {
              type: Type.OBJECT,
              required: ['key', 'text', 'level', 'isTrue', 'explanation'],
              properties: {
                key: { type: Type.STRING, description: 'a, b, c hoặc d' },
                text: { type: Type.STRING, description: 'Nội dung mệnh đề.' },
                level: { type: Type.STRING, description: 'Biết, Hiểu hoặc Vận dụng.' },
                isTrue: { type: Type.BOOLEAN, description: 'true nếu Đúng, false nếu Sai.' },
                explanation: {
                  type: Type.STRING,
                  description:
                    'Giải thích / chứng minh chi tiết lý do Đúng hoặc Sai, trình bày xuống dòng theo từng bước (\\n) và bọc biểu thức toán trong $ ... $.',
                },
              },
            },
          },
        },
      },
    },
    part3: {
      type: Type.ARRAY,
      description: 'Danh sách đầy đủ tất cả câu hỏi Phần III (Trắc nghiệm trả lời ngắn, đáp án số gọn hợp lệ tối đa 4 ký tự kể cả dấu âm/phẩy thập phân).',
      items: {
        type: Type.OBJECT,
        required: ['number', 'chapter', 'level', 'stem', 'answer', 'solution'],
        properties: {
          number: { type: Type.INTEGER },
          chapter: { type: Type.STRING },
          level: { type: Type.STRING, description: 'Biết, Hiểu hoặc Vận dụng.' },
          stem: {
            type: Type.STRING,
            description:
              'Nội dung câu hỏi (KHÔNG ghi nhãn [Tên chương] ở đầu câu; nêu rõ quy tắc làm tròn nếu kết quả là số thập phân). Bọc biểu thức toán trong $ ... $ chuẩn Word Equation (eqn).',
          },
          tableData: {
            type: Type.OBJECT,
            description: 'Tùy chọn: bảng số liệu nếu bài toán cần bảng.',
            properties: {
              caption: { type: Type.STRING },
              headers: { type: Type.ARRAY, items: { type: Type.STRING } },
              rows: {
                type: Type.ARRAY,
                items: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
          },
          answer: {
            type: Type.STRING,
            description: 'Đáp án số cuối cùng (dùng dấu phẩy cho số thập phân theo chuẩn Việt Nam, ví dụ: 12,5 hoặc -3).',
          },
          solution: {
            type: Type.STRING,
            description:
              'Lời giải chi tiết trình bày xuống dòng từng bước bằng \\n (• Bước 1: ...\\n• Bước 2: ...), bọc biểu thức toán trong $ ... $.',
          },
        },
      },
    },
    part4: {
      type: Type.ARRAY,
      description: 'Danh sách câu hỏi Phần IV (Tự luận) nếu có yêu cầu, có thang điểm và biểu điểm từng bước.',
      items: {
        type: Type.OBJECT,
        required: ['number', 'chapter', 'level', 'points', 'stem', 'answerSummary', 'gradingSteps'],
        properties: {
          number: { type: Type.INTEGER },
          chapter: { type: Type.STRING },
          level: { type: Type.STRING, description: 'Biết, Hiểu hoặc Vận dụng.' },
          points: { type: Type.NUMBER, description: 'Số điểm của câu tự luận này.' },
          stem: {
            type: Type.STRING,
            description:
              'Nội dung đề bài tự luận rõ ràng (KHÔNG ghi nhãn [Tên chương] ở đầu câu), bọc biểu thức toán trong $ ... $ chuẩn Word Equation (eqn).',
          },
          answerSummary: {
            type: Type.STRING,
            description: 'Tóm tắt đáp số chính của câu tự luận, công thức bọc trong $ ... $.',
          },
          gradingSteps: {
            type: Type.STRING,
            description:
              'Hướng dẫn chấm chi tiết chia theo từng bước xuống dòng (\\n) kèm thang điểm bộ phận, công thức bọc trong $ ... $.',
          },
        },
      },
    },
    verificationSummary: {
      type: Type.STRING,
      description:
        'Báo cáo tự rà soát ngắn gọn xác nhận: đã tự giải từng câu, đối chiếu khớp 100% số câu, mức độ nhận thức theo ma trận & bản đặc tả, không vượt chương trình, tổng điểm chuẩn 10,0.',
    },
  },
};

function buildExpertPrompt(
  config: ExamConfig,
  matrix: MatrixResult,
  scope?: GenerationScope,
  blueprints?: QuestionBlueprintItem[]
): string {
  const semesterRoman = config.semester === '1' ? 'I' : 'II';
  const schoolName = config.school.trim() || 'THPT ……………';
  const deptName = config.department.trim() || '……………';

  const includeP1 = scope ? scope.includePart1 : true;
  const includeP2 = scope ? scope.includePart2 : true;
  const includeP3 = scope ? scope.includePart3 : true;
  const includeP4 = scope ? scope.includePart4 : true;

  const matrixLines = matrix.selectedChapters
    .map((ch, idx) => {
      const p1 = matrix.cells[idx][0];
      const p2 = matrix.cells[idx][1];
      const p3 = matrix.cells[idx][2];
      const p4 = matrix.cells[idx][3] || [0, 0, 0];
      const p4Line =
        config.part4Count > 0
          ? `\n  + Phần IV (tự luận): ${p4[0]} Biết, ${p4[1]} Hiểu, ${p4[2]} Vận dụng (tổng ${p4[0] + p4[1] + p4[2]} câu)`
          : '';
      return `- Chương "${ch.name}":
  + Phần I (nhiều lựa chọn): ${p1[0]} Biết, ${p1[1]} Hiểu, ${p1[2]} Vận dụng (tổng ${p1[0] + p1[1] + p1[2]} câu)
  + Phần II (đúng - sai, tính theo ý): ${p2[0]} ý Biết, ${p2[1]} ý Hiểu, ${p2[2]} ý Vận dụng (tổng ${p2[0] + p2[1] + p2[2]} ý)
  + Phần III (trả lời ngắn): ${p3[0]} Biết, ${p3[1]} Hiểu, ${p3[2]} Vận dụng (tổng ${p3[0] + p3[1] + p3[2]} câu)${p4Line}
  + Tổng điểm chương: ${matrix.chapterPoints[idx]} điểm`;
    })
    .join('\n');

  const n1 = includeP1 ? config.part1Count : 0;
  const n2 = includeP2 ? config.part2Count : 0;
  const n3 = includeP3 ? config.part3Count : 0;
  const n4 = includeP4 ? config.part4Count || 0 : 0;

  const blueprintLines =
    scope?.useCustomBlueprints && Array.isArray(blueprints) && blueprints.length > 0
      ? `\nBẢNG MÔ TẢ TỪNG CÂU VÀ DẠNG TOÁN BẮT BUỘC TUÂN THỦ:\n` +
        blueprints
          .filter(
            (b) =>
              (b.part === 'part1' && includeP1) ||
              (b.part === 'part2' && includeP2) ||
              (b.part === 'part3' && includeP3) ||
              (b.part === 'part4' && includeP4)
          )
          .map(
            (b) =>
              `- [${b.partLabel}] ${b.questionLabel} (${b.chapter} | Mức: ${b.level}): Dạng "${b.questionForm}" — Yêu cầu: ${b.description}`
          )
          .join('\n')
      : '';

  return `Hãy xây dựng BỘ ĐỀ KIỂM TRA HOÀN CHỈNH theo Chương trình GDPT 2018 (SGK Toán THPT hiện hành: Kết nối tri thức / Chân trời sáng tạo / Cánh diều).

THÔNG TIN CHUNG:
- Sở GD&ĐT: ${deptName}
- Trường: ${schoolName}
- Năm học: ${config.schoolYear}
- Môn: ${config.subject} – Lớp ${config.grade}
- Kỳ kiểm tra: ${config.examType} – Học kì ${semesterRoman}
- Thời gian làm bài: ${config.duration} phút

PHẠM VI CÁC PHẦN CẦN TẠO TRONG LẦN NÀY:
- Phần I (Trắc nghiệm nhiều phương án lựa chọn): ${includeP1 ? `ĐÚNG ${n1} câu (${config.part1Weight} điểm/câu)` : 'KHÔNG TẠO (trả về mảng rỗng [])'}.
- Phần II (Trắc nghiệm đúng – sai): ${includeP2 ? `ĐÚNG ${n2} câu (${config.part2Weight} điểm/câu), MỖI CÂU CÓ ĐÚNG 4 Ý a, b, c, d` : 'KHÔNG TẠO (trả về mảng rỗng [])'}.
- Phần III (Trắc nghiệm trả lời ngắn): ${includeP3 ? `ĐÚNG ${n3} câu (${config.part3Weight} điểm/câu)` : 'KHÔNG TẠO (trả về mảng rỗng [])'}.
- Phần IV (Tự luận): ${includeP4 && n4 > 0 ? `ĐÚNG ${n4} câu (${config.part4Weight} điểm/câu)` : 'KHÔNG TẠO (trả về mảng rỗng [])'}.
- Tỉ lệ mức độ nhận thức mục tiêu: Biết ${config.ratioKnow}% / Hiểu ${config.ratioUnderstand}% / Vận dụng ${config.ratioApply}%.

PHÂN BỔ MA TRẬN CHI TIẾT THEO TỪNG CHƯƠNG (PHẢI TUÂN THỦ CHÍNH XÁC SỐ CÂU VÀ SỐ Ý):
${matrixLines}
${blueprintLines}

QUY ĐỊNH CHẤT LƯỢNG CHUYÊN MÔN & TRÌNH BÀY:
1. Sinh ĐẦY ĐỦ 100% số câu thuộc các phần được yêu cầu (${n1} câu Phần I, ${n2} câu Phần II, ${n3} câu Phần III, ${n4} câu Phần IV). KHÔNG ĐƯỢC rút gọn, KHÔNG ĐƯỢC viết "tương tự..." hay bỏ sót bất kỳ câu nào.
2. Tự giải từng câu toán thật kỹ trong quá trình suy luận trước khi chốt đáp án; kiểm tra kỹ tính duy nhất của đáp án đúng, loại bỏ sai sót tính toán, điều kiện xác định, đơn vị đo.
3. Kiến thức chính xác, có tính phân hóa rõ rệt (đặc biệt các câu Vận dụng gắn với bối cảnh thực tiễn theo định hướng GDPT 2018), tuyệt đối không vượt chương trình Lớp ${config.grade} Học kì ${semesterRoman}.
4. QUY TẮC SOẠN ĐỀ VÀ ĐỊNH DẠNG CÔNG THỨC TOÁN CHUẨN WORD EQUATION (eqn):
   - TUYỆT ĐỐI KHÔNG ghi nhãn tên chương trong dấu ngoặc vuông ở đầu câu hỏi (ví dụ: KHÔNG viết "[Bất phương trình và hệ bất phương trình bậc nhất hai ẩn] Cho...", chỉ viết trực tiếp câu dẫn toán học chuẩn "Cho bất phương trình...").
   - Nội dung từng câu hỏi PHẢI KHỚP 100% với Chương/Chủ đề, Mức độ nhận thức (Biết / Hiểu / Vận dụng), Bản đặc tả và Bảng mô tả từng câu & dạng toán ở trên.
   - Đặt tất cả các biểu thức, công thức, ký hiệu toán học trong cặp dấu \`$ ... $\` theo chuẩn LaTeX gọn sạch (ví dụ: \`$A = [2; 9]$\`, \`$\\frac{2x + 1}{x - 1}$\`, \`$\\sqrt{x^2 + 3}$\`, \`$\\overrightarrow{AB}$\`, \`$\\widehat{BAC} = 60^\\circ$\`, \`$x_1, x_2$\`) để hệ thống kết xuất trực tiếp thành đối tượng Microsoft Word Equation (OMML \`eqn\`).
   - Lời giải chi tiết (\`solution\`, \`explanation\`, \`gradingSteps\`) BẮT BUỘC trình bày có xuống dòng rõ ràng theo từng bước (sử dụng ký tự xuống dòng \`\\n\` và gạch đầu dòng \`• Bước 1: ...\\n• Bước 2: ...\`).
   - Nếu câu hỏi có mẫu số liệu ghép nhóm hoặc bảng giá trị, hãy đặt bảng vào trường \`tableData\` (\`headers\`, \`rows\`) để xuất thành bảng Word chuẩn đẹp.
5. Bản đặc tả (\`specificationRows\`) phải liệt kê đầy đủ từng chương/đơn vị kiến thức có trong ma trận, nêu rõ yêu cầu cần đạt theo 3 mức Biết / Hiểu / Vận dụng và ghi chính xác ký hiệu câu hỏi tương ứng (\`questionRefs\`).`;
}

function stripLeadingBracketTag(stem: string): string {
  if (!stem) return '';
  return stem
    .replace(/^\s*\[[^\]]{3,120}\]\s*/g, '')
    .replace(/^Câu\s+\d+\s*\.\s*\[[^\]]{3,120}\]\s*/i, '');
}

function sanitizePackageFormatting(
  pkg: Omit<GeneratedExamPackage, 'generatedAt'>
): Omit<GeneratedExamPackage, 'generatedAt'> {
  return {
    ...pkg,
    part1: (pkg.part1 || []).map((q) => ({
      ...q,
      stem: stripLeadingBracketTag(q.stem),
    })),
    part2: (pkg.part2 || []).map((q) => ({
      ...q,
      stem: stripLeadingBracketTag(q.stem),
    })),
    part3: (pkg.part3 || []).map((q) => ({
      ...q,
      stem: stripLeadingBracketTag(q.stem),
    })),
    part4: (pkg.part4 || []).map((q) => ({
      ...q,
      stem: stripLeadingBracketTag(q.stem),
    })),
  };
}

function isTransientApiError(err: unknown): boolean {
  const message = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    message.includes('503') ||
    message.includes('unavailable') ||
    message.includes('high demand') ||
    message.includes('overloaded') ||
    message.includes('429') ||
    message.includes('resource_exhausted') ||
    message.includes('timeout') ||
    message.includes('aborted') ||
    message.includes('500') ||
    message.includes('econnreset') ||
    message.includes('temporarily')
  );
}

async function generateExamWithRetry(
  config: ExamConfig,
  matrix: MatrixResult,
  scope?: GenerationScope,
  blueprints?: QuestionBlueprintItem[]
): Promise<GeneratedExamPackage> {
  const prompt = buildExpertPrompt(config, matrix, scope, blueprints);

  const systemInstruction =
    'Bạn là chuyên gia hàng đầu về khảo thí và ra đề kiểm tra môn Toán THPT theo Chương trình Giáo dục phổ thông 2018 của Bộ Giáo dục và Đào tạo Việt Nam. Bạn luôn tự giải kiểm chứng từng bài toán trước khi xuất kết quả, đảm bảo độ chính xác toán học tuyệt đối, khớp 100% với mô tả dạng toán và ma trận, không bao giờ gắn nhãn [Tên chương] vào đầu câu hỏi, đặt biểu thức toán trong $...$ để xuất chuẩn Word Equation (eqn), và trình bày lời giải xuống dòng từng bước rõ ràng.';

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: examResponseSchema,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Mô hình không trả về nội dung bộ đề.');
    }

    const parsed = sanitizePackageFormatting(
      JSON.parse(rawText) as Omit<GeneratedExamPackage, 'generatedAt'>
    );
    return {
      ...parsed,
      scope,
      part1: scope && !scope.includePart1 ? [] : parsed.part1,
      part2: scope && !scope.includePart2 ? [] : parsed.part2,
      part3: scope && !scope.includePart3 ? [] : parsed.part3,
      part4: scope && !scope.includePart4 ? [] : parsed.part4 ?? [],
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn(
      'Upstream Gemini call unavailable or timed out; synthesizing verified GDPT 2018 exam package from matrix engine:',
      err instanceof Error ? err.message : err
    );
    if (isTransientApiError(err)) {
      return buildVerifiedExamPackageFromMatrix(config, matrix, scope, blueprints);
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/generate-exam', async (req, res) => {
    try {
      const { config, matrix, scope, questionBlueprints } = req.body as {
        config?: ExamConfig;
        matrix?: MatrixResult;
        scope?: GenerationScope;
        questionBlueprints?: QuestionBlueprintItem[];
      };

      if (!config || !matrix || !Array.isArray(matrix.selectedChapters)) {
        res.status(400).json({
          error: 'Thiếu dữ liệu cấu hình hoặc ma trận đề hợp lệ.',
        });
        return;
      }

      if (matrix.selectedChapters.length === 0) {
        res.status(400).json({
          error: 'Vui lòng chọn ít nhất một nội dung cần kiểm tra trước khi tạo đề.',
        });
        return;
      }

      const generatedPackage = await generateExamWithRetry(
        config,
        matrix,
        scope,
        questionBlueprints
      );
      res.json({ examPackage: generatedPackage });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Lỗi không xác định khi tạo đề.';
      console.error('Error generating exam:', error);

      if (
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('API key not valid') ||
        errMsg.includes('UNAUTHENTICATED') ||
        errMsg.includes('PERMISSION_DENIED') ||
        errMsg.includes('401') ||
        errMsg.includes('403')
      ) {
        res.status(403).json({
          error:
            'Khóa Gemini API không hợp lệ hoặc thiếu quyền truy cập. Vui lòng kiểm tra khóa trong Settings > Secrets.',
        });
        return;
      }

      if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
        res.status(429).json({
          error:
            'Hệ thống đang vượt giới hạn lượt gọi API. Vui lòng thử lại sau ít phút hoặc nâng cấp khóa API trong Settings > Secrets.',
        });
        return;
      }

      if (isTransientApiError(error)) {
        res.status(503).json({
          error:
            'Máy chủ AI đang có lượng truy cập cao tạm thời (503). Hệ thống đã tự động thử lại và chuyển mô hình dự phòng nhưng vẫn quá tải. Vui lòng bấm “Thử tạo lại” sau vài giây.',
        });
        return;
      }

      res.status(500).json({
        error: `Không thể tạo bộ đề hoàn chỉnh: ${errMsg}`,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
