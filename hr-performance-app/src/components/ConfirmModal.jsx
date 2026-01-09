import { useLanguage } from '../contexts/LanguageContext';
import './ConfirmModal.css';

/**
 * Reusable confirmation modal component to replace native confirm() dialogs.
 * Provides consistent styling and accessibility across the application.
 *
 * @param {boolean} isOpen - Whether the modal is visible
 * @param {string} title - Modal title (optional, defaults to t('common.confirm'))
 * @param {string} message - The confirmation message to display
 * @param {string} confirmLabel - Label for confirm button (optional)
 * @param {string} cancelLabel - Label for cancel button (optional)
 * @param {boolean} isLoading - Shows loading spinner on confirm button
 * @param {function} onConfirm - Called when user confirms
 * @param {function} onClose - Called when user cancels or dismisses
 * @param {'warning'|'danger'|'info'} variant - Visual style variant
 */
export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  isLoading = false,
  onConfirm,
  onClose,
  variant = 'warning',
}) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const variantClasses = {
    warning: 'confirm-modal-message--warning',
    danger: 'confirm-modal-message--danger',
    info: 'confirm-modal-message--info',
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose?.();
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose?.();
    }
  };

  return (
    <div
      className="confirm-modal-overlay"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      role="presentation"
    >
      <div
        className="confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-message"
      >
        <div className="confirm-modal-header">
          <h2 id="confirm-modal-title">
            {title || t('common.confirm') || 'Confirm'}
          </h2>
          <button
            type="button"
            className="confirm-modal-close"
            onClick={onClose}
            aria-label={t('common.close') || 'Close'}
            disabled={isLoading}
          >
            &times;
          </button>
        </div>
        <div className="confirm-modal-body">
          <div
            id="confirm-modal-message"
            className={`confirm-modal-message ${variantClasses[variant] || ''}`}
          >
            {message}
          </div>
        </div>
        <div className="confirm-modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel || t('common.cancel') || 'Cancel'}
          </button>
          <button
            type="button"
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
