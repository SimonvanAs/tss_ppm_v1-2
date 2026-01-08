import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { GoalAssistant } from './GoalAssistant';

// Mock useGoalAssistant hook
const mockUseGoalAssistant = {
  suggestion: null,
  loading: false,
  error: null,
  improveGoal: vi.fn(),
  clearSuggestion: vi.fn(),
};

vi.mock('../hooks/useGoalAssistant', () => ({
  useGoalAssistant: () => mockUseGoalAssistant,
}));

// Mock LanguageContext
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key) => {
      const translations = {
        'ai.goalAssistant': 'AI Goal Assistant',
        'ai.improve': 'AI',
        'ai.improveGoal': 'Improve with AI',
        'ai.enterGoalFirst': 'Enter a goal first',
        'ai.analyzing': 'Analyzing goal...',
        'ai.suggestion': 'AI Suggestion',
        'ai.smartScore': 'SMART criteria score',
        'ai.suggestedKPIs': 'Suggested KPIs',
        'ai.apply': 'Apply',
        'ai.dismiss': 'Dismiss',
      };
      return translations[key] || key;
    },
  }),
}));

describe('GoalAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mock state
    mockUseGoalAssistant.suggestion = null;
    mockUseGoalAssistant.loading = false;
    mockUseGoalAssistant.error = null;
    mockUseGoalAssistant.improveGoal.mockClear();
    mockUseGoalAssistant.clearSuggestion.mockClear();
  });

  describe('rendering', () => {
    it('should render improve button when no suggestion', () => {
      render(<GoalAssistant goalText="some goal" />);
      expect(screen.getByRole('button', { name: /improve with ai/i })).toBeInTheDocument();
    });

    it('should disable button when goalText is empty', () => {
      render(<GoalAssistant goalText="" />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should disable button when goalText is only whitespace', () => {
      render(<GoalAssistant goalText="   " />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should enable button when goalText has content', () => {
      render(<GoalAssistant goalText="increase sales" />);
      expect(screen.getByRole('button')).not.toBeDisabled();
    });

    it('should show correct title when disabled', () => {
      render(<GoalAssistant goalText="" />);
      expect(screen.getByRole('button')).toHaveAttribute('title', 'Enter a goal first');
    });

    it('should show correct title when enabled', () => {
      render(<GoalAssistant goalText="some goal" />);
      expect(screen.getByRole('button')).toHaveAttribute('title', 'Improve with AI');
    });
  });

  describe('loading state', () => {
    it('should show loading panel when loading', () => {
      mockUseGoalAssistant.loading = true;
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByText('Analyzing goal...')).toBeInTheDocument();
      expect(document.querySelector('.goal-assistant-spinner')).toBeInTheDocument();
    });
  });

  describe('error state', () => {
    it('should show error panel when error occurs', () => {
      mockUseGoalAssistant.error = 'Network error';
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });

    it('should call clearSuggestion when dismiss button clicked on error', () => {
      mockUseGoalAssistant.error = 'Network error';
      render(<GoalAssistant goalText="some goal" />);

      fireEvent.click(screen.getByLabelText(/dismiss/i));

      expect(mockUseGoalAssistant.clearSuggestion).toHaveBeenCalled();
    });
  });

  describe('suggestion panel', () => {
    const mockSuggestion = {
      improvedText: 'Increase quarterly sales by 15%',
      smartAnalysis: { score: 4 },
      improvements: ['Added measurable target'],
      suggestedKPIs: ['Revenue growth'],
    };

    beforeEach(() => {
      mockUseGoalAssistant.suggestion = mockSuggestion;
    });

    it('should show suggestion panel when suggestion exists', () => {
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByText('AI Suggestion')).toBeInTheDocument();
      expect(screen.getByText('Increase quarterly sales by 15%')).toBeInTheDocument();
    });

    it('should show SMART score when available', () => {
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByText('SMART: 4/5')).toBeInTheDocument();
    });

    it('should show improvements list when available', () => {
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByText('Added measurable target')).toBeInTheDocument();
    });

    it('should show suggested KPIs when available', () => {
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByText('Suggested KPIs:')).toBeInTheDocument();
      expect(screen.getByText('Revenue growth')).toBeInTheDocument();
    });

    it('should not show SMART score when not available', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'test' };
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.queryByText(/SMART:/)).not.toBeInTheDocument();
    });

    it('should not show improvements when empty', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'test', improvements: [] };
      render(<GoalAssistant goalText="some goal" />);

      expect(document.querySelector('.improvements-list')).not.toBeInTheDocument();
    });

    it('should not show KPIs when empty', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'test', suggestedKPIs: [] };
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.queryByText('Suggested KPIs:')).not.toBeInTheDocument();
    });
  });

  describe('interactions', () => {
    it('should call improveGoal when button clicked', () => {
      render(<GoalAssistant goalText="increase sales" context={{ role: 'Manager' }} />);

      fireEvent.click(screen.getByRole('button'));

      expect(mockUseGoalAssistant.improveGoal).toHaveBeenCalledWith('increase sales', { role: 'Manager' });
    });

    it('should call onApply with improved text when Apply clicked', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'better goal' };
      const onApply = vi.fn();

      render(<GoalAssistant goalText="some goal" onApply={onApply} />);

      fireEvent.click(screen.getByText('Apply'));

      expect(onApply).toHaveBeenCalledWith('better goal');
    });

    it('should call clearSuggestion after Apply', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'better goal' };

      render(<GoalAssistant goalText="some goal" onApply={vi.fn()} />);

      fireEvent.click(screen.getByText('Apply'));

      expect(mockUseGoalAssistant.clearSuggestion).toHaveBeenCalled();
    });

    it('should call clearSuggestion when Dismiss clicked', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'better goal' };

      render(<GoalAssistant goalText="some goal" />);

      fireEvent.click(screen.getByText('Dismiss'));

      expect(mockUseGoalAssistant.clearSuggestion).toHaveBeenCalled();
    });

    it('should not call onApply if not provided', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'better goal' };

      render(<GoalAssistant goalText="some goal" />);

      // Should not throw
      expect(() => {
        fireEvent.click(screen.getByText('Apply'));
      }).not.toThrow();
    });
  });

  describe('accessibility', () => {
    it('should have region role on panel', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'test' };
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByRole('region')).toBeInTheDocument();
    });

    it('should have aria-label on panel', () => {
      mockUseGoalAssistant.suggestion = { improvedText: 'test' };
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByRole('region')).toHaveAttribute('aria-label', 'AI Goal Assistant');
    });

    it('should have aria-label on improve button', () => {
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Improve with AI');
    });

    it('should have alert role on error', () => {
      mockUseGoalAssistant.error = 'Some error';
      render(<GoalAssistant goalText="some goal" />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });
});
