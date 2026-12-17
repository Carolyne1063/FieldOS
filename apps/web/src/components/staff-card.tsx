'use client';

import { Check, Ellipsis } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ROLE_LABELS } from '../lib/roles';
import {
  STAFF_ROLES,
  isStaffRole,
  staffStatus,
  type StaffRole,
  type StaffUser,
} from '../lib/users';
import { Avatar } from './avatar';
import { Badge } from './badge';
import { RoleIcon } from './role-icon';
import { useState } from 'react';

const STATUS = {
  active: { label: 'Active', dot: 'bg-success' },
  waiting: { label: 'Waiting for first sign-in', dot: 'bg-warning' },
  inactive: { label: 'Inactive', dot: 'bg-danger' },
} as const;

function ActionMenu({
  person,
  open,
  setOpen,
  disabled,
  onChangeRole,
  onSetActive,
}: {
  person: StaffUser;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  onChangeRole: (role: StaffRole) => void;
  onSetActive: (active: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${person.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg disabled:opacity-50"
      >
        <Ellipsis className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          role="menu"
          className="animate-rise absolute right-0 top-9 z-20 w-52 rounded-xl border border-line bg-surface p-1.5 shadow-lg shadow-black/20"
        >
          {isStaffRole(person.role) ? (
            <>
              <div className="px-2 pb-1 pt-1.5 text-xs text-muted">Change role</div>
              {STAFF_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  role="menuitemradio"
                  aria-checked={person.role === role}
                  onClick={() => {
                    setOpen(false);
                    if (person.role !== role) onChangeRole(role);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-raised"
                >
                  <RoleIcon role={role} className="h-4 w-4 text-muted" />
                  <span className="flex-1">{ROLE_LABELS[role]}</span>
                  {person.role === role ? (
                    <Check className="h-4 w-4 text-accent" aria-hidden="true" />
                  ) : null}
                </button>
              ))}
              <div className="my-1.5 border-t border-line" />
            </>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onSetActive(!person.isActive);
            }}
            className={`flex w-full items-center rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-raised ${
              person.isActive ? 'text-danger' : ''
            }`}
          >
            {person.isActive ? 'Deactivate' : 'Reactivate'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function StaffCard({
  person,
  isSelf,
  busy,
  highlight,
  index,
  onChangeRole,
  onSetActive,
}: {
  person: StaffUser;
  isSelf: boolean;
  busy: boolean;
  highlight: boolean;
  index: number;
  onChangeRole: (role: StaffRole) => void;
  onSetActive: (active: boolean) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const status = staffStatus(person);
  const info = STATUS[status];

  return (
    <li
      className={`${highlight ? 'card-new' : 'card-in'} relative flex items-start gap-3 rounded-xl border border-line bg-surface p-4 transition-[transform,opacity] duration-200 hover:-translate-y-0.5 ${
        menuOpen ? 'z-20' : ''
      } ${status === 'inactive' ? 'opacity-60 hover:opacity-100' : ''}`}
      style={{
        animationDelay: highlight ? '0ms' : `${Math.min(index, 12) * 45}ms`,
      }}
    >
      <Avatar name={person.name} dotClass={info.dot} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{person.name}</span>
          {isSelf ? <Badge tone="info">You</Badge> : null}
        </div>
        <div className="truncate text-sm text-muted">{person.email}</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1 rounded-md bg-raised px-2 py-0.5 text-fg">
            <RoleIcon role={person.role} className="h-3 w-3" />
            {ROLE_LABELS[person.role]}
          </span>
          <span>{info.label}</span>
        </div>
      </div>
      {isSelf ? null : (
        <ActionMenu
          person={person}
          open={menuOpen}
          setOpen={setMenuOpen}
          disabled={busy}
          onChangeRole={onChangeRole}
          onSetActive={onSetActive}
        />
      )}
    </li>
  );
}