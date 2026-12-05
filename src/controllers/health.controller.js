import { HealthService } from '../services/health.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export class HealthController {
  static check = asyncHandler(async (_req, res) => {
    const data = HealthService.getLivenessStatus();

    return ApiResponse.success(res, {
      message: 'Service is healthy',
      data,
    });
  });

  static readiness = asyncHandler(async (_req, res) => {
    try {
      const data = await HealthService.getReadinessStatus();

      return ApiResponse.success(res, {
        message: 'Service and database are ready',
        data,
      });
    } catch {
      return ApiResponse.error(res, {
        statusCode: 503,
        message: 'Database connection unavailable',
      });
    }
  });
}
