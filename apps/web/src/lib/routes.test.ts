import { describe, expect, it } from 'vitest';
import { homePathFor } from './routes';
import type { SessionUser } from './types';

const user: SessionUser = {
  id: 'u1',
  name: 'Peter Otieno',
  email: 'peter@example.test',
  role: 'technician',
  organizationId: 'o1',
  mustChangePassword: false,
};

describe('homePathFor', () => {
  it('sends signed-in users to the app', () => {
    expect(homePathFor(user)).toBe('/app');
  });

  it('sends users on a temporary password to the change-password screen', () => {
    expect(homePathFor({ ...user, mustChangePassword: true })).toBe(
      '/change-password',
    );
  });
});