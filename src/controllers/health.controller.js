import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiView } from '../views/api.view.js';

export class HealthController {
  static check = asyncHandler(async (_req, res) => {
    return ApiView.success(res, {
      message: 'Service is healthy',
      data: {
        service: env.APP_NAME,
        environment: env.NODE_ENV,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  });

  static readiness = asyncHandler(async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;

      return ApiView.success(res, {
        message: 'Service and database are ready',
        data: {
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
      });
    } catch {
      return ApiView.error(res, {
        statusCode: 503,
        message: 'Database connection unavailable',
      });
    }
  });
}
