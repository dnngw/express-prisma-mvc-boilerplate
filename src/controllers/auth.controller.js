import { AuthService } from '../services/auth.service.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export class AuthController {
  static register = asyncHandler(async (req, res) => {
    const data = await AuthService.register(req.body);

    return ApiResponse.created(res, {
      message: 'User registered successfully',
      data,
    });
  });

  static login = asyncHandler(async (req, res) => {
    const data = await AuthService.login(req.body);

    return ApiResponse.success(res, {
      message: 'Login successful',
      data,
    });
  });

  static refresh = asyncHandler(async (req, res) => {
    const data = await AuthService.refreshTokens(req.body);

    return ApiResponse.success(res, {
      message: 'Tokens refreshed successfully',
      data,
    });
  });

  static logout = asyncHandler(async (req, res) => {
    await AuthService.logout(req.body);

    return ApiResponse.success(res, {
      message: 'Logged out successfully',
    });
  });

  static me = asyncHandler(async (req, res) => {
    const user = await AuthService.getAuthenticatedUser(req.user.id);

    return ApiResponse.success(res, {
      message: 'Authenticated user profile retrieved',
      data: user,
    });
  });
}
