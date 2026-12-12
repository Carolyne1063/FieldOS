import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createStaff,
  createTestApp,
  newAgent,
  resetDatabase,
  signupCompany,
  staffAgent,
} from './helpers.js';

interface ListedUser {
  id: string;
  email: string;
  isActive: boolean;
}

describe('users (e2e)', () => {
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

  it('creates staff who must change their password, without returning hashes', async () => {
    const { agent } = await signupCompany(app, 'alpha');
    const res = await agent.post('/users').send({
      name: 'Peter Otieno',
      email: 'Peter@Example.test',
      role: 'technician',
      password: 'TempPass123!',
    });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'peter@example.test',
      role: 'technician',
      isActive: true,
      mustChangePassword: true,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/hash/i);
  });

  it('only creates staff roles', async () => {
    const { agent } = await signupCompany(app, 'alpha');
    for (const role of ['super_admin', 'customer', 'nonsense']) {
      const res = await agent.post('/users').send({
        name: 'Someone',
        email: `${role}@example.test`,
        role,
        password: 'TempPass123!',
      });
      expect(res.status).toBe(400);
    }
  });

  it('rejects a duplicate staff email', async () => {
    const { agent } = await signupCompany(app, 'alpha');
    await createStaff(agent, 'technician', 'peter');
    const res = await agent.post('/users').send({
      name: 'Peter Again',
      email: 'peter@example.test',
      role: 'technician',
      password: 'TempPass123!',
    });
    expect(res.status).toBe(409);
  });

  it('lists only the users of the admin’s own company', async () => {
    const alpha = await signupCompany(app, 'alpha');
    const beta = await signupCompany(app, 'beta');
    await createStaff(alpha.agent, 'technician', 'peter');

    const alphaList = await alpha.agent.get('/users');
    expect(alphaList.body.users).toHaveLength(2);

    const betaList = await beta.agent.get('/users');
    expect(betaList.body.users).toHaveLength(1);
    const betaEmails = betaList.body.users.map((u: ListedUser) => u.email);
    expect(betaEmails).toEqual(['beta@example.test']);
  });

  it('refuses user management to everyone except org admins', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    for (const role of ['technician', 'dispatcher', 'supervisor']) {
      const staff = await staffAgent(app, admin, role, `${role}-x`);

      const list = await staff.agent.get('/users');
      expect(list.status).toBe(403);

      const create = await staff.agent.post('/users').send({
        name: 'Sneaky Person',
        email: `sneaky-${role}@example.test`,
        role: 'org_admin',
        password: 'TempPass123!',
      });
      expect(create.status).toBe(403);
    }
  });

  it('hides other companies’ users behind a 404', async () => {
    const alpha = await signupCompany(app, 'alpha');
    const beta = await signupCompany(app, 'beta');
    const peter = await createStaff(alpha.agent, 'technician', 'peter');

    const res = await beta.agent
      .patch(`/users/${peter.id}`)
      .send({ isActive: false });
    expect(res.status).toBe(404);

    const list = await alpha.agent.get('/users');
    const found = list.body.users.find((u: ListedUser) => u.id === peter.id);
    expect(found.isActive).toBe(true);
  });

  it('stops an admin deactivating themselves or changing their own role', async () => {
    const { agent, user } = await signupCompany(app, 'alpha');

    const deactivate = await agent
      .patch(`/users/${user.id}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(400);

    const demote = await agent
      .patch(`/users/${user.id}`)
      .send({ role: 'technician' });
    expect(demote.status).toBe(400);
  });

  it('deactivating a user blocks login and ends their sessions', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    const peter = await staffAgent(app, admin, 'technician', 'peter');

    const res = await admin
      .patch(`/users/${peter.id}`)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(res.body.user.isActive).toBe(false);

    const login = await newAgent(app)
      .post('/auth/login')
      .send({ email: peter.email, password: peter.password });
    expect(login.status).toBe(401);

    const refresh = await peter.agent.post('/auth/refresh');
    expect(refresh.status).toBe(401);
  });

  it('lets an admin reactivate a user', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    const peter = await staffAgent(app, admin, 'technician', 'peter');

    await admin.patch(`/users/${peter.id}`).send({ isActive: false });
    await admin.patch(`/users/${peter.id}`).send({ isActive: true });

    const login = await newAgent(app)
      .post('/auth/login')
      .send({ email: peter.email, password: peter.password });
    expect(login.status).toBe(200);
  });

  it('validates update requests', async () => {
    const { agent } = await signupCompany(app, 'alpha');
    const peter = await createStaff(agent, 'technician', 'peter');

    const empty = await agent.patch(`/users/${peter.id}`).send({});
    expect(empty.status).toBe(400);

    const badId = await agent.patch('/users/not-a-uuid').send({ name: 'Peter' });
    expect(badId.status).toBe(400);
  });
});