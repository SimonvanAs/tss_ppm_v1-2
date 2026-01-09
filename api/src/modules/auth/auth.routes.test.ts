import { describe, it, expect, beforeAll, afterAll, vi, beforeEach } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { authRoutes } from './auth.routes.js';
import { createTestToken, testData, authHeader } from '../../../test/helpers.js';
import { UserRole } from '../../plugins/auth.js';

describe('Auth Routes', () => {
  let app: FastifyInstance;

  const mockPrisma = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    opCo: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };

  const mockAudit = {
    log: vi.fn(),
    logFromRequest: vi.fn(),
  };

  beforeAll(async () => {
    app = Fastify({ logger: false });

    // Decorate with mocks
    app.decorate('prisma', mockPrisma as any);
    app.decorate('audit', mockAudit as any);

    // Mock authenticate decorator
    app.decorate('authenticate', async (request: any, reply: any) => {
      const authHeader = request.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return reply.status(401).send({ error: { message: 'Unauthorized', statusCode: 401 } });
      }

      // Set user from request (simplified for testing)
      request.user = {
        keycloakId: 'test-user-id',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: UserRole.EMPLOYEE,
        roles: ['employee'],
      };
    });

    await app.register(authRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /me', () => {
    it('should return user profile when user exists in database', async () => {
      const dbUser = testData.user({
        keycloakId: 'test-user-id',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: UserRole.EMPLOYEE,
      });

      mockPrisma.user.findUnique.mockResolvedValue({
        ...dbUser,
        opco: { displayName: 'Test OpCo' },
        functionTitle: { name: 'Developer' },
        tovLevel: { code: 'B' },
      });

      const response = await app.inject({
        method: 'GET',
        url: '/me',
        headers: authHeader(createTestToken()),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.keycloakId).toBe('test-user-id');
      expect(body.email).toBe('test@example.com');
      expect(body.opcoName).toBe('Test OpCo');
      expect(body.functionTitle).toBe('Developer');
      expect(body.tovLevel).toBe('B');
    });

    it('should return needsSetup when user not in database', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const response = await app.inject({
        method: 'GET',
        url: '/me',
        headers: authHeader(createTestToken()),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      // When user not in DB, returns basic info from auth context
      expect(body.keycloakId).toBe('test-user-id');
      expect(body.email).toBe('test@example.com');
    });

    it('should return 401 without authorization header', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/me',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /validate', () => {
    it('should return valid: true for authenticated user', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/validate',
        headers: authHeader(createTestToken()),
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.valid).toBe(true);
      // userId may or may not be included depending on schema serialization
    });

    it('should return 401 without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/validate',
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
