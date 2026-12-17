import type { UserRole } from '@fieldos/shared';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Platform admin',
  org_admin: 'Admin',
  dispatcher: 'Dispatcher',
  supervisor: 'Supervisor',
  technician: 'Technician',
  customer: 'Customer',
};

export const ROLE_PLURALS: Record<UserRole, string> = {
  super_admin: 'Platform admins',
  org_admin: 'Admins',
  dispatcher: 'Dispatchers',
  supervisor: 'Supervisors',
  technician: 'Technicians',
  customer: 'Customers',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  super_admin: 'Runs the FieldOS platform',
  org_admin: 'Full control of the company',
  dispatcher: 'Creates and assigns jobs',
  supervisor: 'Reviews finished work',
  technician: 'Does the field work',
  customer: 'Requests and tracks jobs',
};