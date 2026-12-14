import type { UserRole } from '@fieldos/shared';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId: string | null;
  mustChangePassword: boolean;
}