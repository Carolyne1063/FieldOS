import { describe, expect, it } from 'vitest';
import { staffStatus, type StaffUser } from './users';

const base: StaffUser = {
  id: 'u1',
  name: 'Peter Otieno',
  email: 'peter@example.test',
  role: 'technician',
  isActive: true,
  mustChangePassword: false,
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('staffStatus', () => {
  it('is active for a signed-in, enabled user', () => {
    expect(staffStatus(base)).toBe('active');
  });

  it('is waiting while the temporary password is still in use', () => {
    expect(staffStatus({ ...base, mustChangePassword: true })).toBe('waiting');
  });

  it('is inactive for a deactivated user, whatever else is true', () => {
    expect(
      staffStatus({ ...base, isActive: false, mustChangePassword: true }),
    ).toBe('inactive');
  });
});