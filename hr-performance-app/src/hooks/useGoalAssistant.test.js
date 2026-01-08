import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useGoalAssistant } from './useGoalAssistant';

// Mock aiApi
const mockImproveGoal = vi.fn();

vi.mock('../services/api', () => ({
  aiApi: {
    improveGoal: (...args) => mockImproveGoal(...args),
  },
}));

describe('useGoalAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockImproveGoal.mockReset();
  });

  describe('initialization', () => {
    it('should return initial state', () => {
      const { result } = renderHook(() => useGoalAssistant());

      expect(result.current.suggestion).toBeNull();
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(typeof result.current.improveGoal).toBe('function');
      expect(typeof result.current.clearSuggestion).toBe('function');
    });
  });

  describe('improveGoal', () => {
    it('should set loading state while fetching', async () => {
      mockImproveGoal.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ improvedText: 'better goal' }), 100))
      );

      const { result } = renderHook(() => useGoalAssistant());

      act(() => {
        result.current.improveGoal('my goal');
      });

      expect(result.current.loading).toBe(true);

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
    });

    it('should call API with goal text and context', async () => {
      mockImproveGoal.mockResolvedValue({ improvedText: 'improved' });

      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('increase sales', { role: 'Sales Manager' });
      });

      expect(mockImproveGoal).toHaveBeenCalledWith('increase sales', { role: 'Sales Manager' });
    });

    it('should set suggestion on successful response', async () => {
      const mockSuggestion = {
        improvedText: 'Increase quarterly sales by 15% through improved customer engagement',
        smartAnalysis: { score: 4 },
        improvements: ['Added measurable target', 'Added timeframe'],
        suggestedKPIs: ['Quarterly revenue growth', 'Customer retention rate'],
      };

      mockImproveGoal.mockResolvedValue(mockSuggestion);

      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('increase sales');
      });

      expect(result.current.suggestion).toEqual(mockSuggestion);
      expect(result.current.error).toBeNull();
    });

    it('should set error on API failure', async () => {
      mockImproveGoal.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('my goal');
      });

      expect(result.current.error).toBe('Network error');
      expect(result.current.suggestion).toBeNull();
    });

    it('should set error when goal text is empty', async () => {
      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('');
      });

      expect(result.current.error).toBe('Please enter a goal first');
      expect(mockImproveGoal).not.toHaveBeenCalled();
    });

    it('should set error when goal text is only whitespace', async () => {
      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('   ');
      });

      expect(result.current.error).toBe('Please enter a goal first');
      expect(mockImproveGoal).not.toHaveBeenCalled();
    });

    it('should clear previous suggestion before fetching', async () => {
      mockImproveGoal.mockResolvedValue({ improvedText: 'second' });

      const { result } = renderHook(() => useGoalAssistant());

      // Set initial suggestion
      await act(async () => {
        mockImproveGoal.mockResolvedValue({ improvedText: 'first' });
        await result.current.improveGoal('goal 1');
      });

      expect(result.current.suggestion).toEqual({ improvedText: 'first' });

      // Start second request
      mockImproveGoal.mockImplementation(
        () => new Promise((resolve) => setTimeout(() => resolve({ improvedText: 'second' }), 50))
      );

      act(() => {
        result.current.improveGoal('goal 2');
      });

      // Suggestion should be cleared while loading
      expect(result.current.suggestion).toBeNull();

      await waitFor(() => {
        expect(result.current.suggestion).toEqual({ improvedText: 'second' });
      });
    });

    it('should clear previous error before fetching', async () => {
      const { result } = renderHook(() => useGoalAssistant());

      // First call fails
      mockImproveGoal.mockRejectedValue(new Error('First error'));
      await act(async () => {
        await result.current.improveGoal('goal 1');
      });

      expect(result.current.error).toBe('First error');

      // Second call succeeds
      mockImproveGoal.mockResolvedValue({ improvedText: 'success' });
      await act(async () => {
        await result.current.improveGoal('goal 2');
      });

      expect(result.current.error).toBeNull();
      expect(result.current.suggestion).toEqual({ improvedText: 'success' });
    });
  });

  describe('clearSuggestion', () => {
    it('should clear suggestion', async () => {
      mockImproveGoal.mockResolvedValue({ improvedText: 'suggestion' });

      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('my goal');
      });

      expect(result.current.suggestion).not.toBeNull();

      act(() => {
        result.current.clearSuggestion();
      });

      expect(result.current.suggestion).toBeNull();
    });

    it('should clear error', async () => {
      mockImproveGoal.mockRejectedValue(new Error('Some error'));

      const { result } = renderHook(() => useGoalAssistant());

      await act(async () => {
        await result.current.improveGoal('my goal');
      });

      expect(result.current.error).not.toBeNull();

      act(() => {
        result.current.clearSuggestion();
      });

      expect(result.current.error).toBeNull();
    });
  });
});
