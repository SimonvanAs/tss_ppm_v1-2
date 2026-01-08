import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { FeedbackAssistant } from './FeedbackAssistant';

// Mock useFeedbackAssistant hook
const mockUseFeedbackAssistant = {
  suggestion: null,
  loading: false,
  error: null,
  aiEnabled: true,
  enhanceFeedback: vi.fn(),
  clearSuggestion: vi.fn(),
  applySuggestion: vi.fn(),
};

vi.mock('../hooks/useFeedbackAssistant', () => ({
  useFeedbackAssistant: () => mockUseFeedbackAssistant,
}));

// Mock LanguageContext
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key) => {
      const translations = {
        'ai.enhance': 'Enhance with AI',
        'ai.enterTextFirst': 'Enter some text first',
        'ai.enhanceWith': 'Enhance with AI',
        'ai.suggestion': 'AI Suggestion',
        'ai.apply': 'Apply',
        'ai.dismiss': 'Dismiss',
        'ai.options.improve': 'Improve',
        'ai.options.improveDesc': 'Make feedback more specific and actionable',
        'ai.options.constructive': 'Make Constructive',
        'ai.options.constructiveDesc': 'Adjust tone to be more supportive',
        'ai.options.positive': 'Highlight Strengths',
        'ai.options.positiveDesc': 'Emphasize achievements',
      };
      return translations[key] || key;
    },
  }),
}));

describe('FeedbackAssistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseFeedbackAssistant.suggestion = null;
    mockUseFeedbackAssistant.loading = false;
    mockUseFeedbackAssistant.error = null;
    mockUseFeedbackAssistant.aiEnabled = true;
    mockUseFeedbackAssistant.enhanceFeedback.mockClear();
    mockUseFeedbackAssistant.clearSuggestion.mockClear();
    mockUseFeedbackAssistant.applySuggestion.mockClear();
  });

  describe('rendering', () => {
    it('should render AI button when enabled', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.getByRole('button', { name: 'Enhance with AI' })).toBeInTheDocument();
    });

    it('should not render when AI is disabled', () => {
      mockUseFeedbackAssistant.aiEnabled = false;
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('should not render when AI status is unknown (null)', () => {
      mockUseFeedbackAssistant.aiEnabled = null;
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('button states', () => {
    it('should be disabled when no text', () => {
      render(<FeedbackAssistant text="" onApply={() => {}} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should be disabled when text is whitespace only', () => {
      render(<FeedbackAssistant text="   " onApply={() => {}} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should be disabled when loading', () => {
      mockUseFeedbackAssistant.loading = true;
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should be disabled when disabled prop is true', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} disabled={true} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should show spinner when loading', () => {
      mockUseFeedbackAssistant.loading = true;
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(document.querySelector('.ai-spinner')).toBeInTheDocument();
    });

    it('should have loading class when loading', () => {
      mockUseFeedbackAssistant.loading = true;
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.getByRole('button')).toHaveClass('loading');
    });
  });

  describe('dropdown', () => {
    it('should show dropdown when button clicked', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      const button = screen.getByRole('button');

      fireEvent.click(button);

      expect(screen.getByRole('menu')).toBeInTheDocument();
      expect(screen.getByText('Improve')).toBeInTheDocument();
      expect(screen.getByText('Make Constructive')).toBeInTheDocument();
      expect(screen.getByText('Highlight Strengths')).toBeInTheDocument();
    });

    it('should hide dropdown when clicking outside', async () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      const button = screen.getByRole('button');

      fireEvent.click(button);
      expect(screen.getByRole('menu')).toBeInTheDocument();

      // Click outside
      fireEvent.mouseDown(document.body);

      await waitFor(() => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    it('should toggle dropdown on repeated clicks', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      const button = screen.getByRole('button');

      fireEvent.click(button);
      expect(screen.getByRole('menu')).toBeInTheDocument();

      fireEvent.click(button);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('should not open dropdown when no text', () => {
      render(<FeedbackAssistant text="" onApply={() => {}} />);
      const button = screen.getByRole('button');

      fireEvent.click(button);

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  describe('enhancement options', () => {
    it('should call enhanceFeedback with general type when Improve clicked', async () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      fireEvent.click(screen.getByRole('button', { name: 'Enhance with AI' }));
      fireEvent.click(screen.getByText('Improve'));

      expect(mockUseFeedbackAssistant.enhanceFeedback).toHaveBeenCalledWith(
        'Test feedback',
        { feedbackType: 'general' }
      );
    });

    it('should call enhanceFeedback with constructive type', async () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      fireEvent.click(screen.getByRole('button', { name: 'Enhance with AI' }));
      fireEvent.click(screen.getByText('Make Constructive'));

      expect(mockUseFeedbackAssistant.enhanceFeedback).toHaveBeenCalledWith(
        'Test feedback',
        { feedbackType: 'constructive' }
      );
    });

    it('should call enhanceFeedback with positive type', async () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      fireEvent.click(screen.getByRole('button', { name: 'Enhance with AI' }));
      fireEvent.click(screen.getByText('Highlight Strengths'));

      expect(mockUseFeedbackAssistant.enhanceFeedback).toHaveBeenCalledWith(
        'Test feedback',
        { feedbackType: 'positive' }
      );
    });

    it('should pass context to enhanceFeedback', async () => {
      render(
        <FeedbackAssistant
          text="Test feedback"
          onApply={() => {}}
          context={{ competency: 'Leadership', score: 2 }}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Enhance with AI' }));
      fireEvent.click(screen.getByText('Improve'));

      expect(mockUseFeedbackAssistant.enhanceFeedback).toHaveBeenCalledWith(
        'Test feedback',
        { competency: 'Leadership', score: 2, feedbackType: 'general' }
      );
    });

    it('should close dropdown after selecting option', async () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      fireEvent.click(screen.getByRole('button', { name: 'Enhance with AI' }));
      fireEvent.click(screen.getByText('Improve'));

      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
  });

  describe('suggestion panel', () => {
    it('should show suggestion when available', () => {
      mockUseFeedbackAssistant.suggestion = 'Enhanced feedback text';
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      expect(screen.getByText('AI Suggestion')).toBeInTheDocument();
      expect(screen.getByText('Enhanced feedback text')).toBeInTheDocument();
    });

    it('should show Apply and Dismiss buttons', () => {
      mockUseFeedbackAssistant.suggestion = 'Enhanced feedback text';
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
    });

    it('should call onApply with suggestion when Apply clicked', () => {
      mockUseFeedbackAssistant.suggestion = 'Enhanced feedback text';
      mockUseFeedbackAssistant.applySuggestion.mockReturnValue('Enhanced feedback text');
      const onApply = vi.fn();

      render(<FeedbackAssistant text="Test feedback" onApply={onApply} />);
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      expect(mockUseFeedbackAssistant.applySuggestion).toHaveBeenCalled();
      expect(onApply).toHaveBeenCalledWith('Enhanced feedback text');
    });

    it('should call clearSuggestion when Dismiss clicked', () => {
      mockUseFeedbackAssistant.suggestion = 'Enhanced feedback text';

      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

      expect(mockUseFeedbackAssistant.clearSuggestion).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should show error message', () => {
      mockUseFeedbackAssistant.error = 'Rate limit exceeded';
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Rate limit exceeded')).toBeInTheDocument();
    });

    it('should call clearSuggestion when error dismiss clicked', () => {
      mockUseFeedbackAssistant.error = 'Rate limit exceeded';

      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      const dismissButton = document.querySelector('.ai-error-dismiss');
      fireEvent.click(dismissButton);

      expect(mockUseFeedbackAssistant.clearSuggestion).toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('should have aria-label on main button', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Enhance with AI');
    });

    it('should have aria-expanded on main button', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      const button = screen.getByRole('button');

      expect(button).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(button);

      expect(button).toHaveAttribute('aria-expanded', 'true');
    });

    it('should have aria-haspopup on main button', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('should have proper role on dropdown items', () => {
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      fireEvent.click(screen.getByRole('button', { name: 'Enhance with AI' }));

      const menuItems = screen.getAllByRole('menuitem');
      expect(menuItems).toHaveLength(3);
    });

    it('should have role=region on suggestion panel', () => {
      mockUseFeedbackAssistant.suggestion = 'Enhanced feedback text';
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      expect(screen.getByRole('region', { name: 'AI Suggestion' })).toBeInTheDocument();
    });

    it('should have role=alert on error', () => {
      mockUseFeedbackAssistant.error = 'Error message';
      render(<FeedbackAssistant text="Test feedback" onApply={() => {}} />);

      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });
});
