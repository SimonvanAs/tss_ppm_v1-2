import { describe, it, expect } from 'vitest';
import { UserRole, roleHierarchy, hasMinimumRole, hasAnyRole } from './auth';

describe('auth config', () => {
  describe('UserRole constants', () => {
    it('should define all four user roles', () => {
      expect(UserRole.EMPLOYEE).toBe('EMPLOYEE');
      expect(UserRole.MANAGER).toBe('MANAGER');
      expect(UserRole.HR).toBe('HR');
      expect(UserRole.ADMIN).toBe('ADMIN');
    });
  });

  describe('roleHierarchy', () => {
    it('should define correct hierarchy levels', () => {
      expect(roleHierarchy[UserRole.EMPLOYEE]).toBe(1);
      expect(roleHierarchy[UserRole.MANAGER]).toBe(2);
      expect(roleHierarchy[UserRole.HR]).toBe(3);
      expect(roleHierarchy[UserRole.ADMIN]).toBe(4);
    });

    it('should have ADMIN as highest level', () => {
      const levels = Object.values(roleHierarchy);
      const maxLevel = Math.max(...levels);
      expect(roleHierarchy[UserRole.ADMIN]).toBe(maxLevel);
    });

    it('should have EMPLOYEE as lowest level', () => {
      const levels = Object.values(roleHierarchy);
      const minLevel = Math.min(...levels);
      expect(roleHierarchy[UserRole.EMPLOYEE]).toBe(minLevel);
    });
  });

  describe('hasMinimumRole', () => {
    describe('when user is EMPLOYEE', () => {
      const userRole = UserRole.EMPLOYEE;

      it('should return true for EMPLOYEE required', () => {
        expect(hasMinimumRole(userRole, UserRole.EMPLOYEE)).toBe(true);
      });

      it('should return false for MANAGER required', () => {
        expect(hasMinimumRole(userRole, UserRole.MANAGER)).toBe(false);
      });

      it('should return false for HR required', () => {
        expect(hasMinimumRole(userRole, UserRole.HR)).toBe(false);
      });

      it('should return false for ADMIN required', () => {
        expect(hasMinimumRole(userRole, UserRole.ADMIN)).toBe(false);
      });
    });

    describe('when user is MANAGER', () => {
      const userRole = UserRole.MANAGER;

      it('should return true for EMPLOYEE required', () => {
        expect(hasMinimumRole(userRole, UserRole.EMPLOYEE)).toBe(true);
      });

      it('should return true for MANAGER required', () => {
        expect(hasMinimumRole(userRole, UserRole.MANAGER)).toBe(true);
      });

      it('should return false for HR required', () => {
        expect(hasMinimumRole(userRole, UserRole.HR)).toBe(false);
      });

      it('should return false for ADMIN required', () => {
        expect(hasMinimumRole(userRole, UserRole.ADMIN)).toBe(false);
      });
    });

    describe('when user is HR', () => {
      const userRole = UserRole.HR;

      it('should return true for EMPLOYEE required', () => {
        expect(hasMinimumRole(userRole, UserRole.EMPLOYEE)).toBe(true);
      });

      it('should return true for MANAGER required', () => {
        expect(hasMinimumRole(userRole, UserRole.MANAGER)).toBe(true);
      });

      it('should return true for HR required', () => {
        expect(hasMinimumRole(userRole, UserRole.HR)).toBe(true);
      });

      it('should return false for ADMIN required', () => {
        expect(hasMinimumRole(userRole, UserRole.ADMIN)).toBe(false);
      });
    });

    describe('when user is ADMIN', () => {
      const userRole = UserRole.ADMIN;

      it('should return true for EMPLOYEE required', () => {
        expect(hasMinimumRole(userRole, UserRole.EMPLOYEE)).toBe(true);
      });

      it('should return true for MANAGER required', () => {
        expect(hasMinimumRole(userRole, UserRole.MANAGER)).toBe(true);
      });

      it('should return true for HR required', () => {
        expect(hasMinimumRole(userRole, UserRole.HR)).toBe(true);
      });

      it('should return true for ADMIN required', () => {
        expect(hasMinimumRole(userRole, UserRole.ADMIN)).toBe(true);
      });
    });

    describe('edge cases', () => {
      it('should return 0 for unknown user role', () => {
        expect(hasMinimumRole('UNKNOWN', UserRole.EMPLOYEE)).toBe(false);
      });

      it('should return true for unknown required role (defaults to 0)', () => {
        expect(hasMinimumRole(UserRole.EMPLOYEE, 'UNKNOWN')).toBe(true);
      });

      it('should handle undefined user role', () => {
        expect(hasMinimumRole(undefined, UserRole.EMPLOYEE)).toBe(false);
      });

      it('should handle null user role', () => {
        expect(hasMinimumRole(null, UserRole.EMPLOYEE)).toBe(false);
      });
    });
  });

  describe('hasAnyRole', () => {
    it('should return true when user role is in allowed list', () => {
      expect(hasAnyRole(UserRole.MANAGER, [UserRole.MANAGER, UserRole.HR])).toBe(true);
    });

    it('should return false when user role is not in allowed list', () => {
      expect(hasAnyRole(UserRole.EMPLOYEE, [UserRole.MANAGER, UserRole.HR])).toBe(false);
    });

    it('should return true for single role match', () => {
      expect(hasAnyRole(UserRole.ADMIN, [UserRole.ADMIN])).toBe(true);
    });

    it('should return false for empty allowed list', () => {
      expect(hasAnyRole(UserRole.ADMIN, [])).toBe(false);
    });

    it('should return true when user has one of many allowed roles', () => {
      expect(hasAnyRole(UserRole.HR, [UserRole.EMPLOYEE, UserRole.MANAGER, UserRole.HR, UserRole.ADMIN])).toBe(true);
    });

    describe('role-specific access patterns', () => {
      it('should correctly check Manager+ access (MANAGER, HR, ADMIN)', () => {
        const managerPlusRoles = [UserRole.MANAGER, UserRole.HR, UserRole.ADMIN];

        expect(hasAnyRole(UserRole.EMPLOYEE, managerPlusRoles)).toBe(false);
        expect(hasAnyRole(UserRole.MANAGER, managerPlusRoles)).toBe(true);
        expect(hasAnyRole(UserRole.HR, managerPlusRoles)).toBe(true);
        expect(hasAnyRole(UserRole.ADMIN, managerPlusRoles)).toBe(true);
      });

      it('should correctly check HR+ access (HR, ADMIN)', () => {
        const hrPlusRoles = [UserRole.HR, UserRole.ADMIN];

        expect(hasAnyRole(UserRole.EMPLOYEE, hrPlusRoles)).toBe(false);
        expect(hasAnyRole(UserRole.MANAGER, hrPlusRoles)).toBe(false);
        expect(hasAnyRole(UserRole.HR, hrPlusRoles)).toBe(true);
        expect(hasAnyRole(UserRole.ADMIN, hrPlusRoles)).toBe(true);
      });

      it('should correctly check Admin-only access', () => {
        const adminOnlyRoles = [UserRole.ADMIN];

        expect(hasAnyRole(UserRole.EMPLOYEE, adminOnlyRoles)).toBe(false);
        expect(hasAnyRole(UserRole.MANAGER, adminOnlyRoles)).toBe(false);
        expect(hasAnyRole(UserRole.HR, adminOnlyRoles)).toBe(false);
        expect(hasAnyRole(UserRole.ADMIN, adminOnlyRoles)).toBe(true);
      });
    });
  });
});
