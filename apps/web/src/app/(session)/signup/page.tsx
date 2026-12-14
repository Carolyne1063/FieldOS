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

interface Values {
  organizationName: string;
  name: string;
  email: string;
  password: string;
}

type Errors = Partial<Record<keyof Values, string>>;

function validate(v: Values): Errors {
  const errors: Errors = {};
  if (v.organizationName.trim().length < 2) {
    errors.organizationName = 'Enter your company name';
  }
  if (v.name.trim().length < 2) errors.name = 'Enter your full name';
  if (!/^\S+@\S+\.\S+$/.test(v.email)) {
    errors.email = 'Enter a valid email address';
  }
  if (v.password.length < 8) errors.password = 'Use at least 8 characters';
  else if (v.password.length > 72) errors.password = 'Use 72 characters or fewer';
  return errors;
}

export default function SignupPage() {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const { user, status, signup } = useAuth();
  const [values, setValues] = useState<Values>({
    organizationName: '',
    name: '',
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [phase, setPhase] = useState<ScenePhase>('idle');
  const [shakeKey, setShakeKey] = useState(0);
  const holdRedirect = useRef(false);

  useEffect(() => {
    if (holdRedirect.current) return;
    if (status === 'authenticated' && user) router.replace(homePathFor(user));
  }, [status, user, router]);

  function update(key: keyof Values, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setShakeKey((k) => k + 1);
      return;
    }

    setSubmitting(true);
    holdRedirect.current = true;
    try {
      const created = await signup({
        organizationName: values.organizationName.trim(),
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      if (reduced) {
        router.replace(homePathFor(created));
        return;
      }
      setPhase('founded');
      window.setTimeout(() => setPhase('leaving'), 1300);
      window.setTimeout(() => router.replace(homePathFor(created)), 1950);
    } catch (err) {
      holdRedirect.current = false;
      setError(errorMessage(err));
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your company"
      subtitle="Set up your workspace. You will be its first admin."
      variant="signup"
      phase={phase}
      shakeKey={shakeKey}
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error ? <Alert>{error}</Alert> : null}
        <TextField
          id="organizationName"
          label="Company name"
          autoComplete="organization"
          placeholder="SecureView Systems"
          value={values.organizationName}
          onChange={(e) => update('organizationName', e.target.value)}
          error={fieldErrors.organizationName}
        />
        <TextField
          id="name"
          label="Your name"
          autoComplete="name"
          placeholder="Grace Kamau"
          value={values.name}
          onChange={(e) => update('name', e.target.value)}
          error={fieldErrors.name}
        />
        <TextField
          id="email"
          label="Work email"
          type="email"
          autoComplete="email"
          placeholder="name@company.com"
          value={values.email}
          onChange={(e) => update('email', e.target.value)}
          error={fieldErrors.email}
        />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={values.password}
          onChange={(e) => update('password', e.target.value)}
          error={fieldErrors.password}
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
              Company created
            </>
          ) : submitting ? (
            <>
              <Spinner />
              Creating your company…
            </>
          ) : (
            'Create company'
          )}
        </Button>
      </form>
    </AuthShell>
  );
}