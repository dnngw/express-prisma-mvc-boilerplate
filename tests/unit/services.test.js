import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RefreshTokenRepository } from '../../src/repositories/refreshToken.repository.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { AuthService } from '../../src/services/auth.service.js';
import { UserService } from '../../src/services/user.service.js';
import { signRefreshToken } from '../../src/utils/jwt.js';
import { hashPassword } from '../../src/utils/password.js';

describe('AuthService & UserService unit tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('AuthService.register throws 409 Conflict when email already exists', async () => {
    vi.spyOn(UserRepository, 'findByEmail').mockResolvedValueOnce({ id: 'existing-id' });

    await expect(
      AuthService.register({
        name: 'Duplicate',
        email: 'dup@example.com',
        password: 'Password@123',
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('AuthService.refreshTokens rejects already-revoked refresh tokens', async () => {
    const token = signRefreshToken({ sub: '550e8400-e29b-41d4-a716-446655440001' });

    vi.spyOn(RefreshTokenRepository, 'findByTokenHashWithUser').mockResolvedValueOnce({
      id: 'rt-revoked',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: '550e8400-e29b-41d4-a716-446655440001', isActive: true },
    });

    await expect(AuthService.refreshTokens({ refreshToken: token })).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it('AuthService.refreshTokens rejects concurrent token replay when atomic rotation returns null', async () => {
    const token = signRefreshToken({ sub: '550e8400-e29b-41d4-a716-446655440001' });

    vi.spyOn(RefreshTokenRepository, 'findByTokenHashWithUser').mockResolvedValueOnce({
      id: 'rt-valid',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: '550e8400-e29b-41d4-a716-446655440001',
        email: 'user@example.com',
        role: 'USER',
        isActive: true,
      },
    });
    vi.spyOn(RefreshTokenRepository, 'rotateToken').mockResolvedValueOnce(null);

    await expect(AuthService.refreshTokens({ refreshToken: token })).rejects.toMatchObject({
      statusCode: 401,
    });
  });

  it('UserService.updateOwnProfile revokes refresh tokens when password changes', async () => {
    const oldPasswordHash = await hashPassword('OldPass@123');

    vi.spyOn(UserRepository, 'findByIdWithPassword').mockResolvedValueOnce({
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: oldPasswordHash,
      role: 'USER',
      isActive: true,
    });
    vi.spyOn(UserRepository, 'updateById').mockResolvedValueOnce({
      id: 'u-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      isActive: true,
    });
    const revokeAllSpy = vi
      .spyOn(RefreshTokenRepository, 'revokeAllForUser')
      .mockResolvedValueOnce({ count: 2 });

    await UserService.updateOwnProfile('u-1', {
      currentPassword: 'OldPass@123',
      newPassword: 'NewPass@456',
    });

    expect(revokeAllSpy).toHaveBeenCalledWith('u-1');
  });
});
