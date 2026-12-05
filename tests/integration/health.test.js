import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';
import { HealthRepository } from '../../src/repositories/health.repository.js';

describe('Health & Documentation Endpoints', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET / returns welcome metadata', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.docs).toBe('/api/docs');
  });

  it('GET /api/v1/health returns liveness info', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('uptimeSeconds');
  });

  it('GET /api/v1/health/ready returns 200 when database responds', async () => {
    vi.spyOn(HealthRepository, 'pingDatabase').mockResolvedValueOnce(true);

    const res = await request(app).get('/api/v1/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.data.database).toBe('connected');
  });

  it('GET /api/v1/health/ready returns 503 when database fails', async () => {
    vi.spyOn(HealthRepository, 'pingDatabase').mockRejectedValueOnce(
      new Error('Connection refused'),
    );

    const res = await request(app).get('/api/v1/health/ready');
    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/docs.json serves OpenAPI 3.0 specification', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths).toHaveProperty('/api/v1/auth/login');
  });

  it('returns 404 JSON envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/non-existent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
