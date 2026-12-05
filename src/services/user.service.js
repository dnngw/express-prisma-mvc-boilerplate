import { Role, UserModel } from '../models/user.model.js';
import { RefreshTokenRepository } from '../repositories/refreshToken.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { ApiError } from '../utils/ApiError.js';
import { comparePassword, hashPassword } from '../utils/password.js';

export class UserService {
  static async listUsers(filters) {
    return UserRepository.findManyPaginated(filters);
  }

  static async createUser({ name, email, password, role }) {
    const existing = await UserRepository.findByEmail(email);
    if (existing) {
      throw ApiError.conflict('A user with this email already exists');
    }

    const passwordHash = await hashPassword(password);
    return UserRepository.create({
      name,
      email,
      passwordHash,
      role,
    });
  }

  static async getUserById({ targetUserId, requester }) {
    if (requester.role !== Role.ADMIN && requester.id !== targetUserId) {
      throw ApiError.forbidden('You can only view your own profile');
    }

    const user = await UserRepository.findById(targetUserId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    return user;
  }

  static async updateOwnProfile(userId, { name, email, currentPassword, newPassword }) {
    const user = await UserRepository.findByIdWithPassword(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const updateData = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (email !== undefined && UserModel.normalizeEmail(email) !== user.email) {
      const existing = await UserRepository.findByEmail(email);
      if (existing && existing.id !== user.id) {
        throw ApiError.conflict('Email address is already in use');
      }
      updateData.email = email;
    }

    if (newPassword) {
      const validCurrent = await comparePassword(currentPassword, user.passwordHash);
      if (!validCurrent) {
        throw ApiError.badRequest('Current password is incorrect');
      }
      updateData.passwordHash = await hashPassword(newPassword);
    }

    const updated = await UserRepository.updateById(user.id, updateData);

    if (newPassword) {
      await RefreshTokenRepository.revokeAllForUser(user.id);
    }

    return updated;
  }

  static async updateUserByAdmin(targetUserId, { name, email, role, isActive }) {
    const existingUser = await UserRepository.findById(targetUserId);
    if (!existingUser) {
      throw ApiError.notFound('User not found');
    }

    if (email && UserModel.normalizeEmail(email) !== existingUser.email) {
      const emailOwner = await UserRepository.findByEmail(email);
      if (emailOwner && emailOwner.id !== targetUserId) {
        throw ApiError.conflict('Email address is already in use');
      }
    }

    const updated = await UserRepository.updateById(targetUserId, {
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(role !== undefined ? { role } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    });

    if (isActive === false) {
      await RefreshTokenRepository.revokeAllForUser(targetUserId);
    }

    return updated;
  }

  static async deleteUserByAdmin({ targetUserId, requesterId }) {
    if (requesterId === targetUserId) {
      throw ApiError.badRequest('You cannot delete your own account');
    }

    const existingUser = await UserRepository.findById(targetUserId);
    if (!existingUser) {
      throw ApiError.notFound('User not found');
    }

    await UserRepository.deleteById(targetUserId);
  }
}
