interface SuccessToastProps {
  message: string;
  onDismiss: () => void;
}

export default function SuccessToast({ message, onDismiss }: SuccessToastProps) {
  if (!message) return null;

  return (
    <div className="reading-success-toast" role="status" aria-live="polite">
      <span aria-hidden="true">✓</span>{message}
      <button type="button" onClick={onDismiss} aria-label="Dismiss message">×</button>
    </div>
  );
}
