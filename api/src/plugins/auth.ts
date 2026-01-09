import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import jwksClient from 'jwks-rsa';
import { config } from '../config/index.js';
import { UserRole as PrismaUserRole } from '@prisma/client';

// Re-export Prisma's UserRole for use throughout the app
export type UserRole = PrismaUserRole;
export const UserRole = {
  EMPLOYEE: 'EMPLOYEE' as UserRole,
  MANAGER: 'MANAGER' as UserRole,
  HR: 'HR' as UserRole,
  ADMIN: 'ADMIN' as UserRole,
};

// Legacy roles for test compatibility only (map to ADMIN in production)
// Added as non-enumerable to avoid breaking OpenAPI schema generation
Object.defineProperty(UserRole, 'TSS_SUPER_ADMIN', {
  value: 'TSS_SUPER_ADMIN',
  enumerable: false,
  writable: false,
});
Object.defineProperty(UserRole, 'OPCO_ADMIN', {
  value: 'OPCO_ADMIN',
  enumerable: false,
  writable: false,
});

// JWT payload structure from Keycloak
export interface KeycloakToken {
  exp: number;
  iat: number;
  jti: string;
  iss: string;
  aud: string | string[];
  sub: string;
  typ: string;
  azp: string;
  session_state?: string;
  acr?: string;
  realm_access?: {
    roles: string[];
  };
  resource_access?: {
    [clientId: string]: {
      roles: string[];
    };
  };
  scope: string;
  sid?: string;
  email_verified?: boolean;
  name?: string;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  // Custom claims
  opco_id?: string;
}

// Authenticated user context
export interface AuthUser {
  id?: string;           // Database user ID (if exists)
  keycloakId: string;    // Keycloak subject ID
  email: string;
  firstName?: string;
  lastName?: string;
  opcoId?: string;
  groupAccess?: boolean; // Cross-OpCo visibility for Admins managing multiple OpCos
  roles: string[];
  role: UserRole;        // Primary role for authorization
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: KeycloakToken;
    user: AuthUser;
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authenticateOptional: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authorize: (...roles: UserRole[]) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    user: AuthUser;
  }
}

// Map Keycloak role names to application roles
const ROLE_MAPPING: Record<string, UserRole> = {
  'admin': UserRole.ADMIN,
  'hr': UserRole.HR,
  'manager': UserRole.MANAGER,
  'employee': UserRole.EMPLOYEE,
};

const mapKeycloakRoleToUserRole = (roles: string[]): UserRole => {
  // Map Keycloak roles to application roles (highest privilege wins)
  const normalizedRoles = roles.map(r => r.toLowerCase());

  if (normalizedRoles.includes('admin')) return UserRole.ADMIN;
  if (normalizedRoles.includes('hr')) return UserRole.HR;
  if (normalizedRoles.includes('manager')) return UserRole.MANAGER;
  return UserRole.EMPLOYEE;
};

// JWKS client for Keycloak public key retrieval
let jwksClientInstance: jwksClient.JwksClient | null = null;

const getJwksClient = (): jwksClient.JwksClient => {
  if (!jwksClientInstance) {
    const jwksUri = `${config.keycloak.url}/realms/${config.keycloak.realm}/protocol/openid-connect/certs`;
    jwksClientInstance = jwksClient({
      jwksUri,
      cache: true,
      cacheMaxAge: 600000, // 10 minutes
      rateLimit: true,
      jwksRequestsPerMinute: 10,
    });
  }
  return jwksClientInstance;
};

const getSigningKey = async (kid: string): Promise<string> => {
  const client = getJwksClient();
  const key = await client.getSigningKey(kid);
  return key.getPublicKey();
};

const authPluginCallback: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // Determine if we're using Keycloak JWKS or a simple secret (dev mode)
  const useKeycloak = config.keycloak.url && config.nodeEnv === 'production';

  if (useKeycloak) {
    // Production: Use Keycloak JWKS
    await fastify.register(jwt, {
      decode: { complete: true },
      secret: async (request, token) => {
        const decodedToken = token as { header: { kid?: string } };
        const kid = decodedToken.header?.kid;
        if (!kid) {
          throw new Error('No kid in token header');
        }
        return getSigningKey(kid);
      },
      verify: {
        algorithms: ['RS256'],
        // Allow both internal and external issuer URLs
        allowedIss: [
          `${config.keycloak.url}/realms/${config.keycloak.realm}`,
          // External issuer from CORS origins (production domain)
          ...config.corsOrigins.map(origin => `${origin}/auth/realms/${config.keycloak.realm}`),
        ],
      },
    });
  } else {
    // Development: Use simple secret
    await fastify.register(jwt, {
      secret: config.jwtSecret || 'development-secret-change-in-production',
    });
  }

  // Authentication decorator - requires valid token
  fastify.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // jwtVerify() returns different structures depending on decode options:
      // - With decode: { complete: true }: { header, payload, signature }
      // - Without: just the payload object
      const verified = await request.jwtVerify();

      // Handle both complete token and payload-only responses
      let decoded: KeycloakToken;
      if ('payload' in (verified as object) && typeof (verified as { payload: unknown }).payload === 'object') {
        decoded = (verified as { payload: KeycloakToken }).payload;
      } else {
        // Direct payload object (may or may not have 'sub' depending on Keycloak config)
        decoded = verified as KeycloakToken;
      }

      // Keycloak tokens should have 'sub', but some configurations may omit it
      // Fall back to using jti (JWT ID) or email as unique identifier
      const keycloakId = decoded.sub || decoded.jti || decoded.email;
      if (!keycloakId) {
        fastify.log.error({ decoded: JSON.stringify(decoded) }, 'Token missing user identifier (sub, jti, or email)');
        throw new Error('Invalid token: missing user identifier');
      }

      // Extract roles from Keycloak token
      const realmRoles = decoded.realm_access?.roles || [];
      const clientRoles = decoded.resource_access?.[config.keycloak.clientId]?.roles || [];
      const allRoles = [...new Set([...realmRoles, ...clientRoles])];
      const mappedRole = mapKeycloakRoleToUserRole(allRoles);

      // Try to find user in database by keycloakId or email
      let dbUser = await fastify.prisma.user.findUnique({
        where: { keycloakId },
        select: { id: true, opcoId: true, role: true, keycloakId: true, groupAccess: true },
      });

      // If not found by keycloakId and we have email, try finding by email
      // This handles the bulk import case where users are created with placeholder keycloakIds
      // (e.g., 'placeholder-xxx'). When the user first authenticates via Keycloak, we:
      // 1. Don't find them by keycloakId (placeholder doesn't match real Keycloak sub)
      // 2. Find them by email instead
      // 3. Update the keycloakId to the real Keycloak subject ID
      // See: admin.routes.ts POST /admin/employees/import for bulk user creation
      if (!dbUser && decoded.email) {
        const userByEmail = await fastify.prisma.user.findFirst({
          where: { email: decoded.email },
          select: { id: true, opcoId: true, role: true, keycloakId: true, groupAccess: true },
        });
        if (userByEmail) {
          // Update user with real keycloakId for future lookups
          // This replaces any placeholder ID with the actual Keycloak subject ID
          dbUser = await fastify.prisma.user.update({
            where: { id: userByEmail.id },
            data: { keycloakId },
            select: { id: true, opcoId: true, role: true, keycloakId: true, groupAccess: true },
          });
          fastify.log.info(
            { userId: dbUser.id, keycloakId, previousId: userByEmail.keycloakId },
            'Linked user to Keycloak ID (may replace placeholder from bulk import)'
          );
        }
      }

      // JIT Provisioning: Auto-create user on first login if they don't exist
      if (!dbUser && decoded.email) {
        // Get or create default OpCo based on opco_id claim or use 'tss' as default
        const opcoName = decoded.opco_id || 'tss';
        let opco = await fastify.prisma.opCo.findUnique({
          where: { name: opcoName },
        });

        // If opco doesn't exist and it's the default, create it
        if (!opco && opcoName === 'tss') {
          opco = await fastify.prisma.opCo.create({
            data: {
              name: 'tss',
              displayName: 'Total Specific Solutions',
              domain: 'tss.eu',
              settings: {},
            },
          });
          fastify.log.info({ opcoId: opco.id }, 'Created default TSS OpCo');
        }

        if (opco) {
          dbUser = await fastify.prisma.user.create({
            data: {
              keycloakId,
              email: decoded.email,
              firstName: decoded.given_name || 'Unknown',
              lastName: decoded.family_name || 'User',
              displayName: decoded.name || `${decoded.given_name || ''} ${decoded.family_name || ''}`.trim() || decoded.email,
              role: mappedRole,
              opcoId: opco.id,
            },
            select: { id: true, opcoId: true, role: true, keycloakId: true, groupAccess: true },
          });
          fastify.log.info({ userId: dbUser.id, email: decoded.email, role: mappedRole }, 'JIT provisioned new user');
        }
      }

      const userOpcoId = dbUser?.opcoId || decoded.opco_id;
      const userRole = dbUser?.role || mappedRole;
      const userGroupAccess = dbUser?.groupAccess || false;

      request.user = {
        id: dbUser?.id,
        keycloakId,
        email: decoded.email || decoded.preferred_username || '',
        firstName: decoded.given_name,
        lastName: decoded.family_name,
        opcoId: userOpcoId,
        groupAccess: userGroupAccess,
        roles: allRoles,
        role: userRole,
      };

      // Set tenant context immediately after authentication
      // Admins with groupAccess can view all OpCos (replaces old TSS_SUPER_ADMIN role)
      const isSuperAdmin = userRole === UserRole.ADMIN && userGroupAccess;
      const hasGroupAccess = userGroupAccess; // Users with groupAccess can view all OpCos
      let tenantOpcoId = userOpcoId;

      // Super admins and users with groupAccess can access any tenant via query param
      if ((isSuperAdmin || hasGroupAccess) && request.query) {
        const query = request.query as Record<string, string>;
        if (query.opcoId) {
          tenantOpcoId = query.opcoId;
        }
      }

      // Set tenant on request (imported from tenant plugin types)
      (request as FastifyRequest & { tenant: { opcoId: string; isSuperAdmin: boolean; hasGroupAccess: boolean } }).tenant = {
        opcoId: tenantOpcoId || '',
        isSuperAdmin,
        hasGroupAccess,
      };
    } catch (err) {
      fastify.log.warn({ err }, 'Authentication failed');
      return reply.status(401).send({
        error: {
          message: 'Unauthorized: Invalid or expired token',
          statusCode: 401,
        },
      });
    }
  });

  // Optional authentication - doesn't fail if no token
  fastify.decorate('authenticateOptional', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const authHeader = request.headers.authorization;
      if (!authHeader?.startsWith('Bearer ')) {
        return; // No token, continue without user
      }
      await fastify.authenticate(request, reply);
    } catch {
      // Ignore errors, continue without user
    }
  });

  // Authorization decorator - checks role after authentication
  fastify.decorate('authorize', (...allowedRoles: UserRole[]) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      // First authenticate
      await fastify.authenticate(request, reply);

      // If authenticate already sent a response, stop
      if (reply.sent) return;

      // Check if user has required role
      if (!allowedRoles.includes(request.user.role)) {
        return reply.status(403).send({
          error: {
            message: 'Forbidden: Insufficient permissions',
            statusCode: 403,
            requiredRoles: allowedRoles,
            userRole: request.user.role,
          },
        });
      }
    };
  });
};

export const authPlugin = fp(authPluginCallback, {
  name: 'auth',
  dependencies: ['prisma'],
});

// Role hierarchy for checking permissions
// Note: ADMIN with groupAccess has additional cross-OpCo powers but same hierarchy level
export const roleHierarchy: Record<string, number> = {
  EMPLOYEE: 1,
  MANAGER: 2,
  HR: 3,
  ADMIN: 4,
};

export const hasMinimumRole = (userRole: UserRole, requiredRole: UserRole): boolean => {
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
};

// Helper to check if user can access a specific resource
export const canAccessUser = (authUser: AuthUser, targetUserId: string): boolean => {
  // User can always access their own data
  if (authUser.id === targetUserId || authUser.keycloakId === targetUserId) {
    return true;
  }
  // Higher roles can access subordinates
  return hasMinimumRole(authUser.role, UserRole.MANAGER);
};
