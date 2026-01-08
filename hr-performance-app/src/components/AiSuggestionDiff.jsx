import { useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import './AiSuggestionDiff.css';

/**
 * AI Suggestion Diff - Shows before/after comparison with highlighted changes.
 * Provides a visual diff view to help users understand what the AI is suggesting.
 */
export function AiSuggestionDiff({
  original,
  suggested,
  onApply,
  onReject,
  className = ''
}) {
  const { t } = useLanguage();

  // Simple word-level diff highlighting
  const diffResult = useMemo(() => {
    if (!original || !suggested) {
      return { hasChanges: false, originalWords: [], suggestedWords: [] };
    }

    const originalWords = original.split(/(\s+)/);
    const suggestedWords = suggested.split(/(\s+)/);

    // Mark words that are different
    const originalMarked = originalWords.map((word, i) => ({
      text: word,
      isRemoved: !suggestedWords.includes(word) && word.trim() !== ''
    }));

    const suggestedMarked = suggestedWords.map((word, i) => ({
      text: word,
      isAdded: !originalWords.includes(word) && word.trim() !== ''
    }));

    const hasChanges = original !== suggested;

    return { hasChanges, originalMarked, suggestedMarked };
  }, [original, suggested]);

  if (!original && !suggested) {
    return null;
  }

  return (
    <div className={`ai-suggestion-diff ${className}`} role="region" aria-label={t('ai.comparison') || 'Before and after comparison'}>
      <div className="ai-diff-container">
        {/* Original (Before) */}
        <div className="ai-diff-section ai-diff-original">
          <div className="ai-diff-header">
            <span className="ai-diff-label ai-diff-label--original">
              {t('ai.before') || 'Before'}
            </span>
          </div>
          <div className="ai-diff-content">
            {diffResult.originalMarked?.map((item, i) => (
              <span
                key={i}
                className={item.isRemoved ? 'ai-diff-removed' : ''}
              >
                {item.text}
              </span>
            )) || original}
          </div>
        </div>

        {/* Arrow */}
        <div className="ai-diff-arrow" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="12" x2="19" y2="12"/>
            <polyline points="12 5 19 12 12 19"/>
          </svg>
        </div>

        {/* Suggested (After) */}
        <div className="ai-diff-section ai-diff-suggested">
          <div className="ai-diff-header">
            <span className="ai-diff-label ai-diff-label--suggested">
              {t('ai.after') || 'After'}
            </span>
            {diffResult.hasChanges && (
              <span className="ai-diff-badge">
                {t('ai.aiSuggested') || 'AI Suggested'}
              </span>
            )}
          </div>
          <div className="ai-diff-content">
            {diffResult.suggestedMarked?.map((item, i) => (
              <span
                key={i}
                className={item.isAdded ? 'ai-diff-added' : ''}
              >
                {item.text}
              </span>
            )) || suggested}
          </div>
        </div>
      </div>

      {/* Actions */}
      {(onApply || onReject) && (
        <div className="ai-diff-actions">
          {onApply && (
            <button
              type="button"
              className="ai-diff-button ai-diff-button--apply"
              onClick={onApply}
            >
              {t('ai.useThisVersion') || 'Use this version'}
            </button>
          )}
          {onReject && (
            <button
              type="button"
              className="ai-diff-button ai-diff-button--reject"
              onClick={onReject}
            >
              {t('ai.keepOriginal') || 'Keep original'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
