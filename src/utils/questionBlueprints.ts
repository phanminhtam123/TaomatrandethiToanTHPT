import {
  AlignmentType,
  BorderStyle,
  Document,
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
  CognitiveLevel,
  ExamConfig,
  ExamPartKey,
  MatrixResult,
  QuestionBlueprintItem,
} from '../types/exam';
import { resolveCanonicalChapterTopic } from '../data/curriculum';
import { formatExamPeriodTitle } from './docxExport';
import { buildTextAndEquationRuns } from './mathEqn';
import { copyTextToClipboard, formatSemesterRoman, formatVNNumber } from './matrix';

const LEVELS: [CognitiveLevel, CognitiveLevel, CognitiveLevel] = ['Biết', 'Hiểu', 'Vận dụng'];
const BLUEPRINT_STORAGE_KEY = 'math_exam_matrix_blueprints_v1';

export interface FormTemplate {
  form: string;
  desc: string;
}

export function getPart1Template(
  rawChapter: string,
  level: CognitiveLevel,
  indexInLevel: number
): FormTemplate {
  const chapter = resolveCanonicalChapterTopic(rawChapter);
  const idx = indexInLevel % 3;

  // ==================== LỚP 10 - HỌC KÌ I ====================
  if (chapter === 'Mệnh đề và tập hợp') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết mệnh đề toán học và mệnh đề phủ định chứa lượng từ',
          desc: 'Xác định mệnh đề phủ định P̄ của mệnh đề chứa ký hiệu với mọi (∀) hoặc tồn tại (∃) trên tập số thực ℝ.',
        },
        {
          form: 'Biểu diễn tập hợp con của tập số thực dưới dạng khoảng, đoạn, nửa khoảng',
          desc: 'Chuyển tập hợp cho bởi tính chất đặc trưng A = {x ∈ ℝ | a ≤ x < b} sang ký hiệu nửa khoảng [a; b) hoặc đoạn [a; b].',
        },
        {
          form: 'Tính số tập hợp con của một tập hợp hữu hạn',
          desc: 'Áp dụng công thức 2ⁿ để tìm số tập hợp con của tập hợp hữu hạn gồm n phần tử cho trước.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Xác định tập hợp giao A ∩ B của hai tập con số thực',
          desc: 'Biểu diễn hai tập hợp A = [a; b] và B = (c; d] trên trục số để tìm tập hợp giao A ∩ B.',
        },
        {
          form: 'Xác định tập hợp hiệu A \\ B và hợp A ∪ B trên tập số thực',
          desc: 'Xác định phần tử thuộc tập hợp A nhưng không thuộc tập hợp B (hiệu A \\ B) hoặc hợp A ∪ B của hai khoảng, đoạn.',
        },
        {
          form: 'Liệt kê các phần tử nguyên của tập hợp nghiệm phương trình / bất phương trình',
          desc: 'Giải điều kiện xác định phần tử x ∈ ℤ của tập hợp và tính tổng hoặc số phần tử nguyên của tập hợp.',
        },
      ];
      return forms[idx];
    }
    const forms: FormTemplate[] = [
      {
        form: 'Vận dụng biểu đồ Ven giải bài toán thống kê học sinh tham gia câu lạc bộ',
        desc: 'Sử dụng công thức n(A ∪ B) = n(A) + n(B) − n(A ∩ B) để tính số lượng học sinh tham gia câu lạc bộ học thuật, thể thao.',
      },
      {
        form: 'Tìm điều kiện của tham số để hai tập hợp có giao khác rỗng hoặc là tập con',
        desc: 'Biện luận trên trục số điều kiện của tham số m để A ∩ B ≠ ∅ hoặc A ⊂ B.',
      },
    ];
    return forms[indexInLevel % forms.length];
  }

  if (chapter === 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết dạng bất phương trình bậc nhất hai ẩn ax + by ≤ c',
          desc: 'Phân biệt bất phương trình bậc nhất hai ẩn x, y với các bất phương trình chứa bậc hai hoặc tích xy.',
        },
        {
          form: 'Kiểm tra cặp số (x₀; y₀) là nghiệm của bất phương trình bậc nhất hai ẩn',
          desc: 'Thay trực tiếp tọa độ cặp số (x₀; y₀) vào bất phương trình ax + by ≤ c để xác định cặp số thuộc miền nghiệm.',
        },
        {
          form: 'Nhận biết hệ bất phương trình bậc nhất hai ẩn',
          desc: 'Nhận diện hệ gồm các bất phương trình bậc nhất hai ẩn x, y trong các phương án cho trước.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Xác định miền nghiệm của bất phương trình bậc nhất hai ẩn trên mặt phẳng Oxy',
          desc: 'Xác định nửa mặt phẳng bờ d: ax + by = c chứa điểm thử là miền nghiệm của bất phương trình.',
        },
        {
          form: 'Tìm điểm thuộc miền nghiệm của hệ bất phương trình bậc nhất hai ẩn',
          desc: 'Kiểm tra đồng thời các bất phương trình trong hệ để tìm điểm M(x₀; y₀) thuộc miền đa giác nghiệm.',
        },
        {
          form: 'Tính diện tích miền đa giác nghiệm của hệ bất phương trình bậc nhất hai ẩn',
          desc: 'Tìm tọa độ các đỉnh của miền tam giác nghiệm tạo bởi hệ bất phương trình với hai trục tọa độ và tính diện tích.',
        },
      ];
      return forms[idx];
    }
    const forms: FormTemplate[] = [
      {
        form: 'Tìm giá trị lớn nhất, nhỏ nhất của biểu thức F(x; y) = ax + by trên miền đa giác nghiệm',
        desc: 'Tính giá trị biểu thức mục tiêu F(x; y) = ax + by tại các đỉnh của miền đa giác nghiệm để kết luận GTLN, GTNN.',
      },
      {
        form: 'Bài toán quy hoạch tuyến tính tối ưu hóa lợi nhuận sản xuất thực tiễn',
        desc: 'Lập hệ bất phương trình bậc nhất hai ẩn từ giới hạn nguyên liệu / thời gian và tìm phương án sản xuất thu lợi nhuận cao nhất.',
      },
    ];
    return forms[indexInLevel % forms.length];
  }

  if (chapter === 'Hệ thức lượng trong tam giác') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết công thức định lí côsin và định lí sin trong tam giác',
          desc: 'Xác định hệ thức đúng của định lí côsin a² = b² + c² − 2bc·cos A hoặc định lí sin a/sin A = 2R.',
        },
        {
          form: 'Nhận biết công thức tính diện tích tam giác và giá trị lượng giác góc bù nhau',
          desc: 'Nhận diện công thức diện tích S = (1/2)bc·sin A, công thức Heron hoặc tính chất sin(180° − α) = sin α.',
        },
        {
          form: 'Tính giá trị lượng giác của góc đặc biệt từ 0° đến 180°',
          desc: 'Xác định giá trị biểu thức lượng giác chứa cos 120°, sin 150° hoặc hệ thức sin²α + cos²α = 1.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tính độ dài cạnh của tam giác bằng định lí côsin',
          desc: 'Cho tam giác ABC biết độ dài hai cạnh AB, AC và góc xen giữa A = 60°, áp dụng định lí côsin để tính cạnh BC.',
        },
        {
          form: 'Tính bán kính đường tròn ngoại tiếp R và diện tích tam giác bằng định lí sin',
          desc: 'Vận dụng công thức R = a/(2·sin A) và S = (1/2)bc·sin A để tính bán kính ngoại tiếp hoặc diện tích tam giác.',
        },
        {
          form: 'Tính số đo góc hoặc cosin góc của tam giác khi biết độ dài ba cạnh',
          desc: 'Áp dụng hệ quả định lí côsin cos A = (b² + c² − a²)/(2bc) để xác định góc của tam giác.',
        },
      ];
      return forms[idx];
    }
    const forms: FormTemplate[] = [
      {
        form: 'Vận dụng định lí côsin đo khoảng cách giữa hai địa điểm không tới trực tiếp được',
        desc: 'Giải bài toán thực tế đo khoảng cách giữa hai vị trí bên bờ hồ hoặc hai chân tháp từ góc ngắm và khoảng cách đo được.',
      },
      {
        form: 'Vận dụng công thức Heron tính diện tích mảnh đất và bán kính đường tròn nội tiếp',
        desc: 'Tính nửa chu vi p, diện tích S theo công thức Heron và bán kính r = S/p cho mảnh đất hình tam giác trong thực tế.',
      },
    ];
    return forms[indexInLevel % forms.length];
  }

  if (chapter === 'Vectơ') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết quy tắc ba điểm và quy tắc hiệu hai vectơ',
          desc: 'Áp dụng trực tiếp quy tắc cộng ba điểm AB⃗ + BC⃗ = AC⃗ hoặc quy tắc trừ AB⃗ − AC⃗ = CB⃗.',
        },
        {
          form: 'Nhận biết tính chất vectơ của trung điểm đoạn thẳng và trọng tâm tam giác',
          desc: 'Xác định đẳng thức vectơ đúng IA⃗ + IB⃗ = 0⃗ với trung điểm I hoặc GA⃗ + GB⃗ + GC⃗ = 0⃗ với trọng tâm G.',
        },
        {
          form: 'Nhận biết hai vectơ cùng phương, cùng hướng, bằng nhau trong hình bình hành',
          desc: 'Xác định cặp vectơ bằng nhau hoặc đối nhau trong hình bình hành ABCD.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Phân tích (biểu thị) một vectơ theo hai vectơ không cùng phương',
          desc: 'Biểu thị vectơ trung tuyến AM⃗ hoặc vectơ AG⃗ theo hai vectơ cạnh AB⃗ và AC⃗ của tam giác ABC.',
        },
        {
          form: 'Tính tích vô hướng của hai vectơ và độ dài vectơ tổng',
          desc: 'Áp dụng công thức u⃗ · v⃗ = |u⃗|·|v⃗|·cos(u⃗, v⃗) để tính tích vô hướng trong tam giác đều hoặc tam giác vuông.',
        },
        {
          form: 'Tính độ dài của vectơ tổng hoặc hiệu bằng quy tắc hình bình hành',
          desc: 'Tính độ dài |AB⃗ + AD⃗| hoặc |AB⃗ − AC⃗| trong hình chữ nhật, hình vuông có kích thước cho trước.',
        },
      ];
      return forms[idx];
    }
    const forms: FormTemplate[] = [
      {
        form: 'Vận dụng vectơ tính độ lớn hợp lực của hai lực đồng quy trong thực tiễn',
        desc: 'Tính độ lớn hợp lực |F₁⃗ + F₂⃗| của hai lực cùng tác dụng lên một vật dưới góc 60° hoặc 90°.',
      },
      {
        form: 'Vận dụng tích vô hướng tính công cơ học sinh ra bởi lực kéo',
        desc: 'Sử dụng công thức A = F⃗ · d⃗ = |F⃗|·|d⃗|·cos α để tính công cơ học khi lực kéo hợp với hướng dịch chuyển một góc α.',
      },
    ];
    return forms[indexInLevel % forms.length];
  }

  if (chapter === 'Các số đặc trưng của mẫu số liệu không ghép nhóm') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Tìm khoảng biến thiên R và mốt M₀ của mẫu số liệu không ghép nhóm',
          desc: 'Xác định giá trị lớn nhất, giá trị nhỏ nhất để tính khoảng biến thiên R = x_max − x_min hoặc tìm mốt M₀ của mẫu số liệu.',
        },
        {
          form: 'Tính số trung bình cộng x̄ của mẫu số liệu không ghép nhóm',
          desc: 'Tính trung bình cộng x̄ = (x₁ + x₂ + … + x_n)/n của một dãy số liệu thống kê thực tế.',
        },
        {
          form: 'Quy tắc làm tròn số gần đúng theo độ chính xác d cho trước',
          desc: 'Xác định hàng làm tròn phù hợp khi biết số gần đúng a và độ chính xác d.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tìm số trung vị M_e và các tứ phân vị Q₁, Q₂, Q₃ của mẫu số liệu không ghép nhóm',
          desc: 'Sắp xếp mẫu số liệu không giảm để tìm trung vị Q₂ và tứ phân vị thứ nhất Q₁, tứ phân vị thứ ba Q₃.',
        },
        {
          form: 'Tính khoảng tứ phân vị Δ_Q = Q₃ − Q₁ của mẫu số liệu không ghép nhóm',
          desc: 'Xác định Q₁, Q₃ của dãy số liệu không ghép nhóm và tính khoảng tứ phân vị Δ_Q = Q₃ − Q₁.',
        },
        {
          form: 'Tính phương sai s² và độ lệch chuẩn s của mẫu số liệu không ghép nhóm',
          desc: 'Tính số trung bình x̄ và áp dụng công thức phương sai s² = [(x₁ − x̄)² + … + (x_n − x̄)²]/n.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng khoảng tứ phân vị Δ_Q phát hiện giá trị ngoại lệ (bất thường)',
      desc: 'Tính ngưỡng dưới Q₁ − 1,5·Δ_Q và ngưỡng trên Q₃ + 1,5·Δ_Q để phát hiện giá trị ngoại lệ hoặc so sánh độ ổn định thực tế.',
    };
  }

  // ==================== LỚP 10 - HỌC KÌ II ====================
  if (chapter === 'Hàm số, đồ thị và ứng dụng') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Xác định tọa độ đỉnh và trục đối xứng của parabol y = ax² + bx + c',
          desc: 'Áp dụng công thức hoành độ đỉnh x_I = −b/(2a) và trục đối xứng x = −b/(2a) của hàm số bậc hai.',
        },
        {
          form: 'Tìm tập xác định của hàm số chứa căn thức hoặc phân thức',
          desc: 'Giải điều kiện biểu thức dưới dấu căn không âm hoặc mẫu thức khác 0 để tìm tập xác định D.',
        },
        {
          form: 'Nhận biết khoảng đồng biến, nghịch biến của hàm số bậc hai',
          desc: 'Dựa vào hệ số a và hoành độ đỉnh −b/(2a) để kết luận khoảng đồng biến, nghịch biến của hàm số bậc hai.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Xét dấu tam thức bậc hai và giải bất phương trình bậc hai một ẩn',
          desc: 'Tìm nghiệm của tam thức bậc hai f(x) = ax² + bx + c và áp dụng quy tắc xét dấu để tìm tập nghiệm bất phương trình.',
        },
        {
          form: 'Giải phương trình chứa căn thức quy về phương trình bậc hai',
          desc: 'Bình phương hai vế phương trình √(ax² + bx + c) = dx + e, giải phương trình bậc hai và thử lại nghiệm.',
        },
        {
          form: 'Xác định hàm số bậc hai khi biết đỉnh hoặc các điểm thuộc đồ thị',
          desc: 'Thiết lập hệ phương trình tìm hệ số a, b, c của parabol y = ax² + bx + c đi qua các điểm cho trước.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng hàm số bậc hai giải bài toán cổng vòm parabol / tối ưu doanh thu',
      desc: 'Mô hình hóa cổng chào hình parabol hoặc bài toán định giá bán hàng bằng hàm số bậc hai để tìm chiều cao hoặc doanh thu cực đại.',
    };
  }

  if (chapter === 'Phương pháp tọa độ trong mặt phẳng') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết vectơ pháp tuyến và vectơ chỉ phương của đường thẳng trong Oxy',
          desc: 'Từ phương trình tổng quát ax + by + c = 0 hoặc phương trình tham số, xác định vectơ pháp tuyến n⃗ hoặc vectơ chỉ phương u⃗.',
        },
        {
          form: 'Xác định tâm và bán kính của đường tròn từ phương trình cho trước',
          desc: 'Đọc tọa độ tâm I(a; b) và bán kính R từ phương trình đường tròn (x − a)² + (y − b)² = R².',
        },
        {
          form: 'Tính tọa độ vectơ, trung điểm đoạn thẳng và trọng tâm tam giác trong Oxy',
          desc: 'Áp dụng biểu thức tọa độ trong mặt phẳng Oxy để tìm tọa độ vectơ AB⃗ hoặc trung điểm I.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Viết phương trình đường thẳng và tính khoảng cách từ điểm đến đường thẳng',
          desc: 'Viết phương trình tổng quát của đường thẳng đi qua điểm, vuông góc/song song đường thẳng cho trước hoặc tính d(M, Δ).',
        },
        {
          form: 'Viết phương trình đường tròn khi biết tâm và điểm đi qua hoặc đường kính AB',
          desc: 'Tính bán kính R = IA hoặc tìm trung điểm AB để lập phương trình đường tròn chuẩn trong mặt phẳng Oxy.',
        },
        {
          form: 'Xác định các yếu tố tiêu điểm, tiêu cự, độ dài trục của elip',
          desc: 'Từ phương trình chính tắc x²/a² + y²/b² = 1 (a > b > 0), tính c = √(a² − b²) và tiêu cự 2c.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng phương trình đường tròn và ba đường cônic vào bài toán thực tiễn',
      desc: 'Xác định bán kính vùng phủ sóng trạm phát hoặc kích thước gương phản xạ parabol / mái vòm elip trong thực tế.',
    };
  }

  if (chapter === 'Đại số tổ hợp') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Vận dụng trực tiếp quy tắc cộng và quy tắc nhân',
          desc: 'Tính số cách chọn một công việc thực hiện theo các phương án độc lập (quy tắc cộng) hoặc nhiều công đoạn liên tiếp (quy tắc nhân).',
        },
        {
          form: 'Tính số hoán vị P_n, chỉnh hợp A_n^k và tổ hợp C_n^k',
          desc: 'Áp dụng công thức P_n = n!, chỉnh hợp A_n^k và tổ hợp C_n^k để tính số cách sắp xếp hoặc chọn phần tử.',
        },
        {
          form: 'Nhận biết số số hạng trong khai triển nhị thức Newton (a + b)ⁿ',
          desc: 'Xác định số số hạng và công thức số hạng tổng quát trong khai triển nhị thức Newton với n ≤ 5.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Đếm số tự nhiên lập được từ tập chữ số thỏa mãn điều kiện cho trước',
          desc: 'Sử dụng quy tắc nhân hoặc chỉnh hợp để đếm số tự nhiên có các chữ số đôi một khác nhau, số chẵn hoặc số lẻ.',
        },
        {
          form: 'Tìm hệ số của x^k trong khai triển nhị thức Newton (a + bx)ⁿ (n ∈ {4; 5})',
          desc: 'Viết khai triển nhị thức Newton bậc 4 hoặc bậc 5 và xác định hệ số của lũy thừa x^k.',
        },
        {
          form: 'Bài toán chọn tổ hợp có điều kiện từ nhiều nhóm đối tượng',
          desc: 'Kết hợp tổ hợp C_n^k và quy tắc nhân, quy tắc cộng để đếm số cách lập đoàn đại biểu hoặc chọn sản phẩm.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng tổ hợp – chỉnh hợp giải bài toán phân công và mật khẩu thực tế',
      desc: 'Giải quyết bài toán đếm có ràng buộc thực tế (lập mã PIN bảo mật, xếp chỗ ngồi, phân công đội hình thi đấu).',
    };
  }

  if (chapter === 'Tính xác suất theo định nghĩa cổ điển') {
    if (level === 'Biết') {
      return {
        form: 'Xác định số phần tử không gian mẫu n(Ω) và tính xác suất cổ điển cơ bản',
        desc: 'Tính số kết quả có thể xảy ra n(Ω) khi gieo xúc xắc, đồng xu hoặc rút một thẻ và tính P(A) = n(A)/n(Ω).',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính xác suất bằng tổ hợp và quy tắc biến cố đối P(A) = 1 − P(Ā)',
        desc: 'Sử dụng tổ hợp C_n^k để tính n(Ω), n(A) hoặc dùng biến cố đối Ā trong bài toán chọn quả cầu, chọn học sinh ngẫu nhiên.',
      };
    }
    return {
      form: 'Vận dụng xác suất cổ điển trong bài toán kiểm định chất lượng / thực tiễn',
      desc: 'Tính xác suất chọn ngẫu nhiên sản phẩm đạt chuẩn từ lô hàng hoặc xác suất trong tình huống thực tế.',
    };
  }

  // ==================== LỚP 11 - HỌC KÌ I ====================
  if (chapter === 'Hàm số lượng giác và phương trình lượng giác') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết tập giá trị và chu kì tuần hoàn của hàm số lượng giác',
          desc: 'Xác định tập giá trị T và chu kì tuần hoàn của các hàm số y = a·sin x + b hoặc y = cos(kx).',
        },
        {
          form: 'Đổi số đo góc từ độ sang radian và nhận biết công thức lượng giác cơ bản',
          desc: 'Chuyển đổi giữa độ và radian hoặc nhận biết công thức cộng, công thức nhân đôi lượng giác.',
        },
        {
          form: 'Nhận biết công thức nghiệm của phương trình lượng giác cơ bản',
          desc: 'Xác định họ nghiệm của phương trình sin x = a, cos x = a hoặc tan x = a tại các góc lượng giác đặc biệt.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tính giá trị biểu thức lượng giác khi biết một giá trị lượng giác của góc',
          desc: 'Sử dụng hệ thức sin²α + cos²α = 1 và công thức nhân đôi cos 2α = 2cos²α − 1 để tính giá trị lượng giác.',
        },
        {
          form: 'Giải phương trình lượng giác cơ bản và đếm số nghiệm trên một khoảng / đoạn',
          desc: 'Giải phương trình sin(ax + b) = m hoặc cos(ax + b) = m và tìm các nghiệm thuộc đoạn [0; 2π].',
        },
        {
          form: 'Tìm giá trị lớn nhất và giá trị nhỏ nhất của hàm số lượng giác',
          desc: 'Đánh giá −1 ≤ sin u ≤ 1 hoặc −1 ≤ cos u ≤ 1 để tìm GTLN, GTNN của hàm số lượng giác.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng hàm số và phương trình lượng giác vào bài toán dao động / vòng quay thực tế',
      desc: 'Mô hình hóa độ cao cabin vòng quay mặt trời hoặc mực nước thủy triều theo thời gian bằng hàm số lượng giác.',
    };
  }

  if (chapter === 'Dãy số, cấp số cộng và cấp số nhân') {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Tính số hạng của dãy số và công thức số hạng tổng quát cấp số cộng',
          desc: 'Áp dụng công thức u_n = u₁ + (n − 1)d để tính số hạng thứ n hoặc xác định công sai d của cấp số cộng.',
        },
        {
          form: 'Tính số hạng tổng quát và công bội q của cấp số nhân',
          desc: 'Áp dụng công thức u_n = u₁·q^(n−1) khi biết số hạng đầu u₁ và công bội q của cấp số nhân.',
        },
        {
          form: 'Nhận biết dãy số tăng, giảm hoặc bị chặn từ công thức số hạng tổng quát',
          desc: 'Tính các số hạng đầu u₁, u₂, u₃ của dãy số cho bởi công thức truy hồi hoặc công thức tường minh.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tính tổng S_n của n số hạng đầu tiên của cấp số cộng',
          desc: 'Sử dụng công thức S_n = n·[2u₁ + (n − 1)d]/2 để tính tổng n số hạng đầu của cấp số cộng.',
        },
        {
          form: 'Xác định u₁, công bội q và tổng S_n của cấp số nhân từ hệ điều kiện',
          desc: 'Thiết lập và giải hệ phương trình theo u₁ và q để tìm số hạng tổng quát hoặc tổng S_n của cấp số nhân.',
        },
        {
          form: 'Tìm vị trí của một số hạng cho trước trong cấp số cộng hoặc cấp số nhân',
          desc: 'Giải phương trình u_n = A để xác định số 주어진 là số hạng thứ mấy của cấp số.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng cấp số cộng và cấp số nhân giải bài toán xếp tầng / tăng trưởng thực tế',
      desc: 'Tính tổng số ghế trong khán đài xếp theo cấp số cộng hoặc bài toán lãi kép, tăng trưởng theo cấp số nhân.',
    };
  }

  if (chapter === 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm') {
    if (level === 'Biết') {
      return {
        form: 'Xác định giá trị đại diện, cỡ mẫu và nhóm chứa mốt của mẫu số liệu ghép nhóm',
        desc: 'Tính giá trị đại diện c_i = (a_i + a_{i+1})/2 và xác định nhóm có tần số lớn nhất (nhóm chứa mốt) từ bảng tần số ghép nhóm.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính số trung bình cộng x̄, trung vị M_e và tứ phân vị của mẫu số liệu ghép nhóm',
        desc: 'Áp dụng công thức số trung bình cộng x̄ hoặc công thức nội suy trung vị M_e, tứ phân vị Q₁, Q₃ cho mẫu số liệu ghép nhóm.',
      };
    }
    return {
      form: 'Vận dụng mốt M₀ và tứ phân vị để phân tích kết quả khảo sát thực tiễn',
      desc: 'Tính mốt M₀ hoặc tứ phân vị Q₃ để xác định ngưỡng phân loại thu nhập, điểm thưởng hoặc năng suất thực tế.',
    };
  }

  if (chapter === 'Quan hệ song song trong không gian') {
    if (level === 'Biết') {
      return {
        form: 'Nhận biết vị trí tương đối giữa các đường thẳng và mặt phẳng trong không gian',
        desc: 'Xác định điều kiện đường thẳng song song với mặt phẳng, hai mặt phẳng song song hoặc giao tuyến của hai mặt phẳng.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Xác định giao tuyến hai mặt phẳng và chứng minh đường thẳng song song mặt phẳng',
        desc: 'Vận dụng tính chất đường trung bình của tam giác trong hình chóp S.ABCD để tìm giao tuyến song song hoặc tỉ số đoạn thẳng.',
      };
    }
    return {
      form: 'Vận dụng định lí Thales trong không gian tính diện tích thiết diện song song',
      desc: 'Xác định thiết diện của hình chóp hoặc hình lăng trụ cắt bởi mặt phẳng song song và tính chu vi, diện tích thiết diện.',
    };
  }

  // ==================== LỚP 11 - HỌC KÌ II ====================
  if (chapter === 'Giới hạn, hàm số liên tục') {
    if (level === 'Biết') {
      return {
        form: 'Tính giới hạn cơ bản của dãy số và giới hạn hữu hạn của hàm số tại một điểm',
        desc: 'Áp dụng các giới hạn cơ bản lim(1/n^k) = 0, lim qⁿ = 0 (|q| < 1) hoặc thay trực tiếp giá trị x = x₀ vào hàm đa thức.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Khử dạng vô định 0/0, ∞/∞ và tìm tham số để hàm số liên tục tại một điểm',
        desc: 'Phân tích tử và mẫu thành nhân tử để tính lim_{x→x₀} f(x) và giải điều kiện lim_{x→x₀} f(x) = f(x₀).',
      };
    }
    return {
      form: 'Vận dụng tổng cấp số nhân lùi vô hạn và hàm số liên tục vào bài toán thực tế',
      desc: 'Áp dụng công thức S = u₁/(1 − q) (|q| < 1) để tính tổng quãng đường quả bóng nảy hoặc tổng diện tích hình học vô hạn.',
    };
  }

  if (chapter === 'Hàm số mũ và hàm số lôgarit') {
    if (level === 'Biết') {
      return {
        form: 'Tính giá trị biểu thức lũy thừa, lôgarit và tìm tập xác định hàm số lôgarit',
        desc: 'Áp dụng quy tắc log_a(b^α) = α·log_a(b), log_a(xy) = log_a(x) + log_a(y) và tìm điều kiện xác định u(x) > 0.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Giải phương trình, bất phương trình mũ và lôgarit cơ bản',
        desc: 'Đưa về cùng cơ số để giải phương trình a^f(x) = a^b, log_a f(x) = b và chú ý chiều biến thiên theo cơ số a.',
      };
    }
    return {
      form: 'Vận dụng công thức lãi kép ngân hàng và tăng trưởng mũ – lôgarit thực tiễn',
      desc: 'Sử dụng công thức A = P(1 + r)ⁿ để tính số tiền cả gốc lẫn lãi hoặc thời gian gửi tiết kiệm tối thiểu.',
    };
  }

  if (chapter === 'Quan hệ vuông góc trong không gian') {
    if (level === 'Biết') {
      return {
        form: 'Nhận biết đường thẳng vuông góc với mặt phẳng và công thức thể tích khối đa diện',
        desc: 'Xác định đường thẳng vuông góc mặt phẳng trong hình chóp có cạnh bên SA ⊥ (ABCD) và công thức V = (1/3)S_đáy·h.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính góc giữa đường thẳng và mặt phẳng, khoảng cách và thể tích khối chóp',
        desc: 'Xác định hình chiếu vuông góc để tính góc giữa cạnh bên và mặt đáy, khoảng cách từ chân đường cao và thể tích khối chóp.',
      };
    }
    return {
      form: 'Vận dụng khoảng cách và thể tích khối chóp, lăng trụ giải bài toán thực tế',
      desc: 'Tính thể tích lều trại, bồn chứa hình lăng trụ/chóp cụt hoặc chiều cao mái nhà trong kiến trúc thực tế.',
    };
  }

  if (chapter === 'Các quy tắc tính xác suất') {
    if (level === 'Biết') {
      return {
        form: 'Nhận biết biến cố xung khắc, biến cố độc lập và công thức cộng, nhân xác suất',
        desc: 'Áp dụng trực tiếp P(A ∪ B) = P(A) + P(B) cho hai biến cố xung khắc hoặc P(AB) = P(A)·P(B) cho hai biến cố độc lập.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính xác suất của biến cố hợp và biến cố giao của hai biến cố độc lập',
        desc: 'Sử dụng quy tắc cộng tổng quát P(A ∪ B) = P(A) + P(B) − P(AB) kết hợp quy tắc nhân cho hai biến cố độc lập.',
      };
    }
    return {
      form: 'Vận dụng quy tắc cộng và nhân xác suất đánh giá độ tin cậy hệ thống thực tế',
      desc: 'Tính xác suất hệ thống mạch điện hoạt động hoặc xác suất ít nhất một xạ thủ / thiết bị hoạt động thành công.',
    };
  }

  if (chapter === 'Đạo hàm') {
    if (level === 'Biết') {
      return {
        form: 'Tính đạo hàm của hàm đa thức, căn thức, lượng giác cơ bản',
        desc: 'Áp dụng bảng đạo hàm các hàm số sơ cấp và quy tắc đạo hàm của tổng, hiệu để tính f\'(x) và f\'(x₀).',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Viết phương trình tiếp tuyến của đồ thị hàm số và tính đạo hàm cấp hai',
        desc: 'Tính hệ số góc k = f\'(x₀) để viết phương trình tiếp tuyến y = f\'(x₀)(x − x₀) + y₀ hoặc tính đạo hàm cấp hai f\'\'(x).',
      };
    }
    return {
      form: 'Vận dụng ý nghĩa cơ học của đạo hàm tính vận tốc và gia tốc tức thời',
      desc: 'Từ phương trình chuyển động s(t), tính vận tốc tức thời v(t) = s\'(t) và gia tốc tức thời a(t) = s\'\'(t) của vật chuyển động.',
    };
  }

  // ==================== LỚP 12 - HỌC KÌ I ====================
  if (chapter.includes('Ứng dụng đạo hàm')) {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết khoảng đơn điệu và đạo hàm của hàm số bậc ba',
          desc: 'Tính đạo hàm y\' của hàm số bậc ba hoặc đọc bảng biến thiên để xác định khoảng đồng biến, nghịch biến.',
        },
        {
          form: 'Nhận biết điểm cực trị, giá trị cực trị của hàm số',
          desc: 'Xác định điểm cực đại, điểm cực tiểu hoặc giá trị cực trị của hàm số dựa vào đạo hàm f\'(x).',
        },
        {
          form: 'Nhận biết đường tiệm cận đứng và tiệm cận ngang của đồ thị hàm phân thức',
          desc: 'Tìm phương trình đường tiệm cận đứng x = −d/c và tiệm cận ngang y = a/c của đồ thị hàm số y = (ax + b)/(cx + d).',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tìm khoảng đồng biến, nghịch biến của hàm số bằng đạo hàm',
          desc: 'Tính đạo hàm y\' = f\'(x), giải phương trình f\'(x) = 0 và xét dấu đạo hàm để kết luận khoảng đơn điệu.',
        },
        {
          form: 'Tìm giá trị lớn nhất, giá trị nhỏ nhất của hàm số trên một đoạn [a; b]',
          desc: 'Tính đạo hàm và so sánh giá trị hàm số tại các điểm dừng thuộc (a; b) với hai đầu mút f(a), f(b) để tìm max, min.',
        },
        {
          form: 'Xác định đường tiệm cận xiên của đồ thị hàm phân thức bậc hai trên bậc nhất',
          desc: 'Chia đa thức y = (ax² + bx + c)/(x + d) = ax + m + r/(x + d) để xác định phương trình tiệm cận xiên y = ax + m.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Bài toán tối ưu hóa chi phí / lợi nhuận thực tiễn bằng đạo hàm',
      desc: 'Thiết lập hàm mục tiêu biểu diễn chi phí, lợi nhuận hoặc kích thước hình học và dùng đạo hàm tìm giá trị tối ưu.',
    };
  }

  if (chapter.includes('Vectơ và hệ trục tọa độ trong không gian')) {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Xác định tọa độ của vectơ từ biểu thức phân tích theo ba vectơ đơn vị i⃗, j⃗, k⃗',
          desc: 'Từ biểu thức u⃗ = x·i⃗ + y·j⃗ + z·k⃗, suy ra tọa độ u⃗ = (x; y; z) trong hệ trục tọa độ Oxyz.',
        },
        {
          form: 'Tính tọa độ vectơ AB⃗ khi biết tọa độ hai điểm đầu mút A và B',
          desc: 'Áp dụng công thức AB⃗ = (x_B − x_A; y_B − y_A; z_B − z_A) trong không gian Oxyz.',
        },
        {
          form: 'Nhận biết quy tắc hình hộp và tọa độ hình chiếu của điểm trên trục / mặt phẳng tọa độ',
          desc: 'Xác định vectơ tổng theo quy tắc hình hộp hoặc tìm tọa độ hình chiếu vuông góc của điểm M lên mặt phẳng (Oxy).',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tính tọa độ trung điểm đoạn thẳng và trọng tâm tam giác trong không gian Oxyz',
          desc: 'Vận dụng công thức tọa độ trung điểm I của đoạn thẳng AB hoặc trọng tâm G của tam giác ABC trong Oxyz.',
        },
        {
          form: 'Tính tích vô hướng, độ dài đoạn thẳng và cosin góc giữa hai vectơ trong Oxyz',
          desc: 'Tính tích vô hướng u⃗ · v⃗ = x₁x₂ + y₁y₂ + z₁z₂ và độ dài |u⃗| = √(x² + y² + z²) trong không gian Oxyz.',
        },
        {
          form: 'Tìm tọa độ đỉnh thứ tư của hình bình hành trong không gian Oxyz',
          desc: 'Sử dụng điều kiện hai vectơ bằng nhau AB⃗ = DC⃗ để tìm tọa độ đỉnh D của hình bình hành ABCD.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Ứng dụng tọa độ vectơ tính công cơ học hoặc hợp lực trong không gian 3 chiều',
      desc: 'Mô hình hóa lực tác dụng F⃗ và độ dịch chuyển d⃗ bằng tọa độ trong Oxyz để tính công A = F⃗ · d⃗ hoặc độ lớn hợp lực.',
    };
  }

  if (chapter.includes('mức độ phân tán của mẫu số liệu ghép nhóm')) {
    if (level === 'Biết') {
      return {
        form: 'Tính khoảng biến thiên R từ bảng tần số ghép nhóm',
        desc: 'Xác định đầu mút trái của nhóm đầu tiên và đầu mút phải của nhóm cuối cùng để tính khoảng biến thiên R = a_{k+1} − a₁.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính tứ phân vị Q₁, Q₃ và khoảng tứ phân vị Δ_Q của mẫu số liệu ghép nhóm',
        desc: 'Xác định nhóm chứa tứ phân vị thứ nhất Q₁, tứ phân vị thứ ba Q₃ và tính khoảng tứ phân vị Δ_Q = Q₃ − Q₁.',
      };
    }
    return {
      form: 'Tính và so sánh độ phân tán qua phương sai s² và độ lệch chuẩn s của mẫu số liệu ghép nhóm',
      desc: 'Tính phương sai s², độ lệch chuẩn s của mẫu số liệu ghép nhóm thực tế để đánh giá mức độ đồng đều, ổn định.',
    };
  }

  // ==================== LỚP 12 - HỌC KÌ II ====================
  if (chapter.includes('Nguyên hàm và tích phân')) {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Tìm họ nguyên hàm của hàm đa thức và hàm số sơ cấp cơ bản',
          desc: 'Áp dụng bảng nguyên hàm cơ bản ∫xⁿdx = x^(n+1)/(n + 1) + C và tính chất tuyến tính để tìm họ nguyên hàm.',
        },
        {
          form: 'Sử dụng tính chất tuyến tính của tích phân xác định',
          desc: 'Áp dụng tính chất ∫[a·f(x) + b·g(x)]dx và tính chất chèn cận của tích phân xác định.',
        },
        {
          form: 'Nhận biết công thức diện tích hình phẳng và thể tích khối tròn xoay bằng tích phân',
          desc: 'Xác định công thức diện tích S = ∫|f(x) − g(x)|dx hoặc thể tích V = π∫[f(x)]²dx trên đoạn [a; b].',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Tính tích phân xác định bằng công thức Newton – Leibniz',
          desc: 'Tìm nguyên hàm F(x) của hàm số dưới dấu tích phân và tính I = F(b) − F(a).',
        },
        {
          form: 'Tìm nguyên hàm F(x) thỏa mãn điều kiện giá trị ban đầu F(x₀) = y₀',
          desc: 'Tìm họ nguyên hàm F(x) + C, thay điều kiện F(x₀) = y₀ để tìm hằng số C và tính giá trị F(x₁).',
        },
        {
          form: 'Tính diện tích hình phẳng giới hạn bởi đồ thị hàm số và trục hoành',
          desc: 'Thiết lập và tính tích phân xác định diện tích hình phẳng giới hạn bởi y = f(x), trục Ox và hai đường thẳng x = a, x = b.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Ứng dụng tích phân tính quãng đường vật chuyển động từ hàm vận tốc v(t)',
      desc: 'Tính quãng đường S = ∫v(t)dt mà vật di chuyển được trong khoảng thời gian từ t₁ đến t₂.',
    };
  }

  if (chapter.includes('Phương pháp tọa độ trong không gian')) {
    if (level === 'Biết') {
      const forms: FormTemplate[] = [
        {
          form: 'Nhận biết vectơ pháp tuyến của mặt phẳng từ phương trình tổng quát',
          desc: 'Đọc tọa độ vectơ pháp tuyến n⃗ = (A; B; C) từ phương trình mặt phẳng Ax + By + Cz + D = 0.',
        },
        {
          form: 'Nhận biết vectơ chỉ phương của đường thẳng trong không gian Oxyz',
          desc: 'Xác định vectơ chỉ phương u⃗ = (a; b; c) từ phương trình chính tắc hoặc phương trình tham số của đường thẳng.',
        },
        {
          form: 'Xác định tọa độ tâm I và bán kính R của mặt cầu trong không gian Oxyz',
          desc: 'Từ phương trình (x − a)² + (y − b)² + (z − c)² = R², xác định tâm I(a; b; c) và bán kính R.',
        },
      ];
      return forms[idx];
    }
    if (level === 'Hiểu') {
      const forms: FormTemplate[] = [
        {
          form: 'Viết phương trình mặt phẳng đi qua một điểm và có vectơ pháp tuyến cho trước',
          desc: 'Áp dụng công thức A(x − x₀) + B(y − y₀) + C(z − z₀) = 0 để lập phương trình tổng quát của mặt phẳng.',
        },
        {
          form: 'Tính khoảng cách từ một điểm đến một mặt phẳng trong không gian Oxyz',
          desc: 'Áp dụng công thức d(M, (P)) = |Ax₀ + By₀ + Cz₀ + D| / √(A² + B² + C²) để tính khoảng cách.',
        },
        {
          form: 'Viết phương trình mặt cầu có tâm I và đi qua điểm A hoặc có đường kính AB',
          desc: 'Tính bán kính R = IA để viết phương trình mặt cầu trong không gian Oxyz.',
        },
      ];
      return forms[idx];
    }
    return {
      form: 'Vận dụng phương trình mặt cầu và khoảng cách giải bài toán vùng phủ sóng 3D',
      desc: 'Thiết lập phương trình mặt cầu mô tả vùng phủ sóng radar/trạm phát và kiểm tra vị trí thiết bị trong không gian thực tế.',
    };
  }

  if (chapter.includes('Xác suất có điều kiện')) {
    if (level === 'Biết') {
      return {
        form: 'Tính xác suất có điều kiện P(A|B) từ công thức định nghĩa',
        desc: 'Áp dụng trực tiếp công thức P(A|B) = P(AB) / P(B) khi biết xác suất biến cố giao và xác suất biến cố điều kiện.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Áp dụng công thức nhân xác suất và công thức xác suất toàn phần',
        desc: 'Phân tích phép thử hai giai đoạn bằng sơ đồ hình cây và tính P(A) = P(B)·P(A|B) + P(B̄)·P(A|B̄).',
      };
    }
    return {
      form: 'Vận dụng công thức Bayes trong bài toán kiểm định chất lượng / chẩn đoán y khoa',
      desc: 'Tính xác suất hậu nghiệm bằng công thức Bayes để xác định tỉ lệ sản phẩm từ từng dây chuyền hoặc độ tin cậy xét nghiệm.',
    };
  }

  return {
    form: `Câu hỏi trắc nghiệm mức độ ${level} thuộc chủ đề "${chapter}"`,
    desc: `Kiểm tra kiến thức và kỹ năng giải toán chuẩn Chương trình GDPT 2018 ở mức độ ${level} thuộc nội dung "${chapter}".`,
  };
}

export function getPart2Template(
  rawChapter: string,
  levels: [CognitiveLevel, CognitiveLevel, CognitiveLevel, CognitiveLevel],
  indexInChapter = 0
): FormTemplate {
  const chapter = resolveCanonicalChapterTopic(rawChapter);
  const levelStr = `ý a) [${levels[0]}], ý b) [${levels[1]}], ý c) [${levels[2]}], ý d) [${levels[3]}]`;

  if (chapter === 'Mệnh đề và tập hợp') {
    if (indexInChapter % 2 === 0) {
      return {
        form: 'Các phép toán giao, hợp, hiệu và đếm phần tử nguyên trên hai tập con số thực (4 mệnh đề a, b, c, d)',
        desc: `Cho hai tập hợp số thực A = [a; b] và B = (c; d]. Xét 4 mệnh đề (${levelStr}): số phần tử nguyên của A, tập giao A ∩ B, tập hợp A ∪ B và tập hiệu A \\ B.`,
      };
    }
    return {
      form: 'Bài toán biểu đồ Ven thống kê học sinh đăng ký câu lạc bộ / cuộc thi (4 mệnh đề a, b, c, d)',
      desc: `Cho số liệu khảo sát học sinh lớp 10 tham gia hai câu lạc bộ học thuật. Xét 4 mệnh đề (${levelStr}): số học sinh chỉ tham gia một CLB, tham gia ít nhất một CLB và không tham gia CLB nào.`,
    };
  }

  if (chapter === 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn') {
    if (indexInChapter % 2 === 0) {
      return {
        form: 'Phân tích miền nghiệm của bất phương trình bậc nhất hai ẩn ax + by ≤ c (4 mệnh đề a, b, c, d)',
        desc: `Cho bất phương trình bậc nhất hai ẩn trên mặt phẳng Oxy. Xét 4 mệnh đề (${levelStr}): đường thẳng bờ, kiểm tra gốc tọa độ O(0; 0), kiểm tra nghiệm (x₀; y₀) và diện tích tam giác miền nghiệm.`,
      };
    }
    return {
      form: 'Hệ bất phương trình bậc nhất hai ẩn và bài toán tối ưu lợi nhuận F(x; y) = ax + by (4 mệnh đề a, b, c, d)',
      desc: `Cho bài toán sản xuất dẫn đến hệ bất phương trình bậc nhất hai ẩn. Xét 4 mệnh đề (${levelStr}): kiểm tra phương án khả thi, các đỉnh miền đa giác nghiệm và giá trị lợi nhuận lớn nhất.`,
    };
  }

  if (chapter === 'Hệ thức lượng trong tam giác') {
    if (indexInChapter % 2 === 0) {
      return {
        form: 'Giải tam giác khi biết hai cạnh và góc xen giữa bằng định lí côsin, định lí sin (4 mệnh đề a, b, c, d)',
        desc: `Cho tam giác ABC biết AB, AC và góc A = 60°. Xét 4 mệnh đề (${levelStr}): công thức định lí côsin, độ dài cạnh BC, diện tích S và bán kính đường tròn ngoại tiếp R.`,
      };
    }
    return {
      form: 'Tính diện tích, bán kính ngoại tiếp R, nội tiếp r của tam giác khi biết độ dài ba cạnh (4 mệnh đề a, b, c, d)',
      desc: `Cho tam giác ABC biết độ dài ba cạnh a, b, c. Xét 4 mệnh đề (${levelStr}): nửa chu vi p, diện tích S theo công thức Heron, cosin góc lớn nhất và bán kính đường tròn nội tiếp r = S/p.`,
    };
  }

  if (chapter === 'Vectơ') {
    if (indexInChapter % 2 === 0) {
      return {
        form: 'Các phép toán vectơ, trung tuyến, trọng tâm và tích vô hướng trong tam giác đều (4 mệnh đề a, b, c, d)',
        desc: `Cho tam giác đều ABC có cạnh a, trung điểm M và trọng tâm G. Xét 4 mệnh đề (${levelStr}): quy tắc ba điểm, tính chất trung điểm, tích vô hướng AB⃗ · AC⃗ và độ dài vectơ tổng |AB⃗ + AC⃗|.`,
      };
    }
    return {
      form: 'Quy tắc hình bình hành, độ dài vectơ và tích vô hướng trong hình vuông ABCD (4 mệnh đề a, b, c, d)',
      desc: `Cho hình vuông ABCD cạnh a có tâm O. Xét 4 mệnh đề (${levelStr}): hai vectơ bằng nhau, độ dài |AB⃗ + AD⃗|, tích vô hướng hai vectơ và đẳng thức vectơ tâm đối xứng.`,
    };
  }

  if (chapter === 'Các số đặc trưng của mẫu số liệu không ghép nhóm') {
    return {
      form: 'Phân tích số trung bình, trung vị, tứ phân vị Q₁, Q₂, Q₃ và khoảng tứ phân vị của mẫu số liệu không ghép nhóm (4 mệnh đề a, b, c, d)',
      desc: `Cho mẫu số liệu không ghép nhóm thực tế. Xét 4 mệnh đề (${levelStr}): khoảng biến thiên R, số trung bình cộng x̄, trung vị M_e và khoảng tứ phân vị Δ_Q = Q₃ − Q₁.`,
    };
  }

  if (chapter === 'Hàm số, đồ thị và ứng dụng') {
    return {
      form: 'Khảo sát hàm số bậc hai y = ax² + bx + c và xét dấu tam thức bậc hai (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số bậc hai y = f(x) = ax² + bx + c. Xét 4 mệnh đề (${levelStr}): tọa độ đỉnh I và trục đối xứng, khoảng đồng biến – nghịch biến, nghiệm và bảng xét dấu của f(x).`,
    };
  }

  if (chapter === 'Phương pháp tọa độ trong mặt phẳng') {
    return {
      form: 'Phương trình đường thẳng, khoảng cách và phương trình đường tròn trong mặt phẳng Oxy (4 mệnh đề a, b, c, d)',
      desc: `Cho điểm I và đường thẳng Δ trong mặt phẳng Oxy. Xét 4 mệnh đề (${levelStr}): vectơ pháp tuyến của Δ, khoảng cách d(I, Δ), phương trình đường tròn tâm I tiếp xúc Δ và vị trí tương đối.`,
    };
  }

  if (chapter === 'Đại số tổ hợp') {
    return {
      form: 'Hoán vị, chỉnh hợp, tổ hợp và khai triển nhị thức Newton (4 mệnh đề a, b, c, d)',
      desc: `Cho tập hợp phần tử hoặc biểu thức nhị thức Newton (a + bx)ⁿ (n ≤ 5). Xét 4 mệnh đề (${levelStr}): số hoán vị, số cách chọn tổ hợp, số số hạng khai triển và hệ số của x^k.`,
    };
  }

  if (chapter === 'Tính xác suất theo định nghĩa cổ điển') {
    return {
      form: 'Không gian mẫu và tính xác suất cổ điển trong bài toán chọn ngẫu nhiên (4 mệnh đề a, b, c, d)',
      desc: `Cho hộp chứa các quả cầu hoặc danh sách học sinh chọn ngẫu nhiên. Xét 4 mệnh đề (${levelStr}): số phần tử không gian mẫu n(Ω), số kết quả thuận lợi n(A), xác suất P(A) và xác suất biến cố đối.`,
    };
  }

  if (chapter === 'Hàm số lượng giác và phương trình lượng giác') {
    return {
      form: 'Khảo sát tập giá trị, chu kì và nghiệm của phương trình lượng giác (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số lượng giác y = f(x). Xét 4 mệnh đề (${levelStr}): tập xác định và chu kì tuần hoàn, giá trị lớn nhất – nhỏ nhất, công thức nghiệm và số nghiệm trên đoạn [0; 2π].`,
    };
  }

  if (chapter === 'Dãy số, cấp số cộng và cấp số nhân') {
    return {
      form: 'Số hạng tổng quát và tổng n số hạng đầu của cấp số cộng / cấp số nhân (4 mệnh đề a, b, c, d)',
      desc: `Cho cấp số cộng hoặc cấp số nhân xác định bởi các điều kiện ban đầu. Xét 4 mệnh đề (${levelStr}): công sai d (hoặc công bội q), số hạng u_k, tổng S_n và bài toán ứng dụng.`,
    };
  }

  if (chapter === 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm') {
    return {
      form: 'Tính số trung bình cộng, nhóm chứa mốt, trung vị và tứ phân vị của mẫu số liệu ghép nhóm (4 mệnh đề a, b, c, d)',
      desc: `Cho bảng tần số ghép nhóm khảo sát thực tế. Xét 4 mệnh đề (${levelStr}): cỡ mẫu và giá trị đại diện, số trung bình cộng x̄, nhóm chứa mốt M₀ và trung vị M_e.`,
    };
  }

  if (chapter === 'Quan hệ song song trong không gian') {
    return {
      form: 'Giao tuyến hai mặt phẳng, đường thẳng song song mặt phẳng và thiết diện hình chóp S.ABCD (4 mệnh đề a, b, c, d)',
      desc: `Cho hình chóp S.ABCD có đáy ABCD là hình bình hành và các trung điểm cạnh. Xét 4 mệnh đề (${levelStr}): giao tuyến hai mặt phẳng, chứng minh đường thẳng song song mặt phẳng, hai mặt phẳng song song và tỉ số diện tích thiết diện.`,
    };
  }

  if (chapter === 'Giới hạn, hàm số liên tục') {
    return {
      form: 'Tính giới hạn hàm số và xét tính liên tục của hàm số tại một điểm (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số f(x) xác định từng khoảng tại x = x₀. Xét 4 mệnh đề (${levelStr}): giá trị f(x₀), giới hạn lim_{x→x₀} f(x), điều kiện liên tục và áp dụng định lí giá trị trung gian.`,
    };
  }

  if (chapter === 'Hàm số mũ và hàm số lôgarit') {
    return {
      form: 'Khảo sát hàm số, phương trình và bất phương trình mũ – lôgarit (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số và phương trình mũ – lôgarit. Xét 4 mệnh đề (${levelStr}): tập xác định, tính đơn điệu, nghiệm của phương trình và tập nghiệm của bất phương trình.`,
    };
  }

  if (chapter === 'Quan hệ vuông góc trong không gian') {
    return {
      form: 'Chứng minh vuông góc, góc, khoảng cách và thể tích khối chóp S.ABCD có SA ⊥ (ABCD) (4 mệnh đề a, b, c, d)',
      desc: `Cho hình chóp S.ABCD có đáy là hình vuông cạnh a và SA ⊥ (ABCD). Xét 4 mệnh đề (${levelStr}): đường thẳng vuông góc mặt phẳng, góc giữa SC và (ABCD), khoảng cách từ A đến (SBC) và thể tích khối chóp.`,
    };
  }

  if (chapter === 'Các quy tắc tính xác suất') {
    return {
      form: 'Quy tắc cộng và quy tắc nhân xác suất cho hai biến cố độc lập (4 mệnh đề a, b, c, d)',
      desc: `Cho hai biến cố độc lập A và B với P(A), P(B) đã biết. Xét 4 mệnh đề (${levelStr}): xác suất biến cố đối P(Ā), xác suất giao P(AB), xác suất hợp P(A ∪ B) và xác suất đúng một biến cố xảy ra.`,
    };
  }

  if (chapter === 'Đạo hàm') {
    return {
      form: 'Tính đạo hàm cấp một, cấp hai, phương trình tiếp tuyến và vận tốc chuyển động (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số y = f(x). Xét 4 mệnh đề (${levelStr}): biểu thức đạo hàm f'(x), hệ số góc tiếp tuyến tại x₀, phương trình tiếp tuyến và đạo hàm cấp hai f''(x).`,
    };
  }

  if (chapter.includes('Ứng dụng đạo hàm')) {
    return {
      form: 'Khảo sát tổng hợp hàm số bậc ba y = ax³ + bx² + cx + d (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số bậc ba y = f(x) tường minh. Xét 4 mệnh đề (${levelStr}): đạo hàm f'(x), khoảng đồng biến – nghịch biến, giá trị cực đại – cực tiểu và GTLN – GTNN trên đoạn [a; b].`,
    };
  }

  if (
    chapter.includes('Vectơ và hệ trục tọa độ trong không gian') ||
    chapter.includes('Phương pháp tọa độ trong không gian')
  ) {
    return {
      form: 'Hình học tọa độ Oxyz tổng hợp với hệ điểm, vectơ và mặt phẳng (4 mệnh đề a, b, c, d)',
      desc: `Cho tọa độ ba điểm A, B, C trong không gian Oxyz. Xét 4 mệnh đề (${levelStr}): tọa độ vectơ AB⃗, độ dài đoạn thẳng AB, tích vô hướng AB⃗ · AC⃗ và tọa độ trọng tâm G của tam giác ABC.`,
    };
  }

  if (chapter.includes('mức độ phân tán của mẫu số liệu ghép nhóm')) {
    return {
      form: 'Phân tích bảng tần số ghép nhóm: khoảng biến thiên, tứ phân vị và khoảng tứ phân vị Δ_Q (4 mệnh đề a, b, c, d)',
      desc: `Cho bảng số liệu ghép nhóm khảo sát thực tế. Xét 4 mệnh đề (${levelStr}): cỡ mẫu và khoảng biến thiên R, số trung bình cộng x̄, nhóm chứa tứ phân vị Q₁ và khoảng tứ phân vị Δ_Q.`,
    };
  }

  if (chapter.includes('Nguyên hàm và tích phân')) {
    return {
      form: 'Nguyên hàm, tích phân xác định và ứng dụng tính diện tích hình phẳng (4 mệnh đề a, b, c, d)',
      desc: `Cho hàm số y = f(x) liên tục trên ℝ. Xét 4 mệnh đề (${levelStr}): họ nguyên hàm ∫f(x)dx, nguyên hàm thỏa điều kiện F(0) = c, giá trị tích phân xác định và diện tích hình phẳng.`,
    };
  }

  if (chapter.includes('Xác suất có điều kiện')) {
    return {
      form: 'Sơ đồ hình cây, công thức xác suất toàn phần và công thức Bayes (4 mệnh đề a, b, c, d)',
      desc: `Cho bài toán kiểm định chất lượng hai phân xưởng. Xét 4 mệnh đề (${levelStr}): xác suất chọn phân xưởng, xác suất có điều kiện P(A|B), xác suất toàn phần P(A) và xác suất hậu nghiệm theo công thức Bayes.`,
    };
  }

  return {
    form: `Câu hỏi chùm Đúng – Sai 4 mệnh đề đánh giá toàn diện "${chapter}"`,
    desc: `Cho mô hình toán học chuẩn thuộc "${chapter}" gồm 4 mệnh đề phân hóa theo ma trận (${levelStr}).`,
  };
}

export function getPart3Template(
  rawChapter: string,
  level: CognitiveLevel,
  indexInChapter = 0
): FormTemplate {
  const chapter = resolveCanonicalChapterTopic(rawChapter);
  void indexInChapter;

  if (chapter === 'Mệnh đề và tập hợp') {
    if (level === 'Biết') {
      return {
        form: 'Tính số tập hợp con của tập hợp hữu hạn (Trả lời ngắn)',
        desc: 'Xác định số phần tử n của tập hợp A = {x ∈ ℕ | x < n} và tính số tập hợp con 2ⁿ.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Đếm số phần tử nguyên thuộc tập hợp giao A ∩ B (Trả lời ngắn)',
        desc: 'Tìm tập hợp giao A ∩ B của hai đoạn/khoảng số thực và đếm số giá trị nguyên thuộc A ∩ B.',
      };
    }
    return {
      form: 'Giải bài toán biểu đồ Ven tìm số học sinh tham gia đồng thời hai hoạt động (Trả lời ngắn)',
      desc: 'Áp dụng công thức n(A ∩ B) = n(A) + n(B) − n(A ∪ B) để tìm số học sinh tham gia cả hai câu lạc bộ.',
    };
  }

  if (chapter === 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn') {
    if (level === 'Biết') {
      return {
        form: 'Đếm số nghiệm nguyên dương của bất phương trình bậc nhất hai ẩn (Trả lời ngắn)',
        desc: 'Thay giá trị hoành độ x = x₀ vào bất phương trình ax + by ≤ c để đếm số giá trị nguyên dương của y.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính diện tích miền đa giác nghiệm của hệ bất phương trình bậc nhất hai ẩn (Trả lời ngắn)',
        desc: 'Xác định các đỉnh của miền tam giác nghiệm tạo bởi hệ bất phương trình với hai trục tọa độ và tính diện tích.',
      };
    }
    return {
      form: 'Bài toán tối ưu tìm giá trị lớn nhất của biểu thức F(x; y) = ax + by (Trả lời ngắn)',
      desc: 'Tìm tọa độ các đỉnh miền đa giác nghiệm của hệ bất phương trình và tính giá trị lớn nhất của hàm mục tiêu F(x; y).',
    };
  }

  if (chapter === 'Hệ thức lượng trong tam giác') {
    if (level === 'Biết') {
      return {
        form: 'Tính bán kính đường tròn ngoại tiếp R bằng định lí sin (Trả lời ngắn)',
        desc: 'Áp dụng công thức R = a / (2·sin A) khi biết độ dài cạnh a và góc đối diện A của tam giác.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính diện tích tam giác khi biết hai cạnh và góc xen giữa (Trả lời ngắn)',
        desc: 'Áp dụng công thức S = (1/2)bc·sin A để tính diện tích tam giác ABC.',
      };
    }
    return {
      form: 'Tính khoảng cách thực tế giữa hai địa điểm bằng định lí côsin (Trả lời ngắn)',
      desc: 'Vận dụng định lí côsin BC = √(AB² + AC² − 2·AB·AC·cos A) để tính khoảng cách giữa hai cọc tiêu bên bờ hồ.',
    };
  }

  if (chapter === 'Vectơ') {
    if (level === 'Biết') {
      return {
        form: 'Tính độ dài của vectơ tổng hai vectơ vuông góc (Trả lời ngắn)',
        desc: 'Áp dụng định lí Pythagore |a⃗ + b⃗| = √(|a⃗|² + |b⃗|²) cho hai vectơ vuông góc.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính tích vô hướng của hai vectơ khi biết độ dài và góc (Trả lời ngắn)',
        desc: 'Áp dụng công thức u⃗ · v⃗ = |u⃗|·|v⃗|·cos(u⃗, v⃗) để tính giá trị tích vô hướng.',
      };
    }
    return {
      form: 'Tính độ lớn hợp lực của hai lực kéo tác dụng lên vật trong thực tế (Trả lời ngắn)',
      desc: 'Mô hình hóa hai lực kéo bằng hai vectơ và tính độ lớn hợp lực |F₁⃗ + F₂⃗| (đơn vị: N).',
    };
  }

  if (chapter === 'Các số đặc trưng của mẫu số liệu không ghép nhóm') {
    if (level === 'Biết') {
      return {
        form: 'Tính khoảng biến thiên R của mẫu số liệu không ghép nhóm (Trả lời ngắn)',
        desc: 'Tìm hiệu số giữa giá trị lớn nhất và giá trị nhỏ nhất R = x_max − x_min của mẫu số liệu không ghép nhóm.',
      };
    }
    if (level === 'Hiểu') {
      return {
        form: 'Tính khoảng tứ phân vị Δ_Q = Q₃ − Q₁ của mẫu số liệu không ghép nhóm (Trả lời ngắn)',
        desc: 'Sắp xếp mẫu số liệu không giảm, tìm tứ phân vị thứ nhất Q₁, tứ phân vị thứ ba Q₃ và tính Δ_Q = Q₃ − Q₁.',
      };
    }
    return {
      form: 'Tính phương sai s² của mẫu số liệu không ghép nhóm thực tế (Trả lời ngắn)',
      desc: 'Tính số trung bình x̄ và phương sai s² của mẫu số liệu không ghép nhóm khảo sát thực tế.',
    };
  }

  if (chapter === 'Hàm số, đồ thị và ứng dụng') {
    return {
      form: 'Tính giá trị lớn nhất / chiều cao cực đại của mô hình hàm số bậc hai (Trả lời ngắn)',
      desc: 'Tìm tung độ đỉnh y_I = −Δ/(4a) của hàm số bậc hai y = ax² + bx + c trong bài toán cổng vòm parabol / tầm cao vật ném.',
    };
  }

  if (chapter === 'Phương pháp tọa độ trong mặt phẳng') {
    return {
      form: 'Tính khoảng cách từ điểm đến đường thẳng hoặc bán kính đường tròn trong Oxy (Trả lời ngắn)',
      desc: 'Áp dụng công thức khoảng cách d(M, Δ) = |ax₀ + by₀ + c|/√(a² + b²) trong mặt phẳng tọa độ Oxy.',
    };
  }

  if (chapter === 'Đại số tổ hợp') {
    return {
      form: 'Tìm hệ số trong khai triển nhị thức Newton hoặc số cách chọn tổ hợp (Trả lời ngắn)',
      desc: 'Tính hệ số của số hạng chứa x^k trong khai triển nhị thức Newton (a + bx)ⁿ (n ≤ 5) hoặc số cách chọn tổ hợp thực tế.',
    };
  }

  if (chapter === 'Tính xác suất theo định nghĩa cổ điển') {
    return {
      form: 'Tính xác suất cổ điển P(A) = n(A)/n(Ω) làm tròn đến hàng phần trăm (Trả lời ngắn)',
      desc: 'Sử dụng tổ hợp để tính xác suất chọn ngẫu nhiên các phần tử thỏa mãn điều kiện từ một tập hợp hữu hạn.',
    };
  }

  if (chapter === 'Hàm số lượng giác và phương trình lượng giác') {
    return {
      form: 'Tìm số nghiệm của phương trình lượng giác hoặc chiều cao cực đại mô hình lượng giác (Trả lời ngắn)',
      desc: 'Xác định số nghiệm của phương trình lượng giác cơ bản trên đoạn [0; 2π] hoặc giá trị lớn nhất của mô hình dao động.',
    };
  }

  if (chapter === 'Dãy số, cấp số cộng và cấp số nhân') {
    return {
      form: 'Tính tổng n số hạng đầu S_n của cấp số cộng / cấp số nhân trong thực tế (Trả lời ngắn)',
      desc: 'Áp dụng công thức tổng cấp số cộng hoặc cấp số nhân để tính tổng số ghế khán đài hoặc tổng chi phí qua n giai đoạn.',
    };
  }

  if (chapter === 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm') {
    return {
      form: 'Tính số trung bình cộng x̄ hoặc trung vị M_e từ bảng tần số ghép nhóm (Trả lời ngắn)',
      desc: 'Xác định giá trị đại diện các nhóm và tính số trung bình cộng x̄ hoặc trung vị M_e của mẫu số liệu ghép nhóm.',
    };
  }

  if (chapter === 'Quan hệ song song trong không gian') {
    return {
      form: 'Tính diện tích hoặc chu vi thiết diện cắt bởi mặt phẳng song song (Trả lời ngắn)',
      desc: 'Áp dụng tính chất đường trung bình và tỉ số đồng dạng để tính chu vi hoặc diện tích thiết diện của hình chóp.',
    };
  }

  if (chapter === 'Giới hạn, hàm số liên tục') {
    return {
      form: 'Tính giới hạn dạng vô định 0/0 hoặc tổng cấp số nhân lùi vô hạn (Trả lời ngắn)',
      desc: 'Khử dạng vô định để tính lim_{x→x₀} f(x) hoặc áp dụng công thức S = u₁/(1 − q) cho cấp số nhân lùi vô hạn.',
    };
  }

  if (chapter === 'Hàm số mũ và hàm số lôgarit') {
    return {
      form: 'Giải phương trình mũ – lôgarit hoặc bài toán lãi kép ngân hàng (Trả lời ngắn)',
      desc: 'Tìm nghiệm của phương trình mũ/lôgarit hoặc tính số tiền nhận được theo công thức lãi kép A = P(1 + r)ⁿ.',
    };
  }

  if (chapter === 'Quan hệ vuông góc trong không gian') {
    return {
      form: 'Tính thể tích khối chóp hoặc khoảng cách trong không gian (Trả lời ngắn)',
      desc: 'Áp dụng công thức V = (1/3)S_đáy·h để tính thể tích khối chóp có cạnh bên vuông góc với mặt đáy.',
    };
  }

  if (chapter === 'Các quy tắc tính xác suất') {
    return {
      form: 'Tính xác suất bằng quy tắc cộng và quy tắc nhân cho hai biến cố độc lập (Trả lời ngắn)',
      desc: 'Áp dụng công thức P(A ∪ B) = P(A) + P(B) − P(A)·P(B) để tính xác suất có ít nhất một biến cố xảy ra.',
    };
  }

  if (chapter === 'Đạo hàm') {
    return {
      form: 'Tính hệ số góc tiếp tuyến hoặc vận tốc tức thời bằng đạo hàm (Trả lời ngắn)',
      desc: 'Tính đạo hàm f\'(x₀) để xác định hệ số góc tiếp tuyến hoặc vận tốc tức thời v(t₀) = s\'(t₀) của vật chuyển động.',
    };
  }

  if (chapter.includes('Ứng dụng đạo hàm')) {
    return {
      form:
        level === 'Vận dụng'
          ? 'Bài toán tối ưu hóa hình học / kinh tế thực tiễn bằng đạo hàm (Trả lời ngắn)'
          : 'Tính giá trị cực trị hoặc GTLN – GTNN của hàm số (Trả lời ngắn)',
      desc:
        level === 'Vận dụng'
          ? 'Tìm thể tích lớn nhất của hộp gấp từ tấm bìa hình vuông bằng cách khảo sát hàm số V(x) = x(a − 2x)².'
          : 'Tính trực tiếp giá trị lớn nhất, giá trị nhỏ nhất hoặc tổng các giá trị cực trị của hàm số bậc ba.',
    };
  }

  if (
    chapter.includes('Vectơ và hệ trục tọa độ trong không gian') ||
    chapter.includes('Phương pháp tọa độ trong không gian')
  ) {
    return {
      form:
        level === 'Vận dụng'
          ? 'Bài toán cân bằng lực 3 chiều trong không gian Oxyz (Trả lời ngắn)'
          : 'Tính khoảng cách hoặc độ dài vectơ trong không gian Oxyz (Trả lời ngắn)',
      desc:
        level === 'Vận dụng'
          ? 'Tính độ lớn hợp lực căng dây treo đèn chùm cân bằng dưới ba lực đôi một vuông góc trong không gian Oxyz.'
          : 'Tính khoảng cách từ điểm đến mặt phẳng hoặc độ dài đoạn thẳng trong không gian Oxyz.',
    };
  }

  if (chapter.includes('mức độ phân tán của mẫu số liệu ghép nhóm')) {
    return {
      form: 'Tính phương sai s² của mẫu số liệu ghép nhóm (Trả lời ngắn)',
      desc: 'Tính số trung bình x̄ và phương sai s² từ bảng tần số ghép nhóm thực tế, làm tròn kết quả đến hàng phần mười.',
    };
  }

  if (chapter.includes('Nguyên hàm và tích phân')) {
    return {
      form: 'Tính tích phân xác định hoặc quãng đường chuyển động từ hàm vận tốc (Trả lời ngắn)',
      desc: 'Áp dụng công thức Newton – Leibniz để tính giá trị tích phân hoặc quãng đường S = ∫v(t)dt.',
    };
  }

  if (chapter.includes('Xác suất có điều kiện')) {
    return {
      form: 'Tính xác suất toàn phần hoặc công thức Bayes làm tròn đến hàng phần trăm (Trả lời ngắn)',
      desc: 'Sử dụng công thức xác suất toàn phần và công thức Bayes để tính xác suất trong bài toán kiểm định hai giai đoạn.',
    };
  }

  return {
    form: `Bài toán trả lời ngắn mức độ ${level} thuộc "${chapter}"`,
    desc: `Giải bài toán tính giá trị số đặc trưng thuộc "${chapter}", kết quả là số nguyên hoặc số thập phân gọn (≤ 4 ký tự).`,
  };
}

export function getPart4Template(
  rawChapter: string,
  level: CognitiveLevel,
  indexInChapter = 0
): FormTemplate {
  const chapter = resolveCanonicalChapterTopic(rawChapter);
  void indexInChapter;

  if (chapter === 'Mệnh đề và tập hợp') {
    return {
      form: 'Tự luận xác định các phép toán giao, hợp, hiệu trên tập hợp số thực và biện luận tham số',
      desc: `Cho hai tập hợp số thực A = [a; b] và B = (c; d]. Trình bày chi tiết: a) Xác định A ∩ B, A ∪ B, A \\ B; b) Tìm điều kiện của tham số m để tập hợp C = [m; m + 2] là tập con của A (mức độ ${level}).`,
    };
  }

  if (chapter === 'Bất phương trình và hệ bất phương trình bậc nhất hai ẩn') {
    return {
      form: 'Tự luận biểu diễn miền nghiệm hệ bất phương trình bậc nhất hai ẩn và tìm GTLN biểu thức F(x; y)',
      desc: `Cho hệ bất phương trình bậc nhất hai ẩn. Trình bày chi tiết: a) Xác định tọa độ các đỉnh của miền đa giác nghiệm trên mặt phẳng Oxy; b) Tìm giá trị lớn nhất của biểu thức mục tiêu F(x; y) = ax + by (mức độ ${level}).`,
    };
  }

  if (chapter === 'Hệ thức lượng trong tam giác') {
    return {
      form: 'Tự luận giải tam giác, tính diện tích và các bán kính đường tròn ngoại tiếp R, nội tiếp r',
      desc: `Cho tam giác ABC biết độ dài hai cạnh AB, AC và góc A = 60°. Trình bày chi tiết: a) Tính cạnh BC bằng định lí côsin và diện tích S của tam giác; b) Tính bán kính ngoại tiếp R và đường cao AH (mức độ ${level}).`,
    };
  }

  if (chapter === 'Vectơ') {
    return {
      form: 'Tự luận biểu thị vectơ trung tuyến, trọng tâm và ứng dụng tích vô hướng tính độ dài đoạn thẳng',
      desc: `Cho tam giác ABC có trung điểm M của BC và trọng tâm G. Trình bày chi tiết: a) Biểu thị AM⃗, AG⃗ theo hai vectơ AB⃗ và AC⃗; b) Tính tích vô hướng AB⃗ · AC⃗ và độ dài trung tuyến AM (mức độ ${level}).`,
    };
  }

  if (chapter === 'Các số đặc trưng của mẫu số liệu không ghép nhóm') {
    return {
      form: 'Tự luận tính số trung bình, trung vị, tứ phân vị, phương sai và độ lệch chuẩn của mẫu số liệu không ghép nhóm',
      desc: `Cho mẫu số liệu không ghép nhóm gồm 7 số liệu thống kê. Trình bày chi tiết: a) Tính số trung bình x̄, trung vị M_e, tứ phân vị Q₁, Q₃ và khoảng tứ phân vị Δ_Q; b) Tính phương sai s² và độ lệch chuẩn s (mức độ ${level}).`,
    };
  }

  if (chapter === 'Hàm số, đồ thị và ứng dụng') {
    return {
      form: 'Tự luận khảo sát parabol bậc hai, xét dấu tam thức bậc hai và giải bất phương trình bậc hai',
      desc: `Cho hàm số bậc hai y = f(x) = x² − bx + c. Trình bày chi tiết: a) Tìm tọa độ đỉnh, trục đối xứng và lập bảng xét dấu f(x); b) Giải bất phương trình f(x) ≤ 0 và tìm giá trị nhỏ nhất của f(x) (mức độ ${level}).`,
    };
  }

  if (chapter === 'Phương pháp tọa độ trong mặt phẳng') {
    return {
      form: 'Tự luận viết phương trình đường thẳng, khoảng cách và phương trình đường tròn trong mặt phẳng Oxy',
      desc: `Trong mặt phẳng Oxy, cho tam giác ABC hoặc điểm I và đường thẳng Δ. Trình bày chi tiết: a) Viết phương trình tổng quát của đường cao / đường thẳng; b) Viết phương trình đường tròn tâm I tiếp xúc với đường thẳng Δ (mức độ ${level}).`,
    };
  }

  if (chapter === 'Đại số tổ hợp') {
    return {
      form: 'Tự luận giải bài toán đếm bằng hoán vị – tổ hợp và khai triển nhị thức Newton',
      desc: `Trình bày chi tiết: a) Sử dụng quy tắc đếm và tổ hợp để đếm số cách lập đội hình thỏa điều kiện; b) Viết khai triển nhị thức Newton (a + bx)⁴ và tìm hệ số của x² (mức độ ${level}).`,
    };
  }

  if (chapter === 'Tính xác suất theo định nghĩa cổ điển') {
    return {
      form: 'Tự luận xác định không gian mẫu và tính xác suất cổ điển bằng tổ hợp và biến cố đối',
      desc: `Cho hộp chứa các quả cầu màu khác nhau lấy ngẫu nhiên. Trình bày chi tiết: a) Tính số phần tử không gian mẫu n(Ω) và xác suất lấy được các quả cầu cùng màu; b) Dùng biến cố đối tính xác suất có ít nhất 1 quả cầu màu chỉ định (mức độ ${level}).`,
    };
  }

  if (chapter === 'Hàm số lượng giác và phương trình lượng giác') {
    return {
      form: 'Tự luận biến đổi biểu thức lượng giác và giải phương trình lượng giác trên đoạn cho trước',
      desc: `Trình bày chi tiết: a) Giải phương trình lượng giác cơ bản và biểu diễn họ nghiệm; b) Tìm tất cả các nghiệm của phương trình thuộc đoạn [0; 2π] (mức độ ${level}).`,
    };
  }

  if (chapter === 'Dãy số, cấp số cộng và cấp số nhân') {
    return {
      form: 'Tự luận xác định số hạng đầu, công sai/công bội và tính tổng n số hạng đầu của cấp số',
      desc: `Trình bày chi tiết: a) Lập hệ phương trình tìm số hạng đầu u₁ và công sai d của cấp số cộng; b) Tính số hạng thứ k và tổng S_n của n số hạng đầu tiên (mức độ ${level}).`,
    };
  }

  if (chapter === 'Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm') {
    return {
      form: 'Tự luận tính số trung bình cộng, mốt, trung vị và tứ phân vị của mẫu số liệu ghép nhóm',
      desc: `Cho bảng tần số ghép nhóm. Trình bày chi tiết: a) Xác định giá trị đại diện và tính số trung bình cộng x̄; b) Tính trung vị M_e và mốt M₀ của mẫu số liệu ghép nhóm (mức độ ${level}).`,
    };
  }

  if (chapter === 'Quan hệ song song trong không gian') {
    return {
      form: 'Tự luận tìm giao tuyến hai mặt phẳng, chứng minh đường thẳng song song mặt phẳng trong hình chóp S.ABCD',
      desc: `Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Trình bày chi tiết: a) Tìm giao tuyến của hai mặt phẳng (SAB) và (SCD); b) Chứng minh đường thẳng nối hai trung điểm song song với mặt phẳng (SBC) (mức độ ${level}).`,
    };
  }

  if (chapter === 'Giới hạn, hàm số liên tục') {
    return {
      form: 'Tự luận tính giới hạn hàm số dạng vô định 0/0 và tìm tham số để hàm số liên tục tại một điểm',
      desc: `Trình bày chi tiết: a) Phân tích nhân tử khử dạng vô định 0/0 để tính giới hạn lim_{x→x₀} f(x); b) Tìm giá trị của tham số m để hàm số liên tục tại x = x₀ (mức độ ${level}).`,
    };
  }

  if (chapter === 'Hàm số mũ và hàm số lôgarit') {
    return {
      form: 'Tự luận giải phương trình, bất phương trình mũ – lôgarit và bài toán lãi suất ngân hàng',
      desc: `Trình bày chi tiết: a) Đặt điều kiện xác định và giải phương trình, bất phương trình lôgarit; b) Vận dụng công thức lãi kép để giải bài toán tài chính thực tế (mức độ ${level}).`,
    };
  }

  if (chapter === 'Quan hệ vuông góc trong không gian') {
    return {
      form: 'Tự luận chứng minh đường thẳng vuông góc mặt phẳng, tính góc, khoảng cách và thể tích khối chóp',
      desc: `Cho hình chóp S.ABCD có đáy là hình vuông cạnh a và SA ⊥ (ABCD). Trình bày chi tiết: a) Chứng minh BC ⊥ (SAB) và tính thể tích khối chóp S.ABCD; b) Tính góc giữa SC và (ABCD) và khoảng cách từ A đến (SBC) (mức độ ${level}).`,
    };
  }

  if (chapter === 'Các quy tắc tính xác suất') {
    return {
      form: 'Tự luận vận dụng quy tắc cộng và quy tắc nhân xác suất giải bài toán hai biến cố độc lập',
      desc: `Cho hai biến cố độc lập A, B trong bài toán thực tế. Trình bày chi tiết: a) Tính xác suất cả hai biến cố cùng xảy ra P(AB); b) Tính xác suất có ít nhất một biến cố xảy ra P(A ∪ B) (mức độ ${level}).`,
    };
  }

  if (chapter === 'Đạo hàm') {
    return {
      form: 'Tự luận tính đạo hàm, viết phương trình tiếp tuyến của đồ thị hàm số và giải bất phương trình đạo hàm',
      desc: `Cho hàm số y = f(x). Trình bày chi tiết: a) Tính đạo hàm f'(x) và viết phương trình tiếp tuyến của đồ thị tại điểm có hoành độ x₀; b) Tính đạo hàm cấp hai f''(x) và giải phương trình f'(x) = 0 (mức độ ${level}).`,
    };
  }

  if (chapter.includes('Ứng dụng đạo hàm')) {
    return {
      form: 'Tự luận khảo sát sự biến thiên, tìm cực trị và GTLN – GTNN của hàm số trên một đoạn',
      desc: `Trình bày đầy đủ các bước: tìm tập xác định, tính đạo hàm f'(x), lập bảng xét dấu để kết luận khoảng đơn điệu, cực trị và tìm GTLN – GTNN trên đoạn [a; b] (mức độ ${level}).`,
    };
  }

  if (
    chapter.includes('Vectơ và hệ trục tọa độ trong không gian') ||
    chapter.includes('Phương pháp tọa độ trong không gian')
  ) {
    return {
      form: 'Tự luận hình học tọa độ trong không gian Oxyz',
      desc: `Trình bày lời giải chi tiết xác định tọa độ vectơ AB⃗, AC⃗, chứng minh ba điểm không thẳng hàng, tìm tọa độ trọng tâm G và tính chu vi tam giác ABC trong không gian Oxyz (mức độ ${level}).`,
    };
  }

  if (chapter.includes('mức độ phân tán của mẫu số liệu ghép nhóm')) {
    return {
      form: 'Tự luận phân tích và tính các số đặc trưng phân tán của mẫu số liệu ghép nhóm',
      desc: `Trình bày chi tiết công thức và các bước tính số trung bình x̄, phương sai s² và độ lệch chuẩn s của mẫu số liệu ghép nhóm, nêu ý nghĩa thống kê (mức độ ${level}).`,
    };
  }

  if (chapter.includes('Nguyên hàm và tích phân')) {
    return {
      form: 'Tự luận tìm nguyên hàm thỏa mãn điều kiện ban đầu và tính tích phân, diện tích hình phẳng',
      desc: `Trình bày chi tiết: a) Tìm nguyên hàm F(x) của hàm số f(x) biết F(0) = c; b) Tính tích phân xác định và diện tích hình phẳng giới hạn bởi đồ thị hàm số (mức độ ${level}).`,
    };
  }

  if (chapter.includes('Xác suất có điều kiện')) {
    return {
      form: 'Tự luận áp dụng công thức xác suất toàn phần và công thức Bayes trong bài toán thực tiễn',
      desc: `Trình bày chi tiết: a) Gọi tên các biến cố và sử dụng công thức xác suất toàn phần tính P(A); b) Áp dụng công thức Bayes để tính xác suất hậu nghiệm P(B_k | A) (mức độ ${level}).`,
    };
  }

  return {
    form: `Bài toán Tự luận trình bày lời giải chi tiết thuộc "${chapter}"`,
    desc: `Yêu cầu học sinh trình bày lập luận chặt chẽ, đầy đủ các bước biến đổi và kết luận cho bài toán mức độ ${level} thuộc "${chapter}".`,
  };
}

/**
 * Tạo danh sách mô tả từng câu và dạng theo đúng cấu trúc ma trận hiện tại.
 * Nếu đã có danh sách chỉnh sửa trước đó (`existing`), giữ lại các nội dung mà người dùng đã sửa (`isEdited`).
 */
export function buildQuestionBlueprintsFromMatrix(
  matrix: MatrixResult,
  existing: QuestionBlueprintItem[] = []
): QuestionBlueprintItem[] {
  const existingMap = new Map<string, QuestionBlueprintItem>();
  existing.forEach((item) => {
    existingMap.set(item.id, item);
  });

  const [w1, w2Unit, w3, w4] = matrix.partUnitWeights;
  const w2 = w2Unit * 4;

  const items: QuestionBlueprintItem[] = [];

  // 1. Phần I (Nhiều lựa chọn)
  let p1Num = 1;
  matrix.selectedChapters.forEach((ch, chIdx) => {
    ([0, 1, 2] as const).forEach((lvlIdx) => {
      const count = matrix.cells[chIdx][0][lvlIdx] || 0;
      const level = LEVELS[lvlIdx];
      for (let c = 0; c < count; c += 1) {
        const id = `part1-q${p1Num}`;
        const prev = existingMap.get(id);
        const tpl = getPart1Template(ch.name, level, c);

        if (prev && prev.isEdited && prev.chapter === ch.name && prev.level === level) {
          items.push({
            ...prev,
            questionNumber: p1Num,
            questionLabel: `Câu ${p1Num}`,
            points: w1,
          });
        } else {
          items.push({
            id,
            part: 'part1',
            partLabel: 'Phần I (Nhiều lựa chọn)',
            questionNumber: p1Num,
            questionLabel: `Câu ${p1Num}`,
            chapter: ch.name,
            level,
            points: w1,
            questionForm: tpl.form,
            description: tpl.desc,
            isEdited: false,
          });
        }
        p1Num += 1;
      }
    });
  });

  // 2. Phần II (Đúng - Sai: gom mỗi 4 ý thành 1 câu)
  interface PendingSlot {
    chapterName: string;
    level: CognitiveLevel;
  }
  const p2Slots: PendingSlot[] = [];
  matrix.selectedChapters.forEach((ch, chIdx) => {
    ([0, 1, 2] as const).forEach((lvlIdx) => {
      const count = matrix.cells[chIdx][1][lvlIdx] || 0;
      for (let c = 0; c < count; c += 1) {
        p2Slots.push({
          chapterName: ch.name,
          level: LEVELS[lvlIdx],
        });
      }
    });
  });

  let p2Num = 1;
  const p2ChapterCountMap = new Map<string, number>();
  for (let i = 0; i < p2Slots.length; i += 4) {
    const group = p2Slots.slice(i, i + 4);
    while (group.length < 4) {
      group.push(
        group[group.length - 1] ?? {
          chapterName: matrix.selectedChapters[0]?.name ?? 'Toán THPT',
          level: 'Hiểu',
        }
      );
    }
    const levelsTuple: [CognitiveLevel, CognitiveLevel, CognitiveLevel, CognitiveLevel] = [
      group[0].level,
      group[1].level,
      group[2].level,
      group[3].level,
    ];
    const levelLabel = `a: ${levelsTuple[0]} · b: ${levelsTuple[1]} · c: ${levelsTuple[2]} · d: ${levelsTuple[3]}`;
    const primaryChapter = group[0].chapterName;
    const chapterOccurrence = p2ChapterCountMap.get(primaryChapter) ?? 0;
    p2ChapterCountMap.set(primaryChapter, chapterOccurrence + 1);

    const id = `part2-q${p2Num}`;
    const prev = existingMap.get(id);
    const tpl = getPart2Template(primaryChapter, levelsTuple, chapterOccurrence);

    if (prev && prev.isEdited && prev.chapter === primaryChapter) {
      items.push({
        ...prev,
        questionNumber: p2Num,
        questionLabel: `Câu ${p2Num} (4 ý a,b,c,d)`,
        level: levelLabel,
        points: w2,
      });
    } else {
      items.push({
        id,
        part: 'part2',
        partLabel: 'Phần II (Đúng – Sai)',
        questionNumber: p2Num,
        questionLabel: `Câu ${p2Num} (4 ý a,b,c,d)`,
        chapter: primaryChapter,
        level: levelLabel,
        points: w2,
        questionForm: tpl.form,
        description: tpl.desc,
        isEdited: false,
      });
    }
    p2Num += 1;
  }

  // 3. Phần III (Trả lời ngắn)
  let p3Num = 1;
  matrix.selectedChapters.forEach((ch, chIdx) => {
    ([0, 1, 2] as const).forEach((lvlIdx) => {
      const count = matrix.cells[chIdx][2][lvlIdx] || 0;
      const level = LEVELS[lvlIdx];
      for (let c = 0; c < count; c += 1) {
        const id = `part3-q${p3Num}`;
        const prev = existingMap.get(id);
        const tpl = getPart3Template(ch.name, level, c);

        if (prev && prev.isEdited && prev.chapter === ch.name && prev.level === level) {
          items.push({
            ...prev,
            questionNumber: p3Num,
            questionLabel: `Câu ${p3Num}`,
            points: w3,
          });
        } else {
          items.push({
            id,
            part: 'part3',
            partLabel: 'Phần III (Trả lời ngắn)',
            questionNumber: p3Num,
            questionLabel: `Câu ${p3Num}`,
            chapter: ch.name,
            level,
            points: w3,
            questionForm: tpl.form,
            description: tpl.desc,
            isEdited: false,
          });
        }
        p3Num += 1;
      }
    });
  });

  // 4. Phần IV (Tự luận)
  let p4Num = 1;
  matrix.selectedChapters.forEach((ch, chIdx) => {
    ([0, 1, 2] as const).forEach((lvlIdx) => {
      const count = matrix.cells[chIdx][3]?.[lvlIdx] || 0;
      const level = LEVELS[lvlIdx];
      for (let c = 0; c < count; c += 1) {
        const id = `part4-q${p4Num}`;
        const prev = existingMap.get(id);
        const tpl = getPart4Template(ch.name, level, c);

        if (prev && prev.isEdited && prev.chapter === ch.name && prev.level === level) {
          items.push({
            ...prev,
            questionNumber: p4Num,
            questionLabel: `Câu ${p4Num} (Tự luận)`,
            points: w4,
          });
        } else {
          items.push({
            id,
            part: 'part4',
            partLabel: 'Phần IV (Tự luận)',
            questionNumber: p4Num,
            questionLabel: `Câu ${p4Num} (Tự luận)`,
            chapter: ch.name,
            level,
            points: w4,
            questionForm: tpl.form,
            description: tpl.desc,
            isEdited: false,
          });
        }
        p4Num += 1;
      }
    });
  });

  return items;
}

export function loadSavedBlueprintsDraft(): QuestionBlueprintItem[] {
  try {
    const raw = window.localStorage.getItem(BLUEPRINT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedBlueprintsDraft(items: QuestionBlueprintItem[]): void {
  try {
    window.localStorage.setItem(BLUEPRINT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function formatBlueprintsPlainText(
  config: ExamConfig,
  blueprints: QuestionBlueprintItem[]
): string {
  const semesterRoman = formatSemesterRoman(config.semester);
  const school = config.school.trim() || 'THPT ……………';
  const lines: string[] = [
    `BẢNG MÔ TẢ CHI TIẾT TỪNG CÂU HỎI VÀ DẠNG TOÁN THEO MA TRẬN`,
    `Môn: ${config.subject} ${config.grade} – ${config.examType} Học kì ${semesterRoman} (${config.duration} phút) – Trường ${school}`,
    '',
  ];

  const parts: { key: ExamPartKey; title: string }[] = [
    { key: 'part1', title: `PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN (${formatVNNumber(config.part1Weight)} điểm/câu)` },
    { key: 'part2', title: `PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (${formatVNNumber(config.part2Weight)} điểm/câu – 4 ý a, b, c, d)` },
    { key: 'part3', title: `PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN (${formatVNNumber(config.part3Weight)} điểm/câu)` },
    { key: 'part4', title: `PHẦN IV. TỰ LUẬN (${formatVNNumber(config.part4Weight)} điểm/câu)` },
  ];

  parts.forEach((p) => {
    const list = blueprints.filter((b) => b.part === p.key);
    if (!list.length) return;
    lines.push(p.title);
    list.forEach((item) => {
      lines.push(
        `- ${item.questionLabel} [${item.chapter} | Mức độ: ${item.level} | ${formatVNNumber(item.points)}đ]:`
      );
      lines.push(`  + Dạng câu hỏi: ${item.questionForm}`);
      lines.push(`  + Mô tả chi tiết: ${item.description}`);
    });
    lines.push('');
  });

  return lines.join('\n').trim();
}

export async function copyBlueprintsToClipboard(
  config: ExamConfig,
  blueprints: QuestionBlueprintItem[]
): Promise<boolean> {
  const text = formatBlueprintsPlainText(config, blueprints);
  return copyTextToClipboard(text);
}

/**
 * Xuất Bảng mô tả từng câu và dạng toán ra file Word (.docx) chuẩn A4 Times New Roman 13pt.
 */
export async function downloadBlueprintsDocx(
  config: ExamConfig,
  blueprints: QuestionBlueprintItem[],
  fileNameBase?: string
): Promise<void> {
  const FONT = 'Times New Roman';
  const A4_WIDTH = 11906;
  const A4_HEIGHT = 16838;
  const MARGIN_LEFT = 1417;
  const MARGIN_RIGHT = 850;
  const CONTENT_WIDTH = A4_WIDTH - MARGIN_LEFT - MARGIN_RIGHT; // 9639 twips

  const semesterRoman = formatSemesterRoman(config.semester);
  const examPeriodTitle = formatExamPeriodTitle(config.examType, semesterRoman);
  const school = (config.school.trim() || 'THPT ……………').toUpperCase();
  const dept = (config.department.trim() || '……………').toUpperCase();

  const border = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const allBorders = { top: border, bottom: border, left: border, right: border };

  const makeCell = (
    text: string,
    width: number,
    opts?: {
      bold?: boolean;
      shade?: string;
      align?: (typeof AlignmentType)[keyof typeof AlignmentType];
      useMath?: boolean;
    }
  ) =>
    new TableCell({
      width: { size: width, type: WidthType.DXA },
      borders: allBorders,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 70, bottom: 70, left: 90, right: 90 },
      shading: opts?.shade
        ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.shade }
        : undefined,
      children: [
        new Paragraph({
          alignment: opts?.align ?? AlignmentType.LEFT,
          spacing: { before: 20, after: 20, line: 260 },
          children: opts?.useMath
            ? buildTextAndEquationRuns(text, { size: 24, bold: opts?.bold })
            : [
                new TextRun({
                  text,
                  font: FONT,
                  size: 24, // 12pt inside 5-col table
                  bold: opts?.bold,
                  color: '000000',
                }),
              ],
        }),
      ],
    });

  const colQuestion = 1150;
  const colChapter = 1850;
  const colLevel = 1350;
  const colForm = 2250;
  const colDesc = CONTENT_WIDTH - colQuestion - colChapter - colLevel - colForm;

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      makeCell('Câu / Phần', colQuestion, {
        bold: true,
        shade: 'E1F2EF',
        align: AlignmentType.CENTER,
      }),
      makeCell('Nội dung / Chương', colChapter, {
        bold: true,
        shade: 'E1F2EF',
        align: AlignmentType.CENTER,
      }),
      makeCell('Mức độ & Điểm', colLevel, {
        bold: true,
        shade: 'E1F2EF',
        align: AlignmentType.CENTER,
      }),
      makeCell('Dạng câu hỏi / Dạng toán', colForm, {
        bold: true,
        shade: 'E1F2EF',
        align: AlignmentType.CENTER,
      }),
      makeCell('Mô tả chi tiết yêu cầu câu hỏi', colDesc, {
        bold: true,
        shade: 'E1F2EF',
        align: AlignmentType.CENTER,
      }),
    ],
  });

  const bodyRows: TableRow[] = [];
  const parts: { key: ExamPartKey; title: string }[] = [
    { key: 'part1', title: 'PHẦN I. TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN' },
    { key: 'part2', title: 'PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI (4 ý a, b, c, d)' },
    { key: 'part3', title: 'PHẦN III. TRẮC NGHIỆM TRẢ LỜI NGẮN' },
    { key: 'part4', title: 'PHẦN IV. TỰ LUẬN' },
  ];

  parts.forEach((p) => {
    const partItems = blueprints.filter((b) => b.part === p.key);
    if (!partItems.length) return;

    bodyRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            columnSpan: 5,
            borders: allBorders,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
            margins: { top: 70, bottom: 70, left: 90, right: 90 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: p.title,
                    font: FONT,
                    size: 25,
                    bold: true,
                    color: '000000',
                  }),
                ],
              }),
            ],
          }),
        ],
      })
    );

    partItems.forEach((item) => {
      bodyRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            makeCell(item.questionLabel, colQuestion, {
              bold: true,
              align: AlignmentType.CENTER,
            }),
            makeCell(item.chapter, colChapter),
            makeCell(`${item.level} (${formatVNNumber(item.points)}đ)`, colLevel, {
              align: AlignmentType.CENTER,
            }),
            makeCell(item.questionForm, colForm, { bold: true, useMath: true }),
            makeCell(item.description, colDesc, { useMath: true }),
          ],
        })
      );
    });
  });

  const doc = new Document({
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
              top: 1134,
              bottom: 1134,
              left: MARGIN_LEFT,
              right: MARGIN_RIGHT,
            },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `SỞ GD&ĐT ${dept} – TRƯỜNG ${school}`,
                font: FONT,
                size: 26,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 100, after: 60 },
            children: [
              new TextRun({
                text: `BẢNG MÔ TẢ TỪNG CÂU HỎI VÀ DẠNG TOÁN THEO MA TRẬN`,
                font: FONT,
                size: 28,
                bold: true,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: `Môn: ${config.subject} ${config.grade} – ${examPeriodTitle} (${config.schoolYear}) – Thời gian: ${config.duration} phút`,
                font: FONT,
                size: 26,
                italics: true,
              }),
            ],
          }),
          new Table({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            layout: TableLayoutType.FIXED,
            rows: [headerRow, ...bodyRows],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = (fileNameBase || `Mo_ta_tung_cau_Toan${config.grade}_HK${semesterRoman}`)
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '_');

  anchor.href = url;
  anchor.download = `${safeName}.docx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
