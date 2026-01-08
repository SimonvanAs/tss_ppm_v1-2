import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AiAssistantPanel } from './AiAssistantPanel';
import { AiSuggestionButton } from './AiSuggestionButton';

// Mock LanguageContext
vi.mock('../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key) => {
      const translations = {
        'ai.title': 'AI Suggestion',
        'ai.generating': 'Generating suggestion...',
        'ai.apply': 'Apply',
        'ai.edit': 'Edit',
        'ai.dismiss': 'Dismiss',
        'ai.retry': 'Retry',
        'ai.improveWithAi': 'Improve with AI',
        'ai.suggestionReady': 'AI suggestion is ready',
        'ai.error': 'Failed to generate suggestion',
      };
      return translations[key] || key;
    },
  }),
}));

describe('AiAssistantPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('should not render when no suggestion, loading, or error', () => {
      const { container } = render(<AiAssistantPanel />);
      expect(container.querySelector('.ai-assistant-panel')).not.toBeInTheDocument();
    });

    it('should render panel with suggestion', () => {
      render(<AiAssistantPanel suggestion="Test suggestion" />);
      expect(screen.getByText('Test suggestion')).toBeInTheDocument();
      expect(screen.getByText('AI Suggestion')).toBeInTheDocument();
    });

    it('should render with custom title', () => {
      render(<AiAssistantPanel suggestion="Test" title="Custom Title" />);
      expect(screen.getByText('Custom Title')).toBeInTheDocument();
    });
  });

  describe('loading state', () => {
    it('should render loading indicator when loading', () => {
      render(<AiAssistantPanel loading={true} />);
      expect(screen.getByText('Generating suggestion...')).toBeInTheDocument();
    });

    it('should have loading class', () => {
      const { container } = render(<AiAssistantPanel loading={true} />);
      expect(container.querySelector('.ai-assistant-panel-loading')).toBeInTheDocument();
    });

    it('should have aria-busy attribute when loading', () => {
      render(<AiAssistantPanel loading={true} />);
      expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    });

    it('should show spinner when loading', () => {
      const { container } = render(<AiAssistantPanel loading={true} />);
      expect(container.querySelector('.ai-loading-spinner')).toBeInTheDocument();
    });
  });

  describe('error state', () => {
    it('should render error message', () => {
      render(<AiAssistantPanel error="Something went wrong" />);
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('should have error class', () => {
      const { container } = render(<AiAssistantPanel error="Error" />);
      expect(container.querySelector('.ai-assistant-panel-error')).toBeInTheDocument();
    });

    it('should have role alert for error state', () => {
      render(<AiAssistantPanel error="Error" />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should show retry button when onRetry provided', () => {
      const onRetry = vi.fn();
      render(<AiAssistantPanel error="Error" onRetry={onRetry} />);
      expect(screen.getByText('Retry')).toBeInTheDocument();
    });

    it('should call onRetry when retry button clicked', () => {
      const onRetry = vi.fn();
      render(<AiAssistantPanel error="Error" onRetry={onRetry} />);
      fireEvent.click(screen.getByText('Retry'));
      expect(onRetry).toHaveBeenCalled();
    });
  });

  describe('suggestion state', () => {
    it('should render suggestion text', () => {
      render(<AiAssistantPanel suggestion="Improve this goal" />);
      expect(screen.getByText('Improve this goal')).toBeInTheDocument();
    });

    it('should have region role', () => {
      render(<AiAssistantPanel suggestion="Test" />);
      expect(screen.getByRole('region')).toBeInTheDocument();
    });
  });

  describe('action buttons', () => {
    it('should render apply button when onApply provided', () => {
      const onApply = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={onApply} />);
      expect(screen.getByText('Apply')).toBeInTheDocument();
    });

    it('should call onApply when apply button clicked', () => {
      const onApply = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onApply={onApply} />);
      fireEvent.click(screen.getByText('Apply'));
      expect(onApply).toHaveBeenCalled();
    });

    it('should render edit button when onEdit provided', () => {
      const onEdit = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onEdit={onEdit} />);
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });

    it('should call onEdit when edit button clicked', () => {
      const onEdit = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onEdit={onEdit} />);
      fireEvent.click(screen.getByText('Edit'));
      expect(onEdit).toHaveBeenCalled();
    });

    it('should render dismiss button when onDismiss provided', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onDismiss={onDismiss} />);
      expect(screen.getByText('Dismiss')).toBeInTheDocument();
    });

    it('should call onDismiss when dismiss button clicked', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onDismiss={onDismiss} />);
      fireEvent.click(screen.getByText('Dismiss'));
      expect(onDismiss).toHaveBeenCalled();
    });
  });

  describe('keyboard accessibility', () => {
    it('should call onDismiss when Escape key pressed', () => {
      const onDismiss = vi.fn();
      render(<AiAssistantPanel suggestion="Test" onDismiss={onDismiss} />);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onDismiss).toHaveBeenCalled();
    });

    it('should not throw when Escape pressed without onDismiss', () => {
      render(<AiAssistantPanel suggestion="Test" />);
      expect(() => {
        fireEvent.keyDown(document, { key: 'Escape' });
      }).not.toThrow();
    });

    it('should have tabIndex for focus', () => {
      const { container } = render(<AiAssistantPanel suggestion="Test" />);
      expect(container.querySelector('.ai-assistant-panel')).toHaveAttribute('tabIndex', '-1');
    });
  });

  describe('accessibility', () => {
    it('should have aria-label on region', () => {
      render(<AiAssistantPanel suggestion="Test" />);
      expect(screen.getByRole('region')).toHaveAttribute('aria-label', 'AI Suggestion');
    });

    it('should have screen reader announcement for suggestion ready', () => {
      const { container } = render(<AiAssistantPanel suggestion="Test" />);
      const srOnly = container.querySelector('.sr-only');
      expect(srOnly).toBeInTheDocument();
      expect(srOnly).toHaveTextContent('AI suggestion is ready');
    });
  });
});

describe('AiSuggestionButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render button with label', () => {
      render(<AiSuggestionButton onClick={() => {}} />);
      expect(screen.getByText('Improve with AI')).toBeInTheDocument();
    });

    it('should render with custom label', () => {
      render(<AiSuggestionButton onClick={() => {}} label="Custom Label" />);
      expect(screen.getByText('Custom Label')).toBeInTheDocument();
    });

    it('should render sparkle icon', () => {
      const { container } = render(<AiSuggestionButton onClick={() => {}} />);
      expect(container.querySelector('.ai-sparkle-icon')).toBeInTheDocument();
    });
  });

  describe('compact mode', () => {
    it('should have compact class when compact prop is true', () => {
      const { container } = render(<AiSuggestionButton onClick={() => {}} compact />);
      expect(container.querySelector('.ai-suggestion-button.compact')).toBeInTheDocument();
    });

    it('should not show label in compact mode', () => {
      render(<AiSuggestionButton onClick={() => {}} compact />);
      expect(screen.queryByText('Improve with AI')).not.toBeInTheDocument();
    });
  });

  describe('loading state', () => {
    it('should show spinner when loading', () => {
      const { container } = render(<AiSuggestionButton onClick={() => {}} loading />);
      expect(container.querySelector('.ai-button-spinner')).toBeInTheDocument();
    });

    it('should have loading class when loading', () => {
      const { container } = render(<AiSuggestionButton onClick={() => {}} loading />);
      expect(container.querySelector('.ai-suggestion-button.loading')).toBeInTheDocument();
    });

    it('should be disabled when loading', () => {
      render(<AiSuggestionButton onClick={() => {}} loading />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should have aria-busy when loading', () => {
      render(<AiSuggestionButton onClick={() => {}} loading />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    });
  });

  describe('disabled state', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<AiSuggestionButton onClick={() => {}} disabled />);
      expect(screen.getByRole('button')).toBeDisabled();
    });
  });

  describe('click handling', () => {
    it('should call onClick when clicked', () => {
      const onClick = vi.fn();
      render(<AiSuggestionButton onClick={onClick} />);
      fireEvent.click(screen.getByRole('button'));
      expect(onClick).toHaveBeenCalled();
    });

    it('should not call onClick when disabled', () => {
      const onClick = vi.fn();
      render(<AiSuggestionButton onClick={onClick} disabled />);
      fireEvent.click(screen.getByRole('button'));
      expect(onClick).not.toHaveBeenCalled();
    });

    it('should not call onClick when loading', () => {
      const onClick = vi.fn();
      render(<AiSuggestionButton onClick={onClick} loading />);
      fireEvent.click(screen.getByRole('button'));
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('should have aria-label', () => {
      render(<AiSuggestionButton onClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Improve with AI');
    });

    it('should have title for tooltip', () => {
      render(<AiSuggestionButton onClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveAttribute('title', 'Improve with AI');
    });

    it('should have type button', () => {
      render(<AiSuggestionButton onClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    });
  });
});
