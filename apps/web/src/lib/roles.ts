import type { UserRole } from '@fieldos/shared';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Platform admin',
  org_admin: 'Admin',
  dispatcher: 'Dispatcher',
  supervisor: 'Supervisor',
  technician: 'Technician',
  customer: 'Customer',
};