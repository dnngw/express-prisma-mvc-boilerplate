import { env } from '../config/env.js';
import { HealthRepository } from '../repositories/health.repository.js';

export class HealthService {
  static getLivenessStatus() {
    return {
      service: env.APP_NAME,
      environment: env.NODE_ENV,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  static async getReadinessStatus() {
    await HealthRepository.pingDatabase();
    return {
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}
