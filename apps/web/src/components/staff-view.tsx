'use client';

import { Plus, Search, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { ROLE_PLURALS } from '../lib/roles';
import {
  STAFF_ROLES,
  isStaffRole,
  listUsers,
  staffStatus,
  updateUser,
  type StaffRole,
  type StaffUser,
} from '../lib/users';
import { AddStaffPanel } from './add-staff-panel';
import { StaffCard } from './staff-card';
import { Alert, Button } from './ui';

type Filter = 'all' | StaffRole;
const FILTERS: Filter[] = ['all', ...STAFF_ROLES];

function Tile({
  label,
  value,
  dot,
}: {
  label: string;
  value: number;
  dot?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3">
      <div className="flex items-center gap-2 text-xs text-muted">
        {dot ? (
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
        ) : null}
        {label}
      </div>
      <div className="mt-1 text-2xl font-medium tabular-nums">{value}</div>
    </div>
  );
}

export function StaffView() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'org_admin';

  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);
  const [openCount, setOpenCount] = useState(0);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  useEffect(() => {
    if (user && !isAdmin) router.replace('/app');
  }, [user, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    listUsers()
      .then((rows) => {
        if (cancelled) return;
        setUsers(rows);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(errorMessage(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!highlightId) return;
    const timer = window.setTimeout(() => setHighlightId(null), 2200);
    return () => window.clearTimeout(timer);
  }, [highlightId]);

  const counts = useMemo(() => {
    const byRole: Record<StaffRole, number> = {
      org_admin: 0,
      dispatcher: 0,
      supervisor: 0,
      technician: 0,
    };
    let active = 0;
    let waiting = 0;
    let inactive = 0;
    for (const u of users) {
      if (isStaffRole(u.role)) byRole[u.role] += 1;
      const status = staffStatus(u);
      if (status === 'active') active += 1;
      else if (status === 'waiting') waiting += 1;
      else inactive += 1;
    }
    return { byRole, active, waiting, inactive };
  }, [users]);

  const openPanel = useCallback(() => {
    setOpenCount((n) => n + 1);
    setPanelOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
    if (justAdded) {
      setHighlightId(justAdded);
      setJustAdded(null);
    }
  }, [justAdded]);

  if (!user || !isAdmin) return null;

  const q = query.trim().toLowerCase();
  const visible = users.filter(
    (u) =>
      (filter === 'all' || u.role === filter) &&
      (!q || `${u.name} ${u.email}`.toLowerCase().includes(q)),
  );

  async function patchUser(
    id: string,
    patch: { role?: StaffRole; isActive?: boolean },
  ) {
    setActionError(null);
    setBusyId(id);
    try {
      const updated = await updateUser(id, patch);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function onSetActive(target: StaffUser, active: boolean) {
    if (!active) {
      const ok = window.confirm(
        `Deactivate ${target.name}? They will be signed out everywhere and will not be able to sign in.`,
      );
      if (!ok) return;
    }
    void patchUser(target.id, { isActive: active });
  }

  return (
    <section className="animate-rise space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium">Staff</h1>
          <p className="mt-1 text-sm text-muted">
            {users.length} {users.length === 1 ? 'person' : 'people'} in your company
          </p>
        </div>
        <Button onClick={openPanel}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add staff
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Total" value={users.length} />
        <Tile label="Active" value={counts.active} dot="bg-success" />
        <Tile label="Waiting to sign in" value={counts.waiting} dot="bg-warning" />
        <Tile label="Inactive" value={counts.inactive} dot="bg-danger" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search staff"
            placeholder="Search by name or email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm placeholder:text-muted"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by role">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
                filter === f
                  ? 'border-accent bg-accent text-accent-fg'
                  : 'border-line text-muted hover:text-fg'
              }`}
            >
              {f === 'all' ? 'All' : ROLE_PLURALS[f]}{' '}
              {f === 'all' ? users.length : counts.byRole[f]}
            </button>
          ))}
        </div>
      </div>

      {actionError ? <Alert>{actionError}</Alert> : null}
      {loadError ? <Alert>{loadError}</Alert> : null}

      {loading ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className="h-[116px] animate-pulse rounded-xl border border-line bg-surface"
            />
          ))}
        </ul>
      ) : (
        <ul key={filter} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((person, index) => (
            <StaffCard
              key={person.id}
              person={person}
              index={index}
              isSelf={person.id === user.id}
              busy={busyId === person.id}
              highlight={highlightId === person.id}
              onChangeRole={(role) => void patchUser(person.id, { role })}
              onSetActive={(active) => onSetActive(person, active)}
            />
          ))}
          {filter === 'all' && !q ? (
            <li>
              <button
                type="button"
                onClick={openPanel}
                className="card-in flex h-full min-h-[116px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-sm text-muted transition-colors hover:border-accent hover:text-fg"
              >
                <UserPlus className="h-5 w-5" aria-hidden="true" />
                Add a teammate
              </button>
            </li>
          ) : null}
        </ul>
      )}

      {!loading && visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          No one matches that search.
        </p>
      ) : null}

      <AddStaffPanel
        open={panelOpen}
        openCount={openCount}
        onClose={closePanel}
        onCreated={(created) => {
          setUsers((prev) => [...prev, created]);
          setJustAdded(created.id);
          setFilter('all');
          setQuery('');
        }}
      />
    </section>
  );
}