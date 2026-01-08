import { useGoalAssistant } from '../hooks/useGoalAssistant';
import { useLanguage } from '../contexts/LanguageContext';
import './GoalAssistant.css';

/**
 * AI-powered goal improvement assistant
 * Inline component that provides suggestions to improve goal descriptions
 */
export function GoalAssistant({ goalText, onApply, context = {} }) {
  const { t } = useLanguage();
  const { suggestion, loading, error, improveGoal, clearSuggestion } = useGoalAssistant();

  const handleImprove = () => {
    improveGoal(goalText, context);
  };

  const handleApply = () => {
    if (suggestion?.improvedText && onApply) {
      onApply(suggestion.improvedText);
      clearSuggestion();
    }
  };

  const handleDismiss = () => {
    clearSuggestion();
  };

  // Show suggestion panel if we have a suggestion or are loading
  if (suggestion || loading || error) {
    return (
      <div className="goal-assistant-panel" role="region" aria-label={t('ai.goalAssistant')}>
        {loading && (
          <div className="goal-assistant-loading">
            <div className="goal-assistant-spinner" aria-hidden="true"></div>
            <span>{t('ai.analyzing')}</span>
          </div>
        )}

        {error && (
          <div className="goal-assistant-error" role="alert">
            <span className="error-icon" aria-hidden="true">!</span>
            <span className="error-text">{error}</span>
            <button
              type="button"
              className="goal-assistant-dismiss"
              onClick={handleDismiss}
              aria-label={t('ai.dismiss')}
            >
              &times;
            </button>
          </div>
        )}

        {suggestion && !loading && (
          <div className="goal-assistant-suggestion">
            <div className="suggestion-header">
              <span className="suggestion-badge">{t('ai.suggestion')}</span>
              {suggestion.smartAnalysis && (
                <span className="smart-score" title={t('ai.smartScore')}>
                  SMART: {suggestion.smartAnalysis.score}/5
                </span>
              )}
            </div>

            <div className="suggestion-content">
              <p className="improved-text">{suggestion.improvedText}</p>

              {suggestion.improvements && suggestion.improvements.length > 0 && (
                <ul className="improvements-list">
                  {suggestion.improvements.map((improvement, index) => (
                    <li key={index}>{improvement}</li>
                  ))}
                </ul>
              )}

              {suggestion.suggestedKPIs && suggestion.suggestedKPIs.length > 0 && (
                <div className="suggested-kpis">
                  <strong>{t('ai.suggestedKPIs')}:</strong>
                  <ul>
                    {suggestion.suggestedKPIs.map((kpi, index) => (
                      <li key={index}>{kpi}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="suggestion-actions">
              <button
                type="button"
                className="apply-suggestion"
                onClick={handleApply}
              >
                {t('ai.apply')}
              </button>
              <button
                type="button"
                className="dismiss-suggestion"
                onClick={handleDismiss}
              >
                {t('ai.dismiss')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Show the "Improve with AI" button when no suggestion is shown
  return (
    <button
      type="button"
      className="goal-assistant-button"
      onClick={handleImprove}
      disabled={!goalText?.trim()}
      title={goalText?.trim() ? t('ai.improveGoal') : t('ai.enterGoalFirst')}
      aria-label={t('ai.improveGoal')}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="ai-icon"
        aria-hidden="true"
      >
        <path d="M12 2L2 7l10 5 10-5-10-5z" />
        <path d="M2 17l10 5 10-5" />
        <path d="M2 12l10 5 10-5" />
      </svg>
      <span className="ai-label">{t('ai.improve')}</span>
    </button>
  );
}
