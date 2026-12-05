import { env } from '../config/env.js';
import { RefreshTokenModel } from '../models/refreshToken.model.js';
import { UserModel } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  calculateExpiryDate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { comparePassword, hashPassword } from '../utils/password.js';
import { ApiView } from '../views/api.view.js';
import { UserView } from '../views/user.view.js';

async function issueAuthTokens(user) {
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  const refreshToken = signRefreshToken({ sub: user.id });

  await RefreshTokenModel.create({
    tokenHash: hashToken(refreshToken),
    userId: user.id,
    expiresAt: calculateExpiryDate(env.JWT_REFRESH_EXPIRES_IN),
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  };
}

export class AuthController {
  static register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      throw ApiError.conflict('An account with this email already exists');
    }

    const passwordHash = await hashPassword(password);
    const user = await UserModel.create({
      name,
      email,
      passwordHash,
    });

    const tokens = await issueAuthTokens(user);

    return ApiView.created(res, {
      message: 'User registered successfully',
      data: UserView.toAuthPayload(user, tokens),
    });
  });

  static login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const user = await UserModel.findByEmail(email);
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Account has been deactivated');
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const tokens = await issueAuthTokens(user);

    return ApiView.success(res, {
      message: 'Login successful',
      data: UserView.toAuthPayload(user, tokens),
    });
  });

  static refresh = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    verifyRefreshToken(refreshToken);

    const tokenHash = hashToken(refreshToken);
    const storedToken = await RefreshTokenModel.findValidByTokenHash(tokenHash);

    if (!storedToken || !storedToken.user || !storedToken.user.isActive) {
      throw ApiError.unauthorized('Refresh token is invalid, expired, or revoked');
    }

    await RefreshTokenModel.revokeByTokenHash(tokenHash);
    const tokens = await issueAuthTokens(storedToken.user);

    return ApiView.success(res, {
      message: 'Tokens refreshed successfully',
      data: UserView.toAuthPayload(storedToken.user, tokens),
    });
  });

  static logout = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    await RefreshTokenModel.revokeByTokenHash(hashToken(refreshToken));

    return ApiView.success(res, {
      message: 'Logged out successfully',
    });
  });

  static me = asyncHandler(async (req, res) => {
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    return ApiView.success(res, {
      message: 'Authenticated user profile retrieved',
      data: UserView.toPublic(user),
    });
  });
}
