interface ToastBannerProps {
  message: string;
}

export function ToastBanner({ message }: ToastBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print animate-modal-in fixed bottom-5 right-5 z-50 max-w-sm rounded-md border border-[#1E3249] bg-[#112236] px-4 py-3 text-xs font-medium text-[#F1F5F9] shadow-xl shadow-black/40"
    >
      {message}
    </div>
  );
}
