import type { ChapterItem, ExamConfig, ExamType, Grade, Semester } from '../types/exam';

export interface SavedGeneralInfo {
  school: string;
  department: string;
  schoolYear: string;
  grade: Grade;
  semester: Semester;
  examType: ExamType;
  duration: number;
  subject: string;
  savedAt: string;
}

const GENERAL_INFO_STORAGE_KEY = 'math_exam_matrix_general_info_v1';

export function loadSavedGeneralInfo(): SavedGeneralInfo | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(GENERAL_INFO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedGeneralInfo>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      school: typeof parsed.school === 'string' ? parsed.school : '',
      department: typeof parsed.department === 'string' ? parsed.department : '',
      schoolYear:
        typeof parsed.schoolYear === 'string' && parsed.schoolYear.trim()
          ? parsed.schoolYear
          : '2026 – 2027',
      grade:
        parsed.grade === '10' || parsed.grade === '11' || parsed.grade === '12'
          ? parsed.grade
          : '12',
      semester: parsed.semester === '2' ? '2' : '1',
      examType:
        parsed.examType === 'Giữa học kì' ||
        parsed.examType === '15 phút' ||
        parsed.examType === 'Cuối học kì'
          ? parsed.examType
          : 'Cuối học kì',
      duration:
        typeof parsed.duration === 'number' && parsed.duration >= 15
          ? parsed.duration
          : 90,
      subject:
        typeof parsed.subject === 'string' && parsed.subject.trim()
          ? parsed.subject
          : 'Toán',
      savedAt:
        typeof parsed.savedAt === 'string'
          ? parsed.savedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function persistSavedGeneralInfo(
  config: Pick<
    ExamConfig,
    | 'school'
    | 'department'
    | 'schoolYear'
    | 'grade'
    | 'semester'
    | 'examType'
    | 'duration'
    | 'subject'
  >
): SavedGeneralInfo {
  const payload: SavedGeneralInfo = {
    school: config.school,
    department: config.department,
    schoolYear: config.schoolYear,
    grade: config.grade,
    semester: config.semester,
    examType: config.examType,
    duration: config.duration,
    subject: config.subject,
    savedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(
      GENERAL_INFO_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota errors
  }
  return payload;
}

export function clearSavedGeneralInfo(): void {
  try {
    window.localStorage.removeItem(GENERAL_INFO_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface CurriculumCatalogItem {
  id: string;
  grade: Grade;
  semester: Semester;
  kind: 'chapter' | 'lesson';
  chapterTitle: string;
  title: string;
  defaultWeight: number;
  keywords: string[];
}

export const CURRICULUM_DATA: Record<`${Grade}|${Semester}`, string[]> = {
  '10|1': [
    'Mệnh đề và tập hợp',
    'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn',
    'Hệ thức lượng trong tam giác',
    'Vectơ',
    'Các số đặc trưng của mẫu số liệu không ghép nhóm',
  ],
  '10|2': [
    'Hàm số, đồ thị và ứng dụng',
    'Phương pháp tọa độ trong mặt phẳng',
    'Đại số tổ hợp',
    'Tính xác suất theo định nghĩa cổ điển',
  ],
  '11|1': [
    'Hàm số lượng giác và phương trình lượng giác',
    'Dãy số, cấp số cộng và cấp số nhân',
    'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
    'Quan hệ song song trong không gian',
  ],
  '11|2': [
    'Giới hạn, hàm số liên tục',
    'Hàm số mũ và hàm số lôgarit',
    'Quan hệ vuông góc trong không gian',
    'Các quy tắc tính xác suất',
    'Đạo hàm',
  ],
  '12|1': [
    'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    'Vectơ và hệ trục tọa độ trong không gian',
    'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
  ],
  '12|2': [
    'Nguyên hàm và tích phân',
    'Phương pháp tọa độ trong không gian',
    'Xác suất có điều kiện',
  ],
};

/**
 * Danh mục đầy đủ Chương & Bài học môn Toán cấp THPT (Lớp 10, 11, 12) theo Chương trình GDPT 2018.
 * Hỗ trợ tìm kiếm ngắn gọn theo từ khóa (có dấu hoặc không dấu).
 */
export const MATH_THPT_CATALOG: CurriculumCatalogItem[] = [
  // ==================== LỚP 10 - HỌC KÌ I (5 CHƯƠNG · 14 BÀI) ====================
  {
    id: '10-1-ch1',
    grade: '10',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Mệnh đề và tập hợp',
    title: 'Chương I. Mệnh đề và tập hợp',
    defaultWeight: 3,
    keywords: ['mệnh đề', 'tập hợp', 'giao', 'hợp', 'hiệu', 'phần bù'],
  },
  {
    id: '10-1-b1',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Mệnh đề và tập hợp',
    title: 'Bài 1. Mệnh đề',
    defaultWeight: 2,
    keywords: ['mệnh đề', 'mệnh đề phủ định', 'mệnh đề kéo theo', 'mệnh đề đảo', 'mệnh đề tương đương', 'chứa biến', 'với mọi', 'tồn tại'],
  },
  {
    id: '10-1-b2',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Mệnh đề và tập hợp',
    title: 'Bài 2. Tập hợp và các phép toán trên tập hợp',
    defaultWeight: 2,
    keywords: ['tập hợp', 'tập con', 'giao', 'hợp', 'hiệu', 'phần bù', 'biểu đồ ven', 'khoảng', 'đoạn'],
  },
  {
    id: '10-1-ch2',
    grade: '10',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn',
    title: 'Chương II. Bất phương trình và hệ bất phương trình bậc nhất hai ẩn',
    defaultWeight: 3,
    keywords: ['bất phương trình bậc nhất hai ẩn', 'hệ bất phương trình', 'miền nghiệm', 'quy hoạch tuyến tính'],
  },
  {
    id: '10-1-b3',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn',
    title: 'Bài 3. Bất phương trình bậc nhất hai ẩn',
    defaultWeight: 2,
    keywords: ['bất phương trình bậc nhất hai ẩn', 'miền nghiệm', 'nửa mặt phẳng', 'nghiệm cặp số'],
  },
  {
    id: '10-1-b4',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn',
    title: 'Bài 4. Hệ bất phương trình bậc nhất hai ẩn',
    defaultWeight: 2,
    keywords: ['hệ bất phương trình bậc nhất hai ẩn', 'miền đa giác nghiệm', 'tối ưu', 'giá trị lớn nhất', 'lợi nhuận'],
  },
  {
    id: '10-1-ch3',
    grade: '10',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Hệ thức lượng trong tam giác',
    title: 'Chương III. Hệ thức lượng trong tam giác',
    defaultWeight: 3,
    keywords: ['hệ thức lượng trong tam giác', 'định lí côsin', 'định lí sin', 'diện tích tam giác', 'giải tam giác'],
  },
  {
    id: '10-1-b5',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Hệ thức lượng trong tam giác',
    title: 'Bài 5. Giá trị lượng giác của một góc từ 0° đến 180°',
    defaultWeight: 2,
    keywords: ['giá trị lượng giác', 'góc tù', 'góc bù nhau', 'sin', 'cos', 'tan', 'cot', 'nửa đường tròn đơn vị'],
  },
  {
    id: '10-1-b6',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Hệ thức lượng trong tam giác',
    title: 'Bài 6. Hệ thức lượng trong tam giác',
    defaultWeight: 2,
    keywords: ['định lí côsin', 'định lí sin', 'công thức heron', 'diện tích tam giác', 'bán kính ngoại tiếp', 'nội tiếp', 'giải tam giác'],
  },
  {
    id: '10-1-ch4',
    grade: '10',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Vectơ',
    title: 'Chương IV. Vectơ (trong mặt phẳng)',
    defaultWeight: 3,
    keywords: ['vectơ lớp 10', 'tổng và hiệu hai vectơ', 'tích của một số với vectơ', 'tích vô hướng'],
  },
  {
    id: '10-1-b7',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ',
    title: 'Bài 7. Các khái niệm mở đầu về vectơ',
    defaultWeight: 2,
    keywords: ['khái niệm vectơ', 'vectơ cùng phương', 'cùng hướng', 'hai vectơ bằng nhau', 'vectơ không', 'độ dài vectơ'],
  },
  {
    id: '10-1-b8',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ',
    title: 'Bài 8. Tổng và hiệu của hai vectơ',
    defaultWeight: 2,
    keywords: ['tổng hai vectơ', 'hiệu hai vectơ', 'quy tắc ba điểm', 'quy tắc hình bình hành', 'vectơ đối'],
  },
  {
    id: '10-1-b9',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ',
    title: 'Bài 9. Tích của một vectơ với một số',
    defaultWeight: 2,
    keywords: ['tích vectơ với một số', 'trung điểm đoạn thẳng', 'trọng tâm tam giác', 'ba điểm thẳng hàng'],
  },
  {
    id: '10-1-b10',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ',
    title: 'Bài 10. Vectơ trong mặt phẳng tọa độ',
    defaultWeight: 2,
    keywords: ['vectơ trong mặt phẳng tọa độ', 'hệ trục oxy', 'tọa độ vectơ', 'tọa độ điểm', 'biểu thức tọa độ'],
  },
  {
    id: '10-1-b11',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ',
    title: 'Bài 11. Tích vô hướng của hai vectơ',
    defaultWeight: 2,
    keywords: ['tích vô hướng', 'góc giữa hai vectơ', 'hai vectơ vuông góc', 'công cơ học'],
  },
  {
    id: '10-1-ch5',
    grade: '10',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Các số đặc trưng của mẫu số liệu không ghép nhóm',
    title: 'Chương V. Các số đặc trưng của mẫu số liệu không ghép nhóm',
    defaultWeight: 3,
    keywords: ['mẫu số liệu không ghép nhóm', 'số gần đúng', 'sai số', 'trung vị', 'tứ phân vị', 'độ lệch chuẩn'],
  },
  {
    id: '10-1-b12',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng của mẫu số liệu không ghép nhóm',
    title: 'Bài 12. Số gần đúng và sai số',
    defaultWeight: 2,
    keywords: ['số gần đúng', 'sai số tuyệt đối', 'sai số tương đối', 'làm tròn số', 'độ chính xác'],
  },
  {
    id: '10-1-b13',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng của mẫu số liệu không ghép nhóm',
    title: 'Bài 13. Các số đặc trưng đo xu thế trung tâm (mẫu số liệu không ghép nhóm)',
    defaultWeight: 2,
    keywords: ['số trung bình', 'trung vị', 'tứ phân vị', 'mốt', 'không ghép nhóm', 'xu thế trung tâm'],
  },
  {
    id: '10-1-b14',
    grade: '10',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng của mẫu số liệu không ghép nhóm',
    title: 'Bài 14. Các số đặc trưng đo độ phân tán (mẫu số liệu không ghép nhóm)',
    defaultWeight: 2,
    keywords: ['khoảng biến thiên', 'khoảng tứ phân vị', 'phương sai', 'độ lệch chuẩn', 'giá trị bất thường', 'không ghép nhóm'],
  },

  // ==================== LỚP 10 - HỌC KÌ II (4 CHƯƠNG · 13 BÀI) ====================
  {
    id: '10-2-ch6',
    grade: '10',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Hàm số, đồ thị và ứng dụng',
    title: 'Chương VI. Hàm số, đồ thị và ứng dụng',
    defaultWeight: 3,
    keywords: ['hàm số bậc hai', 'parabol', 'dấu của tam thức bậc hai', 'bất phương trình bậc hai'],
  },
  {
    id: '10-2-b15',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số, đồ thị và ứng dụng',
    title: 'Bài 15. Hàm số',
    defaultWeight: 2,
    keywords: ['hàm số', 'tập xác định', 'tập giá trị', 'đồng biến', 'nghịch biến', 'đồ thị hàm số'],
  },
  {
    id: '10-2-b16',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số, đồ thị và ứng dụng',
    title: 'Bài 16. Hàm số bậc hai',
    defaultWeight: 2,
    keywords: ['hàm số bậc hai', 'parabol', 'đỉnh parabol', 'trục đối xứng', 'bảng biến thiên'],
  },
  {
    id: '10-2-b17',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số, đồ thị và ứng dụng',
    title: 'Bài 17. Dấu của tam thức bậc hai',
    defaultWeight: 2,
    keywords: ['tam thức bậc hai', 'xét dấu', 'bất phương trình bậc hai một ẩn', 'biệt thức delta'],
  },
  {
    id: '10-2-b18',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số, đồ thị và ứng dụng',
    title: 'Bài 18. Phương trình quy về phương trình bậc hai',
    defaultWeight: 2,
    keywords: ['phương trình chứa căn', 'phương trình quy về bậc hai', 'bình phương hai vế', 'điều kiện nghiệm'],
  },
  {
    id: '10-2-ch7',
    grade: '10',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Phương pháp tọa độ trong mặt phẳng',
    title: 'Chương VII. Phương pháp tọa độ trong mặt phẳng (Oxy)',
    defaultWeight: 3,
    keywords: ['tọa độ trong mặt phẳng', 'oxy', 'phương trình đường thẳng', 'phương trình đường tròn', 'ba đường cônic', 'elip', 'hypebol', 'parabol'],
  },
  {
    id: '10-2-b19',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong mặt phẳng',
    title: 'Bài 19. Phương trình đường thẳng',
    defaultWeight: 2,
    keywords: ['phương trình tổng quát', 'phương trình tham số', 'vectơ pháp tuyến', 'vectơ chỉ phương', 'đường thẳng oxy'],
  },
  {
    id: '10-2-b20',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong mặt phẳng',
    title: 'Bài 20. Vị trí tương đối giữa hai đường thẳng. Góc và khoảng cách',
    defaultWeight: 2,
    keywords: ['vị trí tương đối hai đường thẳng', 'góc giữa hai đường thẳng', 'khoảng cách từ điểm đến đường thẳng'],
  },
  {
    id: '10-2-b21',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong mặt phẳng',
    title: 'Bài 21. Đường tròn trong mặt phẳng tọa độ',
    defaultWeight: 2,
    keywords: ['phương trình đường tròn', 'tâm và bán kính', 'phương trình tiếp tuyến đường tròn'],
  },
  {
    id: '10-2-b22',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong mặt phẳng',
    title: 'Bài 22. Ba đường cônic (Elip, Hypebol, Parabol)',
    defaultWeight: 2,
    keywords: ['ba đường cônic', 'elip', 'hypebol', 'parabol', 'tiêu điểm', 'tiêu cự', 'phương trình chính tắc'],
  },
  {
    id: '10-2-ch8',
    grade: '10',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Đại số tổ hợp',
    title: 'Chương VIII. Đại số tổ hợp',
    defaultWeight: 3,
    keywords: ['đại số tổ hợp', 'quy tắc đếm', 'hoán vị', 'chỉnh hợp', 'tổ hợp', 'nhị thức newton'],
  },
  {
    id: '10-2-b23',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Đại số tổ hợp',
    title: 'Bài 23. Quy tắc đếm',
    defaultWeight: 2,
    keywords: ['quy tắc cộng', 'quy tắc nhân', 'sơ đồ hình cây', 'quy tắc đếm'],
  },
  {
    id: '10-2-b24',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Đại số tổ hợp',
    title: 'Bài 24. Hoán vị, chỉnh hợp và tổ hợp',
    defaultWeight: 2,
    keywords: ['hoán vị', 'chỉnh hợp', 'tổ hợp', 'giai thừa', 'bài toán đếm'],
  },
  {
    id: '10-2-b25',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Đại số tổ hợp',
    title: 'Bài 25. Nhị thức Newton',
    defaultWeight: 2,
    keywords: ['nhị thức newton', 'khai triển nhị thức', 'hệ số khai triển', 'tam giác pascal'],
  },
  {
    id: '10-2-ch9',
    grade: '10',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Tính xác suất theo định nghĩa cổ điển',
    title: 'Chương IX. Tính xác suất theo định nghĩa cổ điển',
    defaultWeight: 3,
    keywords: ['xác suất cổ điển', 'không gian mẫu', 'biến cố', 'xác suất lớp 10'],
  },
  {
    id: '10-2-b26',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Tính xác suất theo định nghĩa cổ điển',
    title: 'Bài 26. Biến cố và định nghĩa cổ điển của xác suất',
    defaultWeight: 2,
    keywords: ['phép thử ngẫu nhiên', 'không gian mẫu', 'biến cố', 'biến cố đối', 'định nghĩa cổ điển'],
  },
  {
    id: '10-2-b27',
    grade: '10',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Tính xác suất theo định nghĩa cổ điển',
    title: 'Bài 27. Thực hành tính xác suất theo định nghĩa cổ điển',
    defaultWeight: 2,
    keywords: ['thực hành tính xác suất', 'phương pháp tổ hợp', 'biến cố đối', 'xác suất cổ điển'],
  },

  // ==================== LỚP 11 - HỌC KÌ I (4 CHƯƠNG · 14 BÀI) ====================
  {
    id: '11-1-ch1',
    grade: '11',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Hàm số lượng giác và phương trình lượng giác',
    title: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
    defaultWeight: 3,
    keywords: ['lượng giác', 'hàm số lượng giác', 'phương trình lượng giác', 'sin', 'cos', 'tan', 'cot'],
  },
  {
    id: '11-1-b1',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Hàm số lượng giác và phương trình lượng giác',
    title: 'Bài 1. Giá trị lượng giác của góc lượng giác',
    defaultWeight: 2,
    keywords: ['góc lượng giác', 'radian', 'đường tròn lượng giác', 'giá trị lượng giác'],
  },
  {
    id: '11-1-b2',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Hàm số lượng giác và phương trình lượng giác',
    title: 'Bài 2. Công thức lượng giác',
    defaultWeight: 2,
    keywords: ['công thức lượng giác', 'công thức cộng', 'công thức nhân đôi', 'biến đổi tích thành tổng', 'tổng thành tích'],
  },
  {
    id: '11-1-b3',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Hàm số lượng giác và phương trình lượng giác',
    title: 'Bài 3. Hàm số lượng giác',
    defaultWeight: 2,
    keywords: ['hàm số lượng giác', 'hàm số chẵn lẻ', 'hàm số tuần hoàn', 'chu kì', 'tập xác định', 'tập giá trị'],
  },
  {
    id: '11-1-b4',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Hàm số lượng giác và phương trình lượng giác',
    title: 'Bài 4. Phương trình lượng giác cơ bản',
    defaultWeight: 2,
    keywords: ['phương trình lượng giác cơ bản', 'sin x = m', 'cos x = m', 'tan x = m', 'cot x = m', 'họ nghiệm'],
  },
  {
    id: '11-1-ch2',
    grade: '11',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Dãy số, cấp số cộng và cấp số nhân',
    title: 'Chương II. Dãy số, cấp số cộng và cấp số nhân',
    defaultWeight: 3,
    keywords: ['dãy số', 'cấp số cộng', 'cấp số nhân', 'csc', 'csn', 'công sai', 'công bội'],
  },
  {
    id: '11-1-b5',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Dãy số, cấp số cộng và cấp số nhân',
    title: 'Bài 5. Dãy số',
    defaultWeight: 2,
    keywords: ['dãy số', 'dãy số tăng', 'dãy số giảm', 'dãy số bị chặn', 'công thức truy hồi', 'số hạng tổng quát'],
  },
  {
    id: '11-1-b6',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Dãy số, cấp số cộng và cấp số nhân',
    title: 'Bài 6. Cấp số cộng',
    defaultWeight: 2,
    keywords: ['cấp số cộng', 'csc', 'công sai', 'tổng n số hạng đầu cấp số cộng'],
  },
  {
    id: '11-1-b7',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Dãy số, cấp số cộng và cấp số nhân',
    title: 'Bài 7. Cấp số nhân',
    defaultWeight: 2,
    keywords: ['cấp số nhân', 'csn', 'công bội', 'tổng n số hạng đầu cấp số nhân'],
  },
  {
    id: '11-1-ch3',
    grade: '11',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
    title: 'Chương III. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
    defaultWeight: 3,
    keywords: ['xu thế trung tâm', 'mẫu số liệu ghép nhóm', 'số trung bình', 'trung vị', 'tứ phân vị', 'mốt'],
  },
  {
    id: '11-1-b8',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
    title: 'Bài 8. Mẫu số liệu ghép nhóm',
    defaultWeight: 2,
    keywords: ['mẫu số liệu ghép nhóm', 'nhóm số liệu', 'tần số', 'giá trị đại diện', 'bảng tần số ghép nhóm'],
  },
  {
    id: '11-1-b9',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
    title: 'Bài 9. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
    defaultWeight: 2,
    keywords: ['số trung bình ghép nhóm', 'trung vị ghép nhóm', 'tứ phân vị ghép nhóm', 'mốt ghép nhóm', 'xu thế trung tâm'],
  },
  {
    id: '11-1-ch4',
    grade: '11',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Quan hệ song song trong không gian',
    title: 'Chương IV. Quan hệ song song trong không gian',
    defaultWeight: 3,
    keywords: ['quan hệ song song', 'hình học không gian', 'đường thẳng song song mặt phẳng', 'hai mặt phẳng song song', 'hình chóp', 'lăng trụ'],
  },
  {
    id: '11-1-b10',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Quan hệ song song trong không gian',
    title: 'Bài 10. Đường thẳng và mặt phẳng trong không gian',
    defaultWeight: 2,
    keywords: ['giao tuyến hai mặt phẳng', 'giao điểm đường thẳng và mặt phẳng', 'hình chóp', 'tứ diện'],
  },
  {
    id: '11-1-b11',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Quan hệ song song trong không gian',
    title: 'Bài 11. Hai đường thẳng song song',
    defaultWeight: 2,
    keywords: ['hai đường thẳng song song', 'hai đường thẳng chéo nhau', 'định lí giao tuyến'],
  },
  {
    id: '11-1-b12',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Quan hệ song song trong không gian',
    title: 'Bài 12. Đường thẳng và mặt phẳng song song',
    defaultWeight: 2,
    keywords: ['đường thẳng song song mặt phẳng', 'chứng minh song song', 'thiết diện'],
  },
  {
    id: '11-1-b13',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Quan hệ song song trong không gian',
    title: 'Bài 13. Hai mặt phẳng song song',
    defaultWeight: 2,
    keywords: ['hai mặt phẳng song song', 'định lí thalès trong không gian', 'hình lăng trụ', 'hình hộp'],
  },
  {
    id: '11-1-b14',
    grade: '11',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Quan hệ song song trong không gian',
    title: 'Bài 14. Phép chiếu song song',
    defaultWeight: 2,
    keywords: ['phép chiếu song song', 'hình biểu diễn không gian', 'tính chất phép chiếu song song'],
  },

  // ==================== LỚP 11 - HỌC KÌ II (5 CHƯƠNG · 19 BÀI) ====================
  {
    id: '11-2-ch5',
    grade: '11',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Giới hạn, hàm số liên tục',
    title: 'Chương V. Giới hạn, hàm số liên tục',
    defaultWeight: 3,
    keywords: ['giới hạn', 'lim', 'giới hạn dãy số', 'giới hạn hàm số', 'hàm số liên tục'],
  },
  {
    id: '11-2-b15',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Giới hạn, hàm số liên tục',
    title: 'Bài 15. Giới hạn của dãy số',
    defaultWeight: 2,
    keywords: ['giới hạn dãy số', 'lim un', 'cấp số nhân lùi vô hạn', 'tổng cấp số nhân lùi vô hạn'],
  },
  {
    id: '11-2-b16',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Giới hạn, hàm số liên tục',
    title: 'Bài 16. Giới hạn của hàm số',
    defaultWeight: 2,
    keywords: ['giới hạn hàm số', 'giới hạn một bên', 'giới hạn vô cực', 'dạng vô định 0/0'],
  },
  {
    id: '11-2-b17',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Giới hạn, hàm số liên tục',
    title: 'Bài 17. Hàm số liên tục',
    defaultWeight: 2,
    keywords: ['hàm số liên tục tại một điểm', 'liên tục trên khoảng', 'chứng minh có nghiệm'],
  },
  {
    id: '11-2-ch6',
    grade: '11',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Hàm số mũ và hàm số lôgarit',
    title: 'Chương VI. Hàm số mũ và hàm số lôgarit',
    defaultWeight: 3,
    keywords: ['lũy thừa', 'mũ', 'lôgarit', 'logarit', 'hàm số mũ', 'phương trình mũ', 'phương trình lôgarit'],
  },
  {
    id: '11-2-b18',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số mũ và hàm số lôgarit',
    title: 'Bài 18. Lũy thừa với số mũ thực',
    defaultWeight: 2,
    keywords: ['lũy thừa số mũ hữu tỉ', 'lũy thừa số mũ thực', 'căn bậc n', 'rút gọn biểu thức lũy thừa'],
  },
  {
    id: '11-2-b19',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số mũ và hàm số lôgarit',
    title: 'Bài 19. Lôgarit',
    defaultWeight: 2,
    keywords: ['lôgarit', 'logarit thập phân', 'logarit tự nhiên', 'ln', 'đổi cơ số', 'tính chất lôgarit'],
  },
  {
    id: '11-2-b20',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số mũ và hàm số lôgarit',
    title: 'Bài 20. Hàm số mũ và hàm số lôgarit',
    defaultWeight: 2,
    keywords: ['hàm số mũ', 'hàm số lôgarit', 'tập xác định', 'đồ thị hàm số mũ', 'đồng biến nghịch biến'],
  },
  {
    id: '11-2-b21',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Hàm số mũ và hàm số lôgarit',
    title: 'Bài 21. Phương trình, bất phương trình mũ và lôgarit',
    defaultWeight: 2,
    keywords: ['phương trình mũ', 'phương trình lôgarit', 'bất phương trình mũ', 'bất phương trình lôgarit', 'lãi kép'],
  },
  {
    id: '11-2-ch7',
    grade: '11',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Chương VII. Quan hệ vuông góc trong không gian',
    defaultWeight: 3,
    keywords: ['quan hệ vuông góc', 'đường thẳng vuông góc mặt phẳng', 'góc nhị diện', 'khoảng cách', 'thể tích khối chóp', 'khối lăng trụ'],
  },
  {
    id: '11-2-b22',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Bài 22. Hai đường thẳng vuông góc',
    defaultWeight: 2,
    keywords: ['góc giữa hai đường thẳng trong không gian', 'hai đường thẳng vuông góc'],
  },
  {
    id: '11-2-b23',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Bài 23. Đường thẳng vuông góc với mặt phẳng',
    defaultWeight: 2,
    keywords: ['đường thẳng vuông góc mặt phẳng', 'định lí ba đường vuông góc', 'chứng minh vuông góc'],
  },
  {
    id: '11-2-b24',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Bài 24. Phép chiếu vuông góc. Góc giữa đường thẳng và mặt phẳng',
    defaultWeight: 2,
    keywords: ['phép chiếu vuông góc', 'góc giữa đường thẳng và mặt phẳng', 'hình chiếu vuông góc'],
  },
  {
    id: '11-2-b25',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Bài 25. Hai mặt phẳng vuông góc',
    defaultWeight: 2,
    keywords: ['hai mặt phẳng vuông góc', 'góc nhị diện', 'góc phẳng nhị diện', 'hình lăng trụ đứng', 'hình chóp đều'],
  },
  {
    id: '11-2-b26',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Bài 26. Khoảng cách trong không gian',
    defaultWeight: 2,
    keywords: ['khoảng cách từ điểm đến mặt phẳng', 'khoảng cách giữa hai đường thẳng chéo nhau', 'đoạn vuông góc chung'],
  },
  {
    id: '11-2-b27',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Quan hệ vuông góc trong không gian',
    title: 'Bài 27. Thể tích khối đa diện',
    defaultWeight: 2,
    keywords: ['thể tích khối chóp', 'thể tích khối lăng trụ', 'thể tích khối chóp cụt đều'],
  },
  {
    id: '11-2-ch8',
    grade: '11',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Các quy tắc tính xác suất',
    title: 'Chương VIII. Các quy tắc tính xác suất',
    defaultWeight: 3,
    keywords: ['quy tắc tính xác suất', 'biến cố độc lập', 'biến cố xung khắc', 'quy tắc cộng', 'quy tắc nhân xác suất'],
  },
  {
    id: '11-2-b28',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Các quy tắc tính xác suất',
    title: 'Bài 28. Biến cố hợp, biến cố giao, biến cố độc lập',
    defaultWeight: 2,
    keywords: ['biến cố hợp', 'biến cố giao', 'biến cố độc lập', 'biến cố xung khắc'],
  },
  {
    id: '11-2-b29',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Các quy tắc tính xác suất',
    title: 'Bài 29. Công thức cộng xác suất',
    defaultWeight: 2,
    keywords: ['công thức cộng xác suất', 'hai biến cố xung khắc', 'P(A hợp B)'],
  },
  {
    id: '11-2-b30',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Các quy tắc tính xác suất',
    title: 'Bài 30. Công thức nhân xác suất cho hai biến cố độc lập',
    defaultWeight: 2,
    keywords: ['công thức nhân xác suất', 'biến cố độc lập', 'P(AB) = P(A)P(B)'],
  },
  {
    id: '11-2-ch9',
    grade: '11',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Đạo hàm',
    title: 'Chương IX. Đạo hàm',
    defaultWeight: 3,
    keywords: ['đạo hàm lớp 11', 'quy tắc tính đạo hàm', 'tiếp tuyến', 'đạo hàm cấp hai'],
  },
  {
    id: '11-2-b31',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Đạo hàm',
    title: 'Bài 31. Định nghĩa và ý nghĩa của đạo hàm',
    defaultWeight: 2,
    keywords: ['định nghĩa đạo hàm', 'ý nghĩa hình học', 'phương trình tiếp tuyến', 'vận tốc tức thời'],
  },
  {
    id: '11-2-b32',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Đạo hàm',
    title: 'Bài 32. Các quy tắc tính đạo hàm',
    defaultWeight: 2,
    keywords: ['quy tắc tính đạo hàm', 'đạo hàm hàm hợp', 'đạo hàm lượng giác', 'đạo hàm mũ lôgarit'],
  },
  {
    id: '11-2-b33',
    grade: '11',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Đạo hàm',
    title: 'Bài 33. Đạo hàm cấp hai',
    defaultWeight: 2,
    keywords: ['đạo hàm cấp hai', 'gia tốc tức thời', 'f"(x)'],
  },

  // ==================== LỚP 12 - HỌC KÌ I (3 CHƯƠNG · 10 BÀI) ====================
  {
    id: '12-1-ch1',
    grade: '12',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    title: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    defaultWeight: 3,
    keywords: ['đạo hàm', 'khảo sát hàm số', 'đồ thị', 'cực trị', 'đơn điệu', 'tiệm cận', 'gtln', 'gtnn'],
  },
  {
    id: '12-1-b1',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    title: 'Bài 1. Tính đơn điệu và cực trị của hàm số',
    defaultWeight: 2,
    keywords: ['đơn điệu', 'đồng biến', 'nghịch biến', 'cực trị', 'cực đại', 'cực tiểu', 'đạo hàm'],
  },
  {
    id: '12-1-b2',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    title: 'Bài 2. Giá trị lớn nhất và giá trị nhỏ nhất của hàm số',
    defaultWeight: 2,
    keywords: ['gtln', 'gtnn', 'max', 'min', 'giá trị lớn nhất', 'giá trị nhỏ nhất', 'tối ưu'],
  },
  {
    id: '12-1-b3',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    title: 'Bài 3. Đường tiệm cận của đồ thị hàm số',
    defaultWeight: 2,
    keywords: ['tiệm cận', 'tiệm cận đứng', 'tiệm cận ngang', 'tiệm cận xiên', 'tcđ', 'tcn', 'tcx'],
  },
  {
    id: '12-1-b4',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    title: 'Bài 4. Khảo sát sự biến thiên và vẽ đồ thị của hàm số',
    defaultWeight: 2,
    keywords: ['khảo sát', 'vẽ đồ thị', 'bảng biến thiên', 'hàm bậc ba', 'hàm phân thức'],
  },
  {
    id: '12-1-b5',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
    title: 'Bài 5. Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn',
    defaultWeight: 2,
    keywords: ['ứng dụng thực tiễn', 'tối ưu hóa', 'bài toán thực tế', 'chi phí', 'lợi nhuận', 'đạo hàm'],
  },
  {
    id: '12-1-ch2',
    grade: '12',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Vectơ và hệ trục tọa độ trong không gian',
    title: 'Chương II. Vectơ và hệ trục tọa độ trong không gian',
    defaultWeight: 3,
    keywords: ['vectơ không gian', 'hệ trục tọa độ', 'oxyz', 'tọa độ không gian'],
  },
  {
    id: '12-1-b6',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ và hệ trục tọa độ trong không gian',
    title: 'Bài 6. Vectơ trong không gian',
    defaultWeight: 2,
    keywords: ['vectơ trong không gian', 'quy tắc hình hộp', 'tích vô hướng không gian'],
  },
  {
    id: '12-1-b7',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ và hệ trục tọa độ trong không gian',
    title: 'Bài 7. Hệ trục tọa độ trong không gian',
    defaultWeight: 2,
    keywords: ['hệ trục tọa độ', 'oxyz', 'tọa độ điểm', 'tọa độ vectơ'],
  },
  {
    id: '12-1-b8',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Vectơ và hệ trục tọa độ trong không gian',
    title: 'Bài 8. Biểu thức tọa độ của các phép toán vectơ',
    defaultWeight: 2,
    keywords: ['biểu thức tọa độ', 'phép toán vectơ', 'trung điểm', 'trọng tâm', 'tích vô hướng oxyz'],
  },
  {
    id: '12-1-ch3',
    grade: '12',
    semester: '1',
    kind: 'chapter',
    chapterTitle: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
    title: 'Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
    defaultWeight: 3,
    keywords: ['mức độ phân tán', 'mẫu số liệu ghép nhóm', 'khoảng biến thiên', 'khoảng tứ phân vị', 'phương sai', 'độ lệch chuẩn'],
  },
  {
    id: '12-1-b9',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
    title: 'Bài 9. Khoảng biến thiên và khoảng tứ phân vị của mẫu số liệu ghép nhóm',
    defaultWeight: 2,
    keywords: ['khoảng biến thiên', 'khoảng tứ phân vị', 'tứ phân vị', 'ghép nhóm'],
  },
  {
    id: '12-1-b10',
    grade: '12',
    semester: '1',
    kind: 'lesson',
    chapterTitle: 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
    title: 'Bài 10. Phương sai và độ lệch chuẩn của mẫu số liệu ghép nhóm',
    defaultWeight: 2,
    keywords: ['phương sai', 'độ lệch chuẩn', 'mẫu số liệu ghép nhóm', 'thống kê'],
  },

  // ==================== LỚP 12 - HỌC KÌ II (3 CHƯƠNG · 9 BÀI) ====================
  {
    id: '12-2-ch4',
    grade: '12',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Nguyên hàm và tích phân',
    title: 'Chương IV. Nguyên hàm và tích phân',
    defaultWeight: 3,
    keywords: ['nguyên hàm', 'tích phân', 'diện tích hình phẳng', 'thể tích khối tròn xoay'],
  },
  {
    id: '12-2-b11',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Nguyên hàm và tích phân',
    title: 'Bài 11. Nguyên hàm',
    defaultWeight: 2,
    keywords: ['nguyên hàm', 'họ nguyên hàm', 'bảng nguyên hàm'],
  },
  {
    id: '12-2-b12',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Nguyên hàm và tích phân',
    title: 'Bài 12. Tích phân',
    defaultWeight: 2,
    keywords: ['tích phân', 'newton leibniz', 'tính chất tích phân'],
  },
  {
    id: '12-2-b13',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Nguyên hàm và tích phân',
    title: 'Bài 13. Ứng dụng hình học của tích phân',
    defaultWeight: 2,
    keywords: ['ứng dụng tích phân', 'diện tích hình phẳng', 'thể tích vật thể', 'khối tròn xoay'],
  },
  {
    id: '12-2-ch5',
    grade: '12',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Phương pháp tọa độ trong không gian',
    title: 'Chương V. Phương pháp tọa độ trong không gian',
    defaultWeight: 3,
    keywords: ['phương pháp tọa độ trong không gian', 'mặt phẳng', 'đường thẳng', 'mặt cầu', 'oxyz'],
  },
  {
    id: '12-2-b14',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong không gian',
    title: 'Bài 14. Phương trình mặt phẳng',
    defaultWeight: 2,
    keywords: ['phương trình mặt phẳng', 'vectơ pháp tuyến', 'khoảng cách đến mặt phẳng'],
  },
  {
    id: '12-2-b15',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong không gian',
    title: 'Bài 15. Phương trình đường thẳng trong không gian',
    defaultWeight: 2,
    keywords: ['phương trình đường thẳng', 'vectơ chỉ phương', 'tham số', 'chính tắc', 'góc trong không gian'],
  },
  {
    id: '12-2-b16',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong không gian',
    title: 'Bài 16. Công thức tính góc trong không gian',
    defaultWeight: 2,
    keywords: ['góc giữa hai đường thẳng', 'góc giữa đường thẳng và mặt phẳng', 'góc giữa hai mặt phẳng'],
  },
  {
    id: '12-2-b17',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Phương pháp tọa độ trong không gian',
    title: 'Bài 17. Phương trình mặt cầu',
    defaultWeight: 2,
    keywords: ['phương trình mặt cầu', 'tâm và bán kính mặt cầu', 'mặt cầu oxyz'],
  },
  {
    id: '12-2-ch6',
    grade: '12',
    semester: '2',
    kind: 'chapter',
    chapterTitle: 'Xác suất có điều kiện',
    title: 'Chương VI. Xác suất có điều kiện',
    defaultWeight: 3,
    keywords: ['xác suất có điều kiện', 'xác suất toàn phần', 'công thức bayes', 'sơ đồ hình cây'],
  },
  {
    id: '12-2-b18',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Xác suất có điều kiện',
    title: 'Bài 18. Xác suất có điều kiện',
    defaultWeight: 2,
    keywords: ['xác suất có điều kiện', 'công thức nhân xác suất'],
  },
  {
    id: '12-2-b19',
    grade: '12',
    semester: '2',
    kind: 'lesson',
    chapterTitle: 'Xác suất có điều kiện',
    title: 'Bài 19. Công thức xác suất toàn phần và công thức Bayes',
    defaultWeight: 2,
    keywords: ['xác suất toàn phần', 'công thức bayes', 'bayes', 'sơ đồ cây'],
  },
];

function stripVietnameseTones(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function filterMathCatalog(
  query: string,
  gradeFilter: Grade | 'all',
  semesterFilter: Semester | 'all',
  kindFilter: 'all' | 'chapter' | 'lesson' = 'all'
): CurriculumCatalogItem[] {
  const qNorm = stripVietnameseTones(query.trim());
  const qTokens = qNorm.split(/\s+/).filter(Boolean);

  return MATH_THPT_CATALOG.filter((item) => {
    if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false;
    if (semesterFilter !== 'all' && item.semester !== semesterFilter) return false;
    if (kindFilter !== 'all' && item.kind !== kindFilter) return false;

    if (qTokens.length === 0) return true;

    const searchable = stripVietnameseTones(
      `${item.title} ${item.chapterTitle} lớp ${item.grade} ${item.keywords.join(' ')}`
    );
    return qTokens.every((tok) => searchable.includes(tok));
  });
}

/**
 * Ánh xạ tên Chương hoặc Bài học bất kỳ về chủ đề chương chuẩn để sinh câu hỏi và bản đặc tả chính xác.
 */
export function resolveCanonicalChapterTopic(itemName: string): string {
  const norm = stripVietnameseTones(itemName);
  for (const item of MATH_THPT_CATALOG) {
    if (
      item.title === itemName ||
      item.chapterTitle === itemName ||
      stripVietnameseTones(item.title) === norm ||
      stripVietnameseTones(item.chapterTitle) === norm
    ) {
      return item.chapterTitle;
    }
  }

  // Lớp 10 - Học kì I
  if (norm.includes('menh de') || norm.includes('tap hop')) {
    return 'Mệnh đề và tập hợp';
  }
  if (
    norm.includes('bat phuong trinh bac nhat hai an') ||
    norm.includes('he bat phuong trinh') ||
    norm.includes('mien nghiem') ||
    norm.includes('quy hoach tuyen tinh')
  ) {
    return 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn';
  }
  if (
    norm.includes('he thuc luong trong tam giac') ||
    norm.includes('dinh li cosin') ||
    norm.includes('dinh li sin') ||
    norm.includes('giai tam giac')
  ) {
    return 'Hệ thức lượng trong tam giác';
  }
  if (norm.includes('khong ghep nhom') || norm.includes('so gan dung') || norm.includes('sai so')) {
    return 'Các số đặc trưng của mẫu số liệu không ghép nhóm';
  }

  // Lớp 10 - Học kì II
  if (
    norm.includes('ham so, do thi') ||
    norm.includes('ham so bac hai') ||
    norm.includes('tam thuc bac hai') ||
    norm.includes('bat phuong trinh bac hai')
  ) {
    return 'Hàm số, đồ thị và ứng dụng';
  }
  if (
    norm.includes('toa do trong mat phang') ||
    norm.includes('duong tron') ||
    norm.includes('ba duong conic') ||
    norm.includes('elip') ||
    norm.includes('hypebol') ||
    norm.includes('phuong trinh duong thang')
  ) {
    return 'Phương pháp tọa độ trong mặt phẳng';
  }
  if (
    norm.includes('dai so to hop') ||
    norm.includes('hoan vi') ||
    norm.includes('chinh hop') ||
    norm.includes('nhi thuc newton') ||
    norm.includes('quy tac dem')
  ) {
    return 'Đại số tổ hợp';
  }
  if (norm.includes('dinh nghia co dien') || norm.includes('xac suat co dien')) {
    return 'Tính xác suất theo định nghĩa cổ điển';
  }

  // Lớp 11 - Học kì I
  if (norm.includes('luong giac')) {
    return 'Hàm số lượng giác và phương trình lượng giác';
  }
  if (norm.includes('day so') || norm.includes('cap so cong') || norm.includes('cap so nhan')) {
    return 'Dãy số, cấp số cộng và cấp số nhân';
  }
  if (norm.includes('xu the trung tam')) {
    return 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm';
  }
  if (norm.includes('quan he song song') || norm.includes('phep chieu song song')) {
    return 'Quan hệ song song trong không gian';
  }

  // Lớp 11 - Học kì II
  if (norm.includes('gioi han') || norm.includes('ham so lien tuc')) {
    return 'Giới hạn, hàm số liên tục';
  }
  if (norm.includes('ham so mu') || norm.includes('logarit') || norm.includes('luy thua')) {
    return 'Hàm số mũ và hàm số lôgarit';
  }
  if (norm.includes('quan he vuong goc') || norm.includes('goc nhi dien')) {
    return 'Quan hệ vuông góc trong không gian';
  }
  if (
    norm.includes('quy tac tinh xac suat') ||
    norm.includes('bien co doc lap') ||
    norm.includes('bien co xung khac')
  ) {
    return 'Các quy tắc tính xác suất';
  }

  // Lớp 12 - Học kì I
  if (
    norm.includes('don dieu') ||
    norm.includes('cuc tri') ||
    norm.includes('gtln') ||
    norm.includes('gtnn') ||
    norm.includes('gia tri lon nhat') ||
    norm.includes('tiem can') ||
    norm.includes('khao sat') ||
    norm.includes('ung dung dao ham')
  ) {
    return 'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số';
  }
  if (
    norm.includes('he truc toa do') ||
    norm.includes('vecto trong khong gian') ||
    norm.includes('bieu thuc toa do') ||
    norm.includes('vecto va he truc toa do')
  ) {
    return 'Vectơ và hệ trục tọa độ trong không gian';
  }
  if (
    norm.includes('khoang bien thien') ||
    norm.includes('tu phan vi') ||
    norm.includes('phuong sai') ||
    norm.includes('do lech chuan') ||
    norm.includes('muc do phan tan')
  ) {
    return 'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm';
  }

  // Lớp 12 - Học kì II
  if (norm.includes('nguyen ham') || norm.includes('tich phan')) {
    return 'Nguyên hàm và tích phân';
  }
  if (
    norm.includes('mat phang') ||
    norm.includes('duong thang trong khong gian') ||
    norm.includes('mat cau') ||
    norm.includes('phuong phap toa do trong khong gian')
  ) {
    return 'Phương pháp tọa độ trong không gian';
  }
  if (
    norm.includes('xac suat co dieu kien') ||
    norm.includes('toan phan') ||
    norm.includes('bayes')
  ) {
    return 'Xác suất có điều kiện';
  }

  // Phân biệt "Đạo hàm" (Lớp 11) và "Vectơ" (Lớp 10) sau khi đã kiểm tra Lớp 12
  if (norm.includes('dao ham') || norm.includes('tiep tuyen')) {
    return 'Đạo hàm';
  }
  if (norm.includes('vecto') || norm.includes('tich vo huong')) {
    return 'Vectơ';
  }

  return itemName;
}

/**
 * Lấy danh sách các chương chuẩn của một Lớp + Học kì khi người dùng bấm "Thêm nhanh các chương HK này".
 */
export function getStandardChaptersFor(grade: Grade, semester: Semester): ChapterItem[] {
  const key = `${grade}|${semester}` as `${Grade}|${Semester}`;
  const names = CURRICULUM_DATA[key] ?? [];
  return names.map((name, idx) => ({
    id: `${grade}-${semester}-${idx}`,
    name,
    selected: true,
    weight: 3,
    isCustom: true,
  }));
}

/**
 * Mặc định không để sẵn 3 ô kiểm cố định mà để danh sách trống để giáo viên nhập từ khóa lọc & chọn chương, bài.
 */
export function createChaptersFor(_grade: Grade, _semester: Semester): ChapterItem[] {
  return [];
}

export function createDefaultExamConfig(
  gradeOverride?: Grade,
  semesterOverride?: Semester
): ExamConfig {
  const savedInfo = loadSavedGeneralInfo();
  const grade: Grade = gradeOverride ?? savedInfo?.grade ?? '12';
  const semester: Semester = semesterOverride ?? savedInfo?.semester ?? '1';

  return {
    school: savedInfo?.school ?? '',
    department: savedInfo?.department ?? '',
    schoolYear: savedInfo?.schoolYear ?? '2026 – 2027',
    grade,
    semester,
    examType: savedInfo?.examType ?? 'Cuối học kì',
    duration: savedInfo?.duration ?? 90,
    subject: savedInfo?.subject ?? 'Toán',
    chapters: createChaptersFor(grade, semester),
    part1Count: 12,
    part2Count: 4,
    part3Count: 6,
    part4Count: 0,
    part1Weight: 0.25,
    part2Weight: 1.0,
    part3Weight: 0.5,
    part4Weight: 1.0,
    ratioKnow: 30,
    ratioUnderstand: 40,
    ratioApply: 30,
  };
}
