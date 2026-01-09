import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionDraftState } from './SessionDraftState';
import { LanguageProvider } from '../../../../contexts/LanguageContext';

const renderWithProviders = (props = {}) => {
  const defaultProps = {
    isStarting: false,
    onStartSession: vi.fn(),
  };

  return render(
    <LanguageProvider>
      <SessionDraftState {...defaultProps} {...props} />
    </LanguageProvider>
  );
};

describe('SessionDraftState', () => {
  describe('Rendering', () => {
    it('should render ready to start heading', () => {
      renderWithProviders();
      expect(screen.getByRole('heading', { name: /ready to start/i })).toBeInTheDocument();
    });

    it('should render description text', () => {
      renderWithProviders();
      expect(screen.getByText(/snapshot all end-year review scores/i)).toBeInTheDocument();
    });

    it('should render start button', () => {
      renderWithProviders();
      expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument();
    });

    it('should render icon', () => {
      renderWithProviders();
      const svg = document.querySelector('svg[viewBox="0 0 24 24"]');
      expect(svg).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should call onStartSession when start button clicked', () => {
      const onStartSession = vi.fn();
      renderWithProviders({ onStartSession });
      fireEvent.click(screen.getByRole('button', { name: /start/i }));
      expect(onStartSession).toHaveBeenCalled();
    });

    it('should disable button when isStarting is true', () => {
      renderWithProviders({ isStarting: true });
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('should show loading spinner when isStarting', () => {
      renderWithProviders({ isStarting: true });
      expect(document.querySelector('.loading-spinner-small')).toBeInTheDocument();
    });

    it('should not show start button text when isStarting', () => {
      renderWithProviders({ isStarting: true });
      const button = screen.getByRole('button');
      // Button should only contain spinner, not the "Start" text
      expect(button).not.toHaveTextContent(/^Start$/);
    });
  });
});
