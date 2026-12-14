'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { ThemeToggle } from '../../../components/theme-toggle';
import { Brand, Button, FullPageLoader } from '../../../components/ui';
import { useAuth } from '../../../lib/auth';
import { ROLE_LABELS } from '../../../lib/roles';

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, status, logout } = useAuth();

  useEffect(() => {
    if (status === 'anonymous') router.replace('/login');
    else if (status === 'authenticated' && user?.mustChangePassword) {
      router.replace('/change-password');
    }
  }, [status, user, router]);

  if (status !== 'authenticated' || !user || user.mustChangePassword) {
    return <FullPageLoader />;
  }

  async function onSignOut() {
    await logout();
    router.replace('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <Link href="/app" className="text-base">
              <Brand />
            </Link>
            <nav aria-label="Main" className="flex items-center gap-1 text-sm">
              <Link
                href="/app"
                className="rounded-md bg-raised px-3 py-1.5 font-medium"
              >
                Dashboard
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right text-sm leading-tight sm:block">
              <div className="font-medium">{user.name}</div>
              <div className="text-xs text-muted">{ROLE_LABELS[user.role]}</div>
            </div>
            <ThemeToggle />
            <Button variant="ghost" onClick={onSignOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}