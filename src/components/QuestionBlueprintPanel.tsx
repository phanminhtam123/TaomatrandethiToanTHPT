import { useState } from 'react';
import {
  Check,
  Copy,
  FileCheck2,
  FileText,
  Loader2,
  RotateCcw,
  Save,
} from 'lucide-react';
import type {
  ExamConfig,
  ExamPartKey,
  QuestionBlueprintItem,
} from '../types/exam';
import { formatVNNumber } from '../utils/matrix';
import {
  copyBlueprintsToClipboard,
  downloadBlueprintsDocx,
} from '../utils/questionBlueprints';

interface QuestionBlueprintPanelProps {
  config: ExamConfig;
  blueprints: QuestionBlueprintItem[];
  examName: string;
  onUpdateItem: (
    id: string,
    field: 'questionForm' | 'description',
    value: string
  ) => void;
  onResetItem: (id: string) => void;
  onResetAll: () => void;
  onSaveBlueprints: () => void;
  onOpenGenerateSelector: () => void;
  blueprintFeedback: string | null;
}

type PartFilter = 'all' | ExamPartKey;

export function QuestionBlueprintPanel({
  config,
  blueprints,
  examName,
  onUpdateItem,
  onResetItem,
  onResetAll,
  onSaveBlueprints,
  onOpenGenerateSelector,
  blueprintFeedback,
}: QuestionBlueprintPanelProps) {
  const [partFilter, setPartFilter] = useState<PartFilter>('all');
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const filteredItems =
    partFilter === 'all'
      ? blueprints
      : blueprints.filter((item) => item.part === partFilter);

  const editedCount = blueprints.filter((b) => b.isEdited).length;

  const handleCopy = async () => {
    const ok = await copyBlueprintsToClipboard(config, blueprints);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleExportDocx = async () => {
    setIsExporting(true);
    try {
      await downloadBlueprintsDocx(config, blueprints, `Mo_ta_cau_${examName}`);
    } finally {
      setIsExporting(false);
    }
  };

  const p4Count = blueprints.filter((b) => b.part === 'part4').length;
  const filterTabs: { key: PartFilter; label: string }[] = [
    { key: 'all', label: `Tất cả (${blueprints.length} câu)` },
    {
      key: 'part1',
      label: `Phần I - TN (${blueprints.filter((b) => b.part === 'part1').length})`,
    },
    {
      key: 'part2',
      label: `Phần II - TF (${blueprints.filter((b) => b.part === 'part2').length})`,
    },
    {
      key: 'part3',
      label: `Phần III - TLN (${blueprints.filter((b) => b.part === 'part3').length})`,
    },
    ...(p4Count > 0
      ? [{ key: 'part4' as PartFilter, label: `Phần IV - Tự luận (${p4Count})` }]
      : []),
  ];

  return (
    <section
      id="blueprint-section"
      className="no-print bg-white dark:bg-[#17212F] border border-[#C9D3DF] dark:border-[#2C3A4D] rounded-[10px] p-5 mt-4"
      aria-labelledby="blueprint-heading"
    >
      {/* Header & primary actions */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-[#C9D3DF] dark:border-[#2C3A4D]">
        <div>
          <h2
            id="blueprint-heading"
            className="text-[16px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
          >
            Bảng mô tả từng câu và dạng toán theo cấu trúc ma trận
          </h2>
          <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] mt-0.5">
            Tự động phân rã từ ma trận đề · Cho phép chỉnh sửa trực tiếp dạng toán và mô tả từng câu, lưu trữ và xuất file Word (.docx)
            {editedCount > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-medium text-[#0F7B6C] dark:text-[#4CC2AE]">
                  Đã tùy chỉnh {editedCount} câu
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveBlueprints}
            disabled={blueprints.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#0F7B6C] dark:bg-[#4CC2AE] px-3.5 py-2 text-[13.5px] font-medium text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Lưu mô tả
          </button>

          <button
            type="button"
            onClick={handleExportDocx}
            disabled={blueprints.length === 0 || isExporting}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-white dark:bg-[#17212F] px-3.5 py-2 text-[13.5px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE] hover:bg-[#E1F2EF] dark:hover:bg-[#15332F] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Xuất mô tả (.docx)
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={blueprints.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-3 py-2 text-[13.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] hover:bg-[#EEF2F6] dark:hover:bg-[#0F1724] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#0F7B6C] dark:text-[#4CC2AE]" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Sao chép mô tả
              </>
            )}
          </button>

          {editedCount > 0 && (
            <button
              type="button"
              onClick={onResetAll}
              title="Khôi phục toàn bộ mô tả về mặc định theo ma trận"
              className="inline-flex items-center gap-1 rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-2.5 py-2 text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#B8322A] dark:hover:text-[#FF8A80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Mặc định
            </button>
          )}
        </div>
      </div>

      {/* Filter tabs + feedback bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 my-3.5">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EEF2F6] dark:bg-[#0F1724]"
          role="tablist"
          aria-label="Lọc theo phần đề thi"
        >
          {filterTabs.map((tab) => {
            const active = partFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPartFilter(tab.key)}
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

        <div className="flex items-center gap-3">
          {blueprintFeedback && (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0F7B6C] dark:text-[#4CC2AE]">
              <Check className="h-3.5 w-3.5" />
              {blueprintFeedback}
            </span>
          )}
          <button
            type="button"
            onClick={onOpenGenerateSelector}
            disabled={blueprints.length === 0}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F7B6C] dark:text-[#4CC2AE] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCheck2 className="h-4 w-4" />
            Tạo đề theo bảng mô tả này →
          </button>
        </div>
      </div>

      {/* Editable table */}
      {blueprints.length === 0 ? (
        <div className="py-8 text-center text-[13.5px] text-[#5B6B80] dark:text-[#9AA9BC]">
          Chưa có câu hỏi nào trong ma trận. Hãy tích chọn ít nhất một nội dung bên trái.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-[13.5px]">
            <thead>
              <tr>
                <th className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-2 text-left font-semibold text-[#14233B] dark:text-[#E7EDF5] w-36">
                  Câu / Phần
                </th>
                <th className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-2 text-left font-semibold text-[#14233B] dark:text-[#E7EDF5] w-56">
                  Nội dung &amp; Mức độ
                </th>
                <th className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-2 text-left font-semibold text-[#14233B] dark:text-[#E7EDF5] w-64">
                  Dạng câu hỏi / Dạng toán (Sửa được)
                </th>
                <th className="border border-[#C9D3DF] dark:border-[#2C3A4D] bg-[#E1F2EF] dark:bg-[#15332F] px-2.5 py-2 text-left font-semibold text-[#14233B] dark:text-[#E7EDF5]">
                  Mô tả chi tiết câu hỏi (Sửa được)
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr
                  key={item.id}
                  className="align-top hover:bg-[#EEF2F6]/40 dark:hover:bg-[#0F1724]/40 transition-colors"
                >
                  {/* Column 1: Question & Part */}
                  <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2.5">
                    <div className="font-semibold text-[#14233B] dark:text-[#E7EDF5]">
                      {item.questionLabel}
                    </div>
                    <div className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] mt-0.5">
                      {item.partLabel}
                    </div>
                    <div className="text-[12px] font-mono tabular-nums text-[#0F7B6C] dark:text-[#4CC2AE] mt-0.5">
                      {formatVNNumber(item.points)} điểm
                    </div>
                    {item.isEdited && (
                      <button
                        type="button"
                        onClick={() => onResetItem(item.id)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] text-[#5B6B80] hover:text-[#B8322A] dark:text-[#9AA9BC] dark:hover:text-[#FF8A80] cursor-pointer"
                        title="Khôi phục câu này về mặc định"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Khôi phục
                      </button>
                    )}
                  </td>

                  {/* Column 2: Chapter & Cognitive Level */}
                  <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] px-2.5 py-2.5">
                    <div className="text-[#14233B] dark:text-[#E7EDF5] font-medium leading-snug">
                      {item.chapter}
                    </div>
                    <div className="text-[12px] text-[#5B6B80] dark:text-[#9AA9BC] mt-1">
                      Mức độ: <span className="font-medium text-[#14233B] dark:text-[#E7EDF5]">{item.level}</span>
                    </div>
                  </td>

                  {/* Column 3: Editable Question Form */}
                  <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] p-2">
                    <textarea
                      rows={2}
                      value={item.questionForm}
                      onChange={(e) =>
                        onUpdateItem(item.id, 'questionForm', e.target.value)
                      }
                      aria-label={`Dạng câu hỏi của ${item.questionLabel}`}
                      className="w-full rounded border border-transparent hover:border-[#C9D3DF] dark:hover:border-[#2C3A4D] focus:border-[#0F7B6C] dark:focus:border-[#4CC2AE] bg-transparent focus:bg-white dark:focus:bg-[#0F1724] px-2 py-1.5 text-[13.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] resize-y focus-visible:outline-none transition-colors"
                    />
                  </td>

                  {/* Column 4: Editable Detailed Description */}
                  <td className="border border-[#C9D3DF] dark:border-[#2C3A4D] p-2">
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(e) =>
                        onUpdateItem(item.id, 'description', e.target.value)
                      }
                      aria-label={`Mô tả chi tiết của ${item.questionLabel}`}
                      className="w-full rounded border border-transparent hover:border-[#C9D3DF] dark:hover:border-[#2C3A4D] focus:border-[#0F7B6C] dark:focus:border-[#4CC2AE] bg-transparent focus:bg-white dark:focus:bg-[#0F1724] px-2 py-1.5 text-[13.5px] text-[#14233B] dark:text-[#E7EDF5] resize-y focus-visible:outline-none transition-colors"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
