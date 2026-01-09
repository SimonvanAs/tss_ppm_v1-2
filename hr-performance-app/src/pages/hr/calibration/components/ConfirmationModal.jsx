import { useLanguage } from '../../../../contexts/LanguageContext';

export function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  isLoading,
  onConfirm,
  onClose,
  variant = 'warning',
}) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const variantStyles = {
    warning: { color: '#856404', backgroundColor: '#fff3cd', borderColor: '#ffeeba' },
    danger: { color: '#721c24', backgroundColor: '#f8d7da', borderColor: '#f5c6cb' },
    info: { color: '#004085', backgroundColor: '#cce5ff', borderColor: '#b8daff' },
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      role="button"
      tabIndex={-1}
      aria-label="Close modal"
    >
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-modal-title"
        style={{ maxWidth: 450 }}
      >
        <div className="modal-header">
          <h2 id="confirmation-modal-title">
            {title || t('common.confirm') || 'Confirm'}
          </h2>
          <button
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <div className="modal-body">
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 4,
              marginBottom: 16,
              ...variantStyles[variant],
            }}
          >
            {message}
          </div>
        </div>
        <div className="modal-footer">
          <button
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel || t('common.cancel') || 'Cancel'}
          </button>
          <button
            className="btn btn-primary"
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="loading-spinner-small" />
            ) : (
              confirmLabel || t('common.confirm') || 'Confirm'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
