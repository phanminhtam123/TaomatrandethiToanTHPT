import { useState } from 'react';
import { CheckSquare, FileCheck2, Layers, Square, X } from 'lucide-react';
import type { ExamConfig, GenerationScope } from '../types/exam';
import { formatVNNumber, getEffectiveWeights } from '../utils/matrix';

interface GenerateScopeModalProps {
  isOpen: boolean;
  config: ExamConfig;
  editedBlueprintCount: number;
  initialScope: GenerationScope;
  onClose: () => void;
  onConfirmGenerate: (scope: GenerationScope) => void;
}

export function GenerateScopeModal({
  isOpen,
  config,
  editedBlueprintCount,
  initialScope,
  onClose,
  onConfirmGenerate,
}: GenerateScopeModalProps) {
  const [scope, setScope] = useState<GenerationScope>(initialScope);

  if (!isOpen) return null;

  const { w1, w2, w3, w4 } = getEffectiveWeights(config);
  const hasPart4InConfig = (config.part4Count || 0) > 0;

  const selectPreset = (mode: GenerationScope['mode']) => {
    if (mode === 'full') {
      setScope((prev) => ({
        ...prev,
        mode: 'full',
        includePart1: config.part1Count > 0,
        includePart2: config.part2Count > 0,
        includePart3: config.part3Count > 0,
        includePart4: hasPart4InConfig,
      }));
    } else if (mode === 'part1') {
      setScope((prev) => ({
        ...prev,
        mode: 'part1',
        includePart1: true,
        includePart2: false,
        includePart3: false,
        includePart4: false,
      }));
    } else if (mode === 'part2') {
      setScope((prev) => ({
        ...prev,
        mode: 'part2',
        includePart1: false,
        includePart2: true,
        includePart3: false,
        includePart4: false,
      }));
    } else if (mode === 'part3') {
      setScope((prev) => ({
        ...prev,
        mode: 'part3',
        includePart1: false,
        includePart2: false,
        includePart3: true,
        includePart4: false,
      }));
    } else if (mode === 'part4') {
      setScope((prev) => ({
        ...prev,
        mode: 'part4',
        includePart1: false,
        includePart2: false,
        includePart3: false,
        includePart4: true,
      }));
    } else {
      setScope((prev) => ({ ...prev, mode: 'custom' }));
    }
  };

  const toggleCustomPart = (
    partKey: 'includePart1' | 'includePart2' | 'includePart3' | 'includePart4'
  ) => {
    setScope((prev) => {
      const next: GenerationScope = {
        ...prev,
        [partKey]: !prev[partKey],
        mode: 'custom',
      };
      const allActiveSelected =
        next.includePart1 === config.part1Count > 0 &&
        next.includePart2 === config.part2Count > 0 &&
        next.includePart3 === config.part3Count > 0 &&
        next.includePart4 === hasPart4InConfig;

      if (allActiveSelected) {
        next.mode = 'full';
      } else if (
        next.includePart1 &&
        !next.includePart2 &&
        !next.includePart3 &&
        !next.includePart4
      ) {
        next.mode = 'part1';
      } else if (
        !next.includePart1 &&
        next.includePart2 &&
        !next.includePart3 &&
        !next.includePart4
      ) {
        next.mode = 'part2';
      } else if (
        !next.includePart1 &&
        !next.includePart2 &&
        next.includePart3 &&
        !next.includePart4
      ) {
        next.mode = 'part3';
      } else if (
        !next.includePart1 &&
        !next.includePart2 &&
        !next.includePart3 &&
        next.includePart4
      ) {
        next.mode = 'part4';
      }
      return next;
    });
  };

  const hasAnyPart =
    scope.includePart1 ||
    scope.includePart2 ||
    scope.includePart3 ||
    scope.includePart4;

  const totalConfigQuestions =
    (config.part1Count || 0) +
    (config.part2Count || 0) +
    (config.part3Count || 0) +
    (config.part4Count || 0);

  const presetOptions: Array<{
    mode: GenerationScope['mode'];
    title: string;
    subtitle: string;
    pointsText: string;
    visible: boolean;
  }> = [
    {
      mode: 'full',
      title: `Tạo đầy đủ (Trọn bộ 5 phần · ${totalConfigQuestions} câu)`,
      subtitle:
        'Ma trận, Bản đặc tả, Đề kiểm tra học sinh, Đáp án và Hướng dẫn chấm chi tiết toàn đề',
      pointsText: '10,0 điểm',
      visible: true,
    },
    {
      mode: 'part1',
      title: 'Tạo Phần I – Trắc nghiệm nhiều lựa chọn (TN)',
      subtitle: `Chỉ sinh ${config.part1Count} câu 4 phương án A, B, C, D (${formatVNNumber(w1)}đ/câu) kèm đáp án và lời giải chi tiết`,
      pointsText: `${formatVNNumber(config.part1Count * w1)} điểm`,
      visible: config.part1Count > 0,
    },
    {
      mode: 'part2',
      title: 'Tạo Phần II – Trắc nghiệm đúng – sai (TF)',
      subtitle: `Chỉ sinh ${config.part2Count} câu Đúng – Sai (${config.part2Count * 4} ý a, b, c, d · ${formatVNNumber(w2)}đ/câu) kèm đáp án và giải thích`,
      pointsText: `${formatVNNumber(config.part2Count * w2)} điểm`,
      visible: config.part2Count > 0,
    },
    {
      mode: 'part3',
      title: 'Tạo Phần III – Trắc nghiệm trả lời ngắn (TLN)',
      subtitle: `Chỉ sinh ${config.part3Count} câu trả lời ngắn (${formatVNNumber(w3)}đ/câu) kèm đáp án số và lời giải từng bước`,
      pointsText: `${formatVNNumber(config.part3Count * w3)} điểm`,
      visible: config.part3Count > 0,
    },
    {
      mode: 'part4',
      title: 'Tạo Phần IV – Tự luận (TL)',
      subtitle: `Chỉ sinh ${config.part4Count} câu tự luận (${formatVNNumber(w4)}đ/câu) kèm lời giải chi tiết và biểu điểm từng ý`,
      pointsText: `${formatVNNumber((config.part4Count || 0) * w4)} điểm`,
      visible: hasPart4InConfig,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="generate-modal-title"
    >
      <div className="w-full max-w-xl rounded-[10px] border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] p-5 shadow-lg max-h-[92vh] overflow-y-auto">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C9D3DF] dark:border-[#2C3A4D]">
          <div>
            <h2
              id="generate-modal-title"
              className="text-[17px] font-bold text-[#14233B] dark:text-[#E7EDF5]"
            >
              Tùy chọn tạo đề kiểm tra theo ma trận
            </h2>
            <p className="text-[13px] text-[#5B6B80] dark:text-[#9AA9BC] mt-0.5">
              Chọn tạo trọn bộ đề đầy đủ hoặc tạo riêng từng phần (Phần 1, 2, 3, Tự luận)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng chọn"
            className="rounded-md p-1 text-[#5B6B80] hover:text-[#14233B] dark:text-[#9AA9BC] dark:hover:text-[#E7EDF5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Preset Options */}
        <div className="mt-3.5 space-y-2">
          {presetOptions
            .filter((o) => o.visible)
            .map((opt) => {
              const selected = scope.mode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => selectPreset(opt.mode)}
                  className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF]/65 dark:bg-[#15332F]/75'
                      : 'border-[#C9D3DF] dark:border-[#2C3A4D] hover:bg-[#EEF2F6]/60 dark:hover:bg-[#0F1724]/60'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14.5px] font-semibold text-[#14233B] dark:text-[#E7EDF5]">
                      {opt.title}
                    </span>
                    <span className="text-[12.5px] font-mono tabular-nums font-medium text-[#0F7B6C] dark:text-[#4CC2AE] whitespace-nowrap shrink-0">
                      {opt.pointsText}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#5B6B80] dark:text-[#9AA9BC] mt-0.5">
                    {opt.subtitle}
                  </p>
                </button>
              );
            })}
        </div>

        {/* Custom multi-part combination checkboxes */}
        <div className="mt-3.5 pt-3 border-t border-[#C9D3DF] dark:border-[#2C3A4D]">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#14233B] dark:text-[#E7EDF5] mb-2">
            <Layers className="h-4 w-4 text-[#0F7B6C] dark:text-[#4CC2AE]" />
            <span>Hoặc kết hợp các phần cần tạo:</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                {
                  key: 'includePart1',
                  label: `Phần I (${config.part1Count} câu)`,
                  sub: 'Nhiều lựa chọn',
                },
                {
                  key: 'includePart2',
                  label: `Phần II (${config.part2Count} câu)`,
                  sub: 'Đúng – Sai',
                },
                {
                  key: 'includePart3',
                  label: `Phần III (${config.part3Count} câu)`,
                  sub: 'Trả lời ngắn',
                },
                {
                  key: 'includePart4',
                  label: `Phần IV (${config.part4Count || 0} câu)`,
                  sub: 'Tự luận',
                },
              ] as const
            ).map((part) => {
              const checked = scope[part.key];
              return (
                <button
                  key={part.key}
                  type="button"
                  onClick={() => toggleCustomPart(part.key)}
                  className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    checked
                      ? 'border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#E1F2EF]/50 dark:bg-[#15332F]/50'
                      : 'border-[#C9D3DF] dark:border-[#2C3A4D]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="h-4 w-4 text-[#0F7B6C] dark:text-[#4CC2AE] shrink-0" />
                  ) : (
                    <Square className="h-4 w-4 text-[#5B6B80] dark:text-[#9AA9BC] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#14233B] dark:text-[#E7EDF5] truncate">
                      {part.label}
                    </div>
                    <div className="text-[11px] text-[#5B6B80] dark:text-[#9AA9BC] truncate">
                      {part.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Apply custom blueprints toggle */}
        <div className="mt-3.5 pt-3 border-t border-[#C9D3DF] dark:border-[#2C3A4D]">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={scope.useCustomBlueprints}
              onChange={(e) =>
                setScope((prev) => ({
                  ...prev,
                  useCustomBlueprints: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 accent-[#0F7B6C] dark:accent-[#4CC2AE] rounded cursor-pointer"
            />
            <span className="text-[13px] text-[#14233B] dark:text-[#E7EDF5] leading-snug">
              Bám sát <strong>Bảng mô tả từng câu và dạng toán</strong> đã thiết lập
              {editedBlueprintCount > 0
                ? ` (đang có ${editedBlueprintCount} câu đã chỉnh sửa mô tả)`
                : ' (theo cấu trúc ma trận)'}
            </span>
          </label>
        </div>

        {/* Footer actions */}
        <div className="mt-4 pt-3 border-t border-[#C9D3DF] dark:border-[#2C3A4D] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[#C9D3DF] dark:border-[#2C3A4D] bg-white dark:bg-[#17212F] px-4 py-2 text-[13.5px] font-medium text-[#5B6B80] dark:text-[#9AA9BC] hover:text-[#14233B] dark:hover:text-[#E7EDF5] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!hasAnyPart}
            onClick={() => onConfirmGenerate(scope)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#0F7B6C] dark:border-[#4CC2AE] bg-[#0F7B6C] dark:bg-[#4CC2AE] px-4 py-2 text-[14px] font-semibold text-white dark:text-[#06201B] hover:bg-[#0B6155] dark:hover:bg-[#3DB39E] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <FileCheck2 className="h-4 w-4" />
            Bắt đầu tạo đề
          </button>
        </div>
      </div>
    </div>
  );
}
