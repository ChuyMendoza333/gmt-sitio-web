import { AlertTriangle, X } from 'lucide-react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  details?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  details = [],
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'warning',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const confirmClasses =
    tone === 'danger'
      ? 'bg-red-600 text-white hover:bg-red-700'
      : tone === 'warning'
        ? 'bg-amber-600 text-white hover:bg-amber-700'
        : 'bg-[#0284C7] text-white hover:bg-[#0369A1]';

  const iconColor =
    tone === 'danger'
      ? 'text-red-400'
      : tone === 'warning'
        ? 'text-amber-400'
        : 'text-[#38BDF8]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gmt-confirm-dialog-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#26405D] bg-[#0D1B2A] p-6 text-[#F1F5F9] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <div>
              <h2
                id="gmt-confirm-dialog-title"
                className="font-['Manrope'] text-base font-bold text-[#F8FAFC]"
              >
                {title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar diálogo"
            className="cursor-pointer rounded p-1 text-[#94A3B8] hover:bg-[#112236] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {details.length > 0 && (
          <ul className="mt-4 list-disc space-y-1 rounded-md border border-[#1E3249] bg-[#07111C] p-3 pl-7 text-[11px] text-[#CBD5E1]">
            {details.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[38px] cursor-pointer items-center rounded-md border border-[#26405D] bg-[#07111C] px-4 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex min-h-[38px] cursor-pointer items-center rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${confirmClasses}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
