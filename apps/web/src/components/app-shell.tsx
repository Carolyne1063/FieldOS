'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useSidebarCollapsed } from '../lib/sidebar';
import type { SessionUser } from '../lib/types';
import { SidebarContent } from './app-sidebar';
import { Brand } from './ui';

export function AppShell({
  user,
  onSignOut,
  children,
}: {
  user: SessionUser;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [collapsed, toggle] = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (event.key !== '[' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (!typing) toggle();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  return (
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-surface transition-[width] duration-300 motion-reduce:transition-none md:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <SidebarContent
          user={user}
          collapsed={collapsed}
          onToggle={toggle}
          onSignOut={onSignOut}
        />
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/80 px-4 backdrop-blur md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <Link href="/app" className="text-base">
          <Brand />
        </Link>
      </header>

      <div
        className={`transition-[padding] duration-300 motion-reduce:transition-none ${
          collapsed ? 'md:pl-[72px]' : 'md:pl-64'
        }`}
      >
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-8">{children}</main>
      </div>

      <div
        inert={!mobileOpen}
        className={`fixed inset-0 z-40 md:hidden ${mobileOpen ? '' : 'pointer-events-none'}`}
      >
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-canvas transition-opacity duration-300 ${
            mobileOpen ? 'opacity-60' : 'opacity-0'
          }`}
        />
        <aside
          className={`absolute inset-y-0 left-0 w-64 border-r border-line bg-surface transition-transform duration-300 motion-reduce:transition-none ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SidebarContent
            user={user}
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
            onSignOut={onSignOut}
          />
        </aside>
      </div>
    </div>
  );
}