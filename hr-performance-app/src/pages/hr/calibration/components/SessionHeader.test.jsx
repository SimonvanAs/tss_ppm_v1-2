import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { SessionHeader } from './SessionHeader';
import { LanguageProvider } from '../../../../contexts/LanguageContext';

const mockSession = {
  id: 'session-1',
  name: 'Q4 2024 Calibration',
  year: 2024,
  status: 'IN_PROGRESS',
  scope: 'BUSINESS_UNIT',
  itemCount: 10,
  businessUnit: { name: 'Engineering' },
};

const renderWithProviders = (props = {}) => {
  const defaultProps = {
    session: mockSession,
    canStart: false,
    canComplete: false,
    isStarting: false,
    isCompleting: false,
    onStartSession: vi.fn(),
    onCompleteSession: vi.fn(),
    onOpenEditModal: vi.fn(),
  };

  return render(
    <BrowserRouter>
      <LanguageProvider>
        <SessionHeader {...defaultProps} {...props} />
      </LanguageProvider>
    </BrowserRouter>
  );
};

describe('SessionHeader', () => {
  describe('Basic Rendering', () => {
    it('should render session name', () => {
      renderWithProviders();
      expect(screen.getByText('Q4 2024 Calibration')).toBeInTheDocument();
    });

    it('should render year and business unit', () => {
      renderWithProviders();
      expect(screen.getByText(/2024.*Engineering/)).toBeInTheDocument();
    });

    it('should render back link to calibration list', () => {
      renderWithProviders();
      const backLink = document.querySelector('a[href="/calibration"]');
      expect(backLink).toBeInTheDocument();
    });

    it('should render status badge', () => {
      renderWithProviders();
      const statusBadge = document.querySelector('.status-badge');
      expect(statusBadge).toBeInTheDocument();
    });
  });

  describe('Edit Button', () => {
    it('should show edit button for DRAFT status', () => {
      renderWithProviders({ session: { ...mockSession, status: 'DRAFT' } });
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    });

    it('should show edit button for IN_PROGRESS status', () => {
      renderWithProviders({ session: { ...mockSession, status: 'IN_PROGRESS' } });
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    });

    it('should not show edit button for COMPLETED status', () => {
      renderWithProviders({ session: { ...mockSession, status: 'COMPLETED' } });
      expect(screen.queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    });

    it('should call onOpenEditModal when edit button clicked', () => {
      const onOpenEditModal = vi.fn();
      renderWithProviders({ onOpenEditModal });
      fireEvent.click(screen.getByRole('button', { name: /edit/i }));
      expect(onOpenEditModal).toHaveBeenCalled();
    });
  });

  describe('Start Button', () => {
    it('should show start button when canStart is true', () => {
      renderWithProviders({ canStart: true });
      expect(screen.getByRole('button', { name: /start/i })).toBeInTheDocument();
    });

    it('should not show start button when canStart is false', () => {
      renderWithProviders({ canStart: false });
      expect(screen.queryByRole('button', { name: /start/i })).not.toBeInTheDocument();
    });

    it('should call onStartSession when start button clicked', () => {
      const onStartSession = vi.fn();
      renderWithProviders({ canStart: true, onStartSession });
      fireEvent.click(screen.getByRole('button', { name: /start/i }));
      expect(onStartSession).toHaveBeenCalled();
    });

    it('should disable start button when isStarting', () => {
      renderWithProviders({ canStart: true, isStarting: true });
      // Find the button with loading spinner (the start button)
      const buttons = screen.getAllByRole('button');
      const startBtn = buttons.find(btn => btn.querySelector('.loading-spinner-small'));
      expect(startBtn).toBeDisabled();
    });
  });

  describe('Complete Button', () => {
    it('should show complete button when canComplete is true', () => {
      renderWithProviders({ canComplete: true });
      expect(screen.getByRole('button', { name: /complete/i })).toBeInTheDocument();
    });

    it('should not show complete button when canComplete is false', () => {
      renderWithProviders({ canComplete: false });
      expect(screen.queryByRole('button', { name: /complete/i })).not.toBeInTheDocument();
    });

    it('should call onCompleteSession when complete button clicked', () => {
      const onCompleteSession = vi.fn();
      renderWithProviders({ canComplete: true, onCompleteSession });
      fireEvent.click(screen.getByRole('button', { name: /complete/i }));
      expect(onCompleteSession).toHaveBeenCalled();
    });

    it('should disable complete button when isCompleting', () => {
      renderWithProviders({ canComplete: true, isCompleting: true, session: { ...mockSession, status: 'IN_PROGRESS' } });
      const buttons = screen.getAllByRole('button');
      const completeBtn = buttons.find(btn => btn.querySelector('.loading-spinner-small'));
      expect(completeBtn).toBeDisabled();
    });
  });

  describe('Export Report Link', () => {
    it('should show export report link for COMPLETED status', () => {
      renderWithProviders({ session: { ...mockSession, status: 'COMPLETED' } });
      const reportLink = document.querySelector('a[href="/calibration/session-1/report"]');
      expect(reportLink).toBeInTheDocument();
    });

    it('should not show export report link for non-completed status', () => {
      renderWithProviders();
      const reportLink = document.querySelector('a[href*="/report"]');
      expect(reportLink).not.toBeInTheDocument();
    });
  });
});
