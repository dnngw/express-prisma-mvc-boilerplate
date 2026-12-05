import { UserService } from '../services/user.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export class UserController {
  static list = asyncHandler(async (req, res) => {
    const { page, limit, search, role, isActive } = req.query;

    const { users, total } = await UserService.listUsers({
      page,
      limit,
      search,
      role,
      isActive,
    });

    return ApiResponse.paginated(res, {
      message: 'Users retrieved successfully',
      data: users,
      page,
      limit,
      total,
    });
  });

  static create = asyncHandler(async (req, res) => {
    const user = await UserService.createUser(req.body);

    return ApiResponse.created(res, {
      message: 'User created successfully',
      data: user,
    });
  });

  static getById = asyncHandler(async (req, res) => {
    const user = await UserService.getUserById({
      targetUserId: req.params.id,
      requester: req.user,
    });

    return ApiResponse.success(res, {
      message: 'User retrieved successfully',
      data: user,
    });
  });

  static updateMe = asyncHandler(async (req, res) => {
    const user = await UserService.updateOwnProfile(req.user.id, req.body);

    return ApiResponse.success(res, {
      message: 'Profile updated successfully',
      data: user,
    });
  });

  static updateById = asyncHandler(async (req, res) => {
    const user = await UserService.updateUserByAdmin(req.params.id, req.body);

    return ApiResponse.success(res, {
      message: 'User updated successfully',
      data: user,
    });
  });

  static deleteById = asyncHandler(async (req, res) => {
    await UserService.deleteUserByAdmin({
      targetUserId: req.params.id,
      requesterId: req.user.id,
    });

    return ApiResponse.success(res, {
      message: 'User deleted successfully',
    });
  });
}
