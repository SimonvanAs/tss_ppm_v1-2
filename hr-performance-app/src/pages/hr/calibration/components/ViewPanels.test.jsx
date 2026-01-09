import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GridViewPanel } from './GridViewPanel';
import { ListViewPanel } from './ListViewPanel';
import { ManagersViewPanel } from './ManagersViewPanel';
import { LanguageProvider } from '../../../../contexts/LanguageContext';

// Mock CalibrationEmployeeCard
vi.mock('../../../../components/calibration', () => ({
  CalibrationEmployeeCard: function MockCard({ item }) {
    return <div data-testid={`employee-card-${item.id}`}>{item.id}</div>;
  },
}));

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

describe('GridViewPanel', () => {
  const renderGridPanel = (props = {}) => {
    const defaultProps = {
      selectedCell: null,
      filteredItems: mockItems,
      isEditable: true,
      expandedItemId: null,
      onClearSelection: vi.fn(),
      onExpandToggle: vi.fn(),
      onAdjust: vi.fn(),
      onFlag: vi.fn(),
    };

    return render(
      <LanguageProvider>
        <GridViewPanel {...defaultProps} {...props} />
      </LanguageProvider>
    );
  };

  it('should render instructions when no cell selected', () => {
    renderGridPanel();
    expect(document.querySelector('.grid-instructions')).toBeInTheDocument();
  });

  it('should render employee cards when cell is selected', () => {
    renderGridPanel({ selectedCell: '2-2' });
    expect(screen.getByTestId('employee-card-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('employee-card-item-2')).toBeInTheDocument();
  });

  it('should show clear filter button when cell is selected', () => {
    renderGridPanel({ selectedCell: '2-2' });
    expect(screen.getByRole('button', { name: /clear filter/i })).toBeInTheDocument();
  });

  it('should call onClearSelection when clear filter clicked', () => {
    const onClearSelection = vi.fn();
    renderGridPanel({ selectedCell: '2-2', onClearSelection });
    fireEvent.click(screen.getByRole('button', { name: /clear filter/i }));
    expect(onClearSelection).toHaveBeenCalled();
  });

  it('should show empty state when no filtered items', () => {
    renderGridPanel({ selectedCell: '2-2', filteredItems: [] });
    expect(document.querySelector('.empty-state')).toBeInTheDocument();
  });
});

describe('ListViewPanel', () => {
  const renderListPanel = (props = {}) => {
    const defaultProps = {
      items: mockItems,
      filteredItems: mockItems,
      selectedCell: null,
      isEditable: true,
      expandedItemId: null,
      onClearSelection: vi.fn(),
      onExpandToggle: vi.fn(),
      onAdjust: vi.fn(),
      onFlag: vi.fn(),
    };

    return render(
      <LanguageProvider>
        <ListViewPanel {...defaultProps} {...props} />
      </LanguageProvider>
    );
  };

  it('should render list view panel', () => {
    renderListPanel();
    expect(document.querySelector('.list-view-panel')).toBeInTheDocument();
  });

  it('should render employee count', () => {
    renderListPanel();
    expect(screen.getByText(/2.*employees/i)).toBeInTheDocument();
  });

  it('should show adjusted count when items are adjusted', () => {
    renderListPanel();
    expect(screen.getByText(/1.*adjusted/i)).toBeInTheDocument();
  });

  it('should render all employee cards', () => {
    renderListPanel();
    expect(screen.getByTestId('employee-card-item-1')).toBeInTheDocument();
    expect(screen.getByTestId('employee-card-item-2')).toBeInTheDocument();
  });

  it('should show "Show All" button when cell is selected', () => {
    renderListPanel({ selectedCell: '2-2' });
    expect(screen.getByRole('button', { name: /show all/i })).toBeInTheDocument();
  });

  it('should call onClearSelection when Show All clicked', () => {
    const onClearSelection = vi.fn();
    renderListPanel({ selectedCell: '2-2', onClearSelection });
    fireEvent.click(screen.getByRole('button', { name: /show all/i }));
    expect(onClearSelection).toHaveBeenCalled();
  });

  it('should not show "Show All" button when no cell selected', () => {
    renderListPanel({ selectedCell: null });
    expect(screen.queryByRole('button', { name: /show all/i })).not.toBeInTheDocument();
  });
});

describe('ManagersViewPanel', () => {
  const mockComparison = {
    managers: [
      {
        managerId: 'm1',
        managerName: 'John Manager',
        teamSize: 5,
        avgWhatScore: 2.3,
        avgHowScore: 2.1,
        topTalentPercentage: 20,
        concernPercentage: 10,
      },
      {
        managerId: 'm2',
        managerName: 'Jane Manager',
        teamSize: 8,
        avgWhatScore: 2.8,
        avgHowScore: 2.5,
        topTalentPercentage: 45,
        concernPercentage: 5,
      },
    ],
    companyAverages: { whatScore: 2.2, howScore: 2.0 },
  };

  const renderManagersPanel = (props = {}) => {
    return render(
      <LanguageProvider>
        <ManagersViewPanel comparison={mockComparison} {...props} />
      </LanguageProvider>
    );
  };

  it('should render nothing when comparison is null', () => {
    const { container } = render(
      <LanguageProvider>
        <ManagersViewPanel comparison={null} />
      </LanguageProvider>
    );
    expect(container.firstChild).toBeNull();
  });

  it('should render managers view panel', () => {
    renderManagersPanel();
    expect(document.querySelector('.managers-view-panel')).toBeInTheDocument();
  });

  it('should render company averages', () => {
    renderManagersPanel();
    expect(screen.getByText(/WHAT: 2.20/)).toBeInTheDocument();
    expect(screen.getByText(/HOW: 2.00/)).toBeInTheDocument();
  });

  it('should render all managers', () => {
    renderManagersPanel();
    expect(screen.getByText('John Manager')).toBeInTheDocument();
    expect(screen.getByText('Jane Manager')).toBeInTheDocument();
  });

  it('should show team size for each manager', () => {
    renderManagersPanel();
    expect(screen.getByText(/5.*team/i)).toBeInTheDocument();
    expect(screen.getByText(/8.*team/i)).toBeInTheDocument();
  });

  it('should highlight deviation scores', () => {
    renderManagersPanel();
    // Manager 2 has avgWhatScore of 2.8, which deviates by >0.5 from company avg of 2.2
    const deviationElements = document.querySelectorAll('.deviation');
    expect(deviationElements.length).toBeGreaterThan(0);
  });

  it('should highlight high top talent percentage', () => {
    renderManagersPanel();
    // Manager 2 has topTalentPercentage of 45, which is >40
    const highElements = document.querySelectorAll('.high');
    expect(highElements.length).toBeGreaterThan(0);
  });
});
