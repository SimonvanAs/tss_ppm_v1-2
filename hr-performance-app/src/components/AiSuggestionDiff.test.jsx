import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AiSuggestionDiff } from './AiSuggestionDiff';

// Mock LanguageContext
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key) => {
      const translations = {
        'ai.comparison': 'Before and after comparison',
        'ai.before': 'Before',
        'ai.after': 'After',
        'ai.aiSuggested': 'AI Suggested',
        'ai.useThisVersion': 'Use this version',
        'ai.keepOriginal': 'Keep original',
      };
      return translations[key] || key;
    },
  }),
}));

describe('AiSuggestionDiff', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should not render when no original and suggested', () => {
      const { container } = render(<AiSuggestionDiff />);
      expect(container.querySelector('.ai-suggestion-diff')).not.toBeInTheDocument();
    });

    it('should render with original and suggested text', () => {
      render(<AiSuggestionDiff original="Original text" suggested="Suggested text" />);

      expect(screen.getByText('Before')).toBeInTheDocument();
      expect(screen.getByText('After')).toBeInTheDocument();
    });

    it('should show AI Suggested badge when there are changes', () => {
      render(<AiSuggestionDiff original="Original" suggested="Different" />);

      expect(screen.getByText('AI Suggested')).toBeInTheDocument();
    });

    it('should not show badge when original equals suggested', () => {
      render(<AiSuggestionDiff original="Same text" suggested="Same text" />);

      expect(screen.queryByText('AI Suggested')).not.toBeInTheDocument();
    });
  });

  describe('diff highlighting', () => {
    it('should mark removed words', () => {
      render(<AiSuggestionDiff original="hello world" suggested="hello there" />);

      const removedElements = document.querySelectorAll('.ai-diff-removed');
      expect(removedElements.length).toBeGreaterThan(0);
    });

    it('should mark added words', () => {
      render(<AiSuggestionDiff original="hello world" suggested="hello there" />);

      const addedElements = document.querySelectorAll('.ai-diff-added');
      expect(addedElements.length).toBeGreaterThan(0);
    });
  });

  describe('action buttons', () => {
    it('should render apply button when onApply provided', () => {
      render(
        <AiSuggestionDiff
          original="Original"
          suggested="Suggested"
          onApply={vi.fn()}
        />
      );

      expect(screen.getByText('Use this version')).toBeInTheDocument();
    });

    it('should render reject button when onReject provided', () => {
      render(
        <AiSuggestionDiff
          original="Original"
          suggested="Suggested"
          onReject={vi.fn()}
        />
      );

      expect(screen.getByText('Keep original')).toBeInTheDocument();
    });

    it('should not render actions when no callbacks provided', () => {
      render(<AiSuggestionDiff original="Original" suggested="Suggested" />);

      expect(screen.queryByText('Use this version')).not.toBeInTheDocument();
      expect(screen.queryByText('Keep original')).not.toBeInTheDocument();
    });

    it('should call onApply when apply button clicked', () => {
      const onApply = vi.fn();
      render(
        <AiSuggestionDiff
          original="Original"
          suggested="Suggested"
          onApply={onApply}
        />
      );

      fireEvent.click(screen.getByText('Use this version'));

      expect(onApply).toHaveBeenCalledTimes(1);
    });

    it('should call onReject when reject button clicked', () => {
      const onReject = vi.fn();
      render(
        <AiSuggestionDiff
          original="Original"
          suggested="Suggested"
          onReject={onReject}
        />
      );

      fireEvent.click(screen.getByText('Keep original'));

      expect(onReject).toHaveBeenCalledTimes(1);
    });
  });

  describe('accessibility', () => {
    it('should have region role', () => {
      render(<AiSuggestionDiff original="Original" suggested="Suggested" />);
      expect(screen.getByRole('region')).toBeInTheDocument();
    });

    it('should have aria-label', () => {
      render(<AiSuggestionDiff original="Original" suggested="Suggested" />);
      expect(screen.getByRole('region')).toHaveAttribute(
        'aria-label',
        'Before and after comparison'
      );
    });
  });

  describe('className', () => {
    it('should apply custom className', () => {
      render(
        <AiSuggestionDiff
          original="Original"
          suggested="Suggested"
          className="custom-class"
        />
      );

      expect(document.querySelector('.ai-suggestion-diff')).toHaveClass('custom-class');
    });
  });
});
