interface AlertBannerProps {
  message: string;
  onDismiss: () => void;
  maxWidthClass?: string;
}

export function AlertBanner({
  message,
  onDismiss,
  maxWidthClass = 'max-w-6xl',
}: AlertBannerProps) {
  return (
    <div
      role="alert"
      className="no-print border-b border-[#7F1D1D] bg-[#450A0A]/80 px-5 py-2.5 text-xs text-[#FCA5A5]"
    >
      <div className={`mx-auto flex ${maxWidthClass} items-center justify-between gap-4`}>
        <span>{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 cursor-pointer rounded border border-[#991B1B] px-2 py-0.5 text-[11px] font-medium text-[#FEE2E2] hover:bg-[#7F1D1D]"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}
