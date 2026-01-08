import { describe, it, expect } from 'vitest';
import { UserRole, roleHierarchy, hasMinimumRole, canAccessUser, AuthUser } from './auth.js';

describe('UserRole enum', () => {
  it('should have all expected roles', () => {
    expect(UserRole.EMPLOYEE).toBe('EMPLOYEE');
    expect(UserRole.MANAGER).toBe('MANAGER');
    expect(UserRole.HR).toBe('HR');
    expect(UserRole.ADMIN).toBe('ADMIN');
  });
});

describe('roleHierarchy', () => {
  it('should have correct hierarchy levels', () => {
    expect(roleHierarchy[UserRole.EMPLOYEE]).toBe(1);
    expect(roleHierarchy[UserRole.MANAGER]).toBe(2);
    expect(roleHierarchy[UserRole.HR]).toBe(3);
    expect(roleHierarchy[UserRole.ADMIN]).toBe(4);
  });

  it('should maintain correct ordering', () => {
    expect(roleHierarchy[UserRole.EMPLOYEE]).toBeLessThan(roleHierarchy[UserRole.MANAGER]);
    expect(roleHierarchy[UserRole.MANAGER]).toBeLessThan(roleHierarchy[UserRole.HR]);
    expect(roleHierarchy[UserRole.HR]).toBeLessThan(roleHierarchy[UserRole.ADMIN]);
  });
});

describe('hasMinimumRole', () => {
  it('should return true when user has exact required role', () => {
    expect(hasMinimumRole(UserRole.MANAGER, UserRole.MANAGER)).toBe(true);
    expect(hasMinimumRole(UserRole.EMPLOYEE, UserRole.EMPLOYEE)).toBe(true);
    expect(hasMinimumRole(UserRole.ADMIN, UserRole.ADMIN)).toBe(true);
  });

  it('should return true when user has higher role', () => {
    expect(hasMinimumRole(UserRole.MANAGER, UserRole.EMPLOYEE)).toBe(true);
    expect(hasMinimumRole(UserRole.ADMIN, UserRole.EMPLOYEE)).toBe(true);
    expect(hasMinimumRole(UserRole.HR, UserRole.MANAGER)).toBe(true);
    expect(hasMinimumRole(UserRole.ADMIN, UserRole.HR)).toBe(true);
  });

  it('should return false when user has lower role', () => {
    expect(hasMinimumRole(UserRole.EMPLOYEE, UserRole.MANAGER)).toBe(false);
    expect(hasMinimumRole(UserRole.MANAGER, UserRole.HR)).toBe(false);
    expect(hasMinimumRole(UserRole.HR, UserRole.ADMIN)).toBe(false);
  });
});

describe('canAccessUser', () => {
  const createAuthUser = (overrides: Partial<AuthUser> = {}): AuthUser => ({
    id: 'user-1',
    keycloakId: 'kc-user-1',
    email: 'user@example.com',
    roles: [],
    role: UserRole.EMPLOYEE,
    ...overrides,
  });

  it('should allow access to own data by id', () => {
    const authUser = createAuthUser({ id: 'user-123' });
    expect(canAccessUser(authUser, 'user-123')).toBe(true);
  });

  it('should allow access to own data by keycloakId', () => {
    const authUser = createAuthUser({ keycloakId: 'kc-user-456' });
    expect(canAccessUser(authUser, 'kc-user-456')).toBe(true);
  });

  it('should allow managers to access other users', () => {
    const authUser = createAuthUser({ role: UserRole.MANAGER });
    expect(canAccessUser(authUser, 'other-user-id')).toBe(true);
  });

  it('should allow HR to access other users', () => {
    const authUser = createAuthUser({ role: UserRole.HR });
    expect(canAccessUser(authUser, 'other-user-id')).toBe(true);
  });

  it('should allow Admin to access other users', () => {
    const authUser = createAuthUser({ role: UserRole.ADMIN });
    expect(canAccessUser(authUser, 'other-user-id')).toBe(true);
  });

  it('should deny employees access to other users data', () => {
    const authUser = createAuthUser({
      id: 'user-1',
      keycloakId: 'kc-user-1',
      role: UserRole.EMPLOYEE
    });
    expect(canAccessUser(authUser, 'other-user-id')).toBe(false);
  });
});
