import { useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import './AiAssistantPanel.css';

/**
 * AI Assistant Panel for displaying AI suggestions with apply/edit/dismiss actions.
 * Supports loading, error, and empty states with full keyboard accessibility.
 */
export function AiAssistantPanel({
  suggestion,
  loading = false,
  error = null,
  onApply,
  onEdit,
  onDismiss,
  onRetry,
  title,
  className = ''
}) {
  const { t } = useLanguage();
  const panelRef = useRef(null);
  const firstButtonRef = useRef(null);

  const displayTitle = title || t('ai.assistantTitle') || 'AI Suggestion';

  // Handle Escape key to dismiss
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && onDismiss) {
      e.preventDefault();
      onDismiss();
    }
  }, [onDismiss]);

  // Focus first button when panel opens with suggestion
  useEffect(() => {
    if (suggestion && !loading && !error && firstButtonRef.current) {
      firstButtonRef.current.focus();
    }
  }, [suggestion, loading, error]);

  // Add keydown listener
  useEffect(() => {
    const panel = panelRef.current;
    if (panel) {
      panel.addEventListener('keydown', handleKeyDown);
      return () => panel.removeEventListener('keydown', handleKeyDown);
    }
  }, [handleKeyDown]);

  // Don't render if no content to show
  if (!loading && !error && !suggestion) {
    return null;
  }

  return (
    <div
      ref={panelRef}
      className={`ai-assistant-panel ${className}`}
      role="region"
      aria-label={displayTitle}
      aria-live="polite"
      aria-busy={loading}
    >
      <div className="ai-assistant-header">
        <span className="ai-assistant-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
        </span>
        <span className="ai-assistant-title">{displayTitle}</span>
        {onDismiss && (
          <button
            type="button"
            className="ai-assistant-close"
            onClick={onDismiss}
            aria-label={t('ai.dismiss') || 'Dismiss'}
            title={t('ai.dismiss') || 'Dismiss'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>

      <div className="ai-assistant-content">
        {loading && (
          <div className="ai-assistant-loading">
            <div className="ai-loading-spinner" aria-hidden="true" />
            <span>{t('ai.thinking') || 'AI is thinking...'}</span>
          </div>
        )}

        {error && !loading && (
          <div className="ai-assistant-error" role="alert">
            <span className="ai-error-icon" aria-hidden="true">!</span>
            <span className="ai-error-message">{error}</span>
            {onRetry && (
              <button
                type="button"
                className="ai-retry-button"
                onClick={onRetry}
                ref={firstButtonRef}
              >
                {t('ai.retry') || 'Retry'}
              </button>
            )}
          </div>
        )}

        {suggestion && !loading && !error && (
          <>
            <div className="ai-suggestion-text">
              {suggestion}
            </div>
            <div className="ai-assistant-actions">
              <button
                type="button"
                className="ai-action-button ai-action-apply"
                onClick={onApply}
                ref={firstButtonRef}
              >
                {t('ai.apply') || 'Apply'}
              </button>
              {onEdit && (
                <button
                  type="button"
                  className="ai-action-button ai-action-edit"
                  onClick={onEdit}
                >
                  {t('ai.edit') || 'Edit'}
                </button>
              )}
              {onDismiss && (
                <button
                  type="button"
                  className="ai-action-button ai-action-dismiss"
                  onClick={onDismiss}
                >
                  {t('ai.dismiss') || 'Dismiss'}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Screen reader announcements */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {loading && (t('ai.thinking') || 'AI is generating a suggestion')}
        {error && (t('ai.errorOccurred') || 'An error occurred')}
        {suggestion && !loading && !error && (t('ai.suggestionReady') || 'AI suggestion is ready')}
      </div>
    </div>
  );
}
