import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AiAssistantPanel } from './AiAssistantPanel';

// Mock LanguageContext
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key) => {
      const translations = {
        'ai.assistantTitle': 'AI Suggestion',
        'ai.dismiss': 'Dismiss',
        'ai.thinking': 'AI is thinking...',
        'ai.retry': 'Retry',
        'ai.apply': 'Apply',
        'ai.edit': 'Edit',
        'ai.errorOccurred': 'An error occurred',
        'ai.suggestionReady': 'AI suggestion is ready',
      };
      return translations[key] || key;
    },
  }),
}));

describe('AiAssistantPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should not render when no content to show', () => {
      const { container } = render(<AiAssistantPanel />);
      expect(container.querySelector('.ai-assistant-panel')).not.toBeInTheDocument();
    });

    it('should render with suggestion', () => {
      render(<AiAssistantPanel suggestion="Test suggestion" />);
      expect(screen.getByText('Test suggestion')).toBeInTheDocument();
    });

    it('should render loading state', () => {
      render(<AiAssistantPanel loading={true} />);
      // Text appears in both visible UI and sr-only announcement
      const thinkingTexts = screen.getAllByText('AI is thinking...');
      expect(thinkingTexts.length).toBeGreaterThanOrEqual(1);
      expect(document.querySelector('.ai-loading-spinner')).toBeInTheDocument();
    });

    it('should render error state', () => {
      render(<AiAssistantPanel error="Something went wrong" />);
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
      expect(document.querySelector('.ai-assistant-error')).toBeInTheDocument();
    });

    it('should render custom title', () => {
      render(<AiAssistantPanel suggestion="Test" title="Custom Title" />);
      expect(screen.getByText('Custom Title')).toBeInTheDocument();
    });

    it('should render default title when not provided', () => {
      render(<AiAssistantPanel suggestion="Test" />);
      expect(screen.getByText('AI Suggestion')).toBeInTheDocument();
    });
  });

  describe('action buttons', () => {
    it('should render apply button when onApply provided', () => {
      const onApply = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={onApply} />);
      expect(screen.getByText('Apply')).toBeInTheDocument();
    });

    it('should render edit button when onEdit provided', () => {
      const onEdit = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onEdit={onEdit} />);
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });

    it('should render dismiss button when onDismiss provided', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onDismiss={onDismiss} />);
      expect(screen.getByText('Dismiss')).toBeInTheDocument();
    });

    it('should call onApply when apply button clicked', () => {
      const onApply = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={onApply} />);

      fireEvent.click(screen.getByText('Apply'));

      expect(onApply).toHaveBeenCalledTimes(1);
    });

    it('should call onEdit when edit button clicked', () => {
      const onEdit = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onEdit={onEdit} />);

      fireEvent.click(screen.getByText('Edit'));

      expect(onEdit).toHaveBeenCalledTimes(1);
    });

    it('should call onDismiss when dismiss button clicked', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onDismiss={onDismiss} />);

      fireEvent.click(screen.getByText('Dismiss'));

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('should render retry button in error state when onRetry provided', () => {
      const onRetry = vi.fn();
      render(<AiAssistantPanel error="Error" onRetry={onRetry} />);

      expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    it('should call onRetry when retry button clicked', () => {
      const onRetry = vi.fn();
      render(<AiAssistantPanel error="Error" onRetry={onRetry} />);

      fireEvent.click(screen.getByText('Retry'));

      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });

  describe('close button', () => {
    it('should render close button when onDismiss provided', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onDismiss={onDismiss} />);

      expect(screen.getByTitle('Dismiss')).toBeInTheDocument();
    });

    it('should call onDismiss when close button clicked', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onDismiss={onDismiss} />);

      fireEvent.click(screen.getByTitle('Dismiss'));

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });
  });

  describe('keyboard accessibility', () => {
    it('should call onDismiss on Escape key', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} onDismiss={onDismiss} />);

      const panel = document.querySelector('.ai-assistant-panel');
      fireEvent.keyDown(panel, { key: 'Escape' });

      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('should not throw on Escape when onDismiss not provided', () => {
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} />);

      const panel = document.querySelector('.ai-assistant-panel');

      expect(() => {
        fireEvent.keyDown(panel, { key: 'Escape' });
      }).not.toThrow();
    });
  });

  describe('aria attributes', () => {
    it('should have region role', () => {
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} />);
      expect(screen.getByRole('region')).toBeInTheDocument();
    });

    it('should have aria-label', () => {
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} />);
      expect(screen.getByRole('region')).toHaveAttribute('aria-label', 'AI Suggestion');
    });

    it('should have aria-busy when loading', () => {
      render(<AiAssistantPanel loading={true} />);
      expect(screen.getByRole('region')).toHaveAttribute('aria-busy', 'true');
    });

    it('should have aria-live polite', () => {
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} />);
      expect(screen.getByRole('region')).toHaveAttribute('aria-live', 'polite');
    });

    it('should have alert role for error', () => {
      render(<AiAssistantPanel error="Error message" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  describe('state priorities', () => {
    it('should show loading over suggestion', () => {
      render(<AiAssistantPanel suggestion="Test" loading={true} onApply={vi.fn()} />);

      // Text appears in both visible UI and sr-only announcement
      const thinkingTexts = screen.getAllByText('AI is thinking...');
      expect(thinkingTexts.length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText('Test')).not.toBeInTheDocument();
    });

    it('should show error over suggestion when not loading', () => {
      render(<AiAssistantPanel suggestion="Test" error="Error" onApply={vi.fn()} />);

      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.queryByText('Test')).not.toBeInTheDocument();
    });

    it('should show suggestion when no loading or error', () => {
      render(<AiAssistantPanel suggestion="Test" onApply={vi.fn()} />);

      expect(screen.getByText('Test')).toBeInTheDocument();
    });
  });

  describe('className', () => {
    it('should apply custom className', () => {
      render(<AiAssistantPanel suggestion="Test" className="custom-class" onApply={vi.fn()} />);

      expect(document.querySelector('.ai-assistant-panel')).toHaveClass('custom-class');
    });
  });
});
