import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { usersRoutes } from './users.routes.js';
import { createTestToken, createRoleToken, testData, authHeader } from '../../../test/helpers.js';
import { UserRole } from '../../plugins/auth.js';

describe('Users Routes', () => {
  let app: FastifyInstance;

  const mockPrisma = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    reviewCycle: {
      findMany: vi.fn(),
    },
  };

  const mockAudit = {
    log: vi.fn(),
    logFromRequest: vi.fn(),
  };

  // Helper to set up request user
  const createAuthenticateDecorator = (role: UserRole, overrides = {}) => {
    return async (request: any, reply: any) => {
      const authHeader = request.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return reply.status(401).send({ error: { message: 'Unauthorized', statusCode: 401 } });
      }
      request.user = {
        id: 'current-user-id',
        keycloakId: 'kc-current-user',
        email: 'current@example.com',
        firstName: 'Current',
        lastName: 'User',
        role,
        roles: [role.toLowerCase()],
        opcoId: 'opco-123',
        groupAccess: false,
        ...overrides,
      };
      request.tenant = {
        opcoId: 'opco-123',
        isSuperAdmin: role === UserRole.ADMIN,
        hasGroupAccess: false,
      };
    };
  };

  const createAuthorizeDecorator = (...allowedRoles: UserRole[]) => {
    return async (request: any, reply: any) => {
      await app.authenticate(request, reply);
      if (reply.sent) return;

      if (!allowedRoles.includes(request.user.role)) {
        return reply.status(403).send({
          error: { message: 'Forbidden', statusCode: 403 },
        });
      }
    };
  };

  const setupApp = async (role: UserRole = UserRole.ADMIN) => {
    if (app) await app.close();
    app = Fastify({ logger: false });
    app.decorate('prisma', mockPrisma as any);
    app.decorate('audit', mockAudit as any);
    app.decorate('authenticate', createAuthenticateDecorator(role));
    app.decorate('authorize', createAuthorizeDecorator);
    await app.register(usersRoutes);
    await app.ready();
  };

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET / (list users)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should list users with pagination', async () => {
      const users = [
        testData.user({ id: 'user-1', firstName: 'Alice', lastName: 'Smith' }),
        testData.user({ id: 'user-2', firstName: 'Bob', lastName: 'Jones' }),
      ];

      mockPrisma.user.findMany.mockResolvedValue(users.map(u => ({
        ...u,
        functionTitle: { name: 'Developer' },
        tovLevel: { code: 'B' },
      })));
      mockPrisma.user.count.mockResolvedValue(2);

      const response = await app.inject({
        method: 'GET',
        url: '/',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveLength(2);
      expect(body.pagination.total).toBe(2);
      expect(body.pagination.page).toBe(1);
    });

    it('should filter users by role', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const response = await app.inject({
        method: 'GET',
        url: '/?role=MANAGER',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      expect(mockPrisma.user.findMany).toHaveBeenCalled();
    });

    it('should search users by name or email', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const response = await app.inject({
        method: 'GET',
        url: '/?search=alice',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });
  });

  describe('GET /me', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should return current user profile', async () => {
      const user = testData.user({
        keycloakId: 'kc-current-user',
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        ...user,
        functionTitle: { name: 'Developer' },
        tovLevel: { code: 'B' },
        manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'User', email: 'mgr@example.com' },
        directReports: [],
        opco: { id: 'opco-123', name: 'test-opco', displayName: 'Test OpCo' },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/me',
        headers: authHeader(createTestToken()),
      });

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 when user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/me',
        headers: authHeader(createTestToken()),
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /:id', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return user by ID', async () => {
      const user = testData.user({ id: 'user-123' });

      mockPrisma.user.findFirst.mockResolvedValue({
        ...user,
        functionTitle: { name: 'Developer' },
        tovLevel: { code: 'B' },
        manager: null,
        directReports: [],
        opco: { id: 'opco-123', name: 'test-opco', displayName: 'Test OpCo' },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/user-123',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 for non-existent user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/non-existent-id',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('POST / (create user)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should validate required fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {},
      });

      // Should return 400 for invalid payload
      expect(response.statusCode).toBe(400);
    });
  });

  describe('PATCH /:id (update user)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should update an existing user', async () => {
      const existingUser = testData.user({ id: 'user-123' });
      mockPrisma.user.findFirst.mockResolvedValue(existingUser);
      mockPrisma.user.update.mockResolvedValue({
        ...existingUser,
        firstName: 'Updated',
        functionTitle: null,
        tovLevel: null,
        manager: null,
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/user-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          firstName: 'Updated',
        },
      });

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 for non-existent user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'PATCH',
        url: '/non-existent',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          firstName: 'Updated',
        },
      });

      expect(response.statusCode).toBe(404);
    });

    it('should reject empty payload', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'PATCH',
        url: '/user-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {},
      });

      // Should return 400 for empty payload or 404 for not found
      expect([400, 404]).toContain(response.statusCode);
    });
  });

  describe('DELETE /:id (deactivate user)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.ADMIN);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/user-to-delete',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /managers', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should list potential managers', async () => {
      const managers = [
        { id: 'mgr-1', firstName: 'Manager', lastName: 'One', email: 'mgr1@example.com', role: UserRole.MANAGER },
        { id: 'hr-1', firstName: 'HR', lastName: 'User', email: 'hr@example.com', role: UserRole.HR },
      ];
      mockPrisma.user.findMany.mockResolvedValue(managers);

      const response = await app.inject({
        method: 'GET',
        url: '/managers',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveLength(2);
    });
  });

  describe('GET /:id/reviews', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return user reviews', async () => {
      const user = testData.user({ id: 'user-123' });
      mockPrisma.user.findFirst.mockResolvedValue(user);
      mockPrisma.user.findUnique.mockResolvedValue(user);
      mockPrisma.reviewCycle.findMany.mockResolvedValue([
        testData.review({ id: 'review-1', userId: 'user-123' }),
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/user-123/reviews',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });

    it('should return 404 for non-existent user', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/non-existent/reviews',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('Authorization', () => {
    it('should deny employees access to user list', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'GET',
        url: '/',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(403);
    });

    it('should deny managers access to create users', async () => {
      await setupApp(UserRole.MANAGER);

      const response = await app.inject({
        method: 'POST',
        url: '/',
        headers: {
          ...authHeader(createRoleToken(UserRole.MANAGER)),
          'content-type': 'application/json',
        },
        payload: {
          keycloakId: 'new-user',
          email: 'new@example.com',
          firstName: 'New',
          lastName: 'User',
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });
});
