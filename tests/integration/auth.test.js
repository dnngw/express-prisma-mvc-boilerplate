import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';
import { RefreshTokenRepository } from '../../src/repositories/refreshToken.repository.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { signAccessToken, signRefreshToken } from '../../src/utils/jwt.js';
import { hashPassword } from '../../src/utils/password.js';

const mockUser = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  name: 'Jane Doe',
  email: 'jane@example.com',
  passwordHash: '',
  role: 'USER',
  isActive: true,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('Auth MVC + Service + Repository Endpoints', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    mockUser.passwordHash = await hashPassword('Secret@123');
  });

  it('POST /api/v1/auth/register creates a new user and returns tokens without passwordHash', async () => {
    vi.spyOn(UserRepository, 'findByEmail').mockResolvedValueOnce(null);
    vi.spyOn(UserRepository, 'create').mockResolvedValueOnce(mockUser);
    vi.spyOn(RefreshTokenRepository, 'create').mockResolvedValueOnce({ id: 'rt-1' });

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Secret@123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('jane@example.com');
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    expect(res.body.data.tokens).toHaveProperty('accessToken');
    expect(res.body.data.tokens).toHaveProperty('refreshToken');
  });

  it('POST /api/v1/auth/register returns 400 when payload fails Zod validation', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'J',
      email: 'not-an-email',
      password: 'short',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('POST /api/v1/auth/login authenticates valid credentials and rejects wrong password', async () => {
    vi.spyOn(UserRepository, 'findByEmail').mockResolvedValue(mockUser);
    vi.spyOn(RefreshTokenRepository, 'create').mockResolvedValue({ id: 'rt-2' });

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'jane@example.com',
      password: 'Secret@123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.tokens).toHaveProperty('accessToken');

    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: 'jane@example.com',
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);
  });

  it('POST /api/v1/auth/refresh rotates valid refresh token', async () => {
    const refreshToken = signRefreshToken({ sub: mockUser.id });

    vi.spyOn(RefreshTokenRepository, 'findByTokenHashWithUser').mockResolvedValueOnce({
      id: 'rt-1',
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user: mockUser,
    });
    const revokeSpy = vi
      .spyOn(RefreshTokenRepository, 'revokeByTokenHash')
      .mockResolvedValueOnce({ count: 1 });
    vi.spyOn(RefreshTokenRepository, 'create').mockResolvedValueOnce({ id: 'rt-2' });

    const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(200);
    expect(revokeSpy).toHaveBeenCalledOnce();
    expect(res.body.data.tokens).toHaveProperty('accessToken');
  });

  it('GET /api/v1/auth/me returns profile for valid Bearer token', async () => {
    const accessToken = signAccessToken({
      sub: mockUser.id,
      email: mockUser.email,
      role: mockUser.role,
    });

    vi.spyOn(UserRepository, 'findById').mockResolvedValue(mockUser);

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(mockUser.id);
  });
});
