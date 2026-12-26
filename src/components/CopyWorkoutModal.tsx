import { useEffect, useState } from 'react';
import { Copy, X } from 'lucide-react';
import { formatDateKey } from '../utils/schedule';

interface CopyWorkoutModalProps {
  isOpen: boolean;
  sourceDate: string;
  onClose: () => void;
  onConfirmCopy: (targetDate: string) => Promise<void>;
}

function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00`);
  d.setDate(d.getDate() + days);
  return formatDateKey(d);
}

export function CopyWorkoutModal({
  isOpen,
  sourceDate,
  onClose,
  onConfirmCopy,
}: CopyWorkoutModalProps) {
  const [targetDate, setTargetDate] = useState(() => addDays(sourceDate, 7));
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTargetDate(addDays(sourceDate, 7));
    }
  }, [isOpen, sourceDate]);

  if (!isOpen) return null;

  const tomorrow = addDays(sourceDate, 1);
  const nextWeek = addDays(sourceDate, 7);
  const isSameDate = targetDate === sourceDate;

  const handleConfirm = async () => {
    if (!targetDate || isSameDate || copying) return;
    setCopying(true);
    try {
      await onConfirmCopy(targetDate);
      onClose();
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-4 shadow-xl sm:rounded-3xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Copy buổi tập ({sourceDate.split('-').reverse().join('/')})
          </h2>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTargetDate(tomorrow)}
            className={`min-h-10 rounded-xl border px-3 text-xs font-semibold ${
              targetDate === tomorrow
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            Ngày mai ({tomorrow.split('-').reverse().slice(0, 2).join('/')})
          </button>
          <button
            type="button"
            onClick={() => setTargetDate(nextWeek)}
            className={`min-h-10 rounded-xl border px-3 text-xs font-semibold ${
              targetDate === nextWeek
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-slate-50 text-slate-700'
            }`}
          >
            Tuần sau ({nextWeek.split('-').reverse().slice(0, 2).join('/')})
          </button>
        </div>

        <div>
          <label
            htmlFor="copy-target-date"
            className="mb-1 block text-xs font-medium text-slate-600"
          >
            Chọn ngày muốn copy tới
          </label>
          <input
            id="copy-target-date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-500 focus:outline-none"
          />
          {isSameDate && (
            <p className="mt-1 text-xs text-rose-600">
              Vui lòng chọn ngày khác với ngày hiện tại.
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!targetDate || isSameDate || copying}
          onClick={handleConfirm}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white active:bg-blue-700 disabled:opacity-50"
        >
          <Copy className="h-4 w-4" />
          {copying ? 'Đang copy...' : 'Xác nhận copy'}
        </button>
      </div>
    </div>
  );
}
