export type Grade = '10' | '11' | '12';
export type Semester = '1' | '2';
export type ExamType = 'Cuối học kì' | 'Giữa học kì' | '15 phút';
export type CognitiveLevel = 'Biết' | 'Hiểu' | 'Vận dụng';
export type ExamPartKey = 'part1' | 'part2' | 'part3' | 'part4';

export interface GenerationScope {
  mode: 'full' | 'part1' | 'part2' | 'part3' | 'part4' | 'custom';
  includePart1: boolean;
  includePart2: boolean;
  includePart3: boolean;
  includePart4: boolean;
  useCustomBlueprints: boolean;
}

export interface QuestionBlueprintItem {
  id: string;
  part: ExamPartKey;
  partLabel: string;
  questionNumber: number;
  questionLabel: string;
  chapter: string;
  level: string;
  points: number;
  questionForm: string;
  description: string;
  isEdited?: boolean;
}

export interface ChapterItem {
  id: string;
  name: string;
  selected: boolean;
  weight: number;
  isCustom?: boolean;
}

export interface ExamConfig {
  school: string;
  department: string;
  schoolYear: string;
  grade: Grade;
  semester: Semester;
  examType: ExamType;
  duration: number;
  subject: string;
  chapters: ChapterItem[];
  part1Count: number; // Nhiều lựa chọn (TN)
  part2Count: number; // Đúng - sai (TF, 4 ý/câu)
  part3Count: number; // Trả lời ngắn (TLN)
  part4Count: number; // Tự luận (TL)
  part1Weight: number; // Điểm / câu TN (mặc định 0.25)
  part2Weight: number; // Điểm / câu TF (mặc định 1.0, tương đương 0.25/ý)
  part3Weight: number; // Điểm / câu TLN (mặc định 0.5)
  part4Weight: number; // Điểm / câu Tự luận (mặc định 1.0)
  ratioKnow: number; // Biết (%)
  ratioUnderstand: number; // Hiểu (%)
  ratioApply: number; // Vận dụng (%)
}

export interface ValidationMessage {
  type: 'ok' | 'bad';
  text: string;
}

export interface MatrixResult {
  selectedChapters: ChapterItem[];
  /** cell[chapterIdx][partIdx][levelIdx]: partIdx 0..3 (TN, TF-ý, TLN, TL), levelIdx 0(Biết), 1(Hiểu), 2(VD) */
  cells: number[][][];
  /** N = [part1Count, part2Count * 4, part3Count, part4Count] */
  partTotals: [number, number, number, number];
  /** Trọng số điểm trên mỗi đơn vị trong ma trận: [part1Weight, part2Weight/4, part3Weight, part4Weight] */
  partUnitWeights: [number, number, number, number];
  /** levelByPart[partIdx][levelIdx] */
  levelByPart: [number[], number[], number[], number[]];
  /** chapterPoints[chapterIdx] */
  chapterPoints: number[];
  /** totalPointsByLevel = [Biết, Hiểu, VD] */
  pointsByLevel: [number, number, number];
  totalPoints: number;
  totalQuestions: number;
  levelRatios: [number, number, number];
  messages: ValidationMessage[];
  isValid: boolean;
}

export interface QuestionTableData {
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface SpecificationRow {
  chapter: string;
  topic: string;
  requirementsKnow: string;
  requirementsUnderstand: string;
  requirementsApply: string;
  questionRefs: string;
}

export interface Part1Question {
  number: number;
  chapter: string;
  level: CognitiveLevel;
  stem: string;
  tableData?: QuestionTableData;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  solution: string;
}

export interface Part2Statement {
  key: 'a' | 'b' | 'c' | 'd';
  text: string;
  level: CognitiveLevel;
  isTrue: boolean;
  explanation: string;
}

export interface Part2Question {
  number: number;
  chapter: string;
  stem: string;
  tableData?: QuestionTableData;
  statements: Part2Statement[];
}

export interface Part3Question {
  number: number;
  chapter: string;
  level: CognitiveLevel;
  stem: string;
  tableData?: QuestionTableData;
  answer: string;
  solution: string;
}

export interface Part4Question {
  number: number;
  chapter: string;
  level: CognitiveLevel;
  points: number;
  stem: string;
  tableData?: QuestionTableData;
  answerSummary: string;
  gradingSteps: string;
}

export interface GeneratedExamPackage {
  generatedAt: string;
  examCode: string;
  scope?: GenerationScope;
  specificationRows: SpecificationRow[];
  part1: Part1Question[];
  part2: Part2Question[];
  part3: Part3Question[];
  part4?: Part4Question[];
  verificationSummary: string;
}

export interface SavedExam {
  id: string;
  name: string; // Format: Đề-Ngày tạo-Lớp (vd: Đề-07/12/2026-Lớp 12)
  createdAt: string; // ISO timestamp
  createdDateStr: string; // dd/MM/yyyy
  updatedAt: string; // ISO timestamp
  config: ExamConfig;
  questionBlueprints?: QuestionBlueprintItem[];
  generatedPackage?: GeneratedExamPackage;
}
