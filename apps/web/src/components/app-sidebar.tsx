'use client';

import type { UserRole } from '@fieldos/shared';
import {
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Users,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import type { ReactNode } from 'react';
import { ROLE_LABELS } from '../lib/roles';
import type { SessionUser } from '../lib/types';
import { Avatar } from './avatar';

interface NavEntry {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  roles?: UserRole[];
}

// New modules (Jobs, Customers, Equipment, Reports) get added here as they are built.
const NAV: NavEntry[] = [
  { href: '/app', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/app/staff', label: 'Staff', icon: Users, roles: ['org_admin'] },
];

const ITEM =
  'group relative flex h-10 w-full items-center rounded-lg px-[15px] text-sm font-medium transition-colors';

function Label({
  collapsed,
  children,
}: {
  collapsed: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`overflow-hidden transition-[max-width,opacity] duration-300 ${
        collapsed ? 'max-w-0 opacity-0' : 'max-w-44 opacity-100'
      }`}
    >
      <span className="block whitespace-nowrap pl-3">{children}</span>
    </span>
  );
}

function Tip({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md border border-line bg-raised px-2 py-1 text-xs text-fg opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {children}
    </span>
  );
}

function NavItem({
  href,
  label,
  icon: Icon,
  exact = false,
  collapsed,
  onNavigate,
}: NavEntry & { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`${ITEM} ${
        active ? 'bg-raised text-fg' : 'text-muted hover:bg-raised/60 hover:text-fg'
      }`}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute -left-3 bottom-2 top-2 w-[3px] rounded-r bg-accent"
        />
      ) : null}
      <Icon className="h-[18px] w-[18px] flex-none" aria-hidden="true" />
      <Label collapsed={collapsed}>{label}</Label>
      <Tip show={collapsed}>{label}</Tip>
    </Link>
  );
}

function ActionItem({
  label,
  icon,
  collapsed,
  onClick,
  expanded,
}: {
  label: string;
  icon: ReactNode;
  collapsed: boolean;
  onClick: () => void;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className={`${ITEM} text-muted hover:bg-raised/60 hover:text-fg`}
    >
      {icon}
      <Label collapsed={collapsed}>{label}</Label>
      <Tip show={collapsed}>{label}</Tip>
    </button>
  );
}

function ThemeItem({ collapsed }: { collapsed: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <ActionItem
      label="Switch theme"
      collapsed={collapsed}
      onClick={() => setTheme(resolvedTheme === 'light' ? 'dark' : 'light')}
      icon={
        <span className="relative h-[18px] w-[18px] flex-none">
          <Sun className="theme-icon-sun h-[18px] w-[18px]" aria-hidden="true" />
          <Moon className="theme-icon-moon h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      }
    />
  );
}

export function SidebarContent({
  user,
  collapsed,
  onToggle,
  onNavigate,
  onSignOut,
}: {
  user: SessionUser;
  collapsed: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const items = NAV.filter((n) => !n.roles || n.roles.includes(user.role));

  return (
    <div className="flex h-full flex-col px-3 py-3">
      <div className="flex h-10 items-center px-[15px]">
        <Link
          href="/app"
          onClick={onNavigate}
          aria-label="FieldOS home"
          className="flex items-center gap-2 text-base font-medium"
        >
          <span className="h-4 w-4 flex-none rounded bg-accent" aria-hidden="true" />
          <span
            className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ${
              collapsed ? 'max-w-0 opacity-0' : 'max-w-32 opacity-100'
            }`}
          >
            FieldOS
          </span>
        </Link>
        {!collapsed && onToggle ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Collapse sidebar"
            title="Collapse sidebar ( [ )"
            className="ml-auto -mr-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg"
          >
            <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {collapsed && onToggle ? (
        <div className="mt-2">
          <ActionItem
            label="Expand sidebar"
            collapsed
            onClick={onToggle}
            expanded={false}
            icon={
              <PanelLeftOpen
                className="h-[18px] w-[18px] flex-none"
                aria-hidden="true"
              />
            }
          />
        </div>
      ) : null}

      <div className="group relative mt-3 flex items-center border-y border-line px-[6px] py-3">
        <Avatar name={user.name} size="sm" />
        <Label collapsed={collapsed}>
          <span className="block leading-tight">
            <span className="block max-w-36 truncate text-sm font-medium">
              {user.name}
            </span>
            <span className="block text-xs text-muted">{ROLE_LABELS[user.role]}</span>
          </span>
        </Label>
        <Tip show={collapsed}>{user.name}</Tip>
      </div>

      <nav
        aria-label="Main"
        className={`mt-3 flex min-h-0 flex-1 flex-col gap-1 ${
          collapsed ? 'overflow-visible' : 'overflow-y-auto'
        }`}
      >
        {items.map((item) => (
          <NavItem
            key={item.href}
            {...item}
            collapsed={collapsed}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="flex flex-col gap-1 border-t border-line pt-3">
        <ThemeItem collapsed={collapsed} />
        <ActionItem
          label="Sign out"
          collapsed={collapsed}
          onClick={onSignOut}
          icon={<LogOut className="h-[18px] w-[18px] flex-none" aria-hidden="true" />}
        />
      </div>
    </div>
  );
}