import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/index.js';
import { env } from './env.js';
import { logger } from './logger.js';

const adapter = new PrismaPg(
  {
    connectionString: env.DATABASE_URL,
  },
  {
    onPoolError: (err) => logger.error({ err }, 'PostgreSQL connection pool error'),
    onConnectionError: (err) => logger.error({ err }, 'PostgreSQL client connection error'),
  },
);

export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export async function connectDatabase() {
  await prisma.$queryRaw`SELECT 1`;
  logger.info('PostgreSQL database connection established via Prisma 7');
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
  logger.info('PostgreSQL database connection closed');
}
