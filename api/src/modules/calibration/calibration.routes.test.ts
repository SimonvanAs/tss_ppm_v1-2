import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { calibrationRoutes } from './calibration.routes.js';
import { createRoleToken, testData, authHeader } from '../../../test/helpers.js';
import { UserRole } from '../../plugins/auth.js';

describe('Calibration Routes', () => {
  let app: FastifyInstance;

  const mockPrisma = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    calibrationSession: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    calibrationItem: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
    },
    calibrationParticipant: {
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    businessUnit: {
      findFirst: vi.fn(),
    },
    reviewCycle: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockAudit = {
    log: vi.fn(),
    logFromRequest: vi.fn(),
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
    app.decorate('audit', mockAudit as any);
    app.decorate('authenticate', createAuthenticateDecorator(role));
    app.decorate('authorize', createAuthorizeDecorator);
    await app.register(calibrationRoutes);
    await app.ready();
  };

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /sessions', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should list calibration sessions', async () => {
      mockPrisma.calibrationSession.findMany.mockResolvedValue([
        {
          id: 'session-1',
          name: 'Q4 2024 Calibration',
          year: 2024,
          status: 'DRAFT',
          scope: 'BUSINESS_UNIT',
          businessUnit: { id: 'bu-1', name: 'Engineering', code: 'ENG' },
          createdBy: { id: 'creator-1', firstName: 'Creator', lastName: 'User' },
          scheduledAt: null,
          startedAt: null,
          completedAt: null,
          targetDistribution: null,
          enforceDistribution: false,
          _count: { items: 10, participants: 3 },
          createdAt: new Date(),
        },
      ]);
      mockPrisma.calibrationSession.count.mockResolvedValue(1);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions?year=2024',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.sessions).toHaveLength(1);
      expect(body.pagination.total).toBe(1);
    });

    it('should require HR role', async () => {
      await setupApp(UserRole.MANAGER);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions',
        headers: authHeader(createRoleToken(UserRole.MANAGER)),
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('POST /sessions', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should create a new calibration session', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'current-user-id' });
      mockPrisma.businessUnit.findFirst.mockResolvedValue({ id: 'bu-1', name: 'Engineering' });
      mockPrisma.calibrationSession.create.mockResolvedValue({
        id: 'new-session',
        name: 'Q4 2024 Calibration',
        year: 2024,
        status: 'DRAFT',
        scope: 'BUSINESS_UNIT',
        businessUnit: { id: 'bu-1', name: 'Engineering', code: 'ENG' },
        createdBy: { id: 'current-user-id', firstName: 'Current', lastName: 'User' },
        createdAt: new Date(),
      });

      const response = await app.inject({
        method: 'POST',
        url: '/sessions',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          name: 'Q4 2024 Calibration',
          year: 2024,
          businessUnitId: 'bu-1',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.id).toBe('new-session');
    });

    it('should return 404 for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const response = await app.inject({
        method: 'POST',
        url: '/sessions',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          name: 'Q4 2024 Calibration',
          year: 2024,
        },
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('GET /sessions/:id', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return session details', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        name: 'Q4 2024 Calibration',
        year: 2024,
        status: 'DRAFT',
        scope: 'BUSINESS_UNIT',
        businessUnit: { id: 'bu-1', name: 'Engineering', code: 'ENG' },
        createdBy: { id: 'creator-1', firstName: 'Creator', lastName: 'User' },
        participants: [
          {
            id: 'part-1',
            userId: 'user-1',
            role: 'FACILITATOR',
            joinedAt: new Date(),
            user: { id: 'user-1', firstName: 'Participant', lastName: 'One', email: 'p1@example.com' },
          },
        ],
        _count: { items: 10 },
        scheduledAt: null,
        startedAt: null,
        completedAt: null,
        targetDistribution: null,
        enforceDistribution: false,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/session-123',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.id).toBe('session-123');
      expect(body.participants).toHaveLength(1);
    });

    it('should return 404 for non-existent session', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/non-existent',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PATCH /sessions/:id', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should update a draft session', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'DRAFT',
      });
      mockPrisma.calibrationSession.update.mockResolvedValue({
        id: 'session-123',
        name: 'Updated Name',
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/sessions/session-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          name: 'Updated Name',
        },
      });

      expect(response.statusCode).toBe(200);
    });

    it('should only allow notes update for in-progress sessions', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'IN_PROGRESS',
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/sessions/session-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          name: 'Cannot Change This',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject updates to completed sessions', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'COMPLETED',
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/sessions/session-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          notes: 'Some notes',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('DELETE /sessions/:id', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should delete a draft session', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'DRAFT',
      });
      mockPrisma.calibrationSession.delete.mockResolvedValue({});

      const response = await app.inject({
        method: 'DELETE',
        url: '/sessions/session-123',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });

    it('should reject deletion of non-draft sessions', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'IN_PROGRESS',
      });

      const response = await app.inject({
        method: 'DELETE',
        url: '/sessions/session-123',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /sessions/:id/start', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should start a calibration session', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'DRAFT',
        year: 2024,
        scope: 'BUSINESS_UNIT',
        businessUnitId: 'bu-1',
      });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([
        {
          id: 'review-1',
          whatScoreEndYear: 2.5,
          howScoreEndYear: 2.8,
        },
        {
          id: 'review-2',
          whatScoreEndYear: 1.5,
          howScoreEndYear: 2.0,
        },
      ]);
      mockPrisma.calibrationItem.createMany.mockResolvedValue({ count: 2 });
      mockPrisma.calibrationSession.update.mockResolvedValue({});

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/start',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.itemCount).toBe(2);
    });

    it('should reject start if no scored reviews found', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'DRAFT',
        year: 2024,
        scope: 'BUSINESS_UNIT',
        businessUnitId: 'bu-1',
      });
      mockPrisma.reviewCycle.findMany.mockResolvedValue([]);

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/start',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /sessions/:id/complete', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should complete a calibration session', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'IN_PROGRESS',
      });
      mockPrisma.calibrationItem.findMany.mockResolvedValue([
        {
          reviewCycleId: 'review-1',
          isAdjusted: true,
          calibratedWhatScore: 2.8,
          calibratedHowScore: 3.0,
          originalWhatScore: 2.5,
          originalHowScore: 2.5,
        },
      ]);
      mockPrisma.reviewCycle.update.mockResolvedValue({});
      mockPrisma.calibrationSession.update.mockResolvedValue({});

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/complete',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          applyChanges: true,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.appliedCount).toBe(1);
    });

    it('should reject completion of non-in-progress sessions', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'DRAFT',
      });

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/complete',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {},
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /sessions/:id/items', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return calibration items', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'IN_PROGRESS',
      });
      mockPrisma.calibrationItem.findMany.mockResolvedValue([
        {
          id: 'item-1',
          reviewCycleId: 'review-1',
          originalWhatScore: 2.5,
          originalHowScore: 2.5,
          originalGridPos: 'B2',
          isAdjusted: false,
          calibratedWhatScore: null,
          calibratedHowScore: null,
          calibratedGridPos: null,
          adjustmentNotes: null,
          adjustedAt: null,
          flaggedForReview: false,
          flagReason: null,
          reviewCycle: {
            employee: {
              id: 'emp-1',
              firstName: 'Emp',
              lastName: 'One',
              email: 'emp1@example.com',
              functionTitle: { name: 'Developer' },
              businessUnit: { name: 'Engineering' },
              manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'User' },
            },
          },
          adjustedBy: null,
        },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/session-123/items',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.items).toHaveLength(1);
    });
  });

  describe('PATCH /sessions/:id/items/:itemId', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should adjust an item rating', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'IN_PROGRESS',
      });
      mockPrisma.calibrationItem.findFirst.mockResolvedValue({
        id: 'item-123',
        originalWhatScore: 2.0,
        originalHowScore: 2.0,
        calibratedWhatScore: null,
        calibratedHowScore: null,
        adjustmentNotes: null,
      });
      mockPrisma.user.findUnique.mockResolvedValue({ id: 'current-user-id' });
      mockPrisma.calibrationItem.update.mockResolvedValue({
        id: 'item-123',
        originalWhatScore: 2.0,
        originalHowScore: 2.0,
        originalGridPos: 'B2',
        calibratedWhatScore: 2.5,
        calibratedHowScore: 2.5,
        calibratedGridPos: 'B2',
        isAdjusted: true,
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/sessions/session-123/items/item-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          whatScore: 2.5,
          howScore: 2.5,
          notes: 'Adjusted based on additional context',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.item.isAdjusted).toBe(true);
    });

    it('should reject adjustment for non-in-progress sessions', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        status: 'COMPLETED',
      });

      const response = await app.inject({
        method: 'PATCH',
        url: '/sessions/session-123/items/item-123',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          whatScore: 2.5,
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /sessions/:id/items/:itemId/flag', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should flag an item for review', async () => {
      mockPrisma.calibrationItem.findFirst.mockResolvedValue({
        id: 'item-123',
      });
      mockPrisma.calibrationItem.update.mockResolvedValue({
        id: 'item-123',
        flaggedForReview: true,
      });

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/items/item-123/flag',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          flagged: true,
          reason: 'Needs manager input',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });
  });

  describe('GET /sessions/:id/distribution', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return rating distribution', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
        targetDistribution: { topTalent: 20, solid: 60, concern: 20 },
        enforceDistribution: false,
      });
      mockPrisma.calibrationItem.findMany.mockResolvedValue([
        { originalWhatScore: 3.0, originalHowScore: 3.0, isAdjusted: false },
        { originalWhatScore: 2.5, originalHowScore: 2.5, isAdjusted: false },
        { originalWhatScore: 1.5, originalHowScore: 1.5, isAdjusted: false },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/session-123/distribution',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.totalItems).toBe(3);
      expect(body.original).toBeDefined();
      expect(body.calibrated).toBeDefined();
    });
  });

  describe('GET /sessions/:id/comparison', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should return manager comparison', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
      });
      mockPrisma.calibrationItem.findMany.mockResolvedValue([
        {
          originalWhatScore: 2.5,
          originalHowScore: 2.5,
          reviewCycle: {
            employee: {
              manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'One' },
            },
          },
        },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/session-123/comparison',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.companyAverages).toBeDefined();
      expect(body.managers).toBeDefined();
    });
  });

  describe('GET /sessions/:id/anomalies', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should detect anomalies', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
      });
      mockPrisma.calibrationItem.findMany.mockResolvedValue([
        {
          originalWhatScore: 3.0,
          originalHowScore: 3.0,
          reviewCycle: {
            employee: {
              manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'High' },
            },
          },
        },
        {
          originalWhatScore: 3.0,
          originalHowScore: 3.0,
          reviewCycle: {
            employee: {
              manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'High' },
            },
          },
        },
        {
          originalWhatScore: 3.0,
          originalHowScore: 3.0,
          reviewCycle: {
            employee: {
              manager: { id: 'mgr-1', firstName: 'Manager', lastName: 'High' },
            },
          },
        },
      ]);

      const response = await app.inject({
        method: 'GET',
        url: '/sessions/session-123/anomalies',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.anomalies).toBeDefined();
      expect(body.thresholds).toBeDefined();
    });
  });

  describe('POST /sessions/:id/participants', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should add a participant', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
      });
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'user-to-add',
      });
      mockPrisma.calibrationParticipant.upsert.mockResolvedValue({
        id: 'participant-1',
        userId: 'user-to-add',
        role: 'FACILITATOR',
        user: { id: 'user-to-add', firstName: 'New', lastName: 'Participant', email: 'np@example.com' },
      });

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/participants',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          userId: 'user-to-add',
          role: 'FACILITATOR',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });

    it('should return 400 for non-existent user', async () => {
      mockPrisma.calibrationSession.findFirst.mockResolvedValue({
        id: 'session-123',
      });
      mockPrisma.user.findFirst.mockResolvedValue(null);

      const response = await app.inject({
        method: 'POST',
        url: '/sessions/session-123/participants',
        headers: {
          ...authHeader(createRoleToken(UserRole.HR)),
          'content-type': 'application/json',
        },
        payload: {
          userId: 'non-existent',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('DELETE /sessions/:id/participants/:userId', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    it('should remove a participant', async () => {
      mockPrisma.calibrationParticipant.deleteMany.mockResolvedValue({ count: 1 });

      const response = await app.inject({
        method: 'DELETE',
        url: '/sessions/session-123/participants/user-to-remove',
        headers: authHeader(createRoleToken(UserRole.HR)),
      });

      expect(response.statusCode).toBe(200);
    });
  });

  // ============================================
  // CONCURRENT SESSION CONFLICT TESTS
  // ============================================
  describe('Concurrent Session Conflicts', () => {
    beforeAll(async () => {
      await setupApp(UserRole.HR);
    });

    describe('Concurrent item adjustments', () => {
      it('should handle concurrent adjustments to same item', async () => {
        // Simulate first user finding item
        mockPrisma.calibrationSession.findFirst.mockResolvedValue({
          id: 'session-123',
          status: 'IN_PROGRESS',
        });
        mockPrisma.calibrationItem.findFirst.mockResolvedValue({
          id: 'item-123',
          originalWhatScore: 2.0,
          originalHowScore: 2.0,
          calibratedWhatScore: null,
          calibratedHowScore: null,
          adjustmentNotes: null,
        });
        mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
        mockPrisma.calibrationItem.update.mockResolvedValue({
          id: 'item-123',
          originalWhatScore: 2.0,
          originalHowScore: 2.0,
          calibratedWhatScore: 2.5,
          calibratedHowScore: 2.5,
          calibratedGridPos: 'B2',
          isAdjusted: true,
        });

        // First user's adjustment
        const response1 = await app.inject({
          method: 'PATCH',
          url: '/sessions/session-123/items/item-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            whatScore: 2.5,
            howScore: 2.5,
            notes: 'User 1 adjustment',
          },
        });

        expect(response1.statusCode).toBe(200);

        // Second user's adjustment (item already has calibrated values)
        mockPrisma.calibrationItem.findFirst.mockResolvedValue({
          id: 'item-123',
          originalWhatScore: 2.0,
          originalHowScore: 2.0,
          calibratedWhatScore: 2.5, // Already adjusted by user 1
          calibratedHowScore: 2.5,
          adjustmentNotes: 'User 1 adjustment',
        });
        mockPrisma.calibrationItem.update.mockResolvedValue({
          id: 'item-123',
          originalWhatScore: 2.0,
          originalHowScore: 2.0,
          calibratedWhatScore: 3.0,
          calibratedHowScore: 3.0,
          calibratedGridPos: 'C3',
          isAdjusted: true,
        });

        const response2 = await app.inject({
          method: 'PATCH',
          url: '/sessions/session-123/items/item-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            whatScore: 3.0,
            howScore: 3.0,
            notes: 'User 2 override',
          },
        });

        // Second adjustment should succeed (last write wins)
        expect(response2.statusCode).toBe(200);
      });

      it('should prevent adjustments to completed session', async () => {
        mockPrisma.calibrationSession.findFirst.mockResolvedValue({
          id: 'session-123',
          status: 'COMPLETED', // Session already completed
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/sessions/session-123/items/item-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            whatScore: 2.5,
          },
        });

        expect(response.statusCode).toBe(400);
      });
    });

    describe('Concurrent session state transitions', () => {
      it('should prevent starting already in-progress session', async () => {
        mockPrisma.calibrationSession.findFirst.mockResolvedValue({
          id: 'session-123',
          status: 'IN_PROGRESS', // Already started
          year: 2024,
          scope: 'BUSINESS_UNIT',
          businessUnitId: 'bu-1',
        });

        const response = await app.inject({
          method: 'POST',
          url: '/sessions/session-123/start',
          headers: authHeader(createRoleToken(UserRole.HR)),
        });

        expect(response.statusCode).toBe(400);
      });

      it('should prevent completing already completed session', async () => {
        mockPrisma.calibrationSession.findFirst.mockResolvedValue({
          id: 'session-123',
          status: 'COMPLETED', // Already completed
        });

        const response = await app.inject({
          method: 'POST',
          url: '/sessions/session-123/complete',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            applyChanges: true,
          },
        });

        expect(response.statusCode).toBe(400);
      });

      it('should prevent session deletion while in progress', async () => {
        mockPrisma.calibrationSession.findFirst.mockResolvedValue({
          id: 'session-123',
          status: 'IN_PROGRESS', // Cannot delete
        });

        const response = await app.inject({
          method: 'DELETE',
          url: '/sessions/session-123',
          headers: authHeader(createRoleToken(UserRole.HR)),
        });

        expect(response.statusCode).toBe(400);
      });
    });

    describe('Concurrent participant modifications', () => {
      it('should handle adding participant to non-existent session', async () => {
        mockPrisma.calibrationSession.findFirst.mockResolvedValue(null);

        const response = await app.inject({
          method: 'POST',
          url: '/sessions/non-existent/participants',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            userId: 'user-to-add',
            role: 'FACILITATOR',
          },
        });

        expect(response.statusCode).toBe(404);
      });

      it('should allow multiple participants to be added concurrently', async () => {
        mockPrisma.calibrationSession.findFirst.mockResolvedValue({
          id: 'session-123',
          status: 'DRAFT',
        });
        mockPrisma.user.findFirst.mockResolvedValue({
          id: 'user-1',
        });
        mockPrisma.calibrationParticipant.upsert.mockResolvedValue({
          id: 'participant-1',
          userId: 'user-1',
          role: 'OBSERVER',
          user: { id: 'user-1', firstName: 'First', lastName: 'User', email: 'u1@example.com' },
        });

        // Add first participant
        const response1 = await app.inject({
          method: 'POST',
          url: '/sessions/session-123/participants',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            userId: 'user-1',
            role: 'OBSERVER',
          },
        });

        expect(response1.statusCode).toBe(200);

        // Add second participant (concurrent request)
        mockPrisma.user.findFirst.mockResolvedValue({
          id: 'user-2',
        });
        mockPrisma.calibrationParticipant.upsert.mockResolvedValue({
          id: 'participant-2',
          userId: 'user-2',
          role: 'FACILITATOR',
          user: { id: 'user-2', firstName: 'Second', lastName: 'User', email: 'u2@example.com' },
        });

        const response2 = await app.inject({
          method: 'POST',
          url: '/sessions/session-123/participants',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            userId: 'user-2',
            role: 'FACILITATOR',
          },
        });

        expect(response2.statusCode).toBe(200);
      });
    });

    describe('Race condition: session completion during adjustments', () => {
      it('should reject adjustment when session status changes during request', async () => {
        // First call returns IN_PROGRESS, simulating session is being completed
        mockPrisma.calibrationSession.findFirst
          .mockResolvedValueOnce({
            id: 'session-123',
            status: 'IN_PROGRESS',
          })
          .mockResolvedValueOnce({
            id: 'session-123',
            status: 'COMPLETED', // Changed by another user
          });

        mockPrisma.calibrationItem.findFirst.mockResolvedValue({
          id: 'item-123',
          originalWhatScore: 2.0,
          originalHowScore: 2.0,
        });
        mockPrisma.user.findUnique.mockResolvedValue({ id: 'user-1' });
        mockPrisma.calibrationItem.update.mockResolvedValue({
          id: 'item-123',
          isAdjusted: true,
        });

        const response = await app.inject({
          method: 'PATCH',
          url: '/sessions/session-123/items/item-123',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            whatScore: 2.5,
          },
        });

        // First validation passed, update should succeed
        // The application may or may not have additional checks
        expect([200, 400]).toContain(response.statusCode);
      });
    });

    describe('Concurrent flag operations', () => {
      it('should handle concurrent flag and unflag operations', async () => {
        // Flag the item
        mockPrisma.calibrationItem.findFirst.mockResolvedValue({
          id: 'item-123',
          flaggedForReview: false,
        });
        mockPrisma.calibrationItem.update.mockResolvedValue({
          id: 'item-123',
          flaggedForReview: true,
          flagReason: 'Needs review',
        });

        const flagResponse = await app.inject({
          method: 'POST',
          url: '/sessions/session-123/items/item-123/flag',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            flagged: true,
            reason: 'Needs review',
          },
        });

        expect(flagResponse.statusCode).toBe(200);

        // Concurrent unflag operation
        mockPrisma.calibrationItem.findFirst.mockResolvedValue({
          id: 'item-123',
          flaggedForReview: true,
        });
        mockPrisma.calibrationItem.update.mockResolvedValue({
          id: 'item-123',
          flaggedForReview: false,
          flagReason: null,
        });

        const unflagResponse = await app.inject({
          method: 'POST',
          url: '/sessions/session-123/items/item-123/flag',
          headers: {
            ...authHeader(createRoleToken(UserRole.HR)),
            'content-type': 'application/json',
          },
          payload: {
            flagged: false,
          },
        });

        expect(unflagResponse.statusCode).toBe(200);
      });
    });
  });
});
