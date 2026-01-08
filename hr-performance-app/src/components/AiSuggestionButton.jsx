import { useLanguage } from '../contexts/LanguageContext';
import './AiSuggestionButton.css';

/**
 * AI Suggestion Button - A sparkle icon button that triggers AI suggestions.
 * Supports loading state with spinner and disabled state.
 */
export function AiSuggestionButton({
  onClick,
  loading = false,
  disabled = false,
  label,
  size = 'medium',
  variant = 'default',
  className = ''
}) {
  const { t } = useLanguage();

  const displayLabel = label || t('ai.improveWithAi') || 'Improve with AI';
  const isDisabled = disabled || loading;

  const buttonClass = [
    'ai-suggestion-button',
    `ai-suggestion-button--${size}`,
    `ai-suggestion-button--${variant}`,
    loading ? 'ai-suggestion-button--loading' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      className={buttonClass}
      onClick={onClick}
      disabled={isDisabled}
      aria-label={displayLabel}
      title={displayLabel}
      aria-busy={loading}
    >
      {loading ? (
        <span className="ai-button-spinner" aria-hidden="true" />
      ) : (
        <svg
          className="ai-sparkle-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      )}
      <span className="sr-only">
        {loading ? (t('ai.loading') || 'Loading...') : displayLabel}
      </span>
    </button>
  );
}

/**
 * AI Suggestion Inline Button - Text button for inline suggestion triggers.
 * Shows "Improve with AI" text with sparkle icon.
 */
export function AiSuggestionInlineButton({
  onClick,
  loading = false,
  disabled = false,
  label,
  className = ''
}) {
  const { t } = useLanguage();

  const displayLabel = label || t('ai.improveWithAi') || 'Improve with AI';
  const isDisabled = disabled || loading;

  const buttonClass = [
    'ai-suggestion-inline-button',
    loading ? 'ai-suggestion-inline-button--loading' : '',
    className
  ].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      className={buttonClass}
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={loading}
    >
      {loading ? (
        <span className="ai-inline-spinner" aria-hidden="true" />
      ) : (
        <svg
          className="ai-inline-sparkle"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      )}
      <span className="ai-inline-label">
        {loading ? (t('ai.thinking') || 'Thinking...') : displayLabel}
      </span>
    </button>
  );
}
