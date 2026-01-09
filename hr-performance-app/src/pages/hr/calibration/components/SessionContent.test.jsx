import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SessionContent } from './SessionContent';
import { LanguageProvider } from '../../../../contexts/LanguageContext';

// Mock the calibration components
vi.mock('../../../../components/calibration', () => ({
  CalibrationGrid: function MockGrid({ selectedCell, onCellClick }) {
    return (
      <div data-testid="calibration-grid" onClick={() => onCellClick && onCellClick('2-2')}>
        Mock Grid {selectedCell}
      </div>
    );
  },
  AnomalyAlertPanel: function MockAnomalyPanel({ anomalies }) {
    return <div data-testid="anomaly-panel">Anomalies: {anomalies.length}</div>;
  },
  DistributionComparison: function MockDistribution() {
    return <div data-testid="distribution-comparison">Distribution</div>;
  },
  CalibrationEmployeeCard: function MockCard({ item }) {
    return <div data-testid="employee-card">{item.id}</div>;
  },
}));

const mockSession = {
  id: 'session-1',
  status: 'IN_PROGRESS',
  targetDistribution: { topTalent: 20, solid: 60, concern: 20 },
};

const mockItems = [
  {
    id: 'item-1',
    isAdjusted: false,
    original: { whatScore: 2.5, howScore: 2.3 },
    calibrated: null,
  },
  {
    id: 'item-2',
    isAdjusted: true,
    original: { whatScore: 1.5, howScore: 1.3 },
    calibrated: { whatScore: 2.0, howScore: 2.0 },
  },
];

const mockDistribution = {
  original: { tiers: { topTalent: 20, solid: 60, concern: 20 } },
  calibrated: { tiers: { topTalent: 25, solid: 60, concern: 15 } },
};

const mockComparison = {
  managers: [
    { managerId: 'm1', managerName: 'Manager 1', teamSize: 5, avgWhatScore: 2.3, avgHowScore: 2.1 },
  ],
  companyAverages: { whatScore: 2.2, howScore: 2.0 },
};

const renderWithProviders = (props = {}) => {
  const defaultProps = {
    session: mockSession,
    items: mockItems,
    distribution: mockDistribution,
    anomalies: [],
    comparison: mockComparison,
    selectedCell: null,
    setSelectedCell: vi.fn(),
    expandedItemId: null,
    activeTab: 'grid',
    setActiveTab: vi.fn(),
    isEditable: true,
    onAnomalyClick: vi.fn(),
    onExpandToggle: vi.fn(),
    onAdjust: vi.fn(),
    onFlag: vi.fn(),
  };

  return render(
    <LanguageProvider>
      <SessionContent {...defaultProps} {...props} />
    </LanguageProvider>
  );
};

describe('SessionContent', () => {
  describe('Layout Structure', () => {
    it('should render calibration-content container', () => {
      renderWithProviders();
      expect(document.querySelector('.calibration-content')).toBeInTheDocument();
    });

    it('should render calibration-sidebar', () => {
      renderWithProviders();
      expect(document.querySelector('.calibration-sidebar')).toBeInTheDocument();
    });

    it('should render calibration-main', () => {
      renderWithProviders();
      expect(document.querySelector('.calibration-main')).toBeInTheDocument();
    });
  });

  describe('Anomaly Panel', () => {
    it('should not render anomaly panel when no anomalies', () => {
      renderWithProviders({ anomalies: [] });
      expect(screen.queryByTestId('anomaly-panel')).not.toBeInTheDocument();
    });

    it('should render anomaly panel when anomalies exist', () => {
      renderWithProviders({ anomalies: [{ id: 'a1', type: 'HIGH_SCORE' }] });
      expect(screen.getByTestId('anomaly-panel')).toBeInTheDocument();
    });
  });

  describe('Grid Component', () => {
    it('should render calibration grid', () => {
      renderWithProviders();
      expect(screen.getByTestId('calibration-grid')).toBeInTheDocument();
    });
  });

  describe('Distribution', () => {
    it('should render distribution comparison when distribution exists', () => {
      renderWithProviders();
      expect(screen.getByTestId('distribution-comparison')).toBeInTheDocument();
    });

    it('should not render distribution comparison when distribution is null', () => {
      renderWithProviders({ distribution: null });
      expect(screen.queryByTestId('distribution-comparison')).not.toBeInTheDocument();
    });
  });

  describe('Tab Navigation', () => {
    it('should render tab navigation', () => {
      renderWithProviders();
      expect(document.querySelector('.tab-nav')).toBeInTheDocument();
    });

    it('should render grid tab button', () => {
      renderWithProviders();
      const gridTab = screen.getByRole('button', { name: /grid/i });
      expect(gridTab).toBeInTheDocument();
    });

    it('should render employees tab button', () => {
      renderWithProviders();
      const listTab = screen.getByRole('button', { name: /employees/i });
      expect(listTab).toBeInTheDocument();
    });

    it('should render managers tab button when comparison exists', () => {
      renderWithProviders();
      const managersTab = screen.getByRole('button', { name: /comparison/i });
      expect(managersTab).toBeInTheDocument();
    });

    it('should not render managers tab button when comparison is null', () => {
      renderWithProviders({ comparison: null });
      expect(screen.queryByRole('button', { name: /comparison/i })).not.toBeInTheDocument();
    });

    it('should call setActiveTab when tab clicked', () => {
      const setActiveTab = vi.fn();
      renderWithProviders({ setActiveTab });
      fireEvent.click(screen.getByRole('button', { name: /employees/i }));
      expect(setActiveTab).toHaveBeenCalledWith('list');
    });

    it('should mark active tab with active class', () => {
      renderWithProviders({ activeTab: 'list' });
      const listTab = screen.getByRole('button', { name: /employees/i });
      expect(listTab).toHaveClass('active');
    });
  });

  describe('Tab Content', () => {
    it('should show grid view panel when activeTab is grid', () => {
      renderWithProviders({ activeTab: 'grid' });
      expect(document.querySelector('.grid-view-panel')).toBeInTheDocument();
    });

    it('should show list view panel when activeTab is list', () => {
      renderWithProviders({ activeTab: 'list' });
      expect(document.querySelector('.list-view-panel')).toBeInTheDocument();
    });

    it('should show managers view panel when activeTab is managers', () => {
      renderWithProviders({ activeTab: 'managers' });
      expect(document.querySelector('.managers-view-panel')).toBeInTheDocument();
    });
  });
});
