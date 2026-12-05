import { prisma } from '../config/database.js';

export class HealthRepository {
  static async pingDatabase() {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  }
}
