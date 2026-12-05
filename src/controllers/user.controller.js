import { UserService } from '../services/user.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiView } from '../views/api.view.js';
import { UserView } from '../views/user.view.js';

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

    return ApiView.paginated(res, {
      message: 'Users retrieved successfully',
      data: UserView.toList(users),
      page,
      limit,
      total,
    });
  });

  static create = asyncHandler(async (req, res) => {
    const created = await UserService.createUser(req.body);

    return ApiView.created(res, {
      message: 'User created successfully',
      data: UserView.toPublic(created),
    });
  });

  static getById = asyncHandler(async (req, res) => {
    const user = await UserService.getUserById({
      targetUserId: req.params.id,
      requester: req.user,
    });

    return ApiView.success(res, {
      message: 'User retrieved successfully',
      data: UserView.toPublic(user),
    });
  });

  static updateMe = asyncHandler(async (req, res) => {
    const updated = await UserService.updateOwnProfile(req.user.id, req.body);

    return ApiView.success(res, {
      message: 'Profile updated successfully',
      data: UserView.toPublic(updated),
    });
  });

  static updateById = asyncHandler(async (req, res) => {
    const updated = await UserService.updateUserByAdmin(req.params.id, req.body);

    return ApiView.success(res, {
      message: 'User updated successfully',
      data: UserView.toPublic(updated),
    });
  });

  static deleteById = asyncHandler(async (req, res) => {
    await UserService.deleteUserByAdmin({
      targetUserId: req.params.id,
      requesterId: req.user.id,
    });

    return ApiView.success(res, {
      message: 'User deleted successfully',
    });
  });
}
