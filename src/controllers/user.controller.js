import { Role } from '../generated/prisma/index.js';
import { RefreshTokenModel } from '../models/refreshToken.model.js';
import { UserModel } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { ApiView } from '../views/api.view.js';
import { UserView } from '../views/user.view.js';

export class UserController {
  static list = asyncHandler(async (req, res) => {
    const { page, limit, search, role, isActive } = req.query;

    const { users, total } = await UserModel.findManyPaginated({
      page,
      limit,
      search,
      role,
      isActive,
    });

    return ApiView.paginated(res, {
      message: 'Users retrieved successfully',
      data: UserView.toList(users),
      page,
      limit,
      total,
    });
  });

  static create = asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;

    const existing = await UserModel.findByEmail(email);
    if (existing) {
      throw ApiError.conflict('A user with this email already exists');
    }

    const passwordHash = await hashPassword(password);
    const created = await UserModel.create({
      name,
      email,
      passwordHash,
      role,
    });

    return ApiView.created(res, {
      message: 'User created successfully',
      data: UserView.toPublic(created),
    });
  });

  static getById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (req.user.role !== Role.ADMIN && req.user.id !== id) {
      throw ApiError.forbidden('You can only view your own profile');
    }

    const user = await UserModel.findById(id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    return ApiView.success(res, {
      message: 'User retrieved successfully',
      data: UserView.toPublic(user),
    });
  });

  static updateMe = asyncHandler(async (req, res) => {
    const { name, email, currentPassword, newPassword } = req.body;
    const user = await UserModel.findById(req.user.id);

    if (!user) {
      throw ApiError.notFound('User not found');
    }

    const updateData = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (email !== undefined && email.toLowerCase() !== user.email) {
      const existing = await UserModel.findByEmail(email);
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

    const updated = await UserModel.updateById(user.id, updateData);

    if (newPassword) {
      await RefreshTokenModel.revokeAllForUser(user.id);
    }

    return ApiView.success(res, {
      message: 'Profile updated successfully',
      data: UserView.toPublic(updated),
    });
  });

  static updateById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, email, role, isActive } = req.body;

    const existingUser = await UserModel.findById(id);
    if (!existingUser) {
      throw ApiError.notFound('User not found');
    }

    if (email && email.toLowerCase() !== existingUser.email) {
      const emailOwner = await UserModel.findByEmail(email);
      if (emailOwner && emailOwner.id !== id) {
        throw ApiError.conflict('Email address is already in use');
      }
    }

    const updated = await UserModel.updateById(id, {
      ...(name !== undefined ? { name } : {}),
      ...(email !== undefined ? { email } : {}),
      ...(role !== undefined ? { role } : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    });

    if (isActive === false) {
      await RefreshTokenModel.revokeAllForUser(id);
    }

    return ApiView.success(res, {
      message: 'User updated successfully',
      data: UserView.toPublic(updated),
    });
  });

  static deleteById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (req.user.id === id) {
      throw ApiError.badRequest('You cannot delete your own account');
    }

    const existingUser = await UserModel.findById(id);
    if (!existingUser) {
      throw ApiError.notFound('User not found');
    }

    await UserModel.deleteById(id);

    return ApiView.success(res, {
      message: 'User deleted successfully',
    });
  });
}
