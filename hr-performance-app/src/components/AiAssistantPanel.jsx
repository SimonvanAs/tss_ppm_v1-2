import { useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import './AiAssistantPanel.css';

export function AiAssistantPanel({
  suggestion,
  loading,
  error,
  onApply,
  onEdit,
  onDismiss,
  onRetry,
  title
}) {
  const { t } = useLanguage();
  const panelRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onDismiss) {
        onDismiss();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  useEffect(() => {
    if (panelRef.current) {
      panelRef.current.focus();
    }
  }, []);

  const displayTitle = title || t('ai.title');

  if (loading) {
    return (
      <div
        className="ai-assistant-panel ai-assistant-panel-loading"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="ai-panel-header">
          <span className="ai-panel-icon" aria-hidden="true">&#10024;</span>
          <span className="ai-panel-title">{displayTitle}</span>
        </div>
        <div className="ai-panel-content">
          <div className="ai-loading-indicator">
            <div className="ai-loading-spinner"></div>
            <span>{t('ai.generating')}</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="ai-assistant-panel ai-assistant-panel-error"
        role="alert"
        aria-live="assertive"
        ref={panelRef}
        tabIndex={-1}
      >
        <div className="ai-panel-header">
          <span className="ai-panel-icon ai-panel-icon-error" aria-hidden="true">!</span>
          <span className="ai-panel-title">{displayTitle}</span>
        </div>
        <div className="ai-panel-content">
          <p className="ai-error-message">{error}</p>
        </div>
        <div className="ai-panel-actions">
          {onRetry && (
            <button
              type="button"
              className="ai-action-button ai-action-retry"
              onClick={onRetry}
            >
              {t('ai.retry')}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              className="ai-action-button ai-action-dismiss"
              onClick={onDismiss}
            >
              {t('ai.dismiss')}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!suggestion) {
    return null;
  }

  return (
    <div
      className="ai-assistant-panel"
      role="region"
      aria-label={displayTitle}
      ref={panelRef}
      tabIndex={-1}
    >
      <div className="ai-panel-header">
        <span className="ai-panel-icon" aria-hidden="true">&#10024;</span>
        <span className="ai-panel-title">{displayTitle}</span>
      </div>
      <div className="ai-panel-content">
        <p className="ai-suggestion-text">{suggestion}</p>
      </div>
      <div className="ai-panel-actions">
        {onApply && (
          <button
            type="button"
            className="ai-action-button ai-action-apply"
            onClick={onApply}
          >
            {t('ai.apply')}
          </button>
        )}
        {onEdit && (
          <button
            type="button"
            className="ai-action-button ai-action-edit"
            onClick={onEdit}
          >
            {t('ai.edit')}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            className="ai-action-button ai-action-dismiss"
            onClick={onDismiss}
          >
            {t('ai.dismiss')}
          </button>
        )}
      </div>
      <div className="sr-only" aria-live="polite">
        {t('ai.suggestionReady')}
      </div>
    </div>
  );
}
