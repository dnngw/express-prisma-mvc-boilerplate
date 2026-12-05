import { HealthService } from '../services/health.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiView } from '../views/api.view.js';

export class HealthController {
  static check = asyncHandler(async (_req, res) => {
    const data = HealthService.getLivenessStatus();

    return ApiView.success(res, {
      message: 'Service is healthy',
      data,
    });
  });

  static readiness = asyncHandler(async (_req, res) => {
    try {
      const data = await HealthService.getReadinessStatus();

      return ApiView.success(res, {
        message: 'Service and database are ready',
        data,
      });
    } catch {
      return ApiView.error(res, {
        statusCode: 503,
        message: 'Database connection unavailable',
      });
    }
  });
}
