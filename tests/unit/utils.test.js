import { describe, expect, it } from 'vitest';
import {
  calculateExpiryDate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../../src/utils/jwt.js';
import { comparePassword, hashPassword } from '../../src/utils/password.js';
import { UserModel } from '../../src/models/user.model.js';

describe('Password & JWT utilities', () => {
  it('hashes and verifies passwords accurately', async () => {
    const hash = await hashPassword('StrongPass@123');
    expect(hash).not.toBe('StrongPass@123');
    expect(await comparePassword('StrongPass@123', hash)).toBe(true);
    expect(await comparePassword('WrongPass@123', hash)).toBe(false);
  });

  it('signs and verifies access and refresh tokens and rejects cross-type verification', () => {
    const accessToken = signAccessToken({
      sub: '550e8400-e29b-41d4-a716-446655440000',
      email: 'user@example.com',
      role: 'USER',
    });
    const refreshToken = signRefreshToken({
      sub: '550e8400-e29b-41d4-a716-446655440000',
    });

    const decodedAccess = verifyAccessToken(accessToken);
    expect(decodedAccess.sub).toBe('550e8400-e29b-41d4-a716-446655440000');
    expect(decodedAccess.role).toBe('USER');

    const decodedRefresh = verifyRefreshToken(refreshToken);
    expect(decodedRefresh.sub).toBe('550e8400-e29b-41d4-a716-446655440000');

    expect(() => verifyAccessToken(refreshToken)).toThrow('Invalid or expired access token');
    expect(() => verifyRefreshToken(accessToken)).toThrow('Invalid or expired refresh token');
  });

  it('hashes refresh tokens deterministically and calculates expiry dates', () => {
    const digestA = hashToken('sample-token');
    const digestB = hashToken('sample-token');
    expect(digestA).toBe(digestB);
    expect(digestA).toHaveLength(64);

    const future = calculateExpiryDate('15m');
    expect(future.getTime()).toBeGreaterThan(Date.now() + 14 * 60 * 1000);
  });

  it('UserModel.toPublic strips sensitive fields like passwordHash', () => {
    const serialized = UserModel.toPublic({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: '$2b$12$secretHashValue',
      role: 'USER',
      isActive: true,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    });

    expect(serialized).not.toHaveProperty('passwordHash');
    expect(serialized.email).toBe('alice@example.com');
  });
});
