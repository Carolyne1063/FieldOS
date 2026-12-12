import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  NEW_PASSWORD,
  PASSWORD,
  createStaff,
  createTestApp,
  getCookie,
  newAgent,
  resetDatabase,
  signupCompany,
} from './helpers.js';

describe('auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(async () => {
    await resetDatabase(app);
  });

  describe('signup', () => {
    it('creates a company and logs its admin in', async () => {
      const { agent, user } = await signupCompany(app, 'alpha');
      expect(user.role).toBe('org_admin');
      expect(user.organizationId).toBeTruthy();

      const me = await agent.get('/auth/me');
      expect(me.status).toBe(200);
      expect(me.body.user.email).toBe('alpha@example.test');
      expect(JSON.stringify(me.body)).not.toMatch(/hash/i);
    });

    it('rejects a duplicate email, ignoring letter case', async () => {
      await signupCompany(app, 'alpha');
      const res = await newAgent(app).post('/auth/signup').send({
        organizationName: 'Other Ltd',
        name: 'Someone',
        email: 'ALPHA@example.test',
        password: PASSWORD,
      });
      expect(res.status).toBe(409);
    });

    it('reports which fields are invalid', async () => {
      const res = await newAgent(app).post('/auth/signup').send({
        organizationName: 'X',
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      });
      expect(res.status).toBe(400);
      const fields = res.body.issues.map((i: { field: string }) => i.field);
      expect(fields).toEqual(
        expect.arrayContaining(['organizationName', 'name', 'email', 'password']),
      );
    });
  });

  describe('login', () => {
    it('logs in with the right password', async () => {
      await signupCompany(app, 'alpha');
      const res = await newAgent(app)
        .post('/auth/login')
        .send({ email: 'alpha@example.test', password: PASSWORD });
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('org_admin');
      expect(getCookie(res, 'fieldos_access')).toBeTruthy();
      expect(getCookie(res, 'fieldos_refresh')).toBeTruthy();
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
      await signupCompany(app, 'alpha');
      const wrong = await newAgent(app)
        .post('/auth/login')
        .send({ email: 'alpha@example.test', password: 'wrong-password-1' });
      const unknown = await newAgent(app)
        .post('/auth/login')
        .send({ email: 'ghost@example.test', password: PASSWORD });
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body.message).toBe(unknown.body.message);
    });
  });

  describe('sessions', () => {
    async function loginRefreshToken() {
      await signupCompany(app, 'alpha');
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'alpha@example.test', password: PASSWORD });
      const token = getCookie(res, 'fieldos_refresh');
      expect(token).toBeTruthy();
      return token as string;
    }

    it('rotates refresh tokens and rejects a reused one', async () => {
      const first = await loginRefreshToken();
      const server = app.getHttpServer();

      const refreshed = await request(server)
        .post('/auth/refresh')
        .set('Cookie', `fieldos_refresh=${first}`);
      expect(refreshed.status).toBe(200);
      const second = getCookie(refreshed, 'fieldos_refresh');
      expect(second).toBeTruthy();
      expect(second).not.toBe(first);

      const reuse = await request(server)
        .post('/auth/refresh')
        .set('Cookie', `fieldos_refresh=${first}`);
      expect(reuse.status).toBe(401);
    });

    it('logout revokes the refresh token', async () => {
      const token = await loginRefreshToken();
      const server = app.getHttpServer();

      const out = await request(server)
        .post('/auth/logout')
        .set('Cookie', `fieldos_refresh=${token}`);
      expect(out.status).toBe(200);

      const refresh = await request(server)
        .post('/auth/refresh')
        .set('Cookie', `fieldos_refresh=${token}`);
      expect(refresh.status).toBe(401);
    });
  });

  describe('guards', () => {
    it('blocks protected routes when not logged in', async () => {
      const res = await request(app.getHttpServer()).get('/auth/me');
      expect(res.status).toBe(401);
    });
  });

  describe('changing password', () => {
    it('rejects a wrong current password', async () => {
      const { agent } = await signupCompany(app, 'alpha');
      const res = await agent
        .post('/auth/change-password')
        .send({ currentPassword: 'not-my-password', newPassword: NEW_PASSWORD });
      expect(res.status).toBe(400);
    });

    it('switches to the new password', async () => {
      const { agent } = await signupCompany(app, 'alpha');
      const res = await agent
        .post('/auth/change-password')
        .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD });
      expect(res.status).toBe(200);

      const oldLogin = await newAgent(app)
        .post('/auth/login')
        .send({ email: 'alpha@example.test', password: PASSWORD });
      expect(oldLogin.status).toBe(401);

      const newLogin = await newAgent(app)
        .post('/auth/login')
        .send({ email: 'alpha@example.test', password: NEW_PASSWORD });
      expect(newLogin.status).toBe(200);
    });

    it('blocks everything except the password change until it is done', async () => {
      const { agent: admin } = await signupCompany(app, 'alpha');
      // An org_admin, so /users would normally be allowed.
      const staff = await createStaff(admin, 'org_admin', 'dana');

      const agent = newAgent(app);
      await agent
        .post('/auth/login')
        .send({ email: staff.email, password: staff.password });

      const me = await agent.get('/auth/me');
      expect(me.status).toBe(200);
      expect(me.body.user.mustChangePassword).toBe(true);

      const blocked = await agent.get('/users');
      expect(blocked.status).toBe(403);
      expect(blocked.body.code).toBe('PASSWORD_CHANGE_REQUIRED');

      await agent.post('/auth/change-password').send({
        currentPassword: staff.password,
        newPassword: NEW_PASSWORD,
      });
      const allowed = await agent.get('/users');
      expect(allowed.status).toBe(200);
    });
  });
});