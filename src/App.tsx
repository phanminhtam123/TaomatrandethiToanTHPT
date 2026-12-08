import { useEffect, useMemo, useRef, useState } from 'react';
import { FileCheck2, Loader2, Moon, Sun } from 'lucide-react';
import { ExamForm } from './components/ExamForm';
import { GenerateScopeModal } from './components/GenerateScopeModal';
import { GeneratedExamViewer } from './components/GeneratedExamViewer';
import { MatrixPreview } from './components/MatrixPreview';
import { QuestionBlueprintPanel } from './components/QuestionBlueprintPanel';
import { SavedExamList } from './components/SavedExamList';
import { createChaptersFor, createDefaultExamConfig } from './data/curriculum';
import type {
  ExamConfig,
  GeneratedExamPackage,
  GenerationScope,
  Grade,
  QuestionBlueprintItem,
  SavedExam,
  Semester,
} from './types/exam';
import {
  buildExamName,
  calculateMatrix,
  cloneExamConfig,
  formatVNDate,
  loadSavedExams,
  persistSavedExams,
} from './utils/matrix';
import {
  buildQuestionBlueprintsFromMatrix,
  downloadBlueprintsDocx,
  loadSavedBlueprintsDraft,
  persistSavedBlueprintsDraft,
} from './utils/questionBlueprints';

const THEME_STORAGE_KEY = 'math_exam_matrix_theme';

function getInitialDarkTheme(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Fallback to media query
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

const DEFAULT_SCOPE: GenerationScope = {
  mode: 'full',
  includePart1: true,
  includePart2: true,
  includePart3: true,
  includePart4: true,
  useCustomBlueprints: true,
};

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDarkTheme);
  const [config, setConfig] = useState<ExamConfig>(() =>
    createDefaultExamConfig()
  );
  const [savedExams, setSavedExams] = useState<SavedExam[]>(() =>
    loadSavedExams()
  );
  const [activeExamId, setActiveExamId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [blueprintFeedback, setBlueprintFeedback] = useState<string | null>(null);

  const matrix = useMemo(() => calculateMatrix(config), [config]);

  const [questionBlueprints, setQuestionBlueprints] = useState<
    QuestionBlueprintItem[]
  >(() =>
    buildQuestionBlueprintsFromMatrix(
      calculateMatrix(createDefaultExamConfig()),
      loadSavedBlueprintsDraft()
    )
  );
  const [showBlueprints, setShowBlueprints] = useState<boolean>(true);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState<boolean>(false);
  const [generationScope, setGenerationScope] =
    useState<GenerationScope>(DEFAULT_SCOPE);

  const [generatedPackage, setGeneratedPackage] =
    useState<GeneratedExamPackage | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    persistSavedExams(savedExams);
  }, [savedExams]);

  // Đồng bộ bảng mô tả từng câu & dạng mỗi khi cấu trúc ma trận thay đổi, giữ lại các ô đã sửa
  useEffect(() => {
    setQuestionBlueprints((prev) => {
      const synced = buildQuestionBlueprintsFromMatrix(matrix, prev);
      persistSavedBlueprintsDraft(synced);
      return synced;
    });
  }, [matrix]);

  const activeSavedExam = useMemo(
    () => savedExams.find((exam) => exam.id === activeExamId) ?? null,
    [savedExams, activeExamId]
  );

  const previewAutoName = useMemo(
    () =>
      buildExamName(
        config.grade,
        new Date(),
        savedExams.map((e) => e.name)
      ),
    [config.grade, savedExams]
  );

  const triggerFeedback = (text: string) => {
    setSaveFeedback(text);
    window.setTimeout(() => {
      setSaveFeedback((current) => (current === text ? null : current));
    }, 3000);
  };

  const triggerBlueprintFeedback = (text: string) => {
    setBlueprintFeedback(text);
    window.setTimeout(() => {
      setBlueprintFeedback((current) => (current === text ? null : current));
    }, 3000);
  };

  const handleGradeOrSemesterChange = (grade: Grade, semester: Semester) => {
    setConfig((prev) => ({
      ...prev,
      grade,
      semester,
      chapters: createChaptersFor(grade, semester),
    }));
  };

  const handleUpdateBlueprintItem = (
    id: string,
    field: 'questionForm' | 'description',
    value: string
  ) => {
    setQuestionBlueprints((prev) => {
      const updated = prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
              isEdited: true,
            }
          : item
      );
      persistSavedBlueprintsDraft(updated);
      return updated;
    });
  };

  const handleResetBlueprintItem = (id: string) => {
    setQuestionBlueprints((prev) => {
      const cleared = prev.map((item) =>
        item.id === id ? { ...item, isEdited: false } : item
      );
      const rebuilt = buildQuestionBlueprintsFromMatrix(matrix, cleared);
      persistSavedBlueprintsDraft(rebuilt);
      return rebuilt;
    });
  };

  const handleResetAllBlueprints = () => {
    const fresh = buildQuestionBlueprintsFromMatrix(matrix, []);
    setQuestionBlueprints(fresh);
    persistSavedBlueprintsDraft(fresh);
    triggerBlueprintFeedback('Đã khôi phục mô tả mặc định theo ma trận');
  };

  const handleSaveNewExam = (
    pkgOverride?: GeneratedExamPackage | null,
    blueprintsOverride?: QuestionBlueprintItem[]
  ) => {
    if (matrix.selectedChapters.length === 0) return;
    const now = new Date();
    const newName = buildExamName(
      config.grade,
      now,
      savedExams.map((e) => e.name)
    );
    const pkgToStore =
      pkgOverride !== undefined ? pkgOverride : generatedPackage;
    const bpToStore = blueprintsOverride ?? questionBlueprints;

    const newItem: SavedExam = {
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: newName,
      createdAt: now.toISOString(),
      createdDateStr: formatVNDate(now),
      updatedAt: now.toISOString(),
      config: cloneExamConfig(config),
      questionBlueprints: bpToStore.map((b) => ({ ...b })),
      generatedPackage: pkgToStore ?? undefined,
    };

    setSavedExams((prev) => [newItem, ...prev]);
    setActiveExamId(newItem.id);
    triggerFeedback(`Đã lưu "${newName}"`);
  };

  const handleUpdateExistingExam = (
    pkgOverride?: GeneratedExamPackage | null,
    blueprintsOverride?: QuestionBlueprintItem[]
  ) => {
    if (!activeExamId || matrix.selectedChapters.length === 0) return;
    const nowIso = new Date().toISOString();
    const pkgToStore =
      pkgOverride !== undefined ? pkgOverride : generatedPackage;
    const bpToStore = blueprintsOverride ?? questionBlueprints;
    let updatedName = '';

    setSavedExams((prev) =>
      prev.map((exam) => {
        if (exam.id !== activeExamId) return exam;
        updatedName = exam.name;
        return {
          ...exam,
          updatedAt: nowIso,
          config: cloneExamConfig(config),
          questionBlueprints: bpToStore.map((b) => ({ ...b })),
          generatedPackage: pkgToStore ?? exam.generatedPackage,
        };
      })
    );

    if (updatedName) {
      triggerFeedback(`Đã cập nhật "${updatedName}"`);
    }
  };

  const handleSaveBlueprints = () => {
    persistSavedBlueprintsDraft(questionBlueprints);
    if (activeExamId) {
      handleUpdateExistingExam(undefined, questionBlueprints);
      triggerBlueprintFeedback('Đã lưu bảng mô tả vào đề hiện tại');
    } else {
      handleSaveNewExam(undefined, questionBlueprints);
      triggerBlueprintFeedback('Đã lưu bảng mô tả vào danh sách đề');
    }
  };

  const handleExportBlueprintsDocx = () => {
    const baseName = activeSavedExam?.name ?? previewAutoName;
    void downloadBlueprintsDocx(
      config,
      questionBlueprints,
      `Mo_ta_cau_${baseName}`
    );
  };

  const handleToggleBlueprints = () => {
    setShowBlueprints((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          document
            .getElementById('blueprint-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
      return next;
    });
  };

  const handleGenerateWithScope = async (selectedScope: GenerationScope) => {
    if (!matrix.isValid || isGenerating) return;
    setGenerationScope(selectedScope);
    setIsGenerateModalOpen(false);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setGenerateError(null);

    window.setTimeout(() => {
      document
        .getElementById('generated-exam-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    try {
      const response = await fetch('/api/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config,
          matrix,
          scope: selectedScope,
          questionBlueprints,
        }),
        signal: controller.signal,
      });

      const rawText = await response.text();
      let payload: {
        examPackage?: GeneratedExamPackage;
        error?: string;
      } = {};

      try {
        payload = JSON.parse(rawText) as {
          examPackage?: GeneratedExamPackage;
          error?: string;
        };
      } catch {
        throw new Error(
          `Kết nối máy chủ bị gián đoạn tạm thời (HTTP ${response.status}). Vui lòng bấm “Thử tạo lại”.`
        );
      }

      if (!response.ok || !payload.examPackage) {
        throw new Error(
          payload.error || 'Máy chủ không trả về bộ đề hợp lệ. Vui lòng thử lại.'
        );
      }

      const pkg = payload.examPackage;
      setGeneratedPackage(pkg);

      // Tự động lưu hoặc cập nhật vào danh sách đề đã tạo theo cấu trúc Đề-Ngày tạo-Lớp
      if (activeExamId) {
        handleUpdateExistingExam(pkg, questionBlueprints);
      } else {
        handleSaveNewExam(pkg, questionBlueprints);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setGenerateError(
        err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo bộ đề.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCancelGenerate = () => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
  };

  const handleSelectSavedExam = (exam: SavedExam) => {
    const clonedCfg = cloneExamConfig(exam.config);
    const nextMatrix = calculateMatrix(clonedCfg);
    setConfig(clonedCfg);
    setActiveExamId(exam.id);
    const loadedBlueprints = buildQuestionBlueprintsFromMatrix(
      nextMatrix,
      exam.questionBlueprints ?? []
    );
    setQuestionBlueprints(loadedBlueprints);
    persistSavedBlueprintsDraft(loadedBlueprints);
    setGeneratedPackage(exam.generatedPackage ?? null);
    setGenerateError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetNewExam = () => {
    const nextCfg = createDefaultExamConfig(config.grade, config.semester);
    const nextMatrix = calculateMatrix(nextCfg);
    setConfig(nextCfg);
    setActiveExamId(null);
    const freshBp = buildQuestionBlueprintsFromMatrix(nextMatrix, []);
    setQuestionBlueprints(freshBp);
    persistSavedBlueprintsDraft(freshBp);
    setGeneratedPackage(null);
    setGenerateError(null);
  };

  const handleDeleteSavedExam = (id: string) => {
    setSavedExams((prev) => prev.filter((exam) => exam.id !== id));
    if (activeExamId === id) {
      setActiveExamId(null);
      setGeneratedPackage(null);
    }
  };

  const handleRenameSavedExam = (id: string, newName: string) => {
    setSavedExams((prev) =>
      prev.map((exam) =>
        exam.id === id
          ? { ...exam, name: newName, updatedAt: new Date().toISOString() }
          : exam
      )
    );
  };

  const triggerPrintMode = (mode: 'matrix' | 'package') => {
    document.body.classList.remove('print-mode-matrix', 'print-mode-package');
    document.body.classList.add(`print-mode-${mode}`);
    window.print();
    window.setTimeout(() => {
      document.body.classList.remove('print-mode-matrix', 'print-mode-package');
    }, 300);
  };

  const editedBlueprintCount = questionBlueprints.filter((b) => b.isEdited).length;

  return (
    <div
      id="top"
      className="min-h-screen bg-[#EEF2F6] dark:bg-[#0F1724] text-[#14233B] dark:text-[#E7EDF5]"
    >
      {/* Strict 3-zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-20 border-b border-[#C9D3DF] dark:border-[#2C3A4D] bg-white/95 dark:bg-[#17212F]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-10 py-3.5">
          {/* Zone 1: Brand Title */}
          <a
            href="#top"
            className="text-[18px] font-bold tracking-tight text-[#14233B] dark:text-[#E7EDF5] whitespace-nowrap shrink-0"
          >
            Thiết lập đề kiểm tra
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-[14px] font-medium text-[#5B6B80] dark:text-[#9AA9BC]"
            aria-label="Điều hướng chính"
          >
            <a
              href="#section-general-info"
              className="hover:text-[#14233B] dark:hover:text-[#E7EDF5] transition-colors whitespace-nowrap shrink-0"
            >
              Thông tin
            </a>
            <a
              href="#matrix-section"
              className="hover:text-[#14233B] dark:hover:text-[#E7EDF5] transition-colors whitespace-nowrap shrink-0"
            >
              Ma trận đề
            </a>
            <a
              href="#blueprint-section"
              onClick={() => setShowBlueprints(true)}
              className="hover:text-[#14233B] dark:hover:text-[#E7EDF5] transition-colors whitespace-nowrap shrink-0"
            >
              Mô tả câu &amp; dạng
            </a>
            {generatedPackage && (
              <a
                href="#generated-exam-section"
                className="hover:text-[#14233B] dark:hover:text-[#E7EDF5] transition-colors whitespace-nowrap shrink-0"
              >
                Bộ đề
              </a>
            )}
            <a
              href="#saved-exams-section"
              className="hover:text-[#14233B] dark:hover:text-[#E7EDF5] transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              Đề đã lưu ({savedExams.length})
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            type="button"
            onClick={() => setIsGenerateModalOpen(true)}
            disabled={!matrix.isValid || isGenerating}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F7B6C] dark:bg-[#4CC2AE] px-4 py-2 text-[13.5px] font-medium text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tạo đề…
              </>
            ) : (
              <>
                <FileCheck2 className="h-4 w-4" />
                Tạo đề…
              </>
            )}
          </button>
        </div>
      </header>

      {/* Workspace intro bar (subtitle + theme switcher) */}
      <div className="no-print mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 pt-5 pb-2">
        <p className="text-[14.5px] text-[#5B6B80] dark:text-[#9AA9BC] max-w-3xl text-balance">
          Chọn lớp, nội dung và cấu trúc; tự động sinh bảng mô tả từng câu và dạng toán theo ma trận (chỉnh sửa &amp; xuất .docx), tùy chọn tạo đề đầy đủ hoặc từng phần (Phần 1, 2, 3) và lưu theo cấu trúc Đề-Ngày tạo-Lớp.
        </p>

        <button
          type="button"
          onClick={() => setIsDark((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3 py-1.5 text-[13px] font-medium text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        >
          {isDark ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              Giao diện sáng
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              Giao diện tối
            </>
          )}
        </button>
      </div>

      {/* Main 2-column academic workspace */}
      <main className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[minmax(320px,420px)_1fr] items-start gap-5 px-4 sm:px-6 lg:px-10 pt-3 pb-12">
        <ExamForm
          config={config}
          onChange={setConfig}
          onGradeOrSemesterChange={handleGradeOrSemesterChange}
        />

        <div className="min-w-0">
          <MatrixPreview
            config={config}
            matrix={matrix}
            activeSavedExam={activeSavedExam}
            previewAutoName={previewAutoName}
            isGeneratingExam={isGenerating}
            showBlueprints={showBlueprints}
            onOpenGenerateModal={() => setIsGenerateModalOpen(true)}
            onToggleBlueprints={handleToggleBlueprints}
            onExportBlueprintsDocx={handleExportBlueprintsDocx}
            onSaveNew={() => handleSaveNewExam()}
            onUpdateExisting={() => handleUpdateExistingExam()}
            onResetNew={handleResetNewExam}
            onPrintMatrix={() => triggerPrintMode('matrix')}
            saveFeedback={saveFeedback}
          />

          {showBlueprints && (
            <QuestionBlueprintPanel
              config={config}
              blueprints={questionBlueprints}
              examName={activeSavedExam?.name ?? previewAutoName}
              onUpdateItem={handleUpdateBlueprintItem}
              onResetItem={handleResetBlueprintItem}
              onResetAll={handleResetAllBlueprints}
              onSaveBlueprints={handleSaveBlueprints}
              onOpenGenerateSelector={() => setIsGenerateModalOpen(true)}
              blueprintFeedback={blueprintFeedback}
            />
          )}

          <GeneratedExamViewer
            config={config}
            matrix={matrix}
            examPackage={generatedPackage}
            examName={activeSavedExam?.name ?? previewAutoName}
            isGenerating={isGenerating}
            error={generateError}
            onRegenerate={() => setIsGenerateModalOpen(true)}
            onCancelGenerate={handleCancelGenerate}
            onPrintPackage={() => triggerPrintMode('package')}
          />

          <SavedExamList
            exams={savedExams}
            activeExamId={activeExamId}
            canSaveCurrent={matrix.selectedChapters.length > 0}
            onSelectExam={handleSelectSavedExam}
            onDeleteExam={handleDeleteSavedExam}
            onRenameExam={handleRenameSavedExam}
            onSaveCurrent={() => handleSaveNewExam()}
          />
        </div>
      </main>

      {/* Modal chọn phạm vi tạo đề: Tạo đầy đủ, Tạo Phần 1, Phần 2, Phần 3... */}
      <GenerateScopeModal
        isOpen={isGenerateModalOpen}
        config={config}
        editedBlueprintCount={editedBlueprintCount}
        initialScope={generationScope}
        onClose={() => setIsGenerateModalOpen(false)}
        onConfirmGenerate={handleGenerateWithScope}
      />
    </div>
  );
}
