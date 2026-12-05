import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { signAccessToken } from '../../src/utils/jwt.js';

const adminUser = {
  id: '550e8400-e29b-41d4-a716-446655440010',
  name: 'Admin User',
  email: 'admin@example.com',
  passwordHash: 'hashed',
  role: 'ADMIN',
  isActive: true,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const regularUser = {
  id: '550e8400-e29b-41d4-a716-446655440020',
  name: 'Regular User',
  email: 'user@example.com',
  passwordHash: 'hashed',
  role: 'USER',
  isActive: true,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('User CRUD MVC & RBAC Endpoints', () => {
  const adminToken = signAccessToken({
    sub: adminUser.id,
    email: adminUser.email,
    role: adminUser.role,
  });
  const userToken = signAccessToken({
    sub: regularUser.id,
    email: regularUser.email,
    role: regularUser.role,
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/v1/users allows ADMIN and coerces pagination query params', async () => {
    vi.spyOn(UserRepository, 'findById').mockResolvedValueOnce(adminUser);
    const listSpy = vi
      .spyOn(UserRepository, 'findManyPaginated')
      .mockResolvedValueOnce({ users: [adminUser, regularUser], total: 2 });

    const res = await request(app)
      .get('/api/v1/users?page=1&limit=5&role=USER')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(listSpy).toHaveBeenCalledWith({
      page: 1,
      limit: 5,
      search: undefined,
      role: 'USER',
      isActive: undefined,
    });
    expect(res.body.meta.total).toBe(2);
    expect(res.body.data).toHaveLength(2);
  });

  it('GET /api/v1/users forbids non-admin USER role with 403', async () => {
    vi.spyOn(UserRepository, 'findById').mockResolvedValueOnce(regularUser);

    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/v1/users/:id allows user to read own profile but blocks reading another user', async () => {
    vi.spyOn(UserRepository, 'findById')
      .mockResolvedValueOnce(regularUser)
      .mockResolvedValueOnce(regularUser);

    const selfRes = await request(app)
      .get(`/api/v1/users/${regularUser.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(selfRes.status).toBe(200);

    vi.spyOn(UserRepository, 'findById').mockResolvedValueOnce(regularUser);
    const otherRes = await request(app)
      .get(`/api/v1/users/${adminUser.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(otherRes.status).toBe(403);
  });

  it('DELETE /api/v1/users/:id prevents admin from deleting their own account', async () => {
    vi.spyOn(UserRepository, 'findById').mockResolvedValueOnce(adminUser);

    const res = await request(app)
      .delete(`/api/v1/users/${adminUser.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot delete your own account/i);
  });
});
