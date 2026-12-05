import { env } from '../config/env.js';
import { RefreshTokenModel } from '../models/refreshToken.model.js';
import { UserModel } from '../models/user.model.js';
import { RefreshTokenRepository } from '../repositories/refreshToken.repository.js';
import { UserRepository } from '../repositories/user.repository.js';
import { ApiError } from '../utils/ApiError.js';
import {
  calculateExpiryDate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { comparePassword, hashPassword } from '../utils/password.js';

export class AuthService {
  static async issueTokensForUser(user) {
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = signRefreshToken({ sub: user.id });

    await RefreshTokenRepository.create({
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

  static async register({ name, email, password }) {
    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      throw ApiError.conflict('An account with this email already exists');
    }

    const passwordHash = await hashPassword(password);
    const user = await UserRepository.create({
      name,
      email,
      passwordHash,
    });

    const tokens = await AuthService.issueTokensForUser(user);
    return { user: UserModel.toPublic(user), tokens };
  }

  static async login({ email, password }) {
    const user = await UserRepository.findByEmailWithPassword(email);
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

    const tokens = await AuthService.issueTokensForUser(user);
    return { user: UserModel.toPublic(user), tokens };
  }

  static async refreshTokens({ refreshToken }) {
    verifyRefreshToken(refreshToken);

    const oldTokenHash = hashToken(refreshToken);
    const storedToken = await RefreshTokenRepository.findByTokenHashWithUser(oldTokenHash);

    if (
      !RefreshTokenModel.isValid(storedToken) ||
      !storedToken.user ||
      !storedToken.user.isActive
    ) {
      throw ApiError.unauthorized('Refresh token is invalid, expired, or revoked');
    }

    const accessToken = signAccessToken({
      sub: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
    });
    const nextRefreshToken = signRefreshToken({ sub: storedToken.user.id });

    const rotated = await RefreshTokenRepository.rotateToken({
      oldTokenHash,
      newTokenHash: hashToken(nextRefreshToken),
      userId: storedToken.user.id,
      expiresAt: calculateExpiryDate(env.JWT_REFRESH_EXPIRES_IN),
    });

    if (!rotated) {
      throw ApiError.unauthorized('Refresh token has already been used or revoked');
    }

    return {
      user: UserModel.toPublic(storedToken.user),
      tokens: {
        accessToken,
        refreshToken: nextRefreshToken,
        expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      },
    };
  }

  static async logout({ refreshToken }) {
    await RefreshTokenRepository.revokeByTokenHash(hashToken(refreshToken));
  }

  static async getAuthenticatedUser(userId) {
    const user = await UserRepository.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    return UserModel.toPublic(user);
  }
}
