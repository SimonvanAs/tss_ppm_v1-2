import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import React from 'react';
import { CalibrationSession } from './hr/calibration/CalibrationSession';
import { LanguageProvider } from '../contexts/LanguageContext';
import { AuthProvider } from '../contexts/AuthContext';
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom';

// Regression test for GitHub issue #81: Bug: layout in calibration not working
// The calibration session page layout was broken because CSS classes were missing

// Mock the calibration components used by the refactored CalibrationSession
// Using async factory to ensure React is available
vi.mock('../components/calibration', async () => {
  const React = await import('react');
  return {
    CalibrationGrid: function MockCalibrationGrid({ items, selectedCell, onCellClick }) {
      return React.createElement('div', { className: 'calibration-grid', 'data-testid': 'calibration-grid' }, 'Mock Grid');
    },
    CalibrationGridComparison: function MockCalibrationGridComparison() {
      return React.createElement('div', null, 'Mock Grid Comparison');
    },
    CalibrationEmployeeCard: function MockEmployeeCard({ item }) {
      return React.createElement('div', { className: 'employee-card' }, item?.id);
    },
    CalibrationDistributionBar: function MockDistributionBar() {
      return React.createElement('div', null, 'Mock Distribution Bar');
    },
    DistributionComparison: function MockDistributionComparison() {
      return React.createElement('div', null, 'Mock Distribution Comparison');
    },
    AnomalyAlertPanel: function MockAnomalyPanel() {
      return React.createElement('div', null, 'Mock Anomaly Panel');
    },
    AnomalyAlertItem: function MockAnomalyItem() {
      return React.createElement('div', null, 'Mock Anomaly Item');
    },
  };
});

// Mock the API
vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    calibrationApi: {
      getSession: vi.fn().mockResolvedValue({
        id: 'session-1',
        name: 'Q4 2024 Calibration',
        year: 2024,
        status: 'IN_PROGRESS',
        scope: 'BUSINESS_UNIT',
        itemCount: 10,
        businessUnit: { name: 'Engineering' },
        targetDistribution: { topTalent: 20, solid: 70, concern: 10 },
      }),
      getItems: vi.fn().mockResolvedValue({
        items: [
          {
            id: 'item-1',
            isAdjusted: false,
            original: { whatScore: 2.5, howScore: 2.3 },
            calibrated: null,
            reviewCycle: {
              employee: { displayName: 'Test Employee' }
            }
          }
        ]
      }),
      getDistribution: vi.fn().mockResolvedValue({
        original: { tiers: { topTalent: 20, solid: 60, concern: 20 } },
        calibrated: { tiers: { topTalent: 20, solid: 60, concern: 20 } }
      }),
      getAnomalies: vi.fn().mockResolvedValue({ anomalies: [] }),
      getComparison: vi.fn().mockResolvedValue(null),
    },
    apiClient: {
      setOnUnauthorized: vi.fn(),
      setAccessToken: vi.fn(),
      accessToken: null
    }
  };
});

// Mock useParams to return session ID
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useParams: () => ({ id: 'session-1' }),
  };
});

const renderWithProviders = () => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <CalibrationSession />
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('CalibrationSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Regression test for GitHub issue #81
  describe('Layout (Issue #81)', () => {
    it('should render calibration-content layout container', async () => {
      renderWithProviders();

      await waitFor(() => {
        const content = document.querySelector('.calibration-content');
        expect(content).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should render calibration-sidebar in left panel', async () => {
      renderWithProviders();

      await waitFor(() => {
        const sidebar = document.querySelector('.calibration-sidebar');
        expect(sidebar).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should render calibration-main in right panel', async () => {
      renderWithProviders();

      await waitFor(() => {
        const main = document.querySelector('.calibration-main');
        expect(main).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should render tab navigation', async () => {
      renderWithProviders();

      await waitFor(() => {
        const tabNav = document.querySelector('.tab-nav');
        expect(tabNav).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should render tab buttons', async () => {
      renderWithProviders();

      await waitFor(() => {
        const tabButtons = document.querySelectorAll('.tab-btn');
        expect(tabButtons.length).toBeGreaterThan(0);
      }, { timeout: 5000 });
    });

    it('should render tab content area', async () => {
      renderWithProviders();

      await waitFor(() => {
        const tabContent = document.querySelector('.tab-content');
        expect(tabContent).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should have correct two-column structure with sidebar and main', async () => {
      renderWithProviders();

      await waitFor(() => {
        const content = document.querySelector('.calibration-content');
        expect(content).toBeInTheDocument();

        // Verify both columns are children of the layout container
        const sidebar = content.querySelector('.calibration-sidebar');
        const main = content.querySelector('.calibration-main');
        expect(sidebar).toBeInTheDocument();
        expect(main).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });

  describe('Page Header', () => {
    it('should render page header with back link', async () => {
      renderWithProviders();

      await waitFor(() => {
        const headerLeft = document.querySelector('.header-left');
        expect(headerLeft).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should render header actions', async () => {
      renderWithProviders();

      await waitFor(() => {
        const headerActions = document.querySelector('.header-actions');
        expect(headerActions).toBeInTheDocument();
      }, { timeout: 5000 });
    });

    it('should render status badge', async () => {
      renderWithProviders();

      await waitFor(() => {
        const statusBadge = document.querySelector('.status-badge');
        expect(statusBadge).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });

  describe('Grid Panel', () => {
    it('should render calibration grid component', async () => {
      renderWithProviders();

      await waitFor(() => {
        const grid = document.querySelector('.calibration-grid');
        expect(grid).toBeInTheDocument();
      }, { timeout: 5000 });
    });
  });
});
