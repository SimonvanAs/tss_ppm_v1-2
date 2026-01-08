import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useFeedbackAssistant } from './useFeedbackAssistant';

// Mock the aiApi
const mockAiApi = {
  getStatus: vi.fn(),
  enhanceFeedback: vi.fn(),
};

vi.mock('../services/api', () => ({
  aiApi: {
    getStatus: (...args) => mockAiApi.getStatus(...args),
    enhanceFeedback: (...args) => mockAiApi.enhanceFeedback(...args),
  },
}));

describe('useFeedbackAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAiApi.getStatus.mockResolvedValue({ enabled: true, model: 'test-model' });
    mockAiApi.enhanceFeedback.mockResolvedValue({
      result: 'Enhanced feedback text',
      usage: { inputTokens: 50, outputTokens: 30, estimatedCost: 0.0005 },
    });
  });

  describe('initialization', () => {
    it('should return initial state', () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      expect(result.current.suggestion).toBe(null);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });

    it('should check AI status on mount', async () => {
      renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(mockAiApi.getStatus).toHaveBeenCalledTimes(1);
      });
    });

    it('should set aiEnabled to true when AI is available', async () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });
    });

    it('should set aiEnabled to false when AI is unavailable', async () => {
      mockAiApi.getStatus.mockResolvedValue({ enabled: false });

      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(false);
      });
    });

    it('should set aiEnabled to false when status check fails', async () => {
      mockAiApi.getStatus.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(false);
      });
    });
  });

  describe('enhanceFeedback', () => {
    it('should enhance feedback text', async () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        await result.current.enhanceFeedback('Original feedback');
      });

      expect(mockAiApi.enhanceFeedback).toHaveBeenCalledWith('Original feedback', {});
      expect(result.current.suggestion).toBe('Enhanced feedback text');
      expect(result.current.loading).toBe(false);
    });

    it('should pass context to API', async () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      const context = { feedbackType: 'constructive', competency: 'Leadership' };

      await act(async () => {
        await result.current.enhanceFeedback('Original feedback', context);
      });

      expect(mockAiApi.enhanceFeedback).toHaveBeenCalledWith('Original feedback', context);
    });

    it('should set loading state during enhancement', async () => {
      let resolvePromise;
      mockAiApi.enhanceFeedback.mockReturnValue(
        new Promise((resolve) => {
          resolvePromise = resolve;
        })
      );

      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      act(() => {
        result.current.enhanceFeedback('Test feedback');
      });

      expect(result.current.loading).toBe(true);

      await act(async () => {
        resolvePromise({ result: 'Enhanced', usage: {} });
      });

      expect(result.current.loading).toBe(false);
    });

    it('should handle empty text', async () => {
      const onError = vi.fn();
      const { result } = renderHook(() => useFeedbackAssistant({ onError }));

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        await result.current.enhanceFeedback('');
      });

      expect(result.current.error).toBe('Feedback text is required');
      expect(onError).toHaveBeenCalledWith('Feedback text is required');
      expect(mockAiApi.enhanceFeedback).not.toHaveBeenCalled();
    });

    it('should handle whitespace-only text', async () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        await result.current.enhanceFeedback('   ');
      });

      expect(result.current.error).toBe('Feedback text is required');
      expect(mockAiApi.enhanceFeedback).not.toHaveBeenCalled();
    });

    it('should handle API errors', async () => {
      mockAiApi.enhanceFeedback.mockRejectedValue(new Error('Rate limit exceeded'));

      const onError = vi.fn();
      const { result } = renderHook(() => useFeedbackAssistant({ onError }));

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        try {
          await result.current.enhanceFeedback('Test feedback');
        } catch {
          // Expected
        }
      });

      expect(result.current.error).toBe('Rate limit exceeded');
      expect(onError).toHaveBeenCalledWith('Rate limit exceeded');
      expect(result.current.loading).toBe(false);
    });

    it('should call onResult callback when enhancement succeeds', async () => {
      const onResult = vi.fn();
      const { result } = renderHook(() => useFeedbackAssistant({ onResult }));

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        await result.current.enhanceFeedback('Test feedback');
      });

      expect(onResult).toHaveBeenCalledWith('Enhanced feedback text');
    });
  });

  describe('clearSuggestion', () => {
    it('should clear suggestion and error', async () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        await result.current.enhanceFeedback('Test feedback');
      });

      expect(result.current.suggestion).toBe('Enhanced feedback text');

      act(() => {
        result.current.clearSuggestion();
      });

      expect(result.current.suggestion).toBe(null);
      expect(result.current.error).toBe(null);
    });
  });

  describe('applySuggestion', () => {
    it('should return suggestion and clear state', async () => {
      const { result } = renderHook(() => useFeedbackAssistant());

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      await act(async () => {
        await result.current.enhanceFeedback('Test feedback');
      });

      let appliedText;
      act(() => {
        appliedText = result.current.applySuggestion();
      });

      expect(appliedText).toBe('Enhanced feedback text');
      expect(result.current.suggestion).toBe(null);
    });
  });

  describe('callback updates', () => {
    it('should update callbacks when props change', async () => {
      const onResult1 = vi.fn();
      const onResult2 = vi.fn();

      const { result, rerender } = renderHook(
        ({ onResult }) => useFeedbackAssistant({ onResult }),
        { initialProps: { onResult: onResult1 } }
      );

      await waitFor(() => {
        expect(result.current.aiEnabled).toBe(true);
      });

      rerender({ onResult: onResult2 });

      await act(async () => {
        await result.current.enhanceFeedback('Test feedback');
      });

      expect(onResult1).not.toHaveBeenCalled();
      expect(onResult2).toHaveBeenCalledWith('Enhanced feedback text');
    });
  });
});
