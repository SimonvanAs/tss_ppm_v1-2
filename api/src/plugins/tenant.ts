import { FastifyInstance, FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import fp from 'fastify-plugin';
import { UserRole } from './auth.js';

// Tenant context for multi-tenancy
export interface TenantContext {
  opcoId: string;
  isSuperAdmin: boolean;
  hasGroupAccess: boolean; // Cross-OpCo visibility for Admins managing multiple OpCos
}

declare module 'fastify' {
  interface FastifyRequest {
    tenant: TenantContext;
  }
}

const tenantPluginCallback: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  // Add hook to set tenant context after authentication
  fastify.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    // Skip if no user (public routes)
    if (!request.user) {
      return;
    }

    // Admins with groupAccess can act as super admins (cross-OpCo access)
    const isSuperAdmin = request.user.role === UserRole.ADMIN && request.user.groupAccess;
    const hasGroupAccess = request.user.groupAccess || false;

    // Super admins and users with groupAccess can access any tenant via query param
    let opcoId = request.user.opcoId;

    if ((isSuperAdmin || hasGroupAccess) && request.query) {
      const query = request.query as Record<string, string>;
      if (query.opcoId) {
        opcoId = query.opcoId;
      }
    }

    if (!opcoId && !isSuperAdmin && !hasGroupAccess) {
      reply.status(403).send({
        error: {
          message: 'User is not associated with an OpCo',
          statusCode: 403,
        },
      });
      return;
    }

    request.tenant = {
      opcoId: opcoId || '',
      isSuperAdmin,
      hasGroupAccess,
    };
  });
};

export const tenantPlugin = fp(tenantPluginCallback, {
  name: 'tenant',
  dependencies: ['auth'],
});

// Helper to build tenant-scoped Prisma query filter
export const withTenantFilter = (request: FastifyRequest) => {
  // Handle case where tenant context isn't set (shouldn't happen in protected routes)
  if (!request.tenant) {
    // Fall back to user's opcoId if available
    if (request.user?.opcoId) {
      return { opcoId: request.user.opcoId };
    }
    // Return impossible filter to prevent data leakage
    return { opcoId: '__NO_TENANT__' };
  }
  // Super admin or user with groupAccess without specific opco - return empty filter (all data)
  if ((request.tenant.isSuperAdmin || request.tenant.hasGroupAccess) && !request.tenant.opcoId) {
    return {};
  }
  return { opcoId: request.tenant.opcoId };
};
