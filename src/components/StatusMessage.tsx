// Small helpers for the loading / error / empty states used on every page.
export function Loading({ text = "載入中…" }: { text?: string }) {
  return (
    <p className="status status-loading" role="status">
      {text}
    </p>
  );
}

export function ErrorMessage({
  message,
  onRetry,
}: {
  message?: string | null;
  onRetry?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="status status-error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry}>
          重試
        </button>
      )}
    </div>
  );
}
