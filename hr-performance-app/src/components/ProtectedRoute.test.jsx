import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  ProtectedRoute,
  RoleGuard,
  ManagerGuard,
  HRGuard,
  AdminGuard,
  GroupAccessGuard,
} from './ProtectedRoute';
import { UserRole } from '../config/auth';
import AuthContext from '../contexts/AuthContext';

// Mock useAuth by providing custom AuthContext values
const createAuthContextValue = (overrides = {}) => ({
  user: null,
  isLoading: false,
  isAuthenticated: false,
  error: null,
  login: vi.fn(),
  logout: vi.fn(),
  getAccessToken: vi.fn().mockResolvedValue('mock-token'),
  hasRole: vi.fn().mockReturnValue(false),
  hasMinRole: vi.fn().mockReturnValue(false),
  hasRoles: vi.fn().mockReturnValue(false),
  ...overrides,
});

const renderWithAuth = (ui, authContextValue = {}) => {
  const contextValue = createAuthContextValue(authContextValue);
  return {
    ...render(
      <MemoryRouter>
        <AuthContext.Provider value={contextValue}>
          {ui}
        </AuthContext.Provider>
      </MemoryRouter>
    ),
    contextValue,
  };
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('LoadingSpinner', () => {
    it('should show loading spinner when auth is loading', () => {
      renderWithAuth(
        <ProtectedRoute><div>Protected Content</div></ProtectedRoute>,
        { isLoading: true }
      );

      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });
  });

  describe('authentication checks', () => {
    it('should call login when not authenticated and requireAuth is true', () => {
      const { contextValue } = renderWithAuth(
        <ProtectedRoute requireAuth={true}>
          <div>Protected Content</div>
        </ProtectedRoute>,
        { isAuthenticated: false }
      );

      expect(contextValue.login).toHaveBeenCalled();
      expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    });

    it('should render children when authenticated with no role requirements', () => {
      renderWithAuth(
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.EMPLOYEE },
          hasRoles: () => true,
        }
      );

      expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });

    it('should allow access when requireAuth is false', () => {
      renderWithAuth(
        <ProtectedRoute requireAuth={false}>
          <div>Public Content</div>
        </ProtectedRoute>,
        { isAuthenticated: false }
      );

      expect(screen.getByText('Public Content')).toBeInTheDocument();
    });
  });

  describe('role checks', () => {
    it('should render children when user has required role', () => {
      renderWithAuth(
        <ProtectedRoute roles={[UserRole.MANAGER]}>
          <div>Manager Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.MANAGER },
          hasRoles: (roles) => roles.includes(UserRole.MANAGER),
        }
      );

      expect(screen.getByText('Manager Content')).toBeInTheDocument();
    });

    it('should show AccessDenied when user lacks required role', () => {
      renderWithAuth(
        <ProtectedRoute roles={[UserRole.ADMIN]}>
          <div>Admin Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.EMPLOYEE },
          hasRoles: (roles) => roles.includes(UserRole.EMPLOYEE),
        }
      );

      expect(screen.getByText('Access Denied')).toBeInTheDocument();
      expect(screen.getByText('You do not have permission to access this page.')).toBeInTheDocument();
      expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    });

    it('should display user role and required roles in AccessDenied', () => {
      renderWithAuth(
        <ProtectedRoute roles={[UserRole.HR, UserRole.ADMIN]}>
          <div>HR Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.EMPLOYEE },
          hasRoles: () => false,
        }
      );

      expect(screen.getByText('EMPLOYEE')).toBeInTheDocument();
      expect(screen.getByText('HR, ADMIN')).toBeInTheDocument();
    });

    it('should render when user has any of multiple allowed roles', () => {
      renderWithAuth(
        <ProtectedRoute roles={[UserRole.MANAGER, UserRole.HR, UserRole.ADMIN]}>
          <div>Management Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.HR },
          hasRoles: (roles) => roles.includes(UserRole.HR),
        }
      );

      expect(screen.getByText('Management Content')).toBeInTheDocument();
    });
  });

  describe('AccessDenied actions', () => {
    it('should have Go Back button', () => {
      renderWithAuth(
        <ProtectedRoute roles={[UserRole.ADMIN]}>
          <div>Admin Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.EMPLOYEE },
          hasRoles: () => false,
        }
      );

      expect(screen.getByRole('button', { name: 'Go Back' })).toBeInTheDocument();
    });

    it('should have Logout button', () => {
      renderWithAuth(
        <ProtectedRoute roles={[UserRole.ADMIN]}>
          <div>Admin Content</div>
        </ProtectedRoute>,
        {
          isAuthenticated: true,
          user: { id: '1', role: UserRole.EMPLOYEE },
          hasRoles: () => false,
        }
      );

      expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument();
    });
  });
});

describe('RoleGuard', () => {
  it('should render children when user has allowed role', () => {
    renderWithAuth(
      <RoleGuard allowedRoles={[UserRole.MANAGER, UserRole.HR, UserRole.ADMIN]}>
        <div>Guarded Content</div>
      </RoleGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.MANAGER },
        hasRoles: (roles) => roles.includes(UserRole.MANAGER),
      }
    );

    expect(screen.getByText('Guarded Content')).toBeInTheDocument();
  });

  it('should render fallback when user lacks allowed role', () => {
    renderWithAuth(
      <RoleGuard
        allowedRoles={[UserRole.ADMIN]}
        fallback={<div>Fallback Content</div>}
      >
        <div>Admin Only</div>
      </RoleGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('Admin Only')).not.toBeInTheDocument();
    expect(screen.getByText('Fallback Content')).toBeInTheDocument();
  });

  it('should render null as fallback by default', () => {
    const { container } = renderWithAuth(
      <RoleGuard allowedRoles={[UserRole.ADMIN]}>
        <div>Admin Only</div>
      </RoleGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('Admin Only')).not.toBeInTheDocument();
    expect(container.firstChild).toBeNull();
  });

  it('should return fallback when not authenticated', () => {
    renderWithAuth(
      <RoleGuard
        allowedRoles={[UserRole.MANAGER]}
        fallback={<div>Not Authenticated</div>}
      >
        <div>Manager Content</div>
      </RoleGuard>,
      { isAuthenticated: false }
    );

    expect(screen.queryByText('Manager Content')).not.toBeInTheDocument();
    expect(screen.getByText('Not Authenticated')).toBeInTheDocument();
  });

  it('should return fallback when user is null', () => {
    renderWithAuth(
      <RoleGuard
        allowedRoles={[UserRole.MANAGER]}
        fallback={<div>No User</div>}
      >
        <div>Manager Content</div>
      </RoleGuard>,
      { isAuthenticated: true, user: null }
    );

    expect(screen.queryByText('Manager Content')).not.toBeInTheDocument();
    expect(screen.getByText('No User')).toBeInTheDocument();
  });

  it('should render children when allowedRoles is empty', () => {
    renderWithAuth(
      <RoleGuard allowedRoles={[]}>
        <div>Open Content</div>
      </RoleGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
      }
    );

    expect(screen.getByText('Open Content')).toBeInTheDocument();
  });
});

describe('ManagerGuard', () => {
  it('should render children for MANAGER role', () => {
    renderWithAuth(
      <ManagerGuard><div>Manager Section</div></ManagerGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.MANAGER },
        hasRoles: (roles) => roles.includes(UserRole.MANAGER),
      }
    );

    expect(screen.getByText('Manager Section')).toBeInTheDocument();
  });

  it('should render children for HR role', () => {
    renderWithAuth(
      <ManagerGuard><div>Manager Section</div></ManagerGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.HR },
        hasRoles: (roles) => roles.includes(UserRole.HR),
      }
    );

    expect(screen.getByText('Manager Section')).toBeInTheDocument();
  });

  it('should render children for ADMIN role', () => {
    renderWithAuth(
      <ManagerGuard><div>Manager Section</div></ManagerGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN },
        hasRoles: (roles) => roles.includes(UserRole.ADMIN),
      }
    );

    expect(screen.getByText('Manager Section')).toBeInTheDocument();
  });

  it('should NOT render children for EMPLOYEE role', () => {
    renderWithAuth(
      <ManagerGuard><div>Manager Section</div></ManagerGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('Manager Section')).not.toBeInTheDocument();
  });

  it('should render custom fallback for EMPLOYEE', () => {
    renderWithAuth(
      <ManagerGuard fallback={<div>No Access</div>}>
        <div>Manager Section</div>
      </ManagerGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
        hasRoles: () => false,
      }
    );

    expect(screen.getByText('No Access')).toBeInTheDocument();
  });
});

describe('HRGuard', () => {
  it('should render children for HR role', () => {
    renderWithAuth(
      <HRGuard><div>HR Section</div></HRGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.HR },
        hasRoles: (roles) => roles.includes(UserRole.HR),
      }
    );

    expect(screen.getByText('HR Section')).toBeInTheDocument();
  });

  it('should render children for ADMIN role', () => {
    renderWithAuth(
      <HRGuard><div>HR Section</div></HRGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN },
        hasRoles: (roles) => roles.includes(UserRole.ADMIN),
      }
    );

    expect(screen.getByText('HR Section')).toBeInTheDocument();
  });

  it('should NOT render children for MANAGER role', () => {
    renderWithAuth(
      <HRGuard><div>HR Section</div></HRGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.MANAGER },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('HR Section')).not.toBeInTheDocument();
  });

  it('should NOT render children for EMPLOYEE role', () => {
    renderWithAuth(
      <HRGuard><div>HR Section</div></HRGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('HR Section')).not.toBeInTheDocument();
  });
});

describe('AdminGuard', () => {
  it('should render children for ADMIN role', () => {
    renderWithAuth(
      <AdminGuard><div>Admin Section</div></AdminGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN },
        hasRoles: (roles) => roles.includes(UserRole.ADMIN),
      }
    );

    expect(screen.getByText('Admin Section')).toBeInTheDocument();
  });

  it('should NOT render children for HR role', () => {
    renderWithAuth(
      <AdminGuard><div>Admin Section</div></AdminGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.HR },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('Admin Section')).not.toBeInTheDocument();
  });

  it('should NOT render children for MANAGER role', () => {
    renderWithAuth(
      <AdminGuard><div>Admin Section</div></AdminGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.MANAGER },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('Admin Section')).not.toBeInTheDocument();
  });

  it('should NOT render children for EMPLOYEE role', () => {
    renderWithAuth(
      <AdminGuard><div>Admin Section</div></AdminGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.EMPLOYEE },
        hasRoles: () => false,
      }
    );

    expect(screen.queryByText('Admin Section')).not.toBeInTheDocument();
  });
});

describe('GroupAccessGuard', () => {
  it('should render children for ADMIN with groupAccess=true', () => {
    renderWithAuth(
      <GroupAccessGuard><div>Cross-OpCo Admin</div></GroupAccessGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN, groupAccess: true },
      }
    );

    expect(screen.getByText('Cross-OpCo Admin')).toBeInTheDocument();
  });

  it('should NOT render children for ADMIN with groupAccess=false', () => {
    renderWithAuth(
      <GroupAccessGuard><div>Cross-OpCo Admin</div></GroupAccessGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN, groupAccess: false },
      }
    );

    expect(screen.queryByText('Cross-OpCo Admin')).not.toBeInTheDocument();
  });

  it('should NOT render children for ADMIN without groupAccess property', () => {
    renderWithAuth(
      <GroupAccessGuard><div>Cross-OpCo Admin</div></GroupAccessGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN },
      }
    );

    expect(screen.queryByText('Cross-OpCo Admin')).not.toBeInTheDocument();
  });

  it('should NOT render children for HR with groupAccess=true', () => {
    renderWithAuth(
      <GroupAccessGuard><div>Cross-OpCo Admin</div></GroupAccessGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.HR, groupAccess: true },
      }
    );

    expect(screen.queryByText('Cross-OpCo Admin')).not.toBeInTheDocument();
  });

  it('should NOT render children when not authenticated', () => {
    renderWithAuth(
      <GroupAccessGuard><div>Cross-OpCo Admin</div></GroupAccessGuard>,
      { isAuthenticated: false }
    );

    expect(screen.queryByText('Cross-OpCo Admin')).not.toBeInTheDocument();
  });

  it('should render custom fallback when access denied', () => {
    renderWithAuth(
      <GroupAccessGuard fallback={<div>Single OpCo Only</div>}>
        <div>Cross-OpCo Admin</div>
      </GroupAccessGuard>,
      {
        isAuthenticated: true,
        user: { id: '1', role: UserRole.ADMIN, groupAccess: false },
      }
    );

    expect(screen.getByText('Single OpCo Only')).toBeInTheDocument();
  });
});
