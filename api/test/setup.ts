/**
 * Test setup file for API tests
 * Sets up mocks and test environment
 */

import { vi, beforeAll, afterAll, beforeEach } from 'vitest';

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.KEYCLOAK_URL = 'http://localhost:8080';
process.env.KEYCLOAK_REALM = 'test-realm';
process.env.KEYCLOAK_CLIENT_ID = 'test-client';
process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
process.env.CORS_ORIGINS = 'http://localhost:5173';
process.env.LOG_LEVEL = 'error';

// Mock Prisma Client and enums
vi.mock('@prisma/client', () => {
  // Mock enums
  const UserRole = {
    EMPLOYEE: 'EMPLOYEE',
    MANAGER: 'MANAGER',
    HR: 'HR',
    ADMIN: 'ADMIN',
  };

  const CalibrationStatus = {
    DRAFT: 'DRAFT',
    SCHEDULED: 'SCHEDULED',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
  };

  const CalibrationScope = {
    MANAGER: 'MANAGER',
    BUSINESS_UNIT: 'BUSINESS_UNIT',
    COMPANY: 'COMPANY',
  };

  const CalibrationParticipantRole = {
    FACILITATOR: 'FACILITATOR',
    REVIEWER: 'REVIEWER',
    OBSERVER: 'OBSERVER',
  };

  const ReviewStatus = {
    DRAFT: 'DRAFT',
    GOAL_SETTING: 'GOAL_SETTING',
    MID_YEAR_REVIEW: 'MID_YEAR_REVIEW',
    END_YEAR_REVIEW: 'END_YEAR_REVIEW',
    PENDING_EMPLOYEE_SIGNATURE: 'PENDING_EMPLOYEE_SIGNATURE',
    PENDING_MANAGER_SIGNATURE: 'PENDING_MANAGER_SIGNATURE',
    COMPLETED: 'COMPLETED',
  };

  const CycleStatus = {
    DRAFT: 'DRAFT',
    GOAL_SETTING: 'GOAL_SETTING',
    GOAL_SETTING_COMPLETE: 'GOAL_SETTING_COMPLETE',
    MID_YEAR_REVIEW: 'MID_YEAR_REVIEW',
    MID_YEAR_COMPLETE: 'MID_YEAR_COMPLETE',
    END_YEAR_REVIEW: 'END_YEAR_REVIEW',
    PENDING_EMPLOYEE_SIGNATURE: 'PENDING_EMPLOYEE_SIGNATURE',
    PENDING_MANAGER_SIGNATURE: 'PENDING_MANAGER_SIGNATURE',
    COMPLETED: 'COMPLETED',
  };

  const mockPrismaClient = {
    $connect: vi.fn(),
    $disconnect: vi.fn(),
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    opCo: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    review: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    goal: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      delete: vi.fn(),
      aggregate: vi.fn(),
    },
    competencyScore: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
    },
    competencyLevel: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    functionTitle: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    tovLevel: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    goalChangeRequest: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    calibrationSession: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    calibrationItem: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    calibrationParticipant: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      upsert: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(),
    },
    businessUnit: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    reviewCycle: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    reviewStage: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    team: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  return {
    PrismaClient: vi.fn(() => mockPrismaClient),
    UserRole,
    CalibrationStatus,
    CalibrationScope,
    CalibrationParticipantRole,
    ReviewStatus,
    CycleStatus,
  };
});

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks();
});
