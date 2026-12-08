import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCheck2,
  FilePlus2,
  ListTree,
  Loader2,
  Printer,
  Save,
} from 'lucide-react';
import type { ExamConfig, MatrixResult, SavedExam } from '../types/exam';
import {
  copyTextToClipboard,
  downloadWordDocument,
  formatSemesterRoman,
  formatVNNumber,
  generateExamPrompt,
} from '../utils/matrix';

interface MatrixPreviewProps {
  config: ExamConfig;
  matrix: MatrixResult;
  activeSavedExam: SavedExam | null;
  previewAutoName: string;
  isGeneratingExam: boolean;
  showBlueprints: boolean;
  onOpenGenerateModal: () => void;
  onToggleBlueprints: () => void;
  onExportBlueprintsDocx: () => void;
  onSaveNew: () => void;
  onUpdateExisting: () => void;
  onResetNew: () => void;
  onPrintMatrix: () => void;
  saveFeedback: string | null;
}

const PART_WEIGHTS: [number, number, number] = [0.25, 0.25, 0.5];

export function MatrixPreview({
  config,
  matrix,
  activeSavedExam,
  previewAutoName,
  isGeneratingExam,
  showBlueprints,
  onOpenGenerateModal,
  onToggleBlueprints,
  onExportBlueprintsDocx,
  onSaveNew,
  onUpdateExisting,
  onResetNew,
  onPrintMatrix,
  saveFeedback,
}: MatrixPreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyPrompt = async () => {
    const promptText = generateExamPrompt(config, matrix);
    if (!promptText) return;
    const ok = await copyTextToClipboard(promptText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadWord = () => {
    downloadWordDocument(config, matrix, activeSavedExam?.name);
  };

  const handlePrint = () => {
    onPrintMatrix();
  };

  const semesterRoman = formatSemesterRoman(config.semester);
  const hasPart4 = (config.part4Count || 0) > 0;
  const activeParts = hasPart4
    ? ([0, 1, 2, 3] as const)
    : ([0, 1, 2] as const);

  return (
    <section
      id="matrix-section"
      className="print-matrix-section bg-white dark:bg-[#17212F] border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-[10px] p-5"
      aria-labelledby="matrix-heading"
    >
      {/* Print-only official Vietnamese exam matrix header */}
      <div className="hidden print-only mb-4">
        <p className="text-[12pt] mb-1">
          SỞ GD&amp;ĐT {config.department.trim() || '……………'} – TRƯỜNG{' '}
          {config.school.trim() || 'THPT ……………'}
        </p>
        <h2 className="text-center text-[14pt] font-bold uppercase my-2">
          MA TRẬN ĐỀ {config.examType.toUpperCase()} {semesterRoman} –{' '}
          {config.subject.toUpperCase()} {config.grade} ({config.schoolYear})
        </h2>
        <p className="text-[11pt]">Thời gian: {config.duration} phút</p>
      </div>

      {/* Active editing notice when a saved exam is loaded */}
      {activeSavedExam && (
        <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C9D3DF] dark:border-[#2C3A4D]">
          <div className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC]">
            Đang mở đề đã lưu:{' '}
            <span className="font-semibold text-[#14233B] dark:text-[#E7EDF5]">
              {activeSavedExam.name}
            </span>
          </div>
          <button
            type="button"
            onClick={onResetNew}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            Soạn đề mới
          </button>
        </div>
      )}

      {/* Validation status banners (never hue-only: always icon + text) */}
      <div className="no-print space-y-2 mb-3.5" role="status" aria-live="polite">
        {matrix.messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2 rounded-md px-3 py-2 text-[13.5px] font-medium ${
              msg.type === 'ok'
                ? 'bg-[#E1F2EF] text-[#0F7B6C] dark:bg-[#15332F] dark:text-[#4CC2AE]'
                : 'bg-[#B8322A]/10 text-[#B8322A] dark:bg-[#FF8A80]/15 dark:text-[#FF8A80]'
            }`}
          >
            {msg.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <span>{msg.text}</span>
          </div>
        ))}
      </div>

      {/* Summary metrics strip (single flat hairline container, zero nested cards) */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#C9D3DF] dark:divide-[#2C3A4D] border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-lg mb-4">
        <div className="px-3.5 py-2.5">
          <div className="text-[20px] font-bold font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5]">
            {matrix.totalQuestions} câu
          </div>
          <div className="text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC] tabular-nums">
            Tổng số câu ({matrix.partTotals[0]} + {matrix.partTotals[1] / 4} +{' '}
            {matrix.partTotals[2]}
            {hasPart4 ? ` + ${matrix.partTotals[3]}` : ''})
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div
            className={`text-[20px] font-bold font-mono tabular-nums ${
              Math.abs(matrix.totalPoints - 10) <= 1e-9
                ? 'text-[#14233B] dark:text-[#E7EDF5]'
                : 'text-[#B8322A] dark:text-[#FF8A80]'
            }`}
          >
            {formatVNNumber(matrix.totalPoints)} điểm
          </div>
          <div className="text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
            Tổng điểm (chuẩn 10)
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[20px] font-bold font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5]">
            {formatVNNumber(matrix.pointsByLevel[0])} /{' '}
            {formatVNNumber(matrix.pointsByLevel[1])} /{' '}
            {formatVNNumber(matrix.pointsByLevel[2])}
          </div>
          <div className="text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
            Điểm Biết / Hiểu / Vận dụng
          </div>
        </div>
      </div>

      {/* Heading & metadata line */}
      <div className="no-print flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2
          id="matrix-heading"
          className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
        >
          Ma trận đề (số câu; Phần II tính theo ý)
        </h2>
        <div className="text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
          <span>
            {config.subject} {config.grade}
          </span>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          <span>
            {config.examType} HK {semesterRoman}
          </span>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums">{config.duration} phút</span>
        </div>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto">
        <table className="print-matrix-table w-full min-w-[620px] border-collapse text-[13.5px]">
          <thead>
            <tr>
              <th
                rowSpan={2}
                className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-2 text-left font-semibold text-[#14233B] dark:text-[#E7EDF5]"
              >
                Nội dung
              </th>
              <th
                colSpan={3}
                className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2 py-1.5 text-center font-semibold text-[#14233B] dark:text-[#E7EDF5]"
              >
                Phần I (TN)
              </th>
              <th
                colSpan={3}
                className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2 py-1.5 text-center font-semibold text-[#14233B] dark:text-[#E7EDF5]"
              >
                Phần II (TF-ý)
              </th>
              <th
                colSpan={3}
                className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2 py-1.5 text-center font-semibold text-[#14233B] dark:text-[#E7EDF5]"
              >
                Phần III (TLN)
              </th>
              {hasPart4 && (
                <th
                  colSpan={3}
                  className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2 py-1.5 text-center font-semibold text-[#14233B] dark:text-[#E7EDF5]"
                >
                  Phần IV (TL)
                </th>
              )}
              <th
                rowSpan={2}
                className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-2 text-center font-semibold text-[#14233B] dark:text-[#E7EDF5] whitespace-nowrap"
              >
                Điểm
              </th>
            </tr>
            <tr>
              {activeParts.map((part) =>
                ['Biết', 'Hiểu', 'VD'].map((lvl) => (
                  <th
                    key={`${part}-${lvl}`}
                    className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF]/80 dark:bg-[#15332F]/80 px-1.5 py-1.5 text-center text-[12.5px] font-semibold text-[#14233B] dark:text-[#E7EDF5] whitespace-nowrap"
                  >
                    {lvl}
                  </th>
                ))
              )}
            </tr>
          </thead>

          <tbody>
            {matrix.selectedChapters.length === 0 ? (
              <tr>
                <td
                  colSpan={2 + activeParts.length * 3}
                  className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-3 py-6 text-center text-[#5B6B80] dark:text-[#9AA9BC]"
                >
                  Chưa có nội dung nào được chọn. Hãy tích chọn ít nhất một chương ở cột bên trái.
                </td>
              </tr>
            ) : (
              matrix.selectedChapters.map((chapter, chIdx) => (
                <tr
                  key={chapter.id}
                  className="hover:bg-[#EEF2F6]/60 dark:hover:bg-[#0F1724]/50 transition-colors"
                >
                  <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2 text-left text-[#14233B] dark:text-[#E7EDF5]">
                    {chapter.name}
                  </td>
                  {activeParts.map((partIdx) =>
                    matrix.cells[chIdx][partIdx].map((val, lvlIdx) => (
                      <td
                        key={`${chapter.id}-${partIdx}-${lvlIdx}`}
                        className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2 py-2 text-center font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5]"
                      >
                        {val || ''}
                      </td>
                    ))
                  )}
                  <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2 text-center font-mono tabular-nums font-medium text-[#14233B] dark:text-[#E7EDF5]">
                    {formatVNNumber(matrix.chapterPoints[chIdx])}
                  </td>
                </tr>
              ))
            )}
          </tbody>

          <tfoot>
            <tr className="bg-[#EEF2F6] dark:bg-[#0F1724] font-bold">
              <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2 text-left text-[#14233B] dark:text-[#E7EDF5]">
                Tổng
              </td>
              {activeParts.map((partIdx) =>
                matrix.levelByPart[partIdx].map((val, lvlIdx) => (
                  <td
                    key={`sum-${partIdx}-${lvlIdx}`}
                    className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2 py-2 text-center font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5]"
                  >
                    {val}
                  </td>
                ))
              )}
              <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2 text-center font-mono tabular-nums text-[#14233B] dark:text-[#E7EDF5]">
                {formatVNNumber(matrix.totalPoints)}
              </td>
            </tr>
            <tr className="bg-[#EEF2F6] dark:bg-[#0F1724] font-bold">
              <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2 text-left text-[#14233B] dark:text-[#E7EDF5]">
                Tỉ lệ (%)
              </td>
              {activeParts.map((partIdx) =>
                matrix.levelByPart[partIdx].map((val, lvlIdx) => (
                  <td
                    key={`pct-${partIdx}-${lvlIdx}`}
                    className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2 py-2 text-center font-mono tabular-nums text-[#5B6B80] dark:text-[#9AA9BC]"
                  >
                    {matrix.totalPoints
                      ? formatVNNumber(
                          val * matrix.partUnitWeights[partIdx] * 10
                        )
                      : ''}
                  </td>
                ))
              )}
              <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2 text-center" />
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Action toolbar */}
      <div className="no-print mt-4 pt-3.5 border-t border-[#C9D3DF] dark:border-[#2C3A4D]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGenerateModal}
            disabled={!matrix.isValid || isGeneratingExam}
            title={
              !matrix.isValid
                ? 'Cần tổng điểm bằng 10, tỉ lệ mức độ bằng 100% và chọn ít nhất 1 nội dung'
                : 'Chọn tạo đề đầy đủ hoặc tạo riêng Phần I, Phần II, Phần III'
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#0F7B6C] dark:bg-[#4CC2AE] px-4 py-2 text-[14px] font-semibold text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            {isGeneratingExam ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tạo bộ đề…
              </>
            ) : (
              <>
                <FileCheck2 className="h-4 w-4" />
                Tạo đề (Chọn phần)…
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleBlueprints}
            disabled={matrix.selectedChapters.length === 0}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C] ${
              showBlueprints
                ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF] dark:bg-[#15332F] text-[#0F7B6C] dark:text-[#4CC2AE]'
                : 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F]'
            }`}
          >
            <ListTree className="h-4 w-4" />
            Mô tả từng câu &amp; dạng
          </button>

          <button
            type="button"
            onClick={onExportBlueprintsDocx}
            disabled={matrix.selectedChapters.length === 0}
            title="Xuất trực tiếp file Word (.docx) mô tả từng câu và dạng toán theo đúng ma trận"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[14px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            <Download className="h-4 w-4" />
            Xuất mô tả câu (.docx)
          </button>

          {activeSavedExam ? (
            <>
              <button
                type="button"
                onClick={onUpdateExisting}
                disabled={matrix.selectedChapters.length === 0}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[14px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
              >
                <Save className="h-4 w-4" />
                Cập nhật đề
              </button>
              <button
                type="button"
                onClick={onSaveNew}
                disabled={matrix.selectedChapters.length === 0}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[14px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
              >
                <FilePlus2 className="h-4 w-4" />
                Lưu mới
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSaveNew}
              disabled={matrix.selectedChapters.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[14px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
            >
              <Save className="h-4 w-4" />
              Lưu danh sách
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadWord}
            disabled={matrix.selectedChapters.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[14px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            <Download className="h-4 w-4" />
            Tải ma trận
          </button>

          <button
            type="button"
            onClick={handlePrint}
            disabled={matrix.selectedChapters.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3 py-2 text-[14px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            <Printer className="h-4 w-4" />
            In
          </button>

          <button
            type="button"
            onClick={handleCopyPrompt}
            disabled={matrix.selectedChapters.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3 py-2 text-[14px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0F7B6C]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#0F7B6C] dark:text-[#4CC2AE]" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Sao chép yêu cầu
              </>
            )}
          </button>
        </div>

        {/* Naming structure hint & save confirmation */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <p className="text-[#5B6B80] dark:text-[#9AA9BC]">
            Tên lưu tự động theo cấu trúc{' '}
            <span className="font-medium text-[#14233B] dark:text-[#E7EDF5]">
              Đề-Ngày tạo-Lớp
            </span>
            :{' '}
            <span className="font-mono text-[#0F7B6C] dark:text-[#4CC2AE] font-medium">
              {previewAutoName}
            </span>
          </p>
          {saveFeedback && (
            <span className="inline-flex items-center gap-1 text-[#0F7B6C] dark:text-[#4CC2AE] font-medium">
              <Check className="h-3.5 w-3.5" />
              {saveFeedback}
            </span>
          )}
        </div>

        <p className="mt-1.5 text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
          Bấm “Tạo đề hoàn chỉnh (5 phần)” để sinh ngay Ma trận, Bản đặc tả, Đề kiểm tra học sinh, Đáp án và Hướng dẫn chấm chi tiết theo GDPT 2018 (hỗ trợ tải file Word .docx khổ A4, Times New Roman 13).
        </p>
      </div>
    </section>
  );
}
