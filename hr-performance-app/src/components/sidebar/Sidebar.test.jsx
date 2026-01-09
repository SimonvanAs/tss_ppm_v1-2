import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createContext } from 'react';
import { Sidebar } from './Sidebar';
import { UserRole } from '../../config/auth';
import AuthContext from '../../contexts/AuthContext';
import { LanguageProvider } from '../../contexts/LanguageContext';

// Mock OpCoContext - we need to mock the actual module
vi.mock('../../contexts/OpCoContext', () => {
  const OpCoContext = createContext(null);
  return {
    OpCoContext,
    useOpCo: () => ({
      opcos: [],
      selectedOpCoId: 'test-opco',
      selectedOpCo: { id: 'test-opco', name: 'Test OpCo' },
      hasMultiOpCoAccess: false,
      isLoading: false,
      error: null,
      selectOpCo: vi.fn(),
      isAllOpCosSelected: false,
      selectAllOpCos: vi.fn(),
    }),
    OpCoProvider: ({ children }) => children,
  };
});

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorageMock.getItem.mockReturnValue(null);
  Object.defineProperty(window, 'localStorage', { value: localStorageMock });
  Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
});

// Create mock auth context values for different roles
const createMockAuthValue = (role, extraProps = {}) => ({
  user: {
    id: 'test-user',
    email: `${role.toLowerCase()}@example.com`,
    displayName: `Test ${role}`,
    firstName: 'Test',
    lastName: role,
    role: role,
    opcoId: 'test-opco',
    ...extraProps,
  },
  isLoading: false,
  isAuthenticated: true,
  error: null,
  login: vi.fn(),
  logout: vi.fn(),
  getAccessToken: vi.fn().mockResolvedValue('mock-token'),
  hasRole: (r) => r === role,
  hasMinRole: vi.fn().mockReturnValue(true),
  hasRoles: (roles) => roles.includes(role),
});

const renderSidebar = (authValue, props = {}) => {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={authValue}>
        <LanguageProvider>
          <Sidebar isOpen={false} onClose={vi.fn()} {...props} />
        </LanguageProvider>
      </AuthContext.Provider>
    </MemoryRouter>
  );
};

describe('Sidebar', () => {
  describe('authentication', () => {
    it('should not render when user is not authenticated', () => {
      const authValue = {
        ...createMockAuthValue(UserRole.EMPLOYEE),
        isAuthenticated: false,
      };

      const { container } = renderSidebar(authValue);
      expect(container.firstChild).toBeNull();
    });

    it('should not render when user is null', () => {
      const authValue = {
        ...createMockAuthValue(UserRole.EMPLOYEE),
        user: null,
      };

      const { container } = renderSidebar(authValue);
      expect(container.firstChild).toBeNull();
    });

    it('should render when user is authenticated', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue);

      // aside element has implicit role="complementary"
      expect(screen.getByRole('complementary', { name: /main navigation/i })).toBeInTheDocument();
    });
  });

  describe('role-based section visibility', () => {
    describe('EMPLOYEE role', () => {
      it('should show MAIN section', () => {
        const authValue = createMockAuthValue(UserRole.EMPLOYEE);
        renderSidebar(authValue);

        expect(screen.getByText('My Reviews')).toBeInTheDocument();
        expect(screen.getByText('History')).toBeInTheDocument();
      });

      it('should NOT show MANAGER section', () => {
        const authValue = createMockAuthValue(UserRole.EMPLOYEE);
        renderSidebar(authValue);

        expect(screen.queryByText('Team')).not.toBeInTheDocument();
        expect(screen.queryByText('Approvals')).not.toBeInTheDocument();
      });

      it('should NOT show HR section', () => {
        const authValue = createMockAuthValue(UserRole.EMPLOYEE);
        renderSidebar(authValue);

        expect(screen.queryByText('All Reviews')).not.toBeInTheDocument();
        expect(screen.queryByText('Analytics')).not.toBeInTheDocument();
        expect(screen.queryByText('Calibration')).not.toBeInTheDocument();
      });

      it('should NOT show ADMIN section', () => {
        const authValue = createMockAuthValue(UserRole.EMPLOYEE);
        renderSidebar(authValue);

        expect(screen.queryByText('Users')).not.toBeInTheDocument();
        expect(screen.queryByText('Settings')).not.toBeInTheDocument();
      });
    });

    describe('MANAGER role', () => {
      it('should show MAIN section', () => {
        const authValue = createMockAuthValue(UserRole.MANAGER);
        renderSidebar(authValue);

        expect(screen.getByText('My Reviews')).toBeInTheDocument();
        expect(screen.getByText('History')).toBeInTheDocument();
      });

      it('should show MANAGER section', () => {
        const authValue = createMockAuthValue(UserRole.MANAGER);
        renderSidebar(authValue);

        expect(screen.getByText('Team')).toBeInTheDocument();
        expect(screen.getByText('Approvals')).toBeInTheDocument();
      });

      it('should NOT show HR section', () => {
        const authValue = createMockAuthValue(UserRole.MANAGER);
        renderSidebar(authValue);

        expect(screen.queryByText('All Reviews')).not.toBeInTheDocument();
        expect(screen.queryByText('Analytics')).not.toBeInTheDocument();
        expect(screen.queryByText('Calibration')).not.toBeInTheDocument();
      });

      it('should NOT show ADMIN section', () => {
        const authValue = createMockAuthValue(UserRole.MANAGER);
        renderSidebar(authValue);

        expect(screen.queryByText('Users')).not.toBeInTheDocument();
        expect(screen.queryByText('Settings')).not.toBeInTheDocument();
      });
    });

    describe('HR role', () => {
      it('should show MAIN section', () => {
        const authValue = createMockAuthValue(UserRole.HR);
        renderSidebar(authValue);

        expect(screen.getByText('My Reviews')).toBeInTheDocument();
        expect(screen.getByText('History')).toBeInTheDocument();
      });

      it('should show MANAGER section', () => {
        const authValue = createMockAuthValue(UserRole.HR);
        renderSidebar(authValue);

        expect(screen.getByText('Team')).toBeInTheDocument();
        expect(screen.getByText('Approvals')).toBeInTheDocument();
      });

      it('should show HR section', () => {
        const authValue = createMockAuthValue(UserRole.HR);
        renderSidebar(authValue);

        expect(screen.getByText('All Reviews')).toBeInTheDocument();
        expect(screen.getByText('Analytics')).toBeInTheDocument();
        expect(screen.getByText('Calibration')).toBeInTheDocument();
      });

      it('should NOT show ADMIN section', () => {
        const authValue = createMockAuthValue(UserRole.HR);
        renderSidebar(authValue);

        expect(screen.queryByText('Users')).not.toBeInTheDocument();
        expect(screen.queryByText('Settings')).not.toBeInTheDocument();
      });
    });

    describe('ADMIN role', () => {
      it('should show MAIN section', () => {
        const authValue = createMockAuthValue(UserRole.ADMIN);
        renderSidebar(authValue);

        expect(screen.getByText('My Reviews')).toBeInTheDocument();
        expect(screen.getByText('History')).toBeInTheDocument();
      });

      it('should show MANAGER section', () => {
        const authValue = createMockAuthValue(UserRole.ADMIN);
        renderSidebar(authValue);

        expect(screen.getByText('Team')).toBeInTheDocument();
        expect(screen.getByText('Approvals')).toBeInTheDocument();
      });

      it('should show HR section', () => {
        const authValue = createMockAuthValue(UserRole.ADMIN);
        renderSidebar(authValue);

        expect(screen.getByText('All Reviews')).toBeInTheDocument();
        expect(screen.getByText('Analytics')).toBeInTheDocument();
        expect(screen.getByText('Calibration')).toBeInTheDocument();
      });

      it('should show ADMIN section', () => {
        const authValue = createMockAuthValue(UserRole.ADMIN);
        renderSidebar(authValue);

        expect(screen.getByText('Users')).toBeInTheDocument();
        expect(screen.getByText('Settings')).toBeInTheDocument();
      });
    });
  });

  describe('collapse functionality', () => {
    it('should read collapsed state from localStorage on mount', () => {
      localStorageMock.getItem.mockReturnValue('true');
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue);

      expect(localStorageMock.getItem).toHaveBeenCalledWith('tss-ppm-sidebar-collapsed');
    });

    it('should toggle collapsed state when toggle button is clicked', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue);

      const toggleButton = screen.getByRole('button', { name: /collapse/i });
      fireEvent.click(toggleButton);

      expect(localStorageMock.setItem).toHaveBeenCalledWith('tss-ppm-sidebar-collapsed', 'true');
    });

    it('should save collapsed state to localStorage', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue);

      const toggleButton = screen.getByRole('button', { name: /collapse/i });
      fireEvent.click(toggleButton);

      expect(localStorageMock.setItem).toHaveBeenCalledWith('tss-ppm-sidebar-collapsed', 'true');
    });

    it('should have aria-label for accessibility', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue);

      // aside element has implicit role="complementary"
      expect(screen.getByRole('complementary')).toHaveAttribute('aria-label', 'Main navigation');
    });
  });

  describe('navigation links', () => {
    it('should render correct links for MAIN section', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue);

      const myReviewsLink = screen.getByRole('link', { name: /my reviews/i });
      const historyLink = screen.getByRole('link', { name: /history/i });

      expect(myReviewsLink).toHaveAttribute('href', '/my-reviews');
      expect(historyLink).toHaveAttribute('href', '/history');
    });

    it('should render correct links for MANAGER section', () => {
      const authValue = createMockAuthValue(UserRole.MANAGER);
      renderSidebar(authValue);

      const teamLink = screen.getByRole('link', { name: /team/i });
      const approvalsLink = screen.getByRole('link', { name: /approvals/i });

      expect(teamLink).toHaveAttribute('href', '/team');
      expect(approvalsLink).toHaveAttribute('href', '/approvals');
    });

    it('should render correct links for HR section', () => {
      const authValue = createMockAuthValue(UserRole.HR);
      renderSidebar(authValue);

      const allReviewsLink = screen.getByRole('link', { name: /all reviews/i });
      const analyticsLink = screen.getByRole('link', { name: /analytics/i });
      const calibrationLink = screen.getByRole('link', { name: /calibration/i });

      expect(allReviewsLink).toHaveAttribute('href', '/hr/reviews');
      expect(analyticsLink).toHaveAttribute('href', '/analytics');
      expect(calibrationLink).toHaveAttribute('href', '/calibration');
    });

    it('should render correct links for ADMIN section', () => {
      const authValue = createMockAuthValue(UserRole.ADMIN);
      renderSidebar(authValue);

      const usersLink = screen.getByRole('link', { name: /users/i });
      const settingsLink = screen.getByRole('link', { name: /settings/i });

      expect(usersLink).toHaveAttribute('href', '/admin/users');
      expect(settingsLink).toHaveAttribute('href', '/admin/settings');
    });
  });

  describe('mobile behavior', () => {
    it('should add mobile-open class when isOpen is true', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue, { isOpen: true });

      const sidebar = screen.getByRole('complementary');
      expect(sidebar).toHaveClass('mobile-open');
    });

    it('should render overlay when isOpen is true', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      const { container } = renderSidebar(authValue, { isOpen: true });

      expect(container.querySelector('.sidebar-overlay')).toBeInTheDocument();
    });

    it('should not render overlay when isOpen is false', () => {
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      const { container } = renderSidebar(authValue, { isOpen: false });

      expect(container.querySelector('.sidebar-overlay')).not.toBeInTheDocument();
    });

    it('should call onClose when overlay is clicked', () => {
      const onClose = vi.fn();
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      const { container } = renderSidebar(authValue, { isOpen: true, onClose });

      const overlay = container.querySelector('.sidebar-overlay');
      fireEvent.click(overlay);

      expect(onClose).toHaveBeenCalled();
    });

    it('should call onClose when navigation item is clicked on mobile', () => {
      Object.defineProperty(window, 'innerWidth', { value: 600, writable: true });
      const onClose = vi.fn();
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue, { isOpen: true, onClose });

      const myReviewsLink = screen.getByRole('link', { name: /my reviews/i });
      // The click handler is on the wrapping div, not the link itself
      fireEvent.click(myReviewsLink.closest('div'));

      expect(onClose).toHaveBeenCalled();
    });

    it('should NOT call onClose when navigation item is clicked on desktop', () => {
      Object.defineProperty(window, 'innerWidth', { value: 1024, writable: true });
      const onClose = vi.fn();
      const authValue = createMockAuthValue(UserRole.EMPLOYEE);
      renderSidebar(authValue, { isOpen: true, onClose });

      const myReviewsLink = screen.getByRole('link', { name: /my reviews/i });
      fireEvent.click(myReviewsLink.closest('div'));

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('section titles', () => {
    it('should render section titles when not collapsed', () => {
      localStorageMock.getItem.mockReturnValue('false');
      const authValue = createMockAuthValue(UserRole.ADMIN);
      renderSidebar(authValue);

      // The section titles appear when expanded
      const sidebar = screen.getByRole('complementary');
      expect(sidebar.textContent).toContain('Main');
      expect(sidebar.textContent).toContain('Manager');
      expect(sidebar.textContent).toContain('HR');
      expect(sidebar.textContent).toContain('Admin');
    });
  });
});
