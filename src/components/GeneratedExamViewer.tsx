import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  ExamConfig,
  GeneratedExamPackage,
  MatrixResult,
  QuestionTableData,
} from '../types/exam';
import {
  copyCompleteExamForGoogleDocs,
  downloadCompleteExamDocx,
  formatExamPeriodTitle,
  normalizeMathUnicode,
} from '../utils/docxExport';
import { formatSemesterRoman, formatVNNumber } from '../utils/matrix';

function formatSolutionMultiline(text: string): string[] {
  const withBreaks = normalizeMathUnicode(text).replace(/([^\n])\s*•\s+/g, '$1\n• ');
  return withBreaks
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

interface GeneratedExamViewerProps {
  config: ExamConfig;
  matrix: MatrixResult;
  examPackage: GeneratedExamPackage | null;
  examName: string;
  isGenerating: boolean;
  error: string | null;
  onRegenerate: () => void;
  onCancelGenerate: () => void;
  onPrintPackage: () => void;
}

type SectionTab = 'all' | 'matrix' | 'spec' | 'paper' | 'answers' | 'guide';

function QuestionTablePreview({ tableData }: { tableData?: QuestionTableData }) {
  if (!tableData || !tableData.headers?.length) return null;
  return (
    <div className="my-2.5 overflow-x-auto">
      {tableData.caption && (
        <p className="text-center italic text-[13px] mb-1">
          {normalizeMathUnicode(tableData.caption)}
        </p>
      )}
      <table className="w-full border-collapse text-[13.5px]">
        <thead>
          <tr>
            {tableData.headers.map((header, idx) => (
              <th
                key={idx}
                className="border border-black bg-[#F1F5F9] px-2 py-1 text-center font-bold"
              >
                {normalizeMathUnicode(header)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(tableData.rows || []).map((row, rIdx) => (
            <tr key={rIdx}>
              {tableData.headers.map((_, cIdx) => (
                <td
                  key={cIdx}
                  className="border border-black px-2 py-1 text-center"
                >
                  {normalizeMathUnicode(row[cIdx] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OfficialSchoolHeader({
  config,
  rightTitle,
  examCode,
}: {
  config: ExamConfig;
  rightTitle: string;
  examCode?: string;
}) {
  const semesterRoman = formatSemesterRoman(config.semester);
  const dept = (config.department.trim() || '……………').toUpperCase();
  const school = (config.school.trim() || 'THPT ……………').toUpperCase();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[44%_56%] gap-3 mb-4 text-center leading-snug">
      <div>
        <div>SỞ GD&amp;ĐT {dept}</div>
        <div className="font-bold">TRƯỜNG {school}</div>
        <div className="mt-0.5 text-[12px] tracking-widest">──────────────</div>
      </div>
      <div>
        <div className="font-bold uppercase">{rightTitle}</div>
        <div className="font-bold">NĂM HỌC {config.schoolYear}</div>
        <div className="font-bold">
          Môn: {config.subject.toUpperCase()} – Lớp {config.grade} (Học kì{' '}
          {semesterRoman})
        </div>
        <div className="italic">
          Thời gian làm bài: {config.duration} phút
          {examCode && (
            <span className="not-italic font-bold ml-3">Mã đề: {examCode}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function GeneratedExamViewer({
  config,
  matrix,
  examPackage,
  examName,
  isGenerating,
  error,
  onRegenerate,
  onCancelGenerate,
  onPrintPackage,
}: GeneratedExamViewerProps) {
  const [activeTab, setActiveTab] = useState<SectionTab>('all');
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [copiedDocs, setCopiedDocs] = useState(false);

  if (!isGenerating && !error && !examPackage) {
    return null;
  }

  const handleDownloadDocx = async () => {
    if (!examPackage) return;
    setIsExportingDocx(true);
    try {
      await downloadCompleteExamDocx(config, matrix, examPackage, examName);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleCopyForGoogleDocs = async () => {
    if (!examPackage) return;
    const ok = await copyCompleteExamForGoogleDocs(config, matrix, examPackage);
    if (ok) {
      setCopiedDocs(true);
      setTimeout(() => setCopiedDocs(false), 2200);
    }
  };

  const semesterRoman = formatSemesterRoman(config.semester);
  const examPeriodTitle = formatExamPeriodTitle(config.examType, semesterRoman);

  const tabs: { key: SectionTab; label: string }[] = [
    { key: 'all', label: 'Tất cả (5 phần)' },
    { key: 'matrix', label: '1. Ma trận' },
    { key: 'spec', label: '2. Bản đặc tả' },
    { key: 'paper', label: '3. Đề kiểm tra' },
    { key: 'answers', label: '4. Đáp án' },
    { key: 'guide', label: '5. Hướng dẫn chấm' },
  ];

  const showSection = (key: Exclude<SectionTab, 'all'>) =>
    activeTab === 'all' || activeTab === key;

  return (
    <section
      id="generated-exam-section"
      className="print-package-section bg-white dark:bg-[#17212F] border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-[10px] p-5 mt-4"
      aria-labelledby="generated-exam-heading"
    >
      {/* Top header + export toolbar */}
      <div className="no-print flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#C9D3DF] dark:border-[#2C3A4D]">
        <div>
          <h2
            id="generated-exam-heading"
            className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
          >
            Bộ đề kiểm tra hoàn chỉnh (chuẩn Word A4 · Times New Roman 13)
          </h2>
          <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] mt-0.5">
            {examPackage ? (
              <>
                Mã đề <span className="font-mono font-medium">{examPackage.examCode}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>
                  {examPackage.part1.length} câu P.I · {examPackage.part2.length} câu P.II ·{' '}
                  {examPackage.part3.length} câu P.III
                  {(examPackage.part4?.length ?? 0) > 0
                    ? ` · ${examPackage.part4?.length} câu P.IV (Tự luận)`
                    : ''}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>Đủ 5 phần (Ma trận, Đặc tả, Đề, Đáp án, Hướng dẫn chấm)</span>
              </>
            ) : (
              'Tự động biên soạn và tự giải kiểm chứng theo Chương trình GDPT 2018.'
            )}
          </p>
        </div>

        {examPackage && !isGenerating && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadDocx}
              disabled={isExportingDocx}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#0F7B6C] dark:bg-[#4CC2AE] px-4 py-2 text-[13.5px] font-medium text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingDocx ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              Tải file Word (.docx)
            </button>

            <button
              type="button"
              onClick={handleCopyForGoogleDocs}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[13.5px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedDocs ? (
                <>
                  <Check className="h-4 w-4" />
                  Đã chép cho Google Docs
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-4 w-4" />
                  Chép sang Google Docs
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onPrintPackage}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[13.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              In A4
            </button>

            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3 py-2 text-[13.5px] font-medium text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Tạo lại đề mới
            </button>
          </div>
        )}
      </div>

      {/* Generating state */}
      {isGenerating && (
        <div className="no-print py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5 text-[#0F7B6C] dark:text-[#4CC2AE]">
              <Loader2 className="h-5 w-5 animate-spin shrink-0" />
              <div>
                <p className="text-[14.5px] font-semibold text-[#14233B] dark:text-[#E7EDF5]">
                  Đang biên soạn bộ đề kiểm tra hoàn chỉnh 5 phần…
                </p>
                <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC]">
                  Chuyên gia đang lập bản đặc tả, soạn đủ {matrix.totalQuestions} câu theo đúng ma trận, tự giải từng câu và kiểm tra tổng 10 điểm. Quá trình này mất khoảng 20–40 giây.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancelGenerate}
              className="inline-flex items-center gap-1 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] px-3 py-1.5 text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#B8322A] dark:hover:text-[#FF8A80] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Hủy
            </button>
          </div>

          <div className="space-y-3 animate-pulse">
            <div className="h-4 w-1/3 rounded bg-[#EEF2F6] dark:bg-[#0F1724]" />
            <div className="h-24 w-full rounded bg-[#EEF2F6] dark:bg-[#0F1724]" />
            <div className="h-4 w-2/5 rounded bg-[#EEF2F6] dark:bg-[#0F1724]" />
            <div className="h-32 w-full rounded bg-[#EEF2F6] dark:bg-[#0F1724]" />
          </div>
        </div>
      )}

      {/* Error state */}
      {error && !isGenerating && (
        <div className="no-print mt-4 rounded-md bg-[#B8322A]/10 dark:bg-[#FF8A80]/15 px-4 py-3 text-[#B8322A] dark:text-[#FF8A80]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <div className="flex-1 text-[13.5px]">
              <p className="font-semibold">Không thể hoàn tất tạo đề</p>
              <p className="mt-0.5">{error}</p>
              <button
                type="button"
                onClick={onRegenerate}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-[#B8322A] dark:border-[#FF8A80] px-3 py-1.5 text-[13px] font-medium hover:bg-[#B8322A]/10 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Thử tạo lại
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete 5-part content */}
      {examPackage && !isGenerating && (
        <>
          {/* Section navigation tabs */}
          <div
            className="no-print flex flex-wrap items-center gap-1 p-1 mt-3.5 mb-4 rounded-lg bg-[#EEF2F6] dark:bg-[#0F1724]"
            role="tablist"
            aria-label="Các phần của bộ đề kiểm tra"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 text-[12.5px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          {/* Self-verification confirmation bar */}
          {examPackage.verificationSummary && (
            <div className="no-print mb-4 flex items-start gap-2 rounded-md bg-[#E1F2EF] dark:bg-[#15332F] px-3.5 py-2.5 text-[13px] text-[#0F7B6C] dark:text-[#4CC2AE]">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <span>
                <strong className="font-semibold">Đối chiếu chuyên môn: </strong>
                {normalizeMathUnicode(examPackage.verificationSummary)}
              </span>
            </div>
          )}

          {/* Authentic A4 Times New Roman Document Canvas */}
          <div
            className="exam-a4-canvas bg-white text-black border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-lg px-5 py-6 sm:px-9 sm:py-8 text-[15.5px] leading-[1.55]"
            style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
          >
            {/* 1. MA TRẬN ĐỀ */}
            {showSection('matrix') && (
              <div className="mb-8">
                <OfficialSchoolHeader
                  config={config}
                  rightTitle={`MA TRẬN ĐỀ ${examPeriodTitle}`}
                />
                <h3 className="text-center font-bold uppercase text-[17px] mb-2">
                  1. MA TRẬN ĐỀ KIỂM TRA {examPeriodTitle}
                </h3>
                <p className="italic text-[14.5px] mb-3">
                  Tổng số câu: {matrix.totalQuestions} câu (Phần I: {config.part1Count}{' '}
                  câu × {formatVNNumber(config.part1Weight)}đ; Phần II: {config.part2Count} câu ×{' '}
                  {formatVNNumber(config.part2Weight)}đ; Phần III: {config.part3Count} câu ×{' '}
                  {formatVNNumber(config.part3Weight)}đ
                  {config.part4Count > 0
                    ? `; Phần IV (Tự luận): ${config.part4Count} câu × ${formatVNNumber(config.part4Weight)}đ`
                    : ''}
                  ). Tổng điểm: {formatVNNumber(matrix.totalPoints)} điểm.
                </p>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-[13.5px]">
                    <thead>
                      <tr>
                        <th
                          rowSpan={2}
                          className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-left font-bold"
                        >
                          Nội dung / Chương
                        </th>
                        <th
                          colSpan={3}
                          className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold"
                        >
                          Phần I (Câu)
                        </th>
                        <th
                          colSpan={3}
                          className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold"
                        >
                          Phần II (Ý)
                        </th>
                        <th
                          colSpan={3}
                          className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold"
                        >
                          Phần III (Câu)
                        </th>
                        {config.part4Count > 0 && (
                          <th
                            colSpan={3}
                            className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold"
                          >
                            Phần IV (TL)
                          </th>
                        )}
                        <th
                          rowSpan={2}
                          className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-center font-bold"
                        >
                          Điểm
                        </th>
                      </tr>
                      <tr>
                        {(config.part4Count > 0 ? [0, 1, 2, 3] : [0, 1, 2]).map((p) =>
                          ['Biết', 'Hiểu', 'VD'].map((lvl) => (
                            <th
                              key={`m-${p}-${lvl}`}
                              className="border border-black bg-[#E1F2EF] px-1.5 py-1 text-center font-bold"
                            >
                              {lvl}
                            </th>
                          ))
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {matrix.selectedChapters.map((ch, idx) => (
                        <tr key={ch.id}>
                          <td className="border border-black px-2 py-1.5 text-left">
                            {ch.name}
                          </td>
                          {(config.part4Count > 0 ? [0, 1, 2, 3] : [0, 1, 2]).map((pIdx) =>
                            (matrix.cells[idx][pIdx] || [0, 0, 0]).map((val, lIdx) => (
                              <td
                                key={`mc-${idx}-${pIdx}-${lIdx}`}
                                className="border border-black px-1.5 py-1.5 text-center tabular-nums"
                              >
                                {val || ''}
                              </td>
                            ))
                          )}
                          <td className="border border-black px-2 py-1.5 text-center font-bold tabular-nums">
                            {formatVNNumber(matrix.chapterPoints[idx])}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#F1F5F9] font-bold">
                        <td className="border border-black px-2 py-1.5 text-left">
                          Tổng số câu / ý
                        </td>
                        {(config.part4Count > 0 ? [0, 1, 2, 3] : [0, 1, 2]).map((p) =>
                          (matrix.levelByPart[p] || [0, 0, 0]).map((v, l) => (
                            <td
                              key={`mt-${p}-${l}`}
                              className="border border-black px-1.5 py-1.5 text-center tabular-nums"
                            >
                              {v}
                            </td>
                          ))
                        )}
                        <td className="border border-black px-2 py-1.5 text-center tabular-nums">
                          {formatVNNumber(matrix.totalPoints)}
                        </td>
                      </tr>
                      <tr className="bg-[#F1F5F9] font-bold">
                        <td className="border border-black px-2 py-1.5 text-left">
                          Tỉ lệ điểm (%)
                        </td>
                        {(config.part4Count > 0 ? [0, 1, 2, 3] : [0, 1, 2]).map((p) =>
                          (matrix.levelByPart[p] || [0, 0, 0]).map((v, l) => (
                            <td
                              key={`mr-${p}-${l}`}
                              className="border border-black px-1.5 py-1.5 text-center tabular-nums"
                            >
                              {matrix.totalPoints
                                ? formatVNNumber(
                                    v * (matrix.partUnitWeights[p] || 0) * 10
                                  )
                                : ''}
                            </td>
                          ))
                        )}
                        <td className="border border-black px-2 py-1.5 text-center">
                          100%
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            {/* 2. BẢN ĐẶC TẢ */}
            {showSection('spec') && (
              <div
                className={`mb-8 ${
                  activeTab === 'all'
                    ? 'pt-6 border-t border-dashed border-neutral-400 print-page-break'
                    : ''
                }`}
              >
                <h3 className="text-center font-bold uppercase text-[17px] mb-3">
                  2. BẢN ĐẶC TẢ ĐỀ KIỂM TRA {examPeriodTitle}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] border-collapse text-[13.5px]">
                    <thead>
                      <tr>
                        <th className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-center font-bold w-10">
                          TT
                        </th>
                        <th className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-left font-bold w-1/5">
                          Chương / Chủ đề
                        </th>
                        <th className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-left font-bold w-1/5">
                          Đơn vị kiến thức
                        </th>
                        <th className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-left font-bold">
                          Yêu cầu cần đạt theo mức độ nhận thức
                        </th>
                        <th className="border border-black bg-[#E1F2EF] px-2 py-1.5 text-center font-bold w-36">
                          Ký hiệu câu
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {examPackage.specificationRows.map((row, idx) => (
                        <tr key={idx}>
                          <td className="border border-black px-2 py-1.5 text-center tabular-nums align-top">
                            {idx + 1}
                          </td>
                          <td className="border border-black px-2 py-1.5 font-bold align-top">
                            {normalizeMathUnicode(row.chapter)}
                          </td>
                          <td className="border border-black px-2 py-1.5 align-top">
                            {normalizeMathUnicode(row.topic)}
                          </td>
                          <td className="border border-black px-2 py-1.5 align-top space-y-1">
                            {row.requirementsKnow && row.requirementsKnow !== '—' && (
                              <div>
                                <strong>Biết:</strong>{' '}
                                {normalizeMathUnicode(row.requirementsKnow)}
                              </div>
                            )}
                            {row.requirementsUnderstand &&
                              row.requirementsUnderstand !== '—' && (
                                <div>
                                  <strong>Hiểu:</strong>{' '}
                                  {normalizeMathUnicode(row.requirementsUnderstand)}
                                </div>
                              )}
                            {row.requirementsApply && row.requirementsApply !== '—' && (
                              <div>
                                <strong>Vận dụng:</strong>{' '}
                                {normalizeMathUnicode(row.requirementsApply)}
                              </div>
                            )}
                          </td>
                          <td className="border border-black px-2 py-1.5 text-center align-top">
                            {normalizeMathUnicode(row.questionRefs)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. ĐỀ KIỂM TRA DÀNH CHO HỌC SINH */}
            {showSection('paper') && (
              <div
                className={`mb-8 ${
                  activeTab === 'all'
                    ? 'pt-6 border-t border-dashed border-neutral-400 print-page-break'
                    : ''
                }`}
              >
                <OfficialSchoolHeader
                  config={config}
                  rightTitle={`ĐỀ KIỂM TRA ${examPeriodTitle}`}
                  examCode={examPackage.examCode}
                />

                <p className="mb-4 text-[15px]">
                  <strong>Họ và tên học sinh:</strong>{' '}
                  .................................................................{' '}
                  <strong>Lớp:</strong> .............. <strong>SBD:</strong> ..............
                </p>

                {/* Phần I */}
                {examPackage.part1.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2.5">
                      <strong>PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.</strong>{' '}
                      <em className="text-[14.5px]">
                        Thí sinh trả lời từ câu 1 đến câu {examPackage.part1.length}. Mỗi
                        câu hỏi thí sinh chỉ chọn một phương án (
                        {formatVNNumber(examPackage.part1.length * config.part1Weight)} điểm).
                      </em>
                    </p>
                    <div className="space-y-3">
                      {examPackage.part1.map((q) => (
                        <div key={`p1-${q.number}`}>
                          <p className="whitespace-pre-line">
                            <strong>Câu {q.number}.</strong>{' '}
                            {normalizeMathUnicode(q.stem)}
                          </p>
                          <QuestionTablePreview tableData={q.tableData} />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pl-5 mt-1">
                            <div>
                              <strong>A.</strong> {normalizeMathUnicode(q.options.A)}
                            </div>
                            <div>
                              <strong>B.</strong> {normalizeMathUnicode(q.options.B)}
                            </div>
                            <div>
                              <strong>C.</strong> {normalizeMathUnicode(q.options.C)}
                            </div>
                            <div>
                              <strong>D.</strong> {normalizeMathUnicode(q.options.D)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Phần II */}
                {examPackage.part2.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2.5">
                      <strong>PHẦN II. Câu trắc nghiệm đúng sai.</strong>{' '}
                      <em className="text-[14.5px]">
                        Thí sinh trả lời từ câu 1 đến câu {examPackage.part2.length}. Trong
                        mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai (
                        {formatVNNumber(examPackage.part2.length * config.part2Weight)} điểm).
                      </em>
                    </p>
                    <div className="space-y-3.5">
                      {examPackage.part2.map((q) => (
                        <div key={`p2-${q.number}`}>
                          <p className="whitespace-pre-line">
                            <strong>Câu {q.number}.</strong>{' '}
                            {normalizeMathUnicode(q.stem)}
                          </p>
                          <QuestionTablePreview tableData={q.tableData} />
                          <div className="pl-5 mt-1 space-y-1">
                            {q.statements.map((st) => (
                              <p key={`p2-${q.number}-${st.key}`}>
                                <strong>{st.key})</strong> {normalizeMathUnicode(st.text)}
                              </p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Phần III */}
                {examPackage.part3.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-2.5">
                      <strong>PHẦN III. Câu trắc nghiệm trả lời ngắn.</strong>{' '}
                      <em className="text-[14.5px]">
                        Thí sinh trả lời từ câu 1 đến câu {examPackage.part3.length} (
                        {formatVNNumber(examPackage.part3.length * config.part3Weight)} điểm).
                      </em>
                    </p>
                    <div className="space-y-3">
                      {examPackage.part3.map((q) => (
                        <div key={`p3-${q.number}`}>
                          <p className="whitespace-pre-line">
                            <strong>Câu {q.number}.</strong>{' '}
                            {normalizeMathUnicode(q.stem)}
                          </p>
                          <QuestionTablePreview tableData={q.tableData} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Phần IV – Tự luận */}
                {(examPackage.part4?.length ?? 0) > 0 && (
                  <div className="mb-5">
                    <p className="mb-2.5">
                      <strong>PHẦN IV. Tự luận.</strong>{' '}
                      <em className="text-[14.5px]">
                        Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu{' '}
                        {examPackage.part4?.length} (
                        {formatVNNumber(
                          (examPackage.part4?.length ?? 0) * config.part4Weight
                        )}{' '}
                        điểm).
                      </em>
                    </p>
                    <div className="space-y-3">
                      {(examPackage.part4 ?? []).map((q) => (
                        <div key={`p4-${q.number}`}>
                          <p className="whitespace-pre-line">
                            <strong>
                              Câu {q.number} ({formatVNNumber(q.points || config.part4Weight)}{' '}
                              điểm).
                            </strong>{' '}
                            {normalizeMathUnicode(q.stem)}
                          </p>
                          <QuestionTablePreview tableData={q.tableData} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-center mt-6">
                  <p className="font-bold">-------------- HẾT --------------</p>
                  <p className="italic text-[14px]">
                    (Thí sinh không được sử dụng tài liệu. Cán bộ coi thi không giải thích
                    gì thêm.)
                  </p>
                </div>
              </div>
            )}

            {/* 4. ĐÁP ÁN */}
            {showSection('answers') && (
              <div
                className={`mb-8 ${
                  activeTab === 'all'
                    ? 'pt-6 border-t border-dashed border-neutral-400 print-page-break'
                    : ''
                }`}
              >
                <h3 className="text-center font-bold uppercase text-[17px] mb-3">
                  4. ĐÁP ÁN – MÃ ĐỀ {examPackage.examCode}
                </h3>

                {/* Đáp án Phần I */}
                {examPackage.part1.length > 0 && (
                  <div className="mb-4">
                    <p className="font-bold mb-1.5">
                      PHẦN I. Trắc nghiệm nhiều phương án lựa chọn (
                      {formatVNNumber(config.part1Weight)} điểm/câu)
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-[14px]">
                        <thead>
                          <tr>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Câu
                            </th>
                            {examPackage.part1.map((q) => (
                              <th
                                key={`ans1-h-${q.number}`}
                                className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold tabular-nums"
                              >
                                {q.number}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-black bg-[#F1F5F9] px-2 py-1 text-center font-bold">
                              Đáp án
                            </td>
                            {examPackage.part1.map((q) => (
                              <td
                                key={`ans1-v-${q.number}`}
                                className="border border-black px-2 py-1 text-center font-bold"
                              >
                                {q.correctAnswer}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Đáp án Phần II */}
                {examPackage.part2.length > 0 && (
                  <div className="mb-4">
                    <p className="font-bold mb-1">
                      PHẦN II. Trắc nghiệm đúng – sai ({formatVNNumber(config.part2Weight)}{' '}
                      điểm/câu)
                    </p>
                    <p className="italic text-[13.5px] mb-2">
                      Quy tắc tính điểm mỗi câu: Đúng 1 ý được 0,1 điểm; đúng 2 ý được 0,25
                      điểm; đúng 3 ý được 0,5 điểm; đúng cả 4 ý được{' '}
                      {formatVNNumber(config.part2Weight)} điểm.
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-[14px]">
                        <thead>
                          <tr>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Câu
                            </th>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Ý a)
                            </th>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Ý b)
                            </th>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Ý c)
                            </th>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Ý d)
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {examPackage.part2.map((q) => {
                            const mapKey = new Map(
                              q.statements.map((s) => [s.key.toLowerCase(), s.isTrue])
                            );
                            return (
                              <tr key={`ans2-${q.number}`}>
                                <td className="border border-black bg-[#F1F5F9] px-2 py-1 text-center font-bold">
                                  Câu {q.number}
                                </td>
                                {(['a', 'b', 'c', 'd'] as const).map((k) => (
                                  <td
                                    key={`ans2-${q.number}-${k}`}
                                    className="border border-black px-2 py-1 text-center font-bold"
                                  >
                                    {mapKey.get(k) ? 'Đúng' : 'Sai'}
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Đáp án Phần III */}
                {examPackage.part3.length > 0 && (
                  <div className="mb-4">
                    <p className="font-bold mb-1.5">
                      PHẦN III. Trắc nghiệm trả lời ngắn ({formatVNNumber(config.part3Weight)}{' '}
                      điểm/câu)
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-[14px]">
                        <thead>
                          <tr>
                            <th className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold">
                              Câu
                            </th>
                            {examPackage.part3.map((q) => (
                              <th
                                key={`ans3-h-${q.number}`}
                                className="border border-black bg-[#E1F2EF] px-2 py-1 text-center font-bold"
                              >
                                Câu {q.number}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td className="border border-black bg-[#F1F5F9] px-2 py-1 text-center font-bold">
                              Đáp án
                            </td>
                            {examPackage.part3.map((q) => (
                              <td
                                key={`ans3-v-${q.number}`}
                                className="border border-black px-2 py-1 text-center font-bold tabular-nums"
                              >
                                {normalizeMathUnicode(q.answer)}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Đáp án tóm tắt Phần IV (Tự luận) */}
                {(examPackage.part4?.length ?? 0) > 0 && (
                  <div>
                    <p className="font-bold mb-1.5">
                      PHẦN IV. Tóm tắt đáp số Tự luận ({formatVNNumber(config.part4Weight)}{' '}
                      điểm/câu)
                    </p>
                    <div className="space-y-1.5">
                      {(examPackage.part4 ?? []).map((q) => (
                        <p key={`ans4-${q.number}`}>
                          <strong>
                            Câu {q.number} ({formatVNNumber(q.points || config.part4Weight)}{' '}
                            điểm):
                          </strong>{' '}
                          {normalizeMathUnicode(q.answerSummary)}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 5. HƯỚNG DẪN CHẤM CHI TIẾT */}
            {showSection('guide') && (
              <div
                className={
                  activeTab === 'all'
                    ? 'pt-6 border-t border-dashed border-neutral-400 print-page-break'
                    : ''
                }
              >
                <h3 className="text-center font-bold uppercase text-[17px] mb-3">
                  5. HƯỚNG DẪN CHẤM CHI TIẾT – MÃ ĐỀ {examPackage.examCode}
                </h3>

                {examPackage.part1.length > 0 && (
                  <div className="mb-5">
                    <p className="font-bold mb-2">
                      PHẦN I. Lời giải chi tiết trắc nghiệm nhiều phương án lựa chọn
                    </p>
                    <div className="space-y-3">
                      {examPackage.part1.map((q) => (
                        <div key={`sol1-${q.number}`}>
                          <p className="font-bold">
                            Câu {q.number} (Chọn {q.correctAnswer} – Mức độ: {q.level} –{' '}
                            {formatVNNumber(config.part1Weight)} điểm):
                          </p>
                          <div className="pl-5 mt-0.5 space-y-0.5">
                            {formatSolutionMultiline(q.solution).map((step, sIdx) => (
                              <p key={`sol1-${q.number}-${sIdx}`}>{step}</p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {examPackage.part2.length > 0 && (
                  <div className="mb-5">
                    <p className="font-bold mb-2">
                      PHẦN II. Lời giải chi tiết trắc nghiệm đúng – sai
                    </p>
                    <div className="space-y-3.5">
                      {examPackage.part2.map((q) => (
                        <div key={`sol2-${q.number}`}>
                          <p className="font-bold">
                            Câu {q.number} ({normalizeMathUnicode(q.chapter)} –{' '}
                            {formatVNNumber(config.part2Weight)} điểm):
                          </p>
                          <div className="pl-5 mt-1 space-y-2">
                            {q.statements.map((st) => (
                              <div key={`sol2-${q.number}-${st.key}`}>
                                <p className="font-bold">
                                  Ý {st.key}) {st.isTrue ? 'Đúng' : 'Sai'} (Mức độ:{' '}
                                  {st.level}):
                                </p>
                                <div className="pl-4 mt-0.5 space-y-0.5">
                                  {formatSolutionMultiline(st.explanation).map(
                                    (step, sIdx) => (
                                      <p key={`sol2-${q.number}-${st.key}-${sIdx}`}>
                                        {step}
                                      </p>
                                    )
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {examPackage.part3.length > 0 && (
                  <div className="mb-5">
                    <p className="font-bold mb-2">
                      PHẦN III. Lời giải chi tiết trắc nghiệm trả lời ngắn
                    </p>
                    <div className="space-y-3">
                      {examPackage.part3.map((q) => (
                        <div key={`sol3-${q.number}`}>
                          <p className="font-bold">
                            Câu {q.number} (Đáp số: {normalizeMathUnicode(q.answer)} – Mức
                            độ: {q.level} – {formatVNNumber(config.part3Weight)} điểm):
                          </p>
                          <div className="pl-5 mt-0.5 space-y-0.5">
                            {formatSolutionMultiline(q.solution).map((step, sIdx) => (
                              <p key={`sol3-${q.number}-${sIdx}`}>{step}</p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(examPackage.part4?.length ?? 0) > 0 && (
                  <div>
                    <p className="font-bold mb-2">
                      PHẦN IV. Biểu điểm và hướng dẫn chấm chi tiết Tự luận
                    </p>
                    <div className="space-y-3">
                      {(examPackage.part4 ?? []).map((q) => (
                        <div key={`sol4-${q.number}`}>
                          <p className="font-bold">
                            Câu {q.number} ({normalizeMathUnicode(q.chapter)} – Mức độ:{' '}
                            {q.level} – {formatVNNumber(q.points || config.part4Weight)}{' '}
                            điểm):
                          </p>
                          <div className="pl-5 mt-1 space-y-0.5">
                            {formatSolutionMultiline(q.gradingSteps).map((step, sIdx) => (
                              <p key={`sol4-${q.number}-${sIdx}`}>{step}</p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
