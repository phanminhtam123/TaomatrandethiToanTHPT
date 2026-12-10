import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Check,
  CheckSquare,
  Plus,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  type CurriculumCatalogItem,
  type SavedGeneralInfo,
  clearSavedGeneralInfo,
  filterMathCatalog,
  getStandardChaptersFor,
  loadSavedGeneralInfo,
  persistSavedGeneralInfo,
} from '../data/curriculum';
import type { ExamConfig, ExamType, Grade, Semester } from '../types/exam';
import {
  autoAllocateCountsByTypes,
  dividePointsByQuestionCounts,
  formatSemesterRoman,
  formatVNNumber,
  getEffectiveWeights,
} from '../utils/matrix';

interface ExamFormProps {
  config: ExamConfig;
  onChange: (updater: (prev: ExamConfig) => ExamConfig) => void;
  onGradeOrSemesterChange: (grade: Grade, semester: Semester) => void;
}

const inputBaseClass =
  'w-full rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#EEF2F6] dark:bg-[#0F1724] px-2.5 py-2 text-[14.5px] text-[#14233B] dark:text-[#E7EDF5] placeholder:text-[#5B6B80]/70 dark:placeholder:text-[#9AA9BC]/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C] dark:focus-visible:outline-[#4CC2AE]';

const labelBaseClass =
  'block text-[13px] font-medium text-[#5B6B80] dark:text-[#9AA9BC] mb-1';

const cardBaseClass =
  'bg-white dark:bg-[#17212F] border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-[10px] p-[18px]';

export function ExamForm({
  config,
  onChange,
  onGradeOrSemesterChange,
}: ExamFormProps) {
  const [newChapterName, setNewChapterName] = useState('');
  const [catalogScope, setCatalogScope] = useState<'current' | 'current-grade' | 'all-thpt'>('current');
  const [catalogKind, setCatalogKind] = useState<'all' | 'chapter' | 'lesson'>('all');
  const [showWeightEditor, setShowWeightEditor] = useState(false);
  const [showPointDivider, setShowPointDivider] = useState(false);
  const [showAutoAllocator, setShowAutoAllocator] = useState(false);
  const [savedGeneralInfo, setSavedGeneralInfo] =
    useState<SavedGeneralInfo | null>(() => loadSavedGeneralInfo());
  const [generalInfoFeedback, setGeneralInfoFeedback] = useState<string | null>(
    null
  );
  const [autoTypes, setAutoTypes] = useState<{
    tn: boolean;
    tf: boolean;
    tln: boolean;
    tl: boolean;
  }>(() => ({
    tn: config.part1Count > 0,
    tf: config.part2Count > 0,
    tln: config.part3Count > 0,
    tl: (config.part4Count || 0) > 0,
  }));

  // Khi người dùng nhập từ khóa tìm kiếm, nếu phạm vi hiện tại không khớp thì tự động tìm trên toàn bộ chương trình Toán THPT (Lớp 10, 11, 12)
  const filteredCatalog = useMemo(() => {
    const query = newChapterName.trim();
    const gradeArg = catalogScope === 'all-thpt' ? 'all' : config.grade;
    const semesterArg = catalogScope === 'current' ? config.semester : 'all';
    const primaryList = filterMathCatalog(
      query,
      gradeArg,
      semesterArg,
      catalogKind
    );
    if (primaryList.length > 0 || !query || catalogScope === 'all-thpt') {
      return primaryList;
    }
    return filterMathCatalog(query, 'all', 'all', catalogKind);
  }, [newChapterName, catalogScope, catalogKind, config.grade, config.semester]);

  const handleAddCatalogItem = (item: CurriculumCatalogItem) => {
    const cleanName =
      item.kind === 'chapter' ? item.chapterTitle : item.title;
    onChange((prev) => {
      const exists = prev.chapters.some(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) {
        return {
          ...prev,
          chapters: prev.chapters.map((c) =>
            c.name.toLowerCase() === cleanName.toLowerCase()
              ? { ...c, selected: true }
              : c
          ),
        };
      }
      return {
        ...prev,
        chapters: [
          ...prev.chapters,
          {
            id: `cat-${item.id}-${Date.now()}`,
            name: cleanName,
            selected: true,
            weight: item.defaultWeight,
            isCustom: true,
          },
        ],
      };
    });
  };

  const handleRemoveByName = (name: string) => {
    onChange((prev) => ({
      ...prev,
      chapters: prev.chapters.filter(
        (c) => c.name.toLowerCase() !== name.toLowerCase()
      ),
    }));
  };

  const handleAddChapter = () => {
    const trimmed = newChapterName.trim();
    if (!trimmed) return;
    // Nếu khớp chính xác 1 mục trong danh sách lọc thì thêm mục chuẩn đó, ngược lại thêm theo nội dung người dùng gõ
    const exactCatalogMatch = filteredCatalog.find(
      (item) =>
        item.title.toLowerCase() === trimmed.toLowerCase() ||
        item.chapterTitle.toLowerCase() === trimmed.toLowerCase()
    );
    if (exactCatalogMatch) {
      handleAddCatalogItem(exactCatalogMatch);
      setNewChapterName('');
      return;
    }

    onChange((prev) => {
      const exists = prev.chapters.some(
        (c) => c.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) {
        return {
          ...prev,
          chapters: prev.chapters.map((c) =>
            c.name.toLowerCase() === trimmed.toLowerCase()
              ? { ...c, selected: true }
              : c
          ),
        };
      }
      return {
        ...prev,
        chapters: [
          ...prev.chapters,
          {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: trimmed,
            selected: true,
            weight: 3,
            isCustom: true,
          },
        ],
      };
    });
    setNewChapterName('');
  };

  const handleChapterKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCatalog.length === 1) {
        handleAddCatalogItem(filteredCatalog[0]);
        setNewChapterName('');
      } else {
        handleAddChapter();
      }
    }
  };

  const handleAddStandardSemesterChapters = () => {
    const std = getStandardChaptersFor(config.grade, config.semester);
    onChange((prev) => {
      const existingNames = new Set(
        prev.chapters.map((c) => c.name.toLowerCase())
      );
      const toAdd = std.filter(
        (item) => !existingNames.has(item.name.toLowerCase())
      );
      return {
        ...prev,
        chapters: [...prev.chapters, ...toAdd],
      };
    });
  };

  const handleClearAllChapters = () => {
    onChange((prev) => ({
      ...prev,
      chapters: [],
    }));
  };

  const { w1, w2, w3, w4 } = getEffectiveWeights(config);
  const currentTotalPoints =
    (config.part1Count || 0) * w1 +
    (config.part2Count || 0) * w2 +
    (config.part3Count || 0) * w3 +
    (config.part4Count || 0) * w4;

  const ratioTotal =
    Math.max(0, config.ratioKnow || 0) +
    Math.max(0, config.ratioUnderstand || 0) +
    Math.max(0, config.ratioApply || 0);

  const toggleAutoType = (key: 'tn' | 'tf' | 'tln' | 'tl') => {
    setAutoTypes((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.tn && !next.tf && !next.tln && !next.tl) {
        return prev; // Giữ ít nhất 1 loại
      }
      return next;
    });
  };

  const handleApplyAutoAllocate = (typesOverride?: {
    tn: boolean;
    tf: boolean;
    tln: boolean;
    tl: boolean;
  }) => {
    const activeTypes = typesOverride ?? autoTypes;
    if (typesOverride) {
      setAutoTypes(typesOverride);
    }
    onChange((prev) => {
      const counts = autoAllocateCountsByTypes(prev, activeTypes, 10);
      return {
        ...prev,
        ...counts,
      };
    });
  };

  const handleResetStandardWeights = () => {
    onChange((prev) => ({
      ...prev,
      part1Weight: 0.25,
      part2Weight: 1.0,
      part3Weight: 0.5,
      part4Weight: 1.0,
    }));
  };

  const handleDividePoints = (
    mode:
      | 'scale-to-10'
      | 'equal-part-pools'
      | 'equal-all-questions'
      | 'custom-pools' = 'scale-to-10',
    customPools?: [number, number, number, number]
  ) => {
    onChange((prev) => {
      const res = dividePointsByQuestionCounts(prev, mode, customPools, 10);
      return {
        ...prev,
        part1Weight: res.part1Weight,
        part2Weight: res.part2Weight,
        part3Weight: res.part3Weight,
        part4Weight: res.part4Weight,
      };
    });
  };

  const handleChangePartPool = (partIndex: 0 | 1 | 2 | 3, newPoolPoints: number) => {
    const safePool = Math.max(0, newPoolPoints);
    onChange((prev) => {
      const counts = [
        Math.max(0, prev.part1Count || 0),
        Math.max(0, prev.part2Count || 0),
        Math.max(0, prev.part3Count || 0),
        Math.max(0, prev.part4Count || 0),
      ];
      const count = counts[partIndex];
      if (count <= 0) return prev;
      const newUnitWeight = Number((safePool / count).toFixed(6));
      if (partIndex === 0) return { ...prev, part1Weight: newUnitWeight };
      if (partIndex === 1) return { ...prev, part2Weight: newUnitWeight };
      if (partIndex === 2) return { ...prev, part3Weight: newUnitWeight };
      return { ...prev, part4Weight: newUnitWeight };
    });
  };

  const isGeneralInfoMatchingSaved = useMemo(() => {
    if (!savedGeneralInfo) return false;
    return (
      savedGeneralInfo.school === config.school &&
      savedGeneralInfo.department === config.department &&
      savedGeneralInfo.schoolYear === config.schoolYear &&
      savedGeneralInfo.grade === config.grade &&
      savedGeneralInfo.semester === config.semester &&
      savedGeneralInfo.examType === config.examType &&
      savedGeneralInfo.duration === config.duration
    );
  }, [
    savedGeneralInfo,
    config.school,
    config.department,
    config.schoolYear,
    config.grade,
    config.semester,
    config.examType,
    config.duration,
  ]);

  const handleSaveGeneralInfoAsDefault = () => {
    const saved = persistSavedGeneralInfo(config);
    setSavedGeneralInfo(saved);
    setGeneralInfoFeedback('Đã lưu thông tin chung làm mặc định cho các lần sau');
    window.setTimeout(() => {
      setGeneralInfoFeedback(null);
    }, 3000);
  };

  const handleClearDefaultGeneralInfo = () => {
    clearSavedGeneralInfo();
    setSavedGeneralInfo(null);
    setGeneralInfoFeedback('Đã xoá cấu hình thông tin chung mặc định');
    window.setTimeout(() => {
      setGeneralInfoFeedback(null);
    }, 2500);
  };

  return (
    <div className="space-y-4 no-print">
      {/* Thông tin chung */}
      <section className={cardBaseClass} aria-labelledby="section-general-info">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h2
            id="section-general-info"
            className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
          >
            Thông tin chung
          </h2>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveGeneralInfoAsDefault}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isGeneralInfoMatchingSaved
                  ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF] dark:bg-[#15332F] text-[#0F7B6C] dark:text-[#4CC2AE]'
                  : 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F]'
              }`}
              title="Lưu Trường, Sở GD&ĐT, Năm học, Lớp, Học kì, Loại đề và Thời gian làm mặc định cho những lần sử dụng sau"
            >
              {isGeneralInfoMatchingSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Đã lưu mặc định
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Lưu mặc định
                </>
              )}
            </button>

            {savedGeneralInfo && (
              <button
                type="button"
                onClick={handleClearDefaultGeneralInfo}
                className="inline-flex items-center gap-1 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2 py-1 text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#B8322A] dark:hover:text-[#FF8A80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Xoá thông tin mặc định đã lưu"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {generalInfoFeedback && (
          <div className="mb-2.5 flex items-center gap-1.5 rounded-md bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-1.5 text-[12.5px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE]">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{generalInfoFeedback}</span>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label htmlFor="sch" className={labelBaseClass}>
              Trường
            </label>
            <input
              id="sch"
              type="text"
              value={config.school}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, school: e.target.value }))
              }
              placeholder="THPT ……………"
              className={inputBaseClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="sd" className={labelBaseClass}>
                Sở GD&amp;ĐT
              </label>
              <input
                id="sd"
                type="text"
                value={config.department}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, department: e.target.value }))
                }
                placeholder="……………"
                className={inputBaseClass}
              />
            </div>
            <div>
              <label htmlFor="yr" className={labelBaseClass}>
                Năm học
              </label>
              <input
                id="yr"
                type="text"
                value={config.schoolYear}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, schoolYear: e.target.value }))
                }
                className={inputBaseClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="cl" className={labelBaseClass}>
                Lớp
              </label>
              <select
                id="cl"
                value={config.grade}
                onChange={(e) =>
                  onGradeOrSemesterChange(
                    e.target.value as Grade,
                    config.semester
                  )
                }
                className={inputBaseClass}
              >
                <option value="10">10</option>
                <option value="11">11</option>
                <option value="12">12</option>
              </select>
            </div>
            <div>
              <label htmlFor="hk" className={labelBaseClass}>
                Học kì
              </label>
              <select
                id="hk"
                value={config.semester}
                onChange={(e) =>
                  onGradeOrSemesterChange(
                    config.grade,
                    e.target.value as Semester
                  )
                }
                className={inputBaseClass}
              >
                <option value="1">I</option>
                <option value="2">II</option>
              </select>
            </div>
            <div>
              <label htmlFor="ty" className={labelBaseClass}>
                Loại đề
              </label>
              <select
                id="ty"
                value={config.examType}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    examType: e.target.value as ExamType,
                  }))
                }
                className={inputBaseClass}
              >
                <option value="Cuối học kì">Cuối học kì</option>
                <option value="Giữa học kì">Giữa học kì</option>
                <option value="15 phút">15 phút</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="tm" className={labelBaseClass}>
                Thời gian (phút)
              </label>
              <input
                id="tm"
                type="number"
                min={15}
                value={config.duration}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    duration: Math.max(1, Number(e.target.value) || 0),
                  }))
                }
                className={`${inputBaseClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="mon" className={labelBaseClass}>
                Môn
              </label>
              <input
                id="mon"
                type="text"
                value={config.subject}
                readOnly
                className={`${inputBaseClass} opacity-80 cursor-default`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Nội dung cần kiểm tra */}
      <section className={cardBaseClass} aria-labelledby="section-chapters">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <h2
            id="section-chapters"
            className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
          >
            Nội dung cần kiểm tra
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] tabular-nums whitespace-nowrap">
              {config.chapters.filter((c) => c.selected).length}/
              {config.chapters.length} chủ đề
            </span>
            {config.chapters.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllChapters}
                className="text-[11.5px] font-medium text-[#B8322A] dark:text-[#FF8A80] hover:underline whitespace-nowrap cursor-pointer"
                title="Xoá tất cả nội dung đã chọn"
              >
                Xoá tất cả
              </button>
            )}
          </div>
        </div>
        <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] mb-2.5 leading-snug">
          Nhập ngắn gọn từ khóa (ví dụ: <em>đạo hàm, cực trị, tiệm cận, vectơ, tích phân, xác suất…</em>) để lọc và chọn chương, bài học môn Toán THPT; ô số bên phải là trọng số để chia số câu.
        </p>

        {/* Danh sách các Chương / Bài học đã thêm (mỗi mục có ô kiểm, tên, trọng số và nút Xoá) */}
        {config.chapters.length > 0 && (
          <div className="divide-y divide-[#C9D3DF] dark:divide-[#2C3A4D] mb-3 border-b border-[#C9D3DF] dark:border-[#2C3A4D]">
            {config.chapters.map((chapter) => (
              <div
                key={chapter.id}
                className="grid grid-cols-[auto_1fr_56px_auto] items-center gap-2 py-2.5"
              >
                <input
                  type="checkbox"
                  checked={chapter.selected}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      chapters: prev.chapters.map((c) =>
                        c.id === chapter.id
                          ? { ...c, selected: e.target.checked }
                          : c
                      ),
                    }))
                  }
                  aria-label={`Chọn ${chapter.name}`}
                  className="h-[18px] w-[18px] accent-[#0F7B6C] dark:accent-[#4CC2AE] cursor-pointer rounded"
                />
                <span
                  className={`text-[14px] leading-snug ${
                    chapter.selected
                      ? 'text-[#14233B] dark:text-[#E7EDF5]'
                      : 'text-[#5B6B80] dark:text-[#9AA9BC] line-through'
                  }`}
                >
                  {chapter.name}
                </span>
                <input
                  type="number"
                  min={1}
                  value={chapter.weight}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      chapters: prev.chapters.map((c) =>
                        c.id === chapter.id
                          ? {
                              ...c,
                              weight: Math.max(1, Number(e.target.value) || 1),
                            }
                          : c
                      ),
                    }))
                  }
                  aria-label={`Trọng số của ${chapter.name}`}
                  className="w-full rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#EEF2F6] dark:bg-[#0F1724] px-1.5 py-1.5 text-center text-[14px] font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5] focus-visible:outline-2 focus-visible:outline-[#0F7B6C] dark:focus-visible:outline-[#4CC2AE]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      chapters: prev.chapters.filter(
                        (c) => c.id !== chapter.id
                      ),
                    }))
                  }
                  title="Xoá nội dung này"
                  aria-label={`Xoá ${chapter.name}`}
                  className="inline-flex items-center gap-1 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] px-2 py-1.5 text-[12px] font-medium text-[#5B6B80] hover:border-[#B8322A] hover:text-[#B8322A] dark:text-[#9AA9BC] dark:hover:border-[#FF8A80] dark:hover:text-[#FF8A80] transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xoá</span>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Hàng ô trống nhập dữ liệu ngắn gọn để lọc chương, bài Toán THPT + nút Thêm */}
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5B6B80] dark:text-[#9AA9BC]" />
            <input
              type="text"
              value={newChapterName}
              onChange={(e) => setNewChapterName(e.target.value)}
              onKeyDown={handleChapterKeyDown}
              placeholder="Nhập ngắn gọn để lọc chương, bài Toán THPT…"
              aria-label="Nhập ngắn gọn để lọc chương, bài Toán THPT"
              className={`${inputBaseClass} pl-8 pr-7`}
            />
            {newChapterName && (
              <button
                type="button"
                onClick={() => setNewChapterName('')}
                aria-label="Xoá từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5B6B80] hover:text-[#14233B] dark:text-[#9AA9BC] dark:hover:text-[#E7EDF5] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleAddChapter}
            disabled={!newChapterName.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[14px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            <Plus className="h-4 w-4" />
            Thêm
          </button>
        </div>

        {/* Bộ lọc phạm vi Danh mục Chương, Bài môn Toán cấp THPT (GDPT 2018) */}
        <div className="mt-2.5 rounded-lg border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#EEF2F6]/65 dark:bg-[#0F1724]/65 p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setCatalogScope('current')}
                className={`rounded px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  catalogScope === 'current'
                    ? 'bg-[#0F7B6C] dark:bg-[#4CC2AE] text-white dark:text-[#06201B]'
                    : 'bg-white dark:bg-[#17212F] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5]'
                }`}
              >
                Toán {config.grade} – HK {formatSemesterRoman(config.semester)}
              </button>
              <button
                type="button"
                onClick={() => setCatalogScope('current-grade')}
                className={`rounded px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  catalogScope === 'current-grade'
                    ? 'bg-[#0F7B6C] dark:bg-[#4CC2AE] text-white dark:text-[#06201B]'
                    : 'bg-white dark:bg-[#17212F] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5]'
                }`}
              >
                Cả năm Lớp {config.grade}
              </button>
              <button
                type="button"
                onClick={() => setCatalogScope('all-thpt')}
                className={`rounded px-2 py-1 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  catalogScope === 'all-thpt'
                    ? 'bg-[#0F7B6C] dark:bg-[#4CC2AE] text-white dark:text-[#06201B]'
                    : 'bg-white dark:bg-[#17212F] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5]'
                }`}
              >
                Toàn cấp THPT (10–12)
              </button>
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  { key: 'all', label: 'Chương & Bài' },
                  { key: 'chapter', label: 'Chương' },
                  { key: 'lesson', label: 'Bài học' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCatalogKind(tab.key)}
                  className={`rounded border px-1.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    catalogKind === tab.key
                      ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] text-[#0F7B6C] dark:text-[#4CC2AE]'
                      : 'border-transparent text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Nút thêm nhanh toàn bộ các chương chuẩn của Học kì hiện tại */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
              Tìm thấy {filteredCatalog.length} mục phù hợp:
            </span>
            <button
              type="button"
              onClick={handleAddStandardSemesterChapters}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:underline cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Thêm đủ chương Lớp {config.grade} HK {formatSemesterRoman(config.semester)}
            </button>
          </div>

          {/* Danh sách Chương / Bài đã lọc có nút "+ Thêm" hoặc "Xoá" */}
          <div className="max-h-[230px] overflow-y-auto divide-y divide-[#C9D3DF]/70 dark:divide-[#2C3A4D]/70 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F]">
            {filteredCatalog.length === 0 ? (
              <div className="p-3 text-center text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
                Không tìm thấy chương/bài khớp từ khóa. Bấm nút <strong>+ Thêm</strong> ở trên để thêm trực tiếp nội dung vừa nhập.
              </div>
            ) : (
              filteredCatalog.map((item) => {
                const canonicalName =
                  item.kind === 'chapter' ? item.chapterTitle : item.title;
                const isAdded = config.chapters.some(
                  (c) => c.name.toLowerCase() === canonicalName.toLowerCase()
                );
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 hover:bg-[#EEF2F6]/60 dark:hover:bg-[#0F1724]/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#14233B] dark:text-[#E7EDF5] leading-snug">
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
                        {item.kind === 'chapter' ? 'Chương' : `Bài học · ${item.chapterTitle}`} · Toán {item.grade} HK {formatSemesterRoman(item.semester)}
                      </div>
                    </div>

                    {isAdded ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveByName(canonicalName)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#B8322A]/60 dark:border-[#FF8A80]/60 bg-white dark:bg-[#17212F] px-2.5 py-1 text-[12px] font-medium text-[#B8322A] dark:text-[#FF8A80] hover:bg-[#B8322A]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xoá
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddCatalogItem(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-2.5 py-1 text-[12px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Cấu trúc đề & Tỉ lệ mức độ */}
      <section className={cardBaseClass} aria-labelledby="section-structure">
        {/* Header + 3 nút chức năng: Chia điểm, Thang điểm & Phân bổ tự động */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2
            id="section-structure"
            className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
          >
            Cấu trúc đề
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                handleDividePoints('scale-to-10');
                setShowPointDivider(true);
                setShowWeightEditor(false);
                setShowAutoAllocator(false);
              }}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showPointDivider
                  ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF] dark:bg-[#15332F] text-[#0F7B6C] dark:text-[#4CC2AE]'
                  : 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F]'
              }`}
              title="Dựa vào số câu đã chọn, chia đều điểm cho mỗi câu trong từng dạng sao cho tổng đủ 10 điểm"
            >
              <Calculator className="h-3.5 w-3.5" />
              Chia điểm
            </button>

            <button
              type="button"
              onClick={() => {
                setShowWeightEditor((v) => !v);
                setShowPointDivider(false);
                setShowAutoAllocator(false);
              }}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showWeightEditor
                  ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF] dark:bg-[#15332F] text-[#0F7B6C] dark:text-[#4CC2AE]'
                  : 'border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] text-[#14233B] dark:text-[#E7EDF5] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Thang điểm
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAutoAllocator((v) => !v);
                setShowPointDivider(false);
                setShowWeightEditor(false);
              }}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAutoAllocator
                  ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF] dark:bg-[#15332F] text-[#0F7B6C] dark:text-[#4CC2AE]'
                  : 'border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] text-[#14233B] dark:text-[#E7EDF5] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Phân bổ tự động…
            </button>
          </div>
        </div>

        {/* Bảng con 0: Chia điểm (dựa vào số câu đã chọn, chia đều điểm cho mỗi câu trong dạng) */}
        {showPointDivider && (
          <div className="mb-3.5 rounded-lg border border-[#0F7B6C]/40 dark:border-[#4CC2AE]/40 bg-[#E1F2EF]/35 dark:bg-[#15332F]/40 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#14233B] dark:text-[#E7EDF5]">
                Chia đều điểm theo số câu đã chọn trong từng dạng:
              </span>
              <button
                type="button"
                onClick={() => setShowPointDivider(false)}
                className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5] cursor-pointer"
              >
                Đóng
              </button>
            </div>

            {/* 3 nút chế độ chia điểm nhanh */}
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => handleDividePoints('scale-to-10')}
                className="flex items-center justify-between gap-2 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-left text-[12px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] transition-colors cursor-pointer"
              >
                <span>
                  <strong>1. Chia theo tỉ trọng dạng (Chuẩn 10đ):</strong> Cân đối quỹ điểm từng dạng rồi chia đều cho số câu trong dạng
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDividePoints('equal-part-pools')}
                className="flex items-center justify-between gap-2 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-left text-[12px] text-[#14233B] dark:text-[#E7EDF5] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE] transition-colors cursor-pointer"
              >
                <span>
                  <strong>2. Chia đều quỹ điểm giữa các dạng có câu:</strong> Mỗi dạng có câu nhận quỹ điểm bằng nhau, rồi chia đều cho từng câu
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleDividePoints('equal-all-questions')}
                className="flex items-center justify-between gap-2 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-left text-[12px] text-[#14233B] dark:text-[#E7EDF5] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE] transition-colors cursor-pointer"
              >
                <span>
                  <strong>3. Chia đều 10 điểm cho toàn bộ số câu:</strong> Mọi câu trong đề có số điểm bằng nhau (10 ÷ Tổng số câu)
                </span>
              </button>
            </div>

            {/* Bảng nhập Tổng điểm từng dạng -> tự động chia đều ra điểm mỗi câu trong dạng */}
            <div className="pt-2 border-t border-[#C9D3DF] dark:border-[#2C3A4D]">
              <div className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] mb-1.5">
                Hoặc nhập <strong>Tổng điểm của từng dạng</strong> để hệ thống tự chia đều cho số câu đã chọn:
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      idx: 0 as const,
                      label: 'Nhiều lựa chọn (TN)',
                      count: config.part1Count || 0,
                      weight: w1,
                    },
                    {
                      idx: 1 as const,
                      label: 'Đúng – sai (TF)',
                      count: config.part2Count || 0,
                      weight: w2,
                    },
                    {
                      idx: 2 as const,
                      label: 'Trả lời ngắn (TLN)',
                      count: config.part3Count || 0,
                      weight: w3,
                    },
                    {
                      idx: 3 as const,
                      label: 'Tự luận (TL)',
                      count: config.part4Count || 0,
                      weight: w4,
                    },
                  ]
                ).map((part) => {
                  const poolPoints = Number((part.count * part.weight).toFixed(2));
                  return (
                    <div
                      key={part.idx}
                      className={`rounded-md border p-2 ${
                        part.count > 0
                          ? 'border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F]'
                          : 'border-[#C9D3DF]/50 dark:border-[#2C3A4D]/50 bg-white/40 dark:bg-[#17212F]/40 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] mb-1">
                        <span className="truncate">{part.label}</span>
                        <span className="font-mono tabular-nums text-[#5B6B80] dark:text-[#9AA9BC]">
                          {part.count} câu
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.25"
                          min={0}
                          max={10}
                          disabled={part.count <= 0}
                          value={part.count > 0 ? poolPoints : 0}
                          onChange={(e) =>
                            handleChangePartPool(
                              part.idx,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          aria-label={`Tổng điểm dạng ${part.label}`}
                          className="w-16 rounded border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#EEF2F6] dark:bg-[#0F1724] px-1.5 py-1 text-center text-[12.5px] font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5]"
                        />
                        <span className="text-[11.5px] font-mono tabular-nums text-[#0F7B6C] dark:text-[#4CC2AE]">
                          {part.count > 0
                            ? `→ ${formatVNNumber(part.weight)}đ/câu`
                            : '0 câu'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Bảng con 1: Chỉnh sửa thang điểm mỗi loại (TN, TF, TLN, Tự luận) */}
        {showWeightEditor && (
          <div className="mb-3.5 rounded-lg border border-[#0F7B6C]/40 dark:border-[#4CC2AE]/40 bg-[#E1F2EF]/35 dark:bg-[#15332F]/40 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[13px] font-semibold text-[#14233B] dark:text-[#E7EDF5]">
                Chỉnh sửa điểm mỗi câu (TN · TF · TLN · Tự luận)
              </span>
              <button
                type="button"
                onClick={handleResetStandardWeights}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                title="Khôi phục thang điểm chuẩn Bộ GD&ĐT"
              >
                <RotateCcw className="h-3 w-3" />
                Chuẩn Bộ GD&amp;ĐT
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="w1" className={labelBaseClass}>
                  Điểm / câu TN (Nhiều lựa chọn)
                </label>
                <input
                  id="w1"
                  type="number"
                  step="0.05"
                  min={0.05}
                  max={10}
                  value={config.part1Weight}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      part1Weight: Math.max(0.05, Number(e.target.value) || 0.25),
                    }))
                  }
                  className={`${inputBaseClass} bg-white dark:bg-[#17212F] font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="w2" className={labelBaseClass}>
                  Điểm / câu TF (Đúng – sai, 4 ý)
                </label>
                <input
                  id="w2"
                  type="number"
                  step="0.1"
                  min={0.1}
                  max={10}
                  value={config.part2Weight}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      part2Weight: Math.max(0.1, Number(e.target.value) || 1.0),
                    }))
                  }
                  className={`${inputBaseClass} bg-white dark:bg-[#17212F] font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="w3" className={labelBaseClass}>
                  Điểm / câu TLN (Trả lời ngắn)
                </label>
                <input
                  id="w3"
                  type="number"
                  step="0.05"
                  min={0.05}
                  max={10}
                  value={config.part3Weight}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      part3Weight: Math.max(0.05, Number(e.target.value) || 0.5),
                    }))
                  }
                  className={`${inputBaseClass} bg-white dark:bg-[#17212F] font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="w4" className={labelBaseClass}>
                  Điểm / câu Tự luận (TL)
                </label>
                <input
                  id="w4"
                  type="number"
                  step="0.25"
                  min={0.1}
                  max={10}
                  value={config.part4Weight}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      part4Weight: Math.max(0.1, Number(e.target.value) || 1.0),
                    }))
                  }
                  className={`${inputBaseClass} bg-white dark:bg-[#17212F] font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>
        )}

        {/* Bảng con 2: Phân bổ tự động có tùy chọn loại câu hỏi */}
        {showAutoAllocator && (
          <div className="mb-3.5 rounded-lg border border-[#0F7B6C]/40 dark:border-[#4CC2AE]/40 bg-[#E1F2EF]/35 dark:bg-[#15332F]/40 p-3 space-y-2.5">
            <div className="text-[13px] font-semibold text-[#14233B] dark:text-[#E7EDF5]">
              Tùy chọn loại câu hỏi muốn đưa vào đề:
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'tn', label: 'Nhiều lựa chọn (TN)', weight: w1 },
                  { key: 'tf', label: 'Đúng – sai (TF)', weight: w2 },
                  { key: 'tln', label: 'Trả lời ngắn (TLN)', weight: w3 },
                  { key: 'tl', label: 'Tự luận (TL)', weight: w4 },
                ] as const
              ).map((item) => {
                const checked = autoTypes[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleAutoType(item.key)}
                    className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-left text-[12.5px] transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] text-[#14233B] dark:text-[#E7EDF5] font-medium'
                        : 'border-[#C9D3DF] dark:border-[#2C3A4D] bg-white/50 dark:bg-[#17212F]/40 text-[#5B6B80] dark:text-[#9AA9BC]'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-3.5 w-3.5 text-[#0F7B6C] dark:text-[#4CC2AE] shrink-0" />
                    ) : (
                      <Square className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleApplyAutoAllocate()}
              className="w-full rounded-md bg-[#0F7B6C] dark:bg-[#4CC2AE] px-3 py-1.5 text-[13px] font-semibold text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] transition-colors cursor-pointer"
            >
              Chia tự động theo loại đã chọn (Tròn 10 điểm)
            </button>

            <div className="pt-2 border-t border-[#C9D3DF] dark:border-[#2C3A4D]">
              <div className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] mb-1.5">
                Hoặc chọn nhanh mẫu cấu trúc phổ biến:
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyAutoAllocate({
                      tn: true,
                      tf: true,
                      tln: true,
                      tl: false,
                    })
                  }
                  className="text-left rounded border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12px] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE] transition-colors cursor-pointer"
                >
                  <strong>Chuẩn GDPT 2018 (100% Trắc nghiệm):</strong> 12 TN · 4 TF · 6 TLN · 0 TL
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyAutoAllocate({
                      tn: true,
                      tf: true,
                      tln: true,
                      tl: true,
                    })
                  }
                  className="text-left rounded border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12px] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE] transition-colors cursor-pointer"
                >
                  <strong>Kết hợp đủ 4 loại (70% TN/TF/TLN + 30% TL):</strong> 12 TN · 2 TF · 4 TLN · 3 TL
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyAutoAllocate({
                      tn: true,
                      tf: true,
                      tln: false,
                      tl: true,
                    })
                  }
                  className="text-left rounded border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12px] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE] transition-colors cursor-pointer"
                >
                  <strong>TN + Đúng/Sai + Tự luận:</strong> 16 TN · 3 TF · 0 TLN · 3 TL
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyAutoAllocate({
                      tn: true,
                      tf: false,
                      tln: false,
                      tl: true,
                    })
                  }
                  className="text-left rounded border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-1.5 text-[12px] hover:border-[#0F7B6C] dark:hover:border-[#4CC2AE] transition-colors cursor-pointer"
                >
                  <strong>Truyền thống (70% Nhiều lựa chọn + 30% Tự luận):</strong> 28 TN · 3 TL
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4 ô nhập số lượng câu hỏi: Nhiều lựa chọn (TN), Đúng – sai (TF), Trả lời ngắn (TLN), Tự luận (TL) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label htmlFor="n1" className={labelBaseClass}>
              Nhiều lựa chọn
            </label>
            <input
              id="n1"
              type="number"
              min={0}
              value={config.part1Count}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  part1Count: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="n2" className={labelBaseClass}>
              Đúng – sai
            </label>
            <input
              id="n2"
              type="number"
              min={0}
              value={config.part2Count}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  part2Count: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="n3" className={labelBaseClass}>
              Trả lời ngắn
            </label>
            <input
              id="n3"
              type="number"
              min={0}
              value={config.part3Count}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  part3Count: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label htmlFor="n4" className={labelBaseClass}>
              Tự luận
            </label>
            <input
              id="n4"
              type="number"
              min={0}
              value={config.part4Count ?? 0}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  part4Count: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className={`${inputBaseClass} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
          <span>
            Điểm: {formatVNNumber(w1)}/câu TN · {formatVNNumber(w2)}/câu TF (4 ý) ·{' '}
            {formatVNNumber(w3)}/câu TLN · {formatVNNumber(w4)}/câu TL.
          </span>
          <div className="flex items-center gap-2">
            {Math.abs(currentTotalPoints - 10) > 1e-3 &&
              (config.part1Count || 0) +
                (config.part2Count || 0) +
                (config.part3Count || 0) +
                (config.part4Count || 0) >
                0 && (
                <button
                  type="button"
                  onClick={() => handleDividePoints('scale-to-10')}
                  className="inline-flex items-center gap-1 rounded border border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF]/60 dark:bg-[#15332F]/60 px-2 py-0.5 text-[11.5px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] transition-colors cursor-pointer"
                  title="Tự động chia đều điểm cho số câu đang có để đủ 10 điểm"
                >
                  <Calculator className="h-3 w-3" />
                  Chia đều đủ 10đ
                </button>
              )}
            <span
              className={`font-mono tabular-nums font-medium ${
                Math.abs(currentTotalPoints - 10) <= 1e-3
                  ? 'text-[#0F7B6C] dark:text-[#4CC2AE]'
                  : 'text-[#B8322A] dark:text-[#FF8A80]'
              }`}
            >
              Tổng: {formatVNNumber(currentTotalPoints)}/10đ
            </span>
          </div>
        </div>

        {/* Tỉ lệ mức độ (%) */}
        <div className="mt-4 pt-4 border-t border-[#C9D3DF] dark:border-[#2C3A4D]">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <h2 className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]">
              Tỉ lệ mức độ (%)
            </h2>
            <span
              className={`text-[12.5px] font-mono tabular-nums font-medium ${
                ratioTotal === 100
                  ? 'text-[#0F7B6C] dark:text-[#4CC2AE]'
                  : 'text-[#B8322A] dark:text-[#FF8A80]'
              }`}
            >
              Tổng: {ratioTotal}%
            </span>
          </div>

          {/* Nút phân bổ nhanh tỉ lệ mức độ */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            <span className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC]">
              Mẫu nhanh:
            </span>
            {(
              [
                [30, 40, 30],
                [40, 30, 30],
                [40, 40, 20],
                [50, 30, 20],
              ] as const
            ).map(([b, h, v]) => {
              const isCurrent =
                config.ratioKnow === b &&
                config.ratioUnderstand === h &&
                config.ratioApply === v;
              return (
                <button
                  key={`${b}-${h}-${v}`}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      ratioKnow: b,
                      ratioUnderstand: h,
                      ratioApply: v,
                    }))
                  }
                  className={`rounded border px-2 py-0.5 text-[11.5px] font-mono tabular-nums transition-colors cursor-pointer ${
                    isCurrent
                      ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF] dark:bg-[#15332F] text-[#0F7B6C] dark:text-[#4CC2AE] font-semibold'
                      : 'border-[#C9D3DF] dark:border-[#2C3A4D] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5]'
                  }`}
                >
                  {b}-{h}-{v}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="lb" className={labelBaseClass}>
                Biết
              </label>
              <input
                id="lb"
                type="number"
                min={0}
                max={100}
                value={config.ratioKnow}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    ratioKnow: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className={`${inputBaseClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="lh" className={labelBaseClass}>
                Hiểu
              </label>
              <input
                id="lh"
                type="number"
                min={0}
                max={100}
                value={config.ratioUnderstand}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    ratioUnderstand: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className={`${inputBaseClass} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="lv" className={labelBaseClass}>
                Vận dụng
              </label>
              <input
                id="lv"
                type="number"
                min={0}
                max={100}
                value={config.ratioApply}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    ratioApply: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className={`${inputBaseClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          {/* Stacked visual bar */}
          <div
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#EEF2F6] dark:bg-[#0F1724] mt-3"
            aria-hidden="true"
          >
            <div
              style={{ flex: Math.max(0, config.ratioKnow || 0) }}
              className="bg-[#5FA4CB] transition-all duration-200"
            />
            <div
              style={{ flex: Math.max(0, config.ratioUnderstand || 0) }}
              className="bg-[#0F7B6C] dark:bg-[#4CC2AE] transition-all duration-200"
            />
            <div
              style={{ flex: Math.max(0, config.ratioApply || 0) }}
              className="bg-[#E0A33A] transition-all duration-200"
            />
          </div>

          <div className="flex items-center justify-between text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] mt-1.5 font-mono tabular-nums">
            <span>Biết {config.ratioKnow}%</span>
            <span>Hiểu {config.ratioUnderstand}%</span>
            <span>Vận dụng {config.ratioApply}%</span>
          </div>
        </div>
      </section>
    </div>
  );
}
