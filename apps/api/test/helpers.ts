import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { DRIZZLE, type Database } from '../src/db/db.module.js';
import { configureApp } from '../src/setup-app.js';

export const PASSWORD = 'StrongPass123!';
export const NEW_PASSWORD = 'AnotherPass456!';

export type Agent = ReturnType<typeof request.agent>;

// Safety net: tests wipe tables, so refuse to run against anything else.
function assertTestDatabase() {
  if (!process.env.DATABASE_URL?.endsWith('_test')) {
    throw new Error('Refusing to run: DATABASE_URL is not a test database');
  }
}

export async function createTestApp(): Promise<INestApplication> {
  assertTestDatabase();
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export async function resetDatabase(app: INestApplication) {
  assertTestDatabase();
  const db = app.get<Database>(DRIZZLE, { strict: false });
  await db.execute(
    sql`TRUNCATE TABLE audit_logs, refresh_tokens, users, organizations RESTART IDENTITY CASCADE`,
  );
}

// An agent keeps cookies between requests, like a browser does.
export function newAgent(app: INestApplication): Agent {
  return request.agent(app.getHttpServer());
}

export function getCookie(
  res: { headers: Record<string, unknown> },
  name: string,
): string | undefined {
  const raw = res.headers['set-cookie'];
  const list = Array.isArray(raw) ? (raw as string[]) : [];
  const match = list.find((c) => c.startsWith(`${name}=`));
  return match?.split(';')[0]?.slice(name.length + 1);
}

// Registers a company and returns an agent logged in as its admin.
export async function signupCompany(app: INestApplication, label: string) {
  const agent = newAgent(app);
  const email = `${label}@example.test`;
  const res = await agent.post('/auth/signup').send({
    organizationName: `${label} Ltd`,
    name: `${label} Admin`,
    email,
    password: PASSWORD,
  });
  if (res.status !== 201) {
    throw new Error(`Signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    agent,
    email,
    user: res.body.user as {
      id: string;
      role: string;
      organizationId: string;
    },
  };
}

// Creates a staff member and returns their details (still on the temporary password).
export async function createStaff(
  admin: Agent,
  role: string,
  label: string,
  password = 'TempPass123!',
) {
  const email = `${label}@example.test`;
  const res = await admin
    .post('/users')
    .send({ name: `${label} Person`, email, role, password });
  if (res.status !== 201) {
    throw new Error(
      `Create staff failed: ${res.status} ${JSON.stringify(res.body)}`,
    );
  }
  return { id: res.body.user.id as string, email, password };
}

// Creates a staff member, logs them in and completes the forced password change.
export async function staffAgent(
  app: INestApplication,
  admin: Agent,
  role: string,
  label: string,
) {
  const staff = await createStaff(admin, role, label);
  const agent = newAgent(app);
  await agent
    .post('/auth/login')
    .send({ email: staff.email, password: staff.password });
  const res = await agent.post('/auth/change-password').send({
    currentPassword: staff.password,
    newPassword: NEW_PASSWORD,
  });
  if (res.status !== 200) {
    throw new Error(`Password change failed: ${res.status}`);
  }
  return { agent, id: staff.id, email: staff.email, password: NEW_PASSWORD };
}