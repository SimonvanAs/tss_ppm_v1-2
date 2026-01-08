/**
 * Authentication configuration
 */

// Determine Keycloak URL - use relative /auth in production, localhost in dev
const getKeycloakUrl = () => {
  // If explicitly set via env var, use that
  if (import.meta.env.VITE_KEYCLOAK_URL) {
    return import.meta.env.VITE_KEYCLOAK_URL;
  }
  // In production (served over HTTPS or non-localhost), use relative path
  if (typeof window !== 'undefined' &&
      (window.location.protocol === 'https:' ||
       !window.location.hostname.includes('localhost'))) {
    return '/auth';
  }
  // Default for local development
  return 'http://localhost:8080';
};

export const authConfig = {
  // Keycloak configuration
  keycloak: {
    url: getKeycloakUrl(),
    realm: import.meta.env.VITE_KEYCLOAK_REALM || 'tss-ppm',
    clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID || 'tss-ppm-frontend',
  },

  // Token refresh settings
  tokenRefreshInterval: 60000, // Check every 60 seconds
  minTokenValidity: 70, // Refresh if token expires within 70 seconds

  // Session settings
  sessionCheckInterval: 5000, // Check session every 5 seconds
  idleTimeout: 30 * 60 * 1000, // 30 minutes idle timeout

  // Feature flags
  features: {
    // Set to true to enable auth, false to bypass (development mode)
    enabled: import.meta.env.VITE_AUTH_ENABLED !== 'false',
    // Set to true to allow anonymous access (for local development without Keycloak)
    allowAnonymous: import.meta.env.VITE_AUTH_ALLOW_ANONYMOUS === 'true',
  },
};

export const UserRole = {
  EMPLOYEE: 'EMPLOYEE',
  MANAGER: 'MANAGER',
  HR: 'HR',
  ADMIN: 'ADMIN',
};

// Role hierarchy for permission checks
// Note: ADMIN with groupAccess has additional cross-OpCo powers but same hierarchy level
export const roleHierarchy = {
  [UserRole.EMPLOYEE]: 1,
  [UserRole.MANAGER]: 2,
  [UserRole.HR]: 3,
  [UserRole.ADMIN]: 4,
};

/**
 * Check if a user has at least the minimum required role
 */
export function hasMinimumRole(userRole, requiredRole) {
  return (roleHierarchy[userRole] || 0) >= (roleHierarchy[requiredRole] || 0);
}

/**
 * Check if a user has any of the allowed roles
 */
export function hasAnyRole(userRole, allowedRoles) {
  return allowedRoles.includes(userRole);
}

export default authConfig;
