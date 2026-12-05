import { AuthService } from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiView } from '../views/api.view.js';
import { UserView } from '../views/user.view.js';

export class AuthController {
  static register = asyncHandler(async (req, res) => {
    const { user, tokens } = await AuthService.register(req.body);

    return ApiView.created(res, {
      message: 'User registered successfully',
      data: UserView.toAuthPayload(user, tokens),
    });
  });

  static login = asyncHandler(async (req, res) => {
    const { user, tokens } = await AuthService.login(req.body);

    return ApiView.success(res, {
      message: 'Login successful',
      data: UserView.toAuthPayload(user, tokens),
    });
  });

  static refresh = asyncHandler(async (req, res) => {
    const { user, tokens } = await AuthService.refreshTokens(req.body);

    return ApiView.success(res, {
      message: 'Tokens refreshed successfully',
      data: UserView.toAuthPayload(user, tokens),
    });
  });

  static logout = asyncHandler(async (req, res) => {
    await AuthService.logout(req.body);

    return ApiView.success(res, {
      message: 'Logged out successfully',
    });
  });

  static me = asyncHandler(async (req, res) => {
    const user = await AuthService.getAuthenticatedUser(req.user.id);

    return ApiView.success(res, {
      message: 'Authenticated user profile retrieved',
      data: UserView.toPublic(user),
    });
  });
}
