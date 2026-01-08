import { useLanguage } from '../contexts/LanguageContext';
import './AiAssistantPanel.css';

export function AiSuggestionButton({
  onClick,
  loading,
  disabled,
  label,
  compact = false
}) {
  const { t } = useLanguage();
  const displayLabel = label || t('ai.improveWithAi');

  const buttonClass = `ai-suggestion-button ${loading ? 'loading' : ''} ${compact ? 'compact' : ''}`;

  return (
    <button
      type="button"
      className={buttonClass}
      onClick={onClick}
      disabled={disabled || loading}
      title={displayLabel}
      aria-label={displayLabel}
      aria-busy={loading}
    >
      {loading ? (
        <div className="ai-button-spinner" aria-hidden="true"></div>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ai-sparkle-icon"
          aria-hidden="true"
        >
          <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
          <path d="M19 13l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z" />
          <path d="M5 17l0.5 1.5L7 19l-1.5 0.5L5 21l-0.5-1.5L3 19l1.5-0.5L5 17z" />
        </svg>
      )}
      {!compact && <span className="ai-button-label">{displayLabel}</span>}
    </button>
  );
}
