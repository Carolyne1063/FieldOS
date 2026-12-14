'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ScenePhase } from '../../../components/auth-scene';
import { AuthShell } from '../../../components/auth-shell';
import { PasswordField } from '../../../components/password-field';
import { Alert, Button, Spinner, TextField } from '../../../components/ui';
import { errorMessage } from '../../../lib/api';
import { useAuth } from '../../../lib/auth';
import { usePrefersReducedMotion } from '../../../lib/motion';
import { homePathFor } from '../../../lib/routes';

export default function LoginPage() {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const { user, status, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [badLogin, setBadLogin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<ScenePhase>('idle');
  const [shakeKey, setShakeKey] = useState(0);
  // While the check-in animation plays, this page redirects by itself.
  const holdRedirect = useRef(false);

  useEffect(() => {
    if (holdRedirect.current) return;
    if (status === 'authenticated' && user) router.replace(homePathFor(user));
  }, [status, user, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setBadLogin(false);
    setSubmitting(true);
    holdRedirect.current = true;

    try {
      const signedIn = await login(email, password);
      if (reduced) {
        router.replace(homePathFor(signedIn));
        return;
      }
      setPhase('checkin');
      window.setTimeout(() => setPhase('leaving'), 1100);
      window.setTimeout(() => router.replace(homePathFor(signedIn)), 1750);
    } catch (err) {
      holdRedirect.current = false;
      setError(errorMessage(err));
      setBadLogin(true);
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Enter your details to continue."
      phase={phase}
      shakeKey={shakeKey}
      footer={
        <>
          New to FieldOS?{' '}
          <Link href="/signup" className="text-accent hover:underline">
            Create your company
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="stagger space-y-4">
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@company.com"
          value={email}
          invalid={badLogin}
          onChange={(e) => {
            setEmail(e.target.value);
            setBadLogin(false);
          }}
          required
        />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="current-password"
          value={password}
          invalid={badLogin}
          onChange={(e) => {
            setPassword(e.target.value);
            setBadLogin(false);
          }}
          required
        />
        <Button
          type="submit"
          variant={phase === 'idle' ? 'primary' : 'success'}
          className="w-full"
          disabled={submitting && phase === 'idle'}
        >
          {phase !== 'idle' ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Checked in
            </>
          ) : submitting ? (
            <>
              <Spinner />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>
    </AuthShell>
  );
}