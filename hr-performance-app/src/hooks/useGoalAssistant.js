import { useState, useCallback } from 'react';
import { aiApi } from '../services/api';

/**
 * Hook for AI-powered goal improvement suggestions
 * Analyzes goals against SMART criteria and suggests improvements
 */
export function useGoalAssistant() {
  const [suggestion, setSuggestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Request AI improvement suggestions for a goal
   * @param {string} goalText - The goal text to improve
   * @param {Object} context - Additional context (role, tovLevel, etc.)
   */
  const improveGoal = useCallback(async (goalText, context = {}) => {
    if (!goalText?.trim()) {
      setError('Please enter a goal first');
      return;
    }

    setLoading(true);
    setError(null);
    setSuggestion(null);

    try {
      const result = await aiApi.improveGoal(goalText, context);
      setSuggestion(result);
    } catch (err) {
      setError(err.message || 'Failed to get suggestion');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Clear the current suggestion
   */
  const clearSuggestion = useCallback(() => {
    setSuggestion(null);
    setError(null);
  }, []);

  return {
    suggestion,
    loading,
    error,
    improveGoal,
    clearSuggestion,
  };
}
