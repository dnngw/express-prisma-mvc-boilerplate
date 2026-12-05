import { prisma } from '../config/database.js';

export class UserModel {
  static async findById(id) {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  static async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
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
        name: name.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        ...(role ? { role } : {}),
      },
    });
  }

  static async updateById(id, data) {
    const normalizedData = { ...data };
    if (normalizedData.email) {
      normalizedData.email = normalizedData.email.toLowerCase().trim();
    }
    if (normalizedData.name) {
      normalizedData.name = normalizedData.name.trim();
    }

    return prisma.user.update({
      where: { id },
      data: normalizedData,
    });
  }

  static async deleteById(id) {
    return prisma.user.delete({
      where: { id },
    });
  }
}
