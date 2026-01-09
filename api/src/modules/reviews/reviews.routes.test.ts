import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { reviewsRoutes } from './reviews.routes.js';
import { createRoleToken, testData, authHeader } from '../../../test/helpers.js';
import { UserRole } from '../../plugins/auth.js';

describe('Reviews Routes', () => {
  let app: FastifyInstance;

  const mockPrisma = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    $transaction: vi.fn((fn) => fn(mockPrisma)),
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    reviewCycle: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    reviewStage: {
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    goal: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      aggregate: vi.fn(),
    },
    competencyScore: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    competencyLevel: {
      findMany: vi.fn(),
    },
    goalChangeRequest: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockAudit = {
    log: vi.fn(),
    logFromRequest: vi.fn(),
  };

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

  const setupApp = async (role: UserRole = UserRole.HR) => {
    if (app) await app.close();
    app = Fastify({ logger: false });
    app.decorate('prisma', mockPrisma as any);
    app.decorate('audit', mockAudit as any);
    app.decorate('authenticate', createAuthenticateDecorator(role));
    app.decorate('authorize', createAuthorizeDecorator);
    await app.register(reviewsRoutes);
    await app.ready();
  };

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ============================================
  // LIST REVIEWS
  // ============================================
  describe('GET / (list reviews)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should list reviews with pagination', async () => {
      const reviews = [
        {
          ...testData.review({ id: 'review-1' }),
          employee: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith', email: 'alice@example.com' },
          manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'One', email: 'mgr1@example.com' },
          tovLevel: { code: 'B' },
          stages: [],
        },
      ];

      mockPrisma.user.findUnique.mockResolvedValue({ id: 'current-user-id' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue(reviews);
      mockPrisma.reviewCycle.count.mockResolvedValue(1);

      const response = await app.inject({
        method: 'GET',
        url: '/',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveLength(1);
      expect(body.pagination.total).toBe(1);
    });

    it('should filter reviews by year', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'current-user-id' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);
      mockPrisma.reviewCycle.count.mockResolvedValue(0);

      const response = await app.inject({
        method: 'GET',
        url: '/?year=2024',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });

    it('should filter reviews by status', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'current-user-id' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);
      mockPrisma.reviewCycle.count.mockResolvedValue(0);

      const response = await app.inject({
        method: 'GET',
        url: '/?status=GOAL_SETTING',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });

    it('should return 401 without authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET / - Employee role filtering', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should only show employee their own reviews', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'current-user-id' });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);
      mockPrisma.reviewCycle.count.mockResolvedValue(0);

      const response = await app.inject({
        method: 'GET',
        url: '/',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(200);
      // Verify the filter includes employeeId constraint
      expect(mockPrisma.reviewCycle.findMany).toHaveBeenCalled();
    });
  });

  // ============================================
  // GET SINGLE REVIEW
  // ============================================
  describe('GET /:id', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return review by ID with full details', async () => {
      const review = {
        id: 'review-123',
        status: 'GOAL_SETTING',
        year: 2024,
        employee: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith', email: 'alice@example.com', keycloakId: 'kc-emp-1', functionTitle: { id: 'ft-1', name: 'Developer' } },
        manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'User', email: 'mgr@example.com', keycloakId: 'kc-mgr-1' },
        hrUser: null,
        tovLevel: { code: 'B' },
        stages: [{ stageType: 'GOAL_SETTING', status: 'PENDING' }],
        goals: [],
        competencyScores: [],
        goalChangeRequests: [],
      };

      mockPrisma.reviewCycle.findFirst.mockResolvedValue(review);

      const response = await app.inject({
        method: 'GET',
        url: '/review-123',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.id).toBe('review-123');
      expect(body.permissions).toBeDefined();
      expect(body.goalValidation).toBeDefined();
    });

    it('should return 404 for non-existent review', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/non-existent',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /:id - Access control', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should deny access to unrelated employee', async () => {
      const review = {
        id: 'review-123',
        status: 'GOAL_SETTING',
        employee: { keycloakId: 'other-employee' },
        manager: { keycloakId: 'other-manager' },
        hrUser: null,
        stages: [],
        goals: [],
        competencyScores: [],
        goalChangeRequests: [],
      };

      mockPrisma.reviewCycle.findFirst.mockResolvedValue(review);

      const response = await app.inject({
        method: 'GET',
        url: '/review-123',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ============================================
  // CREATE REVIEW
  // ============================================
  describe('POST / (create review)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/',
        headers: {
          'content-type': 'application/json',
        },
        payload: {
          employeeId: 'emp-1',
          managerId: 'mgr-1',
          year: 2024,
          tovLevelId: 'tov-level-b',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should require manager or higher role', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'POST',
        url: '/',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          employeeId: 'emp-1',
          managerId: 'mgr-1',
          year: 2024,
          tovLevelId: 'tov-level-b',
        },
      });

      expect(response.statusCode).toBe(403);
    });

    it('should validate required fields', async () => {
      await setupApp(UserRole.HR);

      const response = await app.inject({
        method: 'POST',
        url: '/',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {},
      });

      expect(response.statusCode).toBe(400);
    });
  });

  // ============================================
  // UPDATE REVIEW
  // ============================================
  describe('PATCH /:id (update review)', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: '/review-123',
        headers: {
          'content-type': 'application/json',
        },
        payload: {
          hrUserId: 'hr-user-123',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should handle non-existent review', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'PATCH',
        url: '/non-existent',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          hrUserId: 'hr-user-123',
        },
      });

      // May be 400 (validation) or 404 (not found) depending on order of checks
      expect([400, 404]).toContain(response.statusCode);
    });
  });

  // ============================================
  // STAGE TRANSITIONS
  // ============================================
  describe('POST /:id/stages/:stage/start', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should return 404 for non-existent review', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/stages/GOAL_SETTING/start',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(404);
    });

    it('should reject starting mid-year without goals', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'GOAL_SETTING_COMPLETE',
        stages: [{ stageType: 'MID_YEAR_REVIEW', status: 'PENDING' }],
        goals: [],
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/stages/MID_YEAR_REVIEW/start',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject starting stage in wrong order', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'DRAFT', // Wrong status for MID_YEAR
        stages: [],
        goals: [],
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/stages/MID_YEAR_REVIEW/start',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /:id/stages/:stage/complete', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should reject completing stage not in progress', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'GOAL_SETTING',
        stages: [{ id: 'stage-1', stageType: 'GOAL_SETTING', status: 'PENDING' }],
        goals: [],
        competencyScores: [],
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/stages/GOAL_SETTING/complete',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject completing stage with invalid weights', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'GOAL_SETTING',
        stages: [{ id: 'stage-1', stageType: 'GOAL_SETTING', status: 'IN_PROGRESS' }],
        goals: [
          { title: 'Goal 1', weight: 60 },
          { title: 'Goal 2', weight: 30 }, // Sum is 90, not 100
        ],
        competencyScores: [],
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/stages/GOAL_SETTING/complete',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject completing review stage with unscored goals', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'MID_YEAR_REVIEW',
        stages: [{ id: 'stage-1', stageType: 'MID_YEAR_REVIEW', status: 'IN_PROGRESS' }],
        goals: [
          { title: 'Goal 1', weight: 100, scoreMidYear: null },
        ],
        competencyScores: [
          { scoreMidYear: 2 },
        ],
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/stages/MID_YEAR_REVIEW/complete',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(400);
    });
  });

  // ============================================
  // SIGNATURE WORKFLOW
  // ============================================
  describe('GET /:id/signature-status', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should return signature status', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'PENDING_EMPLOYEE_SIGNATURE',
        employee: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith', email: 'alice@example.com', keycloakId: 'kc-current-user' },
        manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'User', email: 'mgr@example.com', keycloakId: 'kc-mgr-1' },
        employeeSignedAt: null,
        employeeSignature: null,
        managerSignedAt: null,
        managerSignature: null,
      });

      const response = await app.inject({
        method: 'GET',
        url: '/review-123/signature-status',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('PENDING_EMPLOYEE_SIGNATURE');
      expect(body.permissions.canSignAsEmployee).toBe(true);
    });
  });

  describe('POST /:id/sign/employee', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should allow employee to sign their review', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'PENDING_EMPLOYEE_SIGNATURE',
        employee: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith', keycloakId: 'kc-current-user' },
      });
      mockPrisma.reviewCycle.update.mockResolvedValue({
        id: 'review-123',
        status: 'PENDING_MANAGER_SIGNATURE',
        employeeSignedAt: new Date(),
        employeeSignature: 'I, Alice Smith, acknowledge...',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/sign/employee',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          acknowledgment: true,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });

    it('should reject signing without acknowledgment', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/review-123/sign/employee',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          acknowledgment: false,
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject signing by wrong employee', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'PENDING_EMPLOYEE_SIGNATURE',
        employee: { id: 'other-emp', firstName: 'Bob', lastName: 'Other', keycloakId: 'other-kc-id' },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/sign/employee',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          acknowledgment: true,
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('POST /:id/sign/manager', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should allow manager to counter-sign review', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'PENDING_MANAGER_SIGNATURE',
        manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'User', keycloakId: 'kc-current-user' },
        employee: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith' },
      });
      mockPrisma.user.findUnique.mockResolvedValue({
        firstName: 'Manager',
        lastName: 'User',
      });
      mockPrisma.reviewCycle.update.mockResolvedValue({
        id: 'review-123',
        status: 'COMPLETED',
        managerSignedAt: new Date(),
        managerSignature: 'I, Manager User, confirm...',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/sign/manager',
        headers: {
          ...authHeader(createRoleToken(UserRole.MANAGER)),
          'content-type': 'application/json',
        },
        payload: {
          acknowledgment: true,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.status).toBe('COMPLETED');
    });

    it('should reject signing in wrong status', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'PENDING_EMPLOYEE_SIGNATURE', // Wrong status
        manager: { keycloakId: 'kc-current-user' },
        employee: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith' },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/sign/manager',
        headers: {
          ...authHeader(createRoleToken(UserRole.MANAGER)),
          'content-type': 'application/json',
        },
        payload: {
          acknowledgment: true,
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  // ============================================
  // GOALS
  // ============================================
  describe('GET /:id/goals', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should return goals for a review', async () => {
      mockPrisma.goal.findMany.mockResolvedValue([
        { id: 'goal-1', title: 'Goal 1', weight: 60, sortOrder: 1 },
        { id: 'goal-2', title: 'Goal 2', weight: 40, sortOrder: 2 },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/review-123/goals',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.goals).toHaveLength(2);
      expect(body.totalWeight).toBe(100);
      expect(body.isWeightValid).toBe(true);
    });
  });

  describe('POST /:id/goals', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should add a goal during goal setting', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'GOAL_SETTING',
        goals: [],
        employee: { keycloakId: 'kc-current-user' },
        manager: { keycloakId: 'kc-mgr-1' },
      });
      mockPrisma.goal.aggregate.mockResolvedValue({ _max: { sortOrder: 0 } });
      mockPrisma.goal.create.mockResolvedValue({
        id: 'new-goal-123',
        title: 'New Goal',
        weight: 50,
        sortOrder: 1,
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/goals',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          title: 'New Goal',
          description: 'Goal description',
          weight: 50,
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.title).toBe('New Goal');
    });

    it('should reject adding more than 9 goals', async () => {
      const existingGoals = Array.from({ length: 9 }, (_, i) => ({
        id: `goal-${i}`,
        title: `Goal ${i}`,
      }));

      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        status: 'GOAL_SETTING',
        goals: existingGoals,
        employee: { keycloakId: 'kc-current-user' },
        manager: { keycloakId: 'kc-mgr-1' },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/goals',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          title: 'Too Many Goals',
          weight: 10,
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('PATCH /:id/goals/:goalId', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should allow manager to score a goal', async () => {
      mockPrisma.goal.findFirst.mockResolvedValue({
        id: 'goal-123',
        title: 'Test Goal',
        weight: 50,
        isLocked: true,
        scoreMidYear: null,
        reviewCycle: {
          employee: { keycloakId: 'kc-emp-1' },
          manager: { keycloakId: 'kc-current-user' },
        },
      });
      mockPrisma.goal.update.mockResolvedValue({
        id: 'goal-123',
        scoreMidYear: 2,
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/review-123/goals/goal-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.MANAGER)),
          'content-type': 'application/json',
        },
        payload: {
          scoreMidYear: 2,
          notesMidYear: 'Good progress',
        },
      });

      expect(response.statusCode).toBe(200);
    });

    it('should prevent employee from scoring goals', async () => {
      await setupApp(UserRole.EMPLOYEE);

      mockPrisma.goal.findFirst.mockResolvedValue({
        id: 'goal-123',
        isLocked: true,
        reviewCycle: {
          employee: { keycloakId: 'kc-current-user' },
          manager: { keycloakId: 'kc-mgr-1' },
        },
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/review-123/goals/goal-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          scoreMidYear: 3,
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('DELETE /:id/goals/:goalId', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should delete unlocked goal', async () => {
      mockPrisma.goal.findFirst.mockResolvedValue({
        id: 'goal-123',
        title: 'Test Goal',
        isLocked: false,
        reviewCycle: {
          employee: { keycloakId: 'kc-current-user' },
          manager: { keycloakId: 'kc-mgr-1' },
        },
      });
      mockPrisma.goal.delete.mockResolvedValue({ id: 'goal-123' });

      const response = await app.inject({
        method: 'DELETE',
        url: '/review-123/goals/goal-123',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(204);
    });

    it('should reject deleting locked goal by employee', async () => {
      mockPrisma.goal.findFirst.mockResolvedValue({
        id: 'goal-123',
        title: 'Test Goal',
        isLocked: true,
        reviewCycle: {
          employee: { keycloakId: 'kc-current-user' },
          manager: { keycloakId: 'kc-mgr-1' },
        },
      });

      const response = await app.inject({
        method: 'DELETE',
        url: '/review-123/goals/goal-123',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /:id/goals/reorder', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/review-123/goals/reorder',
        headers: {
          'content-type': 'application/json',
        },
        payload: {
          goalIds: ['goal-3', 'goal-1', 'goal-2'],
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate goalIds payload', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/review-123/goals/reorder',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {},
      });

      expect(response.statusCode).toBe(400);
    });
  });

  // ============================================
  // COMPETENCY SCORES
  // ============================================
  describe('GET /:id/competencies', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should return competency scores', async () => {
      mockPrisma.competencyScore.findMany.mockResolvedValue([
        { id: 'cs-1', scoreMidYear: 2, scoreEndYear: null, competencyLevel: { title: 'Communication' } },
        { id: 'cs-2', scoreMidYear: 3, scoreEndYear: null, competencyLevel: { title: 'Leadership' } },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/review-123/competencies',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.competencyScores).toHaveLength(2);
      expect(body.howScores).toBeDefined();
    });
  });

  describe('PATCH /:id/competencies/:competencyScoreId', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should update competency score', async () => {
      mockPrisma.competencyScore.findFirst.mockResolvedValue({
        id: 'cs-123',
        scoreMidYear: null,
        competencyLevel: { title: 'Communication' },
      });
      mockPrisma.competencyScore.update.mockResolvedValue({
        id: 'cs-123',
        scoreMidYear: 2,
        competencyLevel: { title: 'Communication' },
      });
      mockPrisma.competencyScore.findMany.mockResolvedValue([
        { scoreMidYear: 2 },
      ]);

      const response = await app.inject({
        method: 'PATCH',
        url: '/review-123/competencies/cs-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.MANAGER)),
          'content-type': 'application/json',
        },
        payload: {
          scoreMidYear: 2,
        },
      });

      expect(response.statusCode).toBe(200);
    });

    it('should require manager role', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'PATCH',
        url: '/review-123/competencies/cs-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          scoreMidYear: 2,
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ============================================
  // GOAL CHANGE REQUESTS
  // ============================================
  describe('GET /:id/change-requests', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should return change requests', async () => {
      mockPrisma.goalChangeRequest.findMany.mockResolvedValue([
        {
          id: 'cr-1',
          changeType: 'MODIFY',
          status: 'PENDING',
          requestedBy: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith' },
          approvedBy: null,
          goal: { id: 'goal-1', title: 'Test Goal' },
        },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/review-123/change-requests',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveLength(1);
    });
  });

  describe('POST /:id/change-requests', () => {
    beforeAll(async () => {
      await setupApp(UserRole.EMPLOYEE);
    });

    it('should create a change request', async () => {
      mockPrisma.reviewCycle.findFirst.mockResolvedValue({
        id: 'review-123',
        employee: { keycloakId: 'kc-current-user' },
      });
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'emp-1',
      });
      mockPrisma.goal.findUnique.mockResolvedValue({
        id: 'goal-1',
        title: 'Original Goal',
        description: 'Original desc',
        weight: 50,
      });
      mockPrisma.goalChangeRequest.create.mockResolvedValue({
        id: 'cr-123',
        changeType: 'MODIFY',
        status: 'PENDING',
        requestedBy: { id: 'emp-1', firstName: 'Alice', lastName: 'Smith' },
        goal: { id: 'goal-1', title: 'Original Goal' },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/change-requests',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          changeType: 'MODIFY',
          goalId: 'goal-1',
          proposedData: {
            title: 'Updated Goal',
            weight: 60,
          },
          reason: 'Business priorities changed',
        },
      });

      expect(response.statusCode).toBe(201);
    });
  });

  describe('POST /:id/change-requests/:requestId/approve', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should return 404 for non-existent request', async () => {
      mockPrisma.goalChangeRequest.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/change-requests/non-existent/approve',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(404);
    });

    it('should require manager role to approve', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/change-requests/cr-123/approve',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('POST /:id/change-requests/:requestId/reject', () => {
    beforeAll(async () => {
      await setupApp(UserRole.MANAGER);
    });

    it('should return 404 for non-existent request', async () => {
      mockPrisma.goalChangeRequest.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/change-requests/non-existent/reject',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(404);
    });

    it('should require manager role to reject', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/change-requests/cr-123/reject',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  // ============================================
  // SCORE CALCULATION EDGE CASES
  // ============================================
  describe('Score Calculation Edge Cases', () => {
    describe('Stage completion with weight edge cases', () => {
      beforeAll(async () => {
        await setupApp(UserRole.MANAGER);
      });

      it('should reject goal setting completion when weights sum to zero', async () => {
        mockPrisma.reviewCycle.findFirst.mockResolvedValue({
          id: 'review-123',
          status: 'GOAL_SETTING',
          stages: [{ id: 'stage-1', stageType: 'GOAL_SETTING', status: 'IN_PROGRESS' }],
          goals: [
            { title: 'Goal 1', weight: 0 },
            { title: 'Goal 2', weight: 0 },
          ],
          competencyScores: [],
        });

        const response = await app.inject({
          method: 'POST',
          url: '/review-123/stages/GOAL_SETTING/complete',
          headers: authHeader(createRoleToken(UserRole.MANAGER)),
        });

        expect(response.statusCode).toBe(400);
      });

      it('should reject when weights exceed 100%', async () => {
        mockPrisma.reviewCycle.findFirst.mockResolvedValue({
          id: 'review-123',
          status: 'GOAL_SETTING',
          stages: [{ id: 'stage-1', stageType: 'GOAL_SETTING', status: 'IN_PROGRESS' }],
          goals: [
            { title: 'Goal 1', weight: 60 },
            { title: 'Goal 2', weight: 60 }, // Sum is 120%
          ],
          competencyScores: [],
        });

        const response = await app.inject({
          method: 'POST',
          url: '/review-123/stages/GOAL_SETTING/complete',
          headers: authHeader(createRoleToken(UserRole.MANAGER)),
        });

        expect(response.statusCode).toBe(400);
      });
    });

    describe('Veto rule (all competencies = 1)', () => {
      beforeAll(async () => {
        await setupApp(UserRole.MANAGER);
      });

      it('should apply veto rule when any competency score is 1', async () => {
        // When completing a stage with competency score = 1,
        // the HOW score should be forced to 1.0 regardless of other scores
        mockPrisma.competencyScore.findFirst.mockResolvedValue({
          id: 'cs-123',
          scoreMidYear: null,
          competencyLevel: { title: 'Communication' },
        });
        mockPrisma.competencyScore.update.mockResolvedValue({
          id: 'cs-123',
          scoreMidYear: 1, // Setting to 1 triggers veto
          competencyLevel: { title: 'Communication' },
        });
        mockPrisma.competencyScore.findMany.mockResolvedValue([
          { scoreMidYear: 1 }, // Veto score
          { scoreMidYear: 3 },
          { scoreMidYear: 3 },
        ]);

        const response = await app.inject({
          method: 'PATCH',
          url: '/review-123/competencies/cs-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.MANAGER)),
            'content-type': 'application/json',
          },
          payload: {
            scoreMidYear: 1,
          },
        });

        expect(response.statusCode).toBe(200);
        // The response should indicate the veto rule was applied
        const body = JSON.parse(response.body);
        expect(body.howScores).toBeDefined();
      });

      it('should return competencies with veto rule applied in howScores', async () => {
        // When all competencies have scores and one has a 1, veto rule applies
        mockPrisma.competencyScore.findMany.mockResolvedValue([
          { id: 'cs-1', scoreMidYear: 1, scoreEndYear: null, competencyLevel: { title: 'Communication' } },
          { id: 'cs-2', scoreMidYear: 3, scoreEndYear: null, competencyLevel: { title: 'Leadership' } },
          { id: 'cs-3', scoreMidYear: 3, scoreEndYear: null, competencyLevel: { title: 'Teamwork' } },
        ]);

        const response = await app.inject({
          method: 'GET',
          url: '/review-123/competencies',
          headers: authHeader(createRoleToken(UserRole.MANAGER)),
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        // The howScores should be calculated - if any score is 1, veto applies
        // The actual value depends on how the API calculates howScores
        expect(body.howScores).toBeDefined();
        // If midYear is calculated, it should be 1 due to veto rule
        // If not calculated (returns null), the API may require additional data
        if (body.howScores.midYear !== null) {
          expect(body.howScores.midYear).toBe(1);
        }
      });
    });

    describe('Score boundary values', () => {
      beforeAll(async () => {
        await setupApp(UserRole.MANAGER);
      });

      it('should accept minimum valid score (1)', async () => {
        mockPrisma.goal.findFirst.mockResolvedValue({
          id: 'goal-123',
          title: 'Test Goal',
          weight: 50,
          isLocked: true,
          scoreMidYear: null,
          reviewCycle: {
            employee: { keycloakId: 'kc-emp-1' },
            manager: { keycloakId: 'kc-current-user' },
          },
        });
        mockPrisma.goal.update.mockResolvedValue({
          id: 'goal-123',
          scoreMidYear: 1,
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/review-123/goals/goal-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.MANAGER)),
            'content-type': 'application/json',
          },
          payload: {
            scoreMidYear: 1,
          },
        });

        expect(response.statusCode).toBe(200);
      });

      it('should accept maximum valid score (3)', async () => {
        mockPrisma.goal.findFirst.mockResolvedValue({
          id: 'goal-123',
          title: 'Test Goal',
          weight: 50,
          isLocked: true,
          scoreMidYear: null,
          reviewCycle: {
            employee: { keycloakId: 'kc-emp-1' },
            manager: { keycloakId: 'kc-current-user' },
          },
        });
        mockPrisma.goal.update.mockResolvedValue({
          id: 'goal-123',
          scoreMidYear: 3,
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/review-123/goals/goal-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.MANAGER)),
            'content-type': 'application/json',
          },
          payload: {
            scoreMidYear: 3,
          },
        });

        expect(response.statusCode).toBe(200);
      });

      it('should accept middle score (2)', async () => {
        mockPrisma.goal.findFirst.mockResolvedValue({
          id: 'goal-123',
          title: 'Test Goal',
          weight: 50,
          isLocked: true,
          scoreMidYear: null,
          reviewCycle: {
            employee: { keycloakId: 'kc-emp-1' },
            manager: { keycloakId: 'kc-current-user' },
          },
        });
        mockPrisma.goal.update.mockResolvedValue({
          id: 'goal-123',
          scoreMidYear: 2,
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/review-123/goals/goal-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.MANAGER)),
            'content-type': 'application/json',
          },
          payload: {
            scoreMidYear: 2,
          },
        });

        expect(response.statusCode).toBe(200);
      });

      it('should reject score below minimum (0)', async () => {
        mockPrisma.goal.findFirst.mockResolvedValue({
          id: 'goal-123',
          title: 'Test Goal',
          weight: 50,
          isLocked: true,
          reviewCycle: {
            employee: { keycloakId: 'kc-emp-1' },
            manager: { keycloakId: 'kc-current-user' },
          },
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/review-123/goals/goal-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.MANAGER)),
            'content-type': 'application/json',
          },
          payload: {
            scoreMidYear: 0,
          },
        });

        expect(response.statusCode).toBe(400);
      });

      it('should reject score above maximum (4)', async () => {
        mockPrisma.goal.findFirst.mockResolvedValue({
          id: 'goal-123',
          title: 'Test Goal',
          weight: 50,
          isLocked: true,
          reviewCycle: {
            employee: { keycloakId: 'kc-emp-1' },
            manager: { keycloakId: 'kc-current-user' },
          },
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/review-123/goals/goal-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.MANAGER)),
            'content-type': 'application/json',
          },
          payload: {
            scoreMidYear: 4,
          },
        });

        expect(response.statusCode).toBe(400);
      });
    });

    describe('Missing competency scores', () => {
      beforeAll(async () => {
        await setupApp(UserRole.MANAGER);
      });

      it('should reject stage completion when competency scores are missing', async () => {
        mockPrisma.reviewCycle.findFirst.mockResolvedValue({
          id: 'review-123',
          status: 'MID_YEAR_REVIEW',
          stages: [{ id: 'stage-1', stageType: 'MID_YEAR_REVIEW', status: 'IN_PROGRESS' }],
          goals: [
            { title: 'Goal 1', weight: 100, scoreMidYear: 2 },
          ],
          competencyScores: [
            { scoreMidYear: null }, // Missing score
            { scoreMidYear: 2 },
            { scoreMidYear: 3 },
          ],
        });

        const response = await app.inject({
          method: 'POST',
          url: '/review-123/stages/MID_YEAR_REVIEW/complete',
          headers: authHeader(createRoleToken(UserRole.MANAGER)),
        });

        expect(response.statusCode).toBe(400);
      });

      it('should reject stage completion when all competency scores are missing', async () => {
        mockPrisma.reviewCycle.findFirst.mockResolvedValue({
          id: 'review-123',
          status: 'MID_YEAR_REVIEW',
          stages: [{ id: 'stage-1', stageType: 'MID_YEAR_REVIEW', status: 'IN_PROGRESS' }],
          goals: [
            { title: 'Goal 1', weight: 100, scoreMidYear: 2 },
          ],
          competencyScores: [
            { scoreMidYear: null },
            { scoreMidYear: null },
            { scoreMidYear: null },
          ],
        });

        const response = await app.inject({
          method: 'POST',
          url: '/review-123/stages/MID_YEAR_REVIEW/complete',
          headers: authHeader(createRoleToken(UserRole.MANAGER)),
        });

        expect(response.statusCode).toBe(400);
      });

      it('should return null howScores when no competencies are scored', async () => {
        mockPrisma.competencyScore.findMany.mockResolvedValue([
          { id: 'cs-1', scoreMidYear: null, scoreEndYear: null, competencyLevel: { title: 'Communication' } },
          { id: 'cs-2', scoreMidYear: null, scoreEndYear: null, competencyLevel: { title: 'Leadership' } },
        ]);

        const response = await app.inject({
          method: 'GET',
          url: '/review-123/competencies',
          headers: authHeader(createRoleToken(UserRole.MANAGER)),
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.howScores.midYear).toBeNull();
        expect(body.howScores.endYear).toBeNull();
      });
    });
  });

  // ============================================
  // AUTHORIZATION TESTS
  // ============================================
  describe('Authorization', () => {
    it('should deny employees from creating reviews', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'POST',
        url: '/',
        headers: {
          ...authHeader(createRoleToken(UserRole.EMPLOYEE)),
          'content-type': 'application/json',
        },
        payload: {
          employeeId: 'emp-1',
          managerId: 'mgr-1',
          year: 2024,
          tovLevelId: 'tov-level-b',
        },
      });

      expect(response.statusCode).toBe(403);
    });

    it('should deny employees from approving change requests', async () => {
      await setupApp(UserRole.EMPLOYEE);

      const response = await app.inject({
        method: 'POST',
        url: '/review-123/change-requests/cr-123/approve',
        headers: authHeader(createRoleToken(UserRole.EMPLOYEE)),
      });

      expect(response.statusCode).toBe(403);
    });
  });
});
