import type { UserRole } from '@fieldos/shared';
import {
  ClipboardCheck,
  Headset,
  ShieldCheck,
  UserRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<UserRole, LucideIcon> = {
  super_admin: ShieldCheck,
  org_admin: ShieldCheck,
  dispatcher: Headset,
  supervisor: ClipboardCheck,
  technician: Wrench,
  customer: UserRound,
};

export function RoleIcon({
  role,
  className,
}: {
  role: UserRole;
  className?: string;
}) {
  const Icon = ICONS[role];
  return <Icon className={className} aria-hidden="true" />;
}