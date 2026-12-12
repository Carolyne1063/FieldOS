export const TEST_DB_NAME = 'fieldos_test';
export const TEST_DATABASE_URL = `postgresql://fieldos:fieldos_dev_password@localhost:5432/${TEST_DB_NAME}`;
export const ADMIN_DATABASE_URL =
  'postgresql://fieldos:fieldos_dev_password@localhost:5432/postgres';

export function applyTestEnv() {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.REDIS_URL = 'redis://localhost:6379';
  process.env.JWT_ACCESS_SECRET = 'test-secret-test-secret-test-secret-123';
  process.env.WEB_ORIGIN = 'http://localhost:3000';
}