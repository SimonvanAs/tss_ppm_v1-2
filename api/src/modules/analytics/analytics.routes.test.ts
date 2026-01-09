import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { analyticsRoutes } from './analytics.routes.js';
import { createRoleToken, testData, authHeader } from '../../../test/helpers.js';
import { UserRole } from '../../plugins/auth.js';

describe('Analytics Routes', () => {
  let app: FastifyInstance;

  const mockPrisma = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    user: {
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    reviewCycle: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    opCo: {
      findFirst: vi.fn(),
    },
    businessUnit: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
  };

  const createAuthenticateDecorator = (role: UserRole, userId = 'current-user-id') => {
    return async (request: any, reply: any) => {
      const authHeader = request.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return reply.status(401).send({ error: { message: 'Unauthorized', statusCode: 401 } });
      }
      request.user = {
        id: userId,
        keycloakId: 'kc-current-user',
        email: 'current@example.com',
        role,
        roles: [role.toLowerCase()],
        opcoId: 'opco-123',
      };
      request.tenant = {
        opcoId: 'opco-123',
        isSuperAdmin: role === UserRole.ADMIN,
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

  const setupApp = async (role: UserRole = UserRole.HR) => {
    if (app) await app.close();
    app = Fastify({ logger: false });
    app.decorate('prisma', mockPrisma as any);
    app.decorate('authenticate', createAuthenticateDecorator(role));
    app.decorate('authorize', createAuthorizeDecorator);
    await app.register(analyticsRoutes);
    await app.ready();
  };

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /9grid', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should return 9-grid analytics for manager level', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'manager-123', firstName: 'Manager', lastName: 'User' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([
        {
          ...testData.review(),
          whatScoreEndYear: 2.5,
          howScoreEndYear: 2.8,
          status: 'COMPLETED',
          employee: {
            id: 'emp-1',
            firstName: 'Emp',
            lastName: 'One',
            email: 'emp1@example.com',
            functionTitle: { name: 'Developer' },
            businessUnit: { name: 'Engineering' },
          },
        },
      ]);
      mockPrisma.user.count.mockResolvedValue(5);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid?level=manager&year=2024',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.level).toBe('manager');
      expect(body.summary).toBeDefined();
      expect(body.summary.totalEmployees).toBe(5);
      expect(body.grid).toBeDefined();
      expect(body.distribution).toBeDefined();
    });

    it('should return 403 for BU level without HR role', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/9grid?level=bu&businessUnitId=bu-123',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(403);
    });

    it('should return 403 for company level without HR role', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/9grid?level=company',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('GET /9grid - HR access', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should allow HR to access BU level analytics', async () => {
      mockPrisma.businessUnit.findFirst.mockResolvedValue({ id: 'bu-123', name: 'Engineering' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(10);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid?level=bu&businessUnitId=bu-123',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.level).toBe('bu');
    });

    it('should return 400 when BU level requested without businessUnitId', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/9grid?level=bu',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(400);
    });

    it('should allow HR to access company level analytics', async () => {
      mockPrisma.opCo.findFirst.mockResolvedValue({ id: 'opco-123', name: 'test-opco', displayName: 'Test OpCo' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(100);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid?level=company',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.level).toBe('company');
    });
  });

  describe('GET /9grid/:boxKey/employees', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should return employees in a grid position', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'manager-123' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([
        {
          id: 'review-1',
          status: 'COMPLETED',
          whatScoreEndYear: 2.8,
          howScoreEndYear: 2.9,
          employee: {
            id: 'emp-1',
            firstName: 'Top',
            lastName: 'Talent',
            email: 'top@example.com',
            functionTitle: { name: 'Senior Developer' },
            businessUnit: { name: 'Engineering' },
          },
        },
      ]);
      mockPrisma.reviewCycle.count.mockResolvedValue(1);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid/3-3/employees?year=2024',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.boxKey).toBe('3-3');
      expect(body.performanceLevel).toBe('Top Talent');
      expect(body.employees).toBeDefined();
    });

    it('should return 400 for invalid boxKey', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/9grid/4-4/employees',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /9grid/trends', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return historical trends', async () => {
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid/trends?fromYear=2020&toYear=2024',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.fromYear).toBe(2020);
      expect(body.toYear).toBe(2024);
      expect(body.years).toBeDefined();
      expect(body.years.length).toBe(5);
    });

    it('should require HR role', async () => {
      await setupApp(UserRole.MANAGER);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid/trends',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('GET /business-units', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should list business units with performance stats', async () => {
      mockPrisma.businessUnit.findMany.mockResolvedValue([
        {
          id: 'bu-1',
          code: 'ENG',
          name: 'Engineering',
          head: { id: 'head-1', firstName: 'Head', lastName: 'User' },
          _count: { users: 20 },
        },
        {
          id: 'bu-2',
          code: 'SALES',
          name: 'Sales',
          head: null,
          _count: { users: 15 },
        },
      ]);
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);

      const response = await app.inject({
        method: 'GET',
        url: '/business-units?year=2024',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.year).toBe(2024);
      expect(body.businessUnits).toHaveLength(2);
    });

    it('should require HR role', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'GET',
        url: '/business-units',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('Authorization', () => {
    it('should return 401 without authentication', async () => {
      await setupApp(UserRole.HR);

      const response = await app.inject({
        method: 'GET',
        url: '/9grid',
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
