'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { AppShell } from '../../../components/app-shell';
import { FullPageLoader } from '../../../components/ui';
import { useAuth } from '../../../lib/auth';

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, status, logout } = useAuth();
  const signingOut = useRef(false);

  useEffect(() => {
    if (signingOut.current) return;
    if (status === 'anonymous') router.replace('/login');
    else if (status === 'authenticated' && user?.mustChangePassword) {
      router.replace('/change-password');
    }
  }, [status, user, router]);

  if (status !== 'authenticated' || !user || user.mustChangePassword) {
    return <FullPageLoader />;
  }

  async function onSignOut() {
    signingOut.current = true;
    await logout();
    window.location.assign('/login');
  }

  return (
    <AppShell user={user} onSignOut={onSignOut}>
      {children}
    </AppShell>
  );
}
