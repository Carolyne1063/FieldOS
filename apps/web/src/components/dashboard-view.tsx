'use client';

import { useAuth } from '../lib/auth';
import { ROLE_LABELS } from '../lib/roles';

export function DashboardView() {
  const { user } = useAuth();
  if (!user) return null;

  const firstName = user.name.split(' ')[0];

  return (
    <section className="animate-rise">
      <h1 className="text-2xl font-medium">Welcome, {firstName}</h1>
      <p className="mt-1 text-sm text-muted">
        You are signed in as {ROLE_LABELS[user.role]}.
      </p>
      <div className="mt-8 rounded-xl border border-dashed border-line bg-surface p-8 text-center">
        <h2 className="text-base font-medium">Your dashboard is empty for now</h2>
        <p className="mt-1 text-sm text-muted">
          Jobs, technicians and reports will show up here as they are set up.
        </p>
      </div>
    </section>
  );
}