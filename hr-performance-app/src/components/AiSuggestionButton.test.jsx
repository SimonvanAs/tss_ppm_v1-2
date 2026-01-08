import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AiSuggestionButton, AiSuggestionInlineButton } from './AiSuggestionButton';

// Mock LanguageContext
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key) => {
      const translations = {
        'ai.improveWithAi': 'Improve with AI',
        'ai.loading': 'Loading...',
        'ai.thinking': 'Thinking...',
      };
      return translations[key] || key;
    },
  }),
}));

describe('AiSuggestionButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render button', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toBeInTheDocument();
    });

    it('should render sparkle icon when not loading', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(document.querySelector('.ai-sparkle-icon')).toBeInTheDocument();
    });

    it('should render spinner when loading', () => {
      render(<AiSuggestionButton onClick={vi.fn()} loading={true} />);
      expect(document.querySelector('.ai-button-spinner')).toBeInTheDocument();
      expect(document.querySelector('.ai-sparkle-icon')).not.toBeInTheDocument();
    });

    it('should have loading class when loading', () => {
      render(<AiSuggestionButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--loading');
    });
  });

  describe('size variants', () => {
    it('should apply small size class', () => {
      render(<AiSuggestionButton onClick={vi.fn()} size="small" />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--small');
    });

    it('should apply medium size class by default', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--medium');
    });

    it('should apply large size class', () => {
      render(<AiSuggestionButton onClick={vi.fn()} size="large" />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--large');
    });
  });

  describe('variant styles', () => {
    it('should apply default variant class by default', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--default');
    });

    it('should apply ghost variant class', () => {
      render(<AiSuggestionButton onClick={vi.fn()} variant="ghost" />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--ghost');
    });

    it('should apply filled variant class', () => {
      render(<AiSuggestionButton onClick={vi.fn()} variant="filled" />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-button--filled');
    });
  });

  describe('disabled state', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<AiSuggestionButton onClick={vi.fn()} disabled={true} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should be disabled when loading', () => {
      render(<AiSuggestionButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should not be disabled by default', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).not.toBeDisabled();
    });
  });

  describe('onClick', () => {
    it('should call onClick when clicked', () => {
      const onClick = vi.fn();
      render(<AiSuggestionButton onClick={onClick} />);

      fireEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('should not call onClick when disabled', () => {
      const onClick = vi.fn();
      render(<AiSuggestionButton onClick={onClick} disabled={true} />);

      fireEvent.click(screen.getByRole('button'));

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('should have aria-label', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Improve with AI');
    });

    it('should have custom aria-label when label provided', () => {
      render(<AiSuggestionButton onClick={vi.fn()} label="Custom label" />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Custom label');
    });

    it('should have title', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toHaveAttribute('title', 'Improve with AI');
    });

    it('should have aria-busy when loading', () => {
      render(<AiSuggestionButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    });

    it('should have type button', () => {
      render(<AiSuggestionButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });
  });

  describe('className', () => {
    it('should apply custom className', () => {
      render(<AiSuggestionButton onClick={vi.fn()} className="custom-class" />);
      expect(screen.getByRole('button')).toHaveClass('custom-class');
    });
  });
});

describe('AiSuggestionInlineButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render button with label', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toBeInTheDocument();
      expect(screen.getByText('Improve with AI')).toBeInTheDocument();
    });

    it('should render sparkle icon when not loading', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} />);
      expect(document.querySelector('.ai-inline-sparkle')).toBeInTheDocument();
    });

    it('should render spinner when loading', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} loading={true} />);
      expect(document.querySelector('.ai-inline-spinner')).toBeInTheDocument();
      expect(document.querySelector('.ai-inline-sparkle')).not.toBeInTheDocument();
    });

    it('should show thinking text when loading', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByText('Thinking...')).toBeInTheDocument();
    });

    it('should have loading class when loading', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByRole('button')).toHaveClass('ai-suggestion-inline-button--loading');
    });
  });

  describe('disabled state', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} disabled={true} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should be disabled when loading', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByRole('button')).toBeDisabled();
    });
  });

  describe('onClick', () => {
    it('should call onClick when clicked', () => {
      const onClick = vi.fn();
      render(<AiSuggestionInlineButton onClick={onClick} />);

      fireEvent.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('custom label', () => {
    it('should display custom label', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} label="Make it SMART" />);
      expect(screen.getByText('Make it SMART')).toBeInTheDocument();
    });
  });

  describe('accessibility', () => {
    it('should have type button', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} />);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });

    it('should have aria-busy when loading', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} loading={true} />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('className', () => {
    it('should apply custom className', () => {
      render(<AiSuggestionInlineButton onClick={vi.fn()} className="custom-class" />);
      expect(screen.getByRole('button')).toHaveClass('custom-class');
    });
  });
});
