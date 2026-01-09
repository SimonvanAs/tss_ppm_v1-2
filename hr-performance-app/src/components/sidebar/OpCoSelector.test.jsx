import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { OpCoSelector } from './OpCoSelector';
import AuthContext from '../../contexts/AuthContext';
import { LanguageProvider } from '../../contexts/LanguageContext';

// Mock OpCoContext
const mockSelectOpCo = vi.fn();
let mockOpCoContextValue = {
  opcos: [],
  selectedOpCoId: null,
  selectedOpCo: null,
  isLoading: false,
  hasMultiOpCoAccess: false,
  selectOpCo: mockSelectOpCo,
  ALL_OPCOS_VALUE: '__ALL_OPCOS__',
};

vi.mock('../../contexts/OpCoContext', () => ({
  useOpCo: () => mockOpCoContextValue,
}));

// Create mock auth context value
const createMockAuthValue = (role = 'EMPLOYEE') => ({
  user: {
    id: 'test-user',
    email: `${role.toLowerCase()}@example.com`,
    displayName: `Test ${role}`,
    firstName: 'Test',
    lastName: role,
    role: role,
    opcoId: 'test-opco',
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

const renderOpCoSelector = (authValue, props = {}) => {
  return render(
    <AuthContext.Provider value={authValue}>
      <LanguageProvider>
        <OpCoSelector {...props} />
      </LanguageProvider>
    </AuthContext.Provider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mockOpCoContextValue = {
    opcos: [],
    selectedOpCoId: null,
    selectedOpCo: null,
    isLoading: false,
    hasMultiOpCoAccess: false,
    selectOpCo: mockSelectOpCo,
    ALL_OPCOS_VALUE: '__ALL_OPCOS__',
  };
});

describe('OpCoSelector', () => {
  describe('visibility', () => {
    it('should not render when hasMultiOpCoAccess is false', () => {
      mockOpCoContextValue.hasMultiOpCoAccess = false;
      const authValue = createMockAuthValue();
      const { container } = renderOpCoSelector(authValue);

      expect(container.firstChild).toBeNull();
    });

    it('should render when hasMultiOpCoAccess is true', () => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
      ];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });
  });

  describe('rendering with different OpCo lists', () => {
    beforeEach(() => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
    });

    it('should render empty dropdown when no OpCos', () => {
      mockOpCoContextValue.opcos = [];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      expect(select.querySelectorAll('option')).toHaveLength(0);
    });

    it('should render single OpCo in dropdown', () => {
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
      ];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      expect(screen.getByRole('option', { name: 'OpCo One' })).toBeInTheDocument();
    });

    it('should render multiple OpCos in dropdown', () => {
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
        { id: 'opco-2', name: 'OpCo 2', displayName: 'OpCo Two' },
        { id: 'opco-3', name: 'OpCo 3', displayName: 'OpCo Three' },
      ];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      expect(screen.getByRole('option', { name: 'OpCo One' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'OpCo Two' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'OpCo Three' })).toBeInTheDocument();
    });

    it('should use name as fallback when displayName is not set', () => {
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo Name Only' },
      ];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      expect(screen.getByRole('option', { name: 'OpCo Name Only' })).toBeInTheDocument();
    });
  });

  describe('selection changes', () => {
    beforeEach(() => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
        { id: 'opco-2', name: 'OpCo 2', displayName: 'OpCo Two' },
      ];
    });

    it('should display selected OpCo', () => {
      mockOpCoContextValue.selectedOpCoId = 'opco-2';
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      expect(select.value).toBe('opco-2');
    });

    it('should call selectOpCo when selection changes', () => {
      mockOpCoContextValue.selectedOpCoId = 'opco-1';
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: 'opco-2' } });

      expect(mockSelectOpCo).toHaveBeenCalledWith('opco-2');
    });
  });

  describe('loading state', () => {
    beforeEach(() => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
    });

    it('should show loading option when isLoading is true', () => {
      mockOpCoContextValue.isLoading = true;
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      expect(screen.getByRole('option', { name: /loading/i })).toBeInTheDocument();
    });

    it('should disable select when isLoading is true', () => {
      mockOpCoContextValue.isLoading = true;
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      expect(select).toBeDisabled();
    });

    it('should enable select when isLoading is false', () => {
      mockOpCoContextValue.isLoading = false;
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
      ];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      expect(select).not.toBeDisabled();
    });
  });

  describe('accessibility', () => {
    beforeEach(() => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
      ];
    });

    it('should have aria-label on select element', () => {
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      expect(select).toHaveAttribute('aria-label');
    });

    it('should have label element', () => {
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue);

      // The label is rendered but not associated via htmlFor
      const label = document.querySelector('.opco-selector-label');
      expect(label).toBeInTheDocument();
    });
  });

  describe('collapsed state', () => {
    beforeEach(() => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
      mockOpCoContextValue.selectedOpCo = { id: 'opco-1', displayName: 'Selected OpCo' };
    });

    it('should render icon-only view when collapsed', () => {
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue, { collapsed: true });

      // Should not show the select dropdown
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      // Should have collapsed class
      expect(document.querySelector('.opco-selector.collapsed')).toBeInTheDocument();
    });

    it('should show title with selected OpCo name when collapsed', () => {
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue, { collapsed: true });

      const collapsedElement = document.querySelector('.opco-selector.collapsed');
      expect(collapsedElement).toHaveAttribute('title', 'Selected OpCo');
    });

    it('should render full dropdown when not collapsed', () => {
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
      ];
      const authValue = createMockAuthValue();
      renderOpCoSelector(authValue, { collapsed: false });

      expect(screen.getByRole('combobox')).toBeInTheDocument();
    });
  });

  describe('All OpCos option', () => {
    beforeEach(() => {
      mockOpCoContextValue.hasMultiOpCoAccess = true;
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
        { id: 'opco-2', name: 'OpCo 2', displayName: 'OpCo Two' },
      ];
    });

    it('should show All OpCos option for ADMIN role', () => {
      const authValue = createMockAuthValue('ADMIN');
      renderOpCoSelector(authValue);

      expect(screen.getByRole('option', { name: /all opcos/i })).toBeInTheDocument();
    });

    it('should NOT show All OpCos option for non-ADMIN roles', () => {
      const authValue = createMockAuthValue('HR');
      renderOpCoSelector(authValue);

      expect(screen.queryByRole('option', { name: /all opcos/i })).not.toBeInTheDocument();
    });

    it('should NOT show All OpCos option for EMPLOYEE role', () => {
      const authValue = createMockAuthValue('EMPLOYEE');
      renderOpCoSelector(authValue);

      expect(screen.queryByRole('option', { name: /all opcos/i })).not.toBeInTheDocument();
    });

    it('should NOT show All OpCos option when only one OpCo', () => {
      mockOpCoContextValue.opcos = [
        { id: 'opco-1', name: 'OpCo 1', displayName: 'OpCo One' },
      ];
      const authValue = createMockAuthValue('ADMIN');
      renderOpCoSelector(authValue);

      expect(screen.queryByRole('option', { name: /all opcos/i })).not.toBeInTheDocument();
    });

    it('should select All OpCos value when clicked', () => {
      const authValue = createMockAuthValue('ADMIN');
      renderOpCoSelector(authValue);

      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: '__ALL_OPCOS__' } });

      expect(mockSelectOpCo).toHaveBeenCalledWith('__ALL_OPCOS__');
    });
  });
});
