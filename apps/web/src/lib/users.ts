import type { UserRole } from '@fieldos/shared';
import { api } from './api';

export const STAFF_ROLES = [
  'org_admin',
  'dispatcher',
  'supervisor',
  'technician',
] as const satisfies readonly UserRole[];

export type StaffRole = (typeof STAFF_ROLES)[number];

export function isStaffRole(role: UserRole): role is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(role);
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export type StaffStatus = 'active' | 'waiting' | 'inactive';

export function staffStatus(user: StaffUser): StaffStatus {
  if (!user.isActive) return 'inactive';
  if (user.mustChangePassword) return 'waiting';
  return 'active';
}

export async function listUsers(): Promise<StaffUser[]> {
  const res = await api<{ users: StaffUser[] }>('/users');
  return res.users;
}

export async function createUser(input: {
  name: string;
  email: string;
  role: StaffRole;
  password: string;
}): Promise<StaffUser> {
  const res = await api<{ user: StaffUser }>('/users', {
    method: 'POST',
    body: input,
  });
  return res.user;
}

export async function updateUser(
  id: string,
  patch: { name?: string; role?: StaffRole; isActive?: boolean },
): Promise<StaffUser> {
  const res = await api<{ user: StaffUser }>(`/users/${id}`, {
    method: 'PATCH',
    body: patch,
  });
  return res.user;
}
