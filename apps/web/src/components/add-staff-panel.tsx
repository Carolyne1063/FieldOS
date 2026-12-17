'use client';

import { Check, Copy, RefreshCw, X } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { errorMessage } from '../lib/api';
import { usePrefersReducedMotion } from '../lib/motion';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '../lib/roles';
import {
  STAFF_ROLES,
  createUser,
  type StaffRole,
  type StaffUser,
} from '../lib/users';
import { RoleIcon } from './role-icon';
import { Alert, Button, Spinner, TextField } from './ui';

function generatePassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return (
    Array.from(bytes, (b) => alphabet.charAt(b % alphabet.length)).join('') + '!'
  );
}

const noopSubscribe = () => () => {};

// False on the server and during hydration, true afterwards.
function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

interface Created {
  name: string;
  email: string;
  password: string;
}

function PanelBody({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (user: StaffUser) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('technician');
  const [password, setPassword] = useState(() => generatePassword());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const errors: Record<string, string> = {};
    if (name.trim().length < 2) errors.name = 'Enter their full name';
    if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email address';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await createUser({
        name: name.trim(),
        email: email.trim(),
        role,
        password,
      });
      onCreated(user);
      setCreated({ name: user.name, email: user.email, password });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function copyDetails() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(
        `Email: ${created.email}\nTemporary password: ${created.password}`,
      );
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (created) {
    return (
      <div className="flex flex-col gap-4">
        <div className="pop-in flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success">
          <Check className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-medium">{created.name} was added</h2>
          <p className="mt-1 text-sm text-muted">
            Share these sign-in details with them. The password is shown only now,
            and they will choose their own the first time they sign in.
          </p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-line bg-canvas p-3 font-mono text-sm">
          <dt className="text-muted">Email</dt>
          <dd className="break-all">{created.email}</dd>
          <dt className="text-muted">Password</dt>
          <dd className="break-all">{created.password}</dd>
        </dl>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={copyDetails}>
            {copied ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy details'}
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Add a staff member</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      <TextField
        id="staff-name"
        label="Full name"
        placeholder="Samuel Kiptoo"
        autoComplete="off"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fieldErrors.name}
      />
      <TextField
        id="staff-email"
        label="Email"
        type="email"
        placeholder="samuel@company.com"
        autoComplete="off"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={fieldErrors.email}
      />

      <div className="space-y-1.5">
        <span id="role-label" className="text-sm font-medium">
          Role
        </span>
        <div
          role="radiogroup"
          aria-labelledby="role-label"
          className="grid grid-cols-2 gap-2"
        >
          {STAFF_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={`flex flex-col gap-1 rounded-lg border p-3 text-left text-sm transition-colors ${
                role === r
                  ? 'border-accent bg-accent/10'
                  : 'border-line hover:border-muted/50'
              }`}
            >
              <RoleIcon
                role={r}
                className={`h-4 w-4 ${role === r ? 'text-accent' : 'text-muted'}`}
              />
              <span className="font-medium">{ROLE_LABELS[r]}</span>
              <span className="text-xs leading-snug text-muted">
                {ROLE_DESCRIPTIONS[r]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <TextField
        id="staff-password"
        label="Temporary password"
        readOnly
        className="font-mono"
        hint="They will be asked to choose their own when they first sign in."
        value={password}
        trailing={
          <button
            type="button"
            aria-label="Generate another password"
            onClick={() => setPassword(generatePassword())}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:text-fg"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        }
      />

      <div className="flex gap-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? (
            <>
              <Spinner />
              Adding…
            </>
          ) : (
            'Add staff member'
          )}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function AddStaffPanel({
  open,
  openCount,
  onClose,
  onCreated,
}: {
  open: boolean;
  openCount: number;
  onClose: () => void;
  onCreated: (user: StaffUser) => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const isClient = useIsClient();

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLInputElement>('input')?.focus();
    }, 320);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
    };
  }, [open, onClose]);

  if (!isClient) return null;

  const slide = reduced ? 'none' : 'transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1), visibility 300ms';
  const fade = reduced ? 'none' : 'opacity 300ms ease, visibility 300ms';

  return createPortal(
    <div
      inert={!open}
      className="fixed inset-0 z-50"
      style={{ pointerEvents: open ? 'auto' : 'none' }}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-canvas"
        style={{
          opacity: open ? 0.6 : 0,
          visibility: open ? 'visible' : 'hidden',
          transition: fade,
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Add a staff member"
        className="absolute inset-y-0 right-0 w-full max-w-sm overflow-y-auto border-l border-line bg-surface p-5"
        style={{
          transform: open ? 'none' : 'translateX(100%)',
          visibility: open ? 'visible' : 'hidden',
          transition: slide,
        }}
      >
        <PanelBody key={openCount} onClose={onClose} onCreated={onCreated} />
      </div>
    </div>,
    document.body,
  );
}