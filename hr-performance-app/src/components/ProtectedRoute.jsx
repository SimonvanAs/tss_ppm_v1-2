import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../config/auth';

/**
 * Loading spinner component
 * Note: Cannot use useLanguage() here because ProtectedRoute renders
 * outside of LanguageProvider in the route tree
 */
function LoadingSpinner() {
  return (
    <div className="auth-loading">
      <div className="auth-loading-spinner"></div>
      <p>Loading...</p>
    </div>
  );
}

/**
 * Access denied component
 * Note: Cannot use useLanguage() here because ProtectedRoute renders
 * outside of LanguageProvider in the route tree
 */
function AccessDenied({ requiredRoles }) {
  const { user, logout } = useAuth();

  return (
    <div className="auth-denied">
      <h2>Access Denied</h2>
      <p>You do not have permission to access this page.</p>
      {user && (
        <p className="auth-denied-info">
          Your current role: <strong>{user.role}</strong>
          {requiredRoles && requiredRoles.length > 0 && (
            <>
              <br />
              Required roles: <strong>{requiredRoles.join(', ')}</strong>
            </>
          )}
        </p>
      )}
      <div className="auth-denied-actions">
        <button onClick={() => window.history.back()}>Go Back</button>
        <button onClick={() => logout()}>Logout</button>
      </div>
    </div>
  );
}

/**
 * Protected route wrapper
 * Requires authentication and optionally specific roles
 */
export function ProtectedRoute({ children, roles = [], requireAuth = true }) {
  const { isAuthenticated, isLoading, user, hasRoles, login } = useAuth();

  // Show loading while checking auth
  if (isLoading) {
    return <LoadingSpinner />;
  }

  // Check authentication
  if (requireAuth && !isAuthenticated) {
    login(window.location.href);
    return <LoadingSpinner />;
  }

  // Check role requirements
  if (roles.length > 0 && !hasRoles(roles)) {
    return <AccessDenied requiredRoles={roles} />;
  }

  return children;
}

/**
 * Role guard component
 * Conditionally renders children based on user roles
 */
export function RoleGuard({ children, allowedRoles = [], fallback = null }) {
  const { isAuthenticated, user, hasRoles } = useAuth();

  if (!isAuthenticated || !user) {
    return fallback;
  }

  if (allowedRoles.length > 0 && !hasRoles(allowedRoles)) {
    return fallback;
  }

  return children;
}

/**
 * Specific role guards for common use cases
 */
export function ManagerGuard({ children, fallback = null }) {
  return (
    <RoleGuard
      allowedRoles={[UserRole.MANAGER, UserRole.HR, UserRole.ADMIN]}
      fallback={fallback}
    >
      {children}
    </RoleGuard>
  );
}

export function HRGuard({ children, fallback = null }) {
  return (
    <RoleGuard
      allowedRoles={[UserRole.HR, UserRole.ADMIN]}
      fallback={fallback}
    >
      {children}
    </RoleGuard>
  );
}

export function AdminGuard({ children, fallback = null }) {
  return (
    <RoleGuard
      allowedRoles={[UserRole.ADMIN]}
      fallback={fallback}
    >
      {children}
    </RoleGuard>
  );
}

/**
 * Guard for cross-OpCo admin operations (Admin with groupAccess)
 */
export function GroupAccessGuard({ children, fallback = null }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    return fallback;
  }

  // Requires ADMIN role AND groupAccess flag
  if (user.role !== UserRole.ADMIN || !user.groupAccess) {
    return fallback;
  }

  return children;
}

export default ProtectedRoute;
