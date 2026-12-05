import { prisma } from '../config/database.js';
import { USER_SAFE_FIELDS } from '../models/user.model.js';

export class RefreshTokenRepository {
  static async create({ tokenHash, userId, expiresAt }) {
    return prisma.refreshToken.create({
      data: {
        tokenHash,
        userId,
        expiresAt,
      },
    });
  }

  static async findByTokenHashWithUser(tokenHash) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: USER_SAFE_FIELDS,
        },
      },
    });
  }

  static async rotateToken({ oldTokenHash, newTokenHash, userId, expiresAt }) {
    return prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: {
          tokenHash: oldTokenHash,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      if (revoked.count === 0) {
        return null;
      }

      return tx.refreshToken.create({
        data: {
          tokenHash: newTokenHash,
          userId,
          expiresAt,
        },
      });
    });
  }

  static async revokeByTokenHash(tokenHash) {
    return prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  static async revokeAllForUser(userId) {
    return prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}
