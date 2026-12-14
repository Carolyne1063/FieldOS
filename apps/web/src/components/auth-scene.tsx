'use client';

import { useEffect, useState, type RefObject } from 'react';
import { usePrefersReducedMotion } from '../lib/motion';

export type ScenePhase = 'idle' | 'checkin' | 'leaving' | 'founded';
export type SceneVariant = 'login' | 'signup';

const HUB = { x: 300, y: 350 };
const YOU = { x: 560, y: 360 };

const SITES = [
  { x: 420, y: 130, dur: 3.6, begin: 0 },
  { x: 520, y: 565, dur: 4.2, begin: -1.1 },
  { x: 640, y: 210, dur: 3.4, begin: -0.5 },
  { x: 700, y: 470, dur: 4.6, begin: -2 },
  { x: YOU.x, y: YOU.y, dur: 3, begin: -1.6 },
  { x: 160, y: 150, dur: 3.8, begin: -0.9 },
  { x: 140, y: 540, dur: 4, begin: -2.6 },
  { x: 760, y: 90, dur: 4.4, begin: -3.1 },
];

const DIM_NODES = [
  [60, 330],
  [300, 640],
  [880, 200],
  [950, 520],
  [1100, 350],
  [980, 80],
  [1120, 600],
  [260, 60],
] as const;

const EVENTS = [
  { text: 'Peter checked in · Site 3', tone: 'bg-accent' },
  { text: 'Job 218 assigned to Mary', tone: 'bg-warning' },
  { text: 'Report ready · Job 207', tone: 'bg-success' },
  { text: 'Job 214 in progress', tone: 'bg-info' },
  { text: 'Customer signed off · Job 199', tone: 'bg-success' },
  { text: 'Job 203 is overdue', tone: 'bg-danger' },
] as const;

const ON_SITE = [14, 15, 15, 16, 15, 14, 13, 14];

function routePath(site: { x: number; y: number }): string {
  const cx = (HUB.x + site.x) / 2;
  const cy = (HUB.y + site.y) / 2 + (site.y < HUB.y ? -60 : 60);
  return `M${HUB.x} ${HUB.y} Q${cx} ${cy} ${site.x} ${site.y}`;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-line bg-surface/80 px-3 py-2 backdrop-blur">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="text-base font-medium tabular-nums">{value}</div>
    </div>
  );
}

export function AuthScene({
  phase,
  variant = 'login',
  mapRef,
}: {
  phase: ScenePhase;
  variant?: SceneVariant;
  mapRef?: RefObject<HTMLDivElement | null>;
}) {
  const reduced = usePrefersReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setTick((t) => t + 1);
    }, 2600);
    return () => window.clearInterval(id);
  }, [reduced]);

  const calm = variant === 'signup' && phase === 'idle';
  const pingAt = phase === 'founded' ? HUB : phase === 'checkin' ? YOU : null;

  const feed = [0, 1, 2].flatMap((offset) => {
    const n = tick - offset;
    const event = EVENTS[((n % EVENTS.length) + EVENTS.length) % EVENTS.length];
    return event ? [{ key: n, ...event }] : [];
  });
  const you =
    phase === 'checkin'
      ? { text: 'You checked in · Site 5', tone: 'bg-accent' }
      : phase === 'founded'
        ? { text: 'Your company is live', tone: 'bg-success' }
        : null;

  return (
    <div
      className="scene absolute inset-0 overflow-hidden bg-canvas"
      data-phase={phase}
      data-calm={calm ? 'true' : 'false'}
      aria-hidden="true"
    >
      <div className="scene-zoom absolute inset-0">
        <div
          ref={mapRef}
          className="absolute -inset-5 transition-transform duration-300 ease-out"
        >
          <svg
            viewBox="0 0 1200 700"
            preserveAspectRatio="xMidYMid slice"
            className="h-full w-full"
          >
            <defs>
              <pattern
                id="scene-grid"
                width="32"
                height="32"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1.2" className="fill-line" />
              </pattern>
            </defs>
            <rect width="1200" height="700" fill="url(#scene-grid)" />

            {DIM_NODES.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5" className="fill-line" />
            ))}

            {SITES.map((site, i) => {
              const id = `scene-route-${i}`;
              const dur = `${site.dur}s`;
              const begin = `${site.begin}s`;
              return (
                <g key={id}>
                  <path
                    id={id}
                    d={routePath(site)}
                    fill="none"
                    strokeDasharray="4 7"
                    className="stroke-line"
                  />
                  <circle
                    cx={site.x}
                    cy={site.y}
                    r="6"
                    opacity="0.45"
                    className="fill-muted"
                  />
                  {reduced ? null : (
                    <g className="scene-dot">
                      <circle
                        cx={site.x}
                        cy={site.y}
                        r="6"
                        fill="none"
                        strokeWidth="2"
                        opacity="0"
                        className="stroke-accent"
                      >
                        <animate
                          attributeName="r"
                          values="6;6;22"
                          keyTimes="0;0.86;1"
                          dur={dur}
                          begin={begin}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="opacity"
                          values="0;0;0.9;0"
                          keyTimes="0;0.86;0.88;1"
                          dur={dur}
                          begin={begin}
                          repeatCount="indefinite"
                        />
                      </circle>
                      <circle r="4.5" className="fill-accent">
                        <animateMotion
                          dur={dur}
                          begin={begin}
                          repeatCount="indefinite"
                        >
                          <mpath href={`#${id}`} />
                        </animateMotion>
                      </circle>
                    </g>
                  )}
                </g>
              );
            })}

            {reduced ? null : (
              <circle
                cx={HUB.x}
                cy={HUB.y}
                r="10"
                fill="none"
                strokeWidth="2"
                opacity="0.7"
                className="stroke-accent"
              >
                <animate
                  attributeName="r"
                  values="10;38"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  values="0.7;0"
                  dur="2.4s"
                  repeatCount="indefinite"
                />
              </circle>
            )}
            <rect
              x={HUB.x - 10}
              y={HUB.y - 10}
              width="20"
              height="20"
              rx="5"
              className="scene-hub-core fill-accent"
            />
            <text
              x={HUB.x}
              y={HUB.y + 38}
              textAnchor="middle"
              fontSize="14"
              className="fill-muted"
            >
              Dispatch
            </text>

            {pingAt ? (
              <circle
                key={phase}
                cx={pingAt.x}
                cy={pingAt.y}
                r="10"
                fill="none"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
                className="scene-ping stroke-accent"
              />
            ) : null}
          </svg>
        </div>
      </div>

      <div className="scene-hud pointer-events-none absolute left-6 top-6 hidden gap-3 md:flex">
        <Stat label="Jobs today" value={128 + tick} />
        <Stat label="On site now" value={ON_SITE[tick % ON_SITE.length] ?? 14} />
      </div>

      <div className="scene-hud pointer-events-none absolute bottom-6 left-6 hidden w-64 flex-col gap-1.5 md:flex">
        {you ? (
          <div
            key={phase}
            className="toast-in flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs"
          >
            <span className={`h-1.5 w-1.5 flex-none rounded-full ${you.tone}`} />
            <span className="truncate">{you.text}</span>
          </div>
        ) : null}
        {feed.map((item, i) => (
          <div
            key={item.key}
            className="toast-in flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs"
            style={{ opacity: i === 0 ? 1 : i === 1 ? 0.7 : 0.4 }}
          >
            <span className={`h-1.5 w-1.5 flex-none rounded-full ${item.tone}`} />
            <span className="truncate">{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}