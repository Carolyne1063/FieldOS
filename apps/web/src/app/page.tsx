import Link from 'next/link';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 text-center">
      <div className="animate-rise space-y-4">
        <h1 className="text-5xl font-semibold tracking-tight text-accent sm:text-6xl">
          FieldOS
        </h1>
        <p className="mx-auto max-w-md text-muted">
          Run your field operations from one place: jobs, technicians, sites and
          reports.
        </p>
      </div>
      <div className="flex gap-3">
        <Link
          href="/signup"
          className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
        >
          Create your company
        </Link>
        <Link
          href="/login"
          className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-muted transition-colors hover:bg-raised hover:text-fg"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}