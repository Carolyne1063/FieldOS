import type { SessionUser } from './types';

// The one place that decides where a signed-in person lands.
// Role-specific home screens (technician jobs, platform admin) plug in here later.
export function homePathFor(user: SessionUser): string {
  if (user.mustChangePassword) return '/change-password';
  return '/app';
}