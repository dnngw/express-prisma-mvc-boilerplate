import { prisma } from '../config/database.js';
import { USER_SAFE_FIELDS, UserModel } from '../models/user.model.js';

export class UserRepository {
  static async findById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: USER_SAFE_FIELDS,
    });
  }

  static async findByIdWithPassword(id) {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  static async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email: UserModel.normalizeEmail(email) },
      select: USER_SAFE_FIELDS,
    });
  }

  static async findByEmailWithPassword(email) {
    return prisma.user.findUnique({
      where: { email: UserModel.normalizeEmail(email) },
    });
  }

  static async findManyPaginated({ page = 1, limit = 10, search, role, isActive } = {}) {
    const skip = (page - 1) * limit;
    const where = {};

    if (role) {
      where.role = role;
    }

    if (typeof isActive === 'boolean') {
      where.isActive = isActive;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: USER_SAFE_FIELDS,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return { users, total };
  }

  static async create({ name, email, passwordHash, role }) {
    return prisma.user.create({
      data: {
        name: UserModel.normalizeName(name),
        email: UserModel.normalizeEmail(email),
        passwordHash,
        ...(role ? { role } : {}),
      },
      select: USER_SAFE_FIELDS,
    });
  }

  static async updateById(id, data) {
    const payload = { ...data };
    if (payload.email !== undefined) {
      payload.email = UserModel.normalizeEmail(payload.email);
    }
    if (payload.name !== undefined) {
      payload.name = UserModel.normalizeName(payload.name);
    }

    return prisma.user.update({
      where: { id },
      data: payload,
      select: USER_SAFE_FIELDS,
    });
  }

  static async deleteById(id) {
    return prisma.user.delete({
      where: { id },
      select: USER_SAFE_FIELDS,
    });
  }
}
