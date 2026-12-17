'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthShell } from '../../../components/auth-shell';
import {
  Alert,
  Button,
  FullPageLoader,
  TextField,
} from '../../../components/ui';
import { errorMessage } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, status, changePassword, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
    if (signingOut.current) return;
    if (status === 'anonymous') router.replace('/login');
  }, [status, router]);
  const signingOut = useRef(false);
  if (status !== 'authenticated' || !user) return <FullPageLoader />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const errors: Record<string, string> = {};
    if (!current) errors.current = 'Enter your current password';
    if (next.length < 8) errors.next = 'Use at least 8 characters';
    else if (next.length > 72) errors.next = 'Use 72 characters or fewer';
    else if (next === current) {
      errors.next = 'Choose a password different from the current one';
    }
    if (confirm !== next) errors.confirm = 'The passwords do not match';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await changePassword(current, next);
      router.replace('/app');
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

      async function onSignOut() {
    signingOut.current = true;
    await logout();
    window.location.assign('/login');
  }

  return (
    <AuthShell
      title={user.mustChangePassword ? 'Set your new password' : 'Change your password'}
      subtitle={
        user.mustChangePassword
          ? 'Your account was set up with a temporary password. Choose your own to continue.'
          : undefined
      }
      footer={
        <button
          type="button"
          onClick={onSignOut}
          className="text-accent hover:underline"
        >
          Sign out
        </button>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          id="current"
          label="Current password"
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          error={fieldErrors.current}
        />
        <TextField
          id="next"
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={next}
          onChange={(e) => setNext(e.target.value)}
          error={fieldErrors.next}
        />
        <TextField
          id="confirm"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={fieldErrors.confirm}
        />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save password'}
        </Button>
      </form>
    </AuthShell>
  );
}