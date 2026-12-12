import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createStaff,
  createTestApp,
  resetDatabase,
  signupCompany,
  staffAgent,
} from './helpers.js';

interface Entry {
  action: string;
  entityId: string | null;
  actorEmail: string | null;
  metadata: unknown;
}

describe('audit log (e2e)', () => {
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

  it('records who did what, with before and after values', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    const mary = await createStaff(admin, 'technician', 'mary');
    await admin.patch(`/users/${mary.id}`).send({ role: 'dispatcher' });

    const res = await admin.get('/audit-logs');
    expect(res.status).toBe(200);
    const entries: Entry[] = res.body.entries;

    expect(entries.map((e) => e.action)).toEqual(
      expect.arrayContaining(['auth.signup', 'user.created', 'user.updated']),
    );

    const updated = entries.find((e) => e.action === 'user.updated');
    expect(updated?.entityId).toBe(mary.id);
    expect(updated?.actorEmail).toBe('alpha@example.test');
    expect(updated?.metadata).toEqual({
      changes: { role: { from: 'technician', to: 'dispatcher' } },
    });
  });

  it('records deactivation as its own action', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    const mary = await createStaff(admin, 'technician', 'mary');
    await admin.patch(`/users/${mary.id}`).send({ isActive: false });

    const res = await admin.get('/audit-logs');
    const actions = res.body.entries.map((e: Entry) => e.action);
    expect(actions).toContain('user.deactivated');
  });

  it('records logins and password changes by the people who did them', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    const peter = await staffAgent(app, admin, 'technician', 'peter');

    const res = await admin.get('/audit-logs');
    const entries: Entry[] = res.body.entries;
    const byPeter = entries
      .filter((e) => e.actorEmail === peter.email)
      .map((e) => e.action);
    expect(byPeter).toEqual(
      expect.arrayContaining(['auth.login', 'auth.password_changed']),
    );
  });

  it('never stores passwords or hashes', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    await createStaff(admin, 'technician', 'mary', 'TempPass123!');

    const res = await admin.get('/audit-logs');
    const text = JSON.stringify(res.body);
    expect(text).not.toContain('TempPass123!');
    expect(text).not.toMatch(/passwordHash|password_hash/);
  });

  it('only shows a company its own history', async () => {
    const alpha = await signupCompany(app, 'alpha');
    const beta = await signupCompany(app, 'beta');
    await createStaff(alpha.agent, 'technician', 'mary');

    const betaLog = await beta.agent.get('/audit-logs');
    const actions = betaLog.body.entries.map((e: Entry) => e.action);
    expect(actions).toEqual(['auth.signup']);
  });

  it('is only readable by org admins', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    const dispatcher = await staffAgent(app, admin, 'dispatcher', 'dana');

    const res = await dispatcher.agent.get('/audit-logs');
    expect(res.status).toBe(403);
  });

  it('respects limits and rejects bad ones', async () => {
    const { agent: admin } = await signupCompany(app, 'alpha');
    await createStaff(admin, 'technician', 'mary');

    const one = await admin.get('/audit-logs?limit=1');
    expect(one.status).toBe(200);
    expect(one.body.entries).toHaveLength(1);

    const bad = await admin.get('/audit-logs?limit=0');
    expect(bad.status).toBe(400);
  });
});