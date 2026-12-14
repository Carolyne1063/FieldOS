'use client';

import Link from 'next/link';
import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { usePrefersReducedMotion } from '../lib/motion';
import { AuthScene, type SceneVariant, type ScenePhase } from './auth-scene';
import { ThemeToggle } from './theme-toggle';
import { Brand } from './ui';

export function AuthShell({
  title,
  subtitle,
  footer,
  children,
  phase = 'idle',
  variant = 'login',
  shakeKey = 0,
}: {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
  phase?: ScenePhase;
  variant?: SceneVariant;
  shakeKey?: number;
}) {
  const reduced = usePrefersReducedMotion();
  const mapRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shakeKey === 0 || reduced) return;
    cardRef.current?.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-8px)' },
        { transform: 'translateX(7px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'ease-out' },
    );
  }, [shakeKey, reduced]);

  function onPointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (reduced || event.pointerType !== 'mouse') return;
    const nx = event.clientX / window.innerWidth - 0.5;
    const ny = event.clientY / window.innerHeight - 0.5;
    if (tiltRef.current) {
      tiltRef.current.style.transform = `perspective(900px) rotateY(${(nx * 8).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg)`;
    }
    if (mapRef.current) {
      mapRef.current.style.transform = `translate(${(-nx * 18).toFixed(1)}px, ${(-ny * 12).toFixed(1)}px)`;
    }
  }

  function onPointerLeave() {
    if (tiltRef.current) tiltRef.current.style.transform = '';
    if (mapRef.current) mapRef.current.style.transform = '';
  }

  return (
    <main
      className="theme-fade relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 lg:justify-end lg:pr-[8vw]"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <AuthScene phase={phase} variant={variant} mapRef={mapRef} />
      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>
      <div
        ref={tiltRef}
        className="relative z-10 w-full max-w-sm transition-transform duration-200 ease-out"
      >
        <Link href="/" className="mb-8 flex justify-center text-lg">
          <Brand />
        </Link>
        <div
          ref={cardRef}
          className={`auth-card rounded-xl border border-line bg-surface/90 p-6 backdrop-blur ${
            phase === 'leaving' ? 'auth-card-leaving' : ''
          }`}
        >
          <h1 className="text-lg font-medium">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
        {footer ? (
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        ) : null}
      </div>
    </main>
  );
}