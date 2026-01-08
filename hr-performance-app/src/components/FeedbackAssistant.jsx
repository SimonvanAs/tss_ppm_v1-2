import { useState, useRef, useEffect } from 'react';
import { useFeedbackAssistant } from '../hooks/useFeedbackAssistant';
import { useLanguage } from '../contexts/LanguageContext';
import './FeedbackAssistant.css';

/**
 * AI-powered feedback enhancement button with inline suggestions
 *
 * @param {Object} props
 * @param {string} props.text - Current feedback text
 * @param {Function} props.onApply - Callback when user applies suggestion
 * @param {Object} props.context - Optional context (competency, score, feedbackType)
 * @param {boolean} props.disabled - Whether the button is disabled
 */
export function FeedbackAssistant({ text, onApply, context = {}, disabled = false }) {
  const { t } = useLanguage();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  const {
    suggestion,
    loading,
    error,
    aiEnabled,
    enhanceFeedback,
    clearSuggestion,
    applySuggestion,
  } = useFeedbackAssistant();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showDropdown]);

  // Don't render if AI is not available
  if (aiEnabled === false) {
    return null;
  }

  // Still checking AI status
  if (aiEnabled === null) {
    return null;
  }

  const handleEnhance = async (feedbackType) => {
    setShowDropdown(false);
    await enhanceFeedback(text, { ...context, feedbackType });
  };

  const handleApply = () => {
    const result = applySuggestion();
    if (result && onApply) {
      onApply(result);
    }
  };

  const handleDismiss = () => {
    clearSuggestion();
  };

  const handleButtonClick = () => {
    if (!text?.trim()) {
      return;
    }
    setShowDropdown(!showDropdown);
  };

  const hasText = text?.trim().length > 0;
  const buttonDisabled = disabled || loading || !hasText;

  return (
    <div className="feedback-assistant">
      {/* AI Button */}
      <div className="feedback-assistant-trigger">
        <button
          ref={buttonRef}
          type="button"
          className={`ai-enhance-button ${loading ? 'loading' : ''} ${showDropdown ? 'active' : ''}`}
          onClick={handleButtonClick}
          disabled={buttonDisabled}
          title={hasText ? t('ai.enhance') : t('ai.enterTextFirst')}
          aria-label={t('ai.enhance')}
          aria-expanded={showDropdown}
          aria-haspopup="menu"
        >
          {loading ? (
            <div className="ai-spinner" />
          ) : (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="ai-icon"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          )}
        </button>

        {/* Dropdown Menu */}
        {showDropdown && (
          <div ref={dropdownRef} className="ai-dropdown" role="menu">
            <div className="ai-dropdown-header">{t('ai.enhanceWith')}</div>
            <button
              type="button"
              className="ai-dropdown-item"
              onClick={() => handleEnhance('general')}
              role="menuitem"
            >
              <span className="ai-dropdown-icon">✨</span>
              <span className="ai-dropdown-text">
                <span className="ai-dropdown-label">{t('ai.options.improve')}</span>
                <span className="ai-dropdown-desc">{t('ai.options.improveDesc')}</span>
              </span>
            </button>
            <button
              type="button"
              className="ai-dropdown-item"
              onClick={() => handleEnhance('constructive')}
              role="menuitem"
            >
              <span className="ai-dropdown-icon">💬</span>
              <span className="ai-dropdown-text">
                <span className="ai-dropdown-label">{t('ai.options.constructive')}</span>
                <span className="ai-dropdown-desc">{t('ai.options.constructiveDesc')}</span>
              </span>
            </button>
            <button
              type="button"
              className="ai-dropdown-item"
              onClick={() => handleEnhance('positive')}
              role="menuitem"
            >
              <span className="ai-dropdown-icon">👍</span>
              <span className="ai-dropdown-text">
                <span className="ai-dropdown-label">{t('ai.options.positive')}</span>
                <span className="ai-dropdown-desc">{t('ai.options.positiveDesc')}</span>
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="ai-error" role="alert">
          <span className="ai-error-icon">!</span>
          <span className="ai-error-text">{error}</span>
          <button
            type="button"
            className="ai-error-dismiss"
            onClick={clearSuggestion}
            aria-label={t('ai.dismiss')}
          >
            ×
          </button>
        </div>
      )}

      {/* Suggestion Panel */}
      {suggestion && (
        <div className="ai-suggestion" role="region" aria-label={t('ai.suggestion')}>
          <div className="ai-suggestion-header">
            <span className="ai-suggestion-icon">✨</span>
            <span className="ai-suggestion-title">{t('ai.suggestion')}</span>
          </div>
          <div className="ai-suggestion-content">
            {suggestion}
          </div>
          <div className="ai-suggestion-actions">
            <button
              type="button"
              className="ai-suggestion-apply"
              onClick={handleApply}
            >
              {t('ai.apply')}
            </button>
            <button
              type="button"
              className="ai-suggestion-dismiss"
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
