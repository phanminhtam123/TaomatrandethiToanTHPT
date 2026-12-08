import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Pencil,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Grade, SavedExam } from '../types/exam';
import { downloadCompleteExamDocx } from '../utils/docxExport';
import {
  calculateMatrix,
  copyTextToClipboard,
  downloadWordDocument,
  formatSemesterRoman,
  formatVNNumber,
  generateExamPrompt,
} from '../utils/matrix';

interface SavedExamListProps {
  exams: SavedExam[];
  activeExamId: string | null;
  canSaveCurrent: boolean;
  onSelectExam: (exam: SavedExam) => void;
  onDeleteExam: (id: string) => void;
  onRenameExam: (id: string, newName: string) => void;
  onSaveCurrent: () => void;
}

type GradeFilter = 'all' | Grade;

export function SavedExamList({
  exams,
  activeExamId,
  canSaveCurrent,
  onSelectExam,
  onDeleteExam,
  onRenameExam,
  onSaveCurrent,
}: SavedExamListProps) {
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exams.filter((exam) => {
      if (gradeFilter !== 'all' && exam.config.grade !== gradeFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        exam.name,
        exam.createdDateStr,
        exam.config.school,
        exam.config.examType,
        `lớp ${exam.config.grade}`,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [exams, gradeFilter, searchQuery]);

  const startRename = (exam: SavedExam) => {
    setEditingId(exam.id);
    setEditingName(exam.name);
    setConfirmDeleteId(null);
  };

  const commitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameExam(id, trimmed);
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleDirectWordDownload = (exam: SavedExam) => {
    const matrix = calculateMatrix(exam.config);
    if (exam.generatedPackage) {
      void downloadCompleteExamDocx(exam.config, matrix, exam.generatedPackage, exam.name);
      return;
    }
    downloadWordDocument(exam.config, matrix, exam.name);
  };

  const handleDirectCopyPrompt = async (exam: SavedExam) => {
    const matrix = calculateMatrix(exam.config);
    const text = generateExamPrompt(exam.config, matrix);
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(exam.id);
      setTimeout(() => setCopiedId((curr) => (curr === exam.id ? null : curr)), 1800);
    }
  };

  const filterTabs: { key: GradeFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: '10', label: 'Lớp 10' },
    { key: '11', label: 'Lớp 11' },
    { key: '12', label: 'Lớp 12' },
  ];

  return (
    <section
      id="saved-exams-section"
      className="no-print bg-white dark:bg-[#17212F] border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-[10px] p-5 mt-4"
      aria-labelledby="saved-exams-heading"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h2
            id="saved-exams-heading"
            className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
          >
            Danh sách đề đã tạo
          </h2>
          <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] mt-0.5">
            Đặt tên tự động theo cấu trúc Đề-Ngày tạo-Lớp · Lưu trực tiếp trên trình duyệt
          </p>
        </div>
        <span className="text-[13px] font-mono tabular-nums text-[#5B6B80] dark:text-[#9AA9BC]">
          {exams.length} đề đã lưu
        </span>
      </div>

      {/* Filter & search controls */}
      {exams.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 mb-1 border-b border-[#C9D3DF] dark:border-[#2C3A4D]">
          {/* Segmented filter tabs */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EEF2F6] dark:bg-[#0F1724] self-start"
            role="tablist"
            aria-label="Lọc theo lớp"
          >
            {filterTabs.map((tab) => {
              const active = gradeFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGradeFilter(tab.key)}
                  className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F7B6C] ${
                    active
                      ? 'bg-white dark:bg-[#17212F] text-[#14233B] dark:text-[#E7EDF5] shadow-xs'
                      : 'text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative sm:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5B6B80] dark:text-[#9AA9BC]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, ngày, trường…"
              aria-label="Tìm kiếm đề đã lưu"
              className="w-full rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#EEF2F6] dark:bg-[#0F1724] pl-8 pr-7 py-1.5 text-[13.5px] text-[#14233B] dark:text-[#E7EDF5] placeholder:text-[#5B6B80]/70 dark:placeholder:text-[#9AA9BC]/60 focus-visible:outline-2 focus-visible:outline-[#0F7B6C] dark:focus-visible:outline-[#4CC2AE]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5B6B80] hover:text-[#14233B] dark:text-[#9AA9BC] dark:hover:text-[#E7EDF5] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Empty state */}
      {exams.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-[14.5px] font-medium text-[#14233B] dark:text-[#E7EDF5]">
            Chưa có đề kiểm tra nào được lưu
          </p>
          <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] mt-1 max-w-md mx-auto">
            Sau khi thiết lập thông tin và ma trận đề, bấm “Lưu đề vào danh sách” để lưu lại cấu hình với tên chuẩn <span className="font-mono">Đề-Ngày tạo-Lớp</span>.
          </p>
          <button
            type="button"
            onClick={onSaveCurrent}
            disabled={!canSaveCurrent}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#0F7B6C] dark:bg-[#4CC2AE] px-4 py-2 text-[13.5px] font-medium text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Lưu đề hiện tại
          </button>
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="py-7 text-center text-[13.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
          Không tìm thấy đề nào khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <ul className="divide-y divide-[#C9D3DF] dark:divide-[#2C3A4D]">
          {filteredExams.map((exam) => {
            const isActive = exam.id === activeExamId;
            const isEditing = editingId === exam.id;
            const isConfirmingDelete = confirmDeleteId === exam.id;
            const computed = calculateMatrix(exam.config);
            const semesterRoman = formatSemesterRoman(exam.config.semester);

            return (
              <li
                key={exam.id}
                className={`py-3 px-2.5 -mx-2.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-[#E1F2EF]/60 dark:bg-[#15332F]/60'
                    : 'hover:bg-[#EEF2F6]/60 dark:hover:bg-[#0F1724]/50'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  {/* Left: title + unboxed clean metadata */}
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5 max-w-md">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(exam.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          aria-label="Đổi tên đề"
                          className="w-full rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#0F1724] px-2.5 py-1 text-[14px] font-semibold text-[#14233B] dark:text-[#E7EDF5] focus-visible:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(exam.id)}
                          aria-label="Lưu tên mới"
                          className="p-1.5 rounded-md bg-[#0F7B6C] dark:bg-[#4CC2AE] text-white dark:text-[#06201B] cursor-pointer shrink-0"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Hủy đổi tên"
                          className="p-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] text-[#5B6B80] dark:text-[#9AA9BC] cursor-pointer shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-baseline gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectExam(exam)}
                          className="text-left text-[15px] font-semibold text-[#14233B] dark:text-[#E7EDF5] hover:text-[#0F7B6C] dark:hover:text-[#4CC2AE] transition-colors truncate cursor-pointer"
                          title={exam.name}
                        >
                          {exam.name}
                        </button>
                        {isActive && (
                          <span className="text-[12px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] whitespace-nowrap shrink-0">
                            Đang mở
                          </span>
                        )}
                      </div>
                    )}

                    {/* Zero-pill unboxed metadata line */}
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
                      <span>
                        {exam.config.examType} HK {semesterRoman}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{exam.config.duration} phút</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {computed.totalQuestions} câu ({formatVNNumber(computed.totalPoints)} điểm)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Tỉ lệ {exam.config.ratioKnow}/{exam.config.ratioUnderstand}/
                        {exam.config.ratioApply}%
                      </span>
                      {exam.generatedPackage && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#0F7B6C] dark:text-[#4CC2AE]">
                            Đủ bộ đề 5 phần (Mã {exam.generatedPackage.examCode})
                          </span>
                        </>
                      )}
                      {exam.config.school.trim() && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[200px]">
                            {exam.config.school.trim()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right: action buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectExam(exam)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12.5px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Mở lại
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDirectWordDownload(exam)}
                      title={
                        exam.generatedPackage
                          ? 'Tải bộ đề hoàn chỉnh 5 phần (.docx)'
                          : 'Tải ma trận Word'
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {exam.generatedPackage ? (
                        <>
                          <FileText className="h-3.5 w-3.5 text-[#0F7B6C] dark:text-[#4CC2AE]" />
                          .docx
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" />
                          Word
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDirectCopyPrompt(exam)}
                      title="Sao chép yêu cầu tạo đề"
                      className="inline-flex items-center gap-1 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedId === exam.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#0F7B6C] dark:text-[#4CC2AE]" />
                          Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Chép
                        </>
                      )}
                    </button>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startRename(exam)}
                        title="Đổi tên đề"
                        aria-label={`Đổi tên ${exam.name}`}
                        className="p-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteExam(exam.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-md bg-[#B8322A] dark:bg-[#FF8A80] px-2.5 py-1.5 text-[12.5px] font-medium text-white dark:text-[#2D0806] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] px-2 py-1.5 text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(exam.id);
                          setEditingId(null);
                        }}
                        title="Xóa đề khỏi danh sách"
                        aria-label={`Xóa ${exam.name}`}
                        className="p-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#B8322A] dark:hover:text-[#FF8A80] hover:border-[#B8322A]/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
