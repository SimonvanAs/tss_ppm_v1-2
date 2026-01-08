import { useState, useCallback, useRef, useEffect } from 'react';
import { aiApi } from '../services/api';

/**
 * Hook for AI-powered feedback enhancement
 *
 * @param {Object} options
 * @param {Function} options.onResult - Callback when enhancement is ready
 * @param {Function} options.onError - Callback when error occurs
 * @returns {Object} Hook state and methods
 */
export function useFeedbackAssistant({ onResult, onError } = {}) {
  const [suggestion, setSuggestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(null);

  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Check AI availability on mount
  useEffect(() => {
    let cancelled = false;

    const checkStatus = async () => {
      try {
        const status = await aiApi.getStatus();
        if (!cancelled) {
          setAiEnabled(status.enabled);
        }
      } catch {
        if (!cancelled) {
          setAiEnabled(false);
        }
      }
    };

    checkStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Enhance feedback text using AI
   * @param {string} text - The feedback text to enhance
   * @param {Object} context - Optional context (feedbackType, competency, score, employeeName)
   */
  const enhanceFeedback = useCallback(async (text, context = {}) => {
    if (!text?.trim()) {
      const err = new Error('Feedback text is required');
      setError(err.message);
      if (onErrorRef.current) {
        onErrorRef.current(err.message);
      }
      return;
    }

    setLoading(true);
    setError(null);
    setSuggestion(null);

    try {
      const response = await aiApi.enhanceFeedback(text, context);
      setSuggestion(response.result);

      if (onResultRef.current) {
        onResultRef.current(response.result);
      }

      return response;
    } catch (err) {
      const errorMessage = err.message || 'Failed to enhance feedback';
      setError(errorMessage);

      if (onErrorRef.current) {
        onErrorRef.current(errorMessage);
      }

      throw err;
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

  /**
   * Apply the suggestion (returns it and clears state)
   */
  const applySuggestion = useCallback(() => {
    const result = suggestion;
    setSuggestion(null);
    setError(null);
    return result;
  }, [suggestion]);

  return {
    suggestion,
    loading,
    error,
    aiEnabled,
    enhanceFeedback,
    clearSuggestion,
    applySuggestion,
  };
}
