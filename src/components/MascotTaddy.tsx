import * as React from 'react';
import Card from './ui/Card';
import { cn } from '../utils/cn';

type MascotVariant = 'home' | 'learn' | 'review';

function hashString(input: string) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pick<T,>(items: T[], seed: string) {
  if (items.length === 0) throw new Error('pick: empty array');
  const idx = hashString(seed) % items.length;
  return items[idx];
}

function PigIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="taddyPink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd3dc" />
          <stop offset="1" stopColor="#ffb8c6" />
        </linearGradient>
        <linearGradient id="taddySnout" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb7c8" />
          <stop offset="1" stopColor="#ff97b0" />
        </linearGradient>
      </defs>

      {/* Ears */}
      <path
        d="M16 18c-3-7 4-12 10-9 2 1 3 4 2 7-4 2-7 3-12 2Z"
        fill="url(#taddyPink)"
        stroke="rgba(0,0,0,0.18)"
        strokeWidth="1.2"
      />
      <path
        d="M48 18c3-7-4-12-10-9-2 1-3 4-2 7 4 2 7 3 12 2Z"
        fill="url(#taddyPink)"
        stroke="rgba(0,0,0,0.18)"
        strokeWidth="1.2"
      />

      {/* Head */}
      <path
        d="M12 30c0-10 9-18 20-18s20 8 20 18c0 14-8 22-20 22S12 44 12 30Z"
        fill="url(#taddyPink)"
        stroke="rgba(0,0,0,0.18)"
        strokeWidth="1.2"
      />

      {/* Cheeks */}
      <circle cx="19" cy="36" r="3.2" fill="rgba(255,45,85,0.10)" />
      <circle cx="45" cy="36" r="3.2" fill="rgba(255,45,85,0.10)" />

      {/* Eyes */}
      <circle cx="24" cy="30.5" r="2.1" fill="rgba(0,0,0,0.70)" />
      <circle cx="40" cy="30.5" r="2.1" fill="rgba(0,0,0,0.70)" />
      <circle cx="23.3" cy="29.8" r="0.7" fill="rgba(255,255,255,0.85)" />
      <circle cx="39.3" cy="29.8" r="0.7" fill="rgba(255,255,255,0.85)" />

      {/* Snout */}
      <path
        d="M23 38c0-4 4-7 9-7s9 3 9 7-4 8-9 8-9-4-9-8Z"
        fill="url(#taddySnout)"
        stroke="rgba(0,0,0,0.16)"
        strokeWidth="1.1"
      />
      <ellipse cx="29" cy="38.5" rx="1.8" ry="2.3" fill="rgba(0,0,0,0.24)" />
      <ellipse cx="35" cy="38.5" rx="1.8" ry="2.3" fill="rgba(0,0,0,0.24)" />

      {/* Tiny book */}
      <path
        d="M8.5 44.5c2-2 6-2 8 0v8c-2-2-6-2-8 0v-8Z"
        fill="#ffffff"
        stroke="rgba(0,0,0,0.14)"
        strokeWidth="1.1"
      />
      <path
        d="M16.5 44.5c2-2 6-2 8 0v8c-2-2-6-2-8 0v-8Z"
        fill="#ffffff"
        stroke="rgba(0,0,0,0.14)"
        strokeWidth="1.1"
      />
      <path d="M12.2 46.8h2.8" stroke="rgba(0,0,0,0.20)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M12.2 49.3h2.8" stroke="rgba(0,0,0,0.20)" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

const HOME_LINES = [
  '泰迪小猪：今天也要稳稳学习。',
  '泰迪小猪：慢慢来，但每天都来。',
  '泰迪小猪：把今天的任务做完就很厉害。',
  '泰迪小猪：不求多，只求记牢。',
];

const LEARN_LINES = [
  '泰迪小猪：先看懂，再记住。',
  '泰迪小猪：别急，跟我一步一步来。',
  '泰迪小猪：你比昨天更强一点点。',
  '泰迪小猪：记住一个，就赢一次。',
  '泰迪小猪：拼写要稳，慢一点更准。',
];

const REVIEW_LINES = [
  '泰迪小猪：复习是把知识变成肌肉记忆。',
  '泰迪小猪：忘了也没关系，明天再赢回来。',
  '泰迪小猪：模糊也算进步，我们把它变清晰。',
  '泰迪小猪：今天复习完，明天就更轻松。',
];

export default function MascotTaddy({
  variant,
  seed,
  title,
  subtitle,
  compact,
}: {
  variant: MascotVariant;
  seed: string;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const pool =
    variant === 'learn' ? LEARN_LINES : variant === 'review' ? REVIEW_LINES : HOME_LINES;

  const line = React.useMemo(() => pick(pool, seed), [pool, seed]);

  return (
    <Card
      elevated={false}
      className={cn(
        'relative overflow-hidden',
        compact ? 'p-3' : 'p-4',
      )}
    >
      <div className="absolute inset-0 opacity-[0.30]" aria-hidden="true">
        <svg viewBox="0 0 240 140" className="h-full w-full">
          <defs>
            <radialGradient id="taddyDots" cx="30%" cy="20%" r="70%">
              <stop offset="0" stopColor="rgba(255,159,10,0.22)" />
              <stop offset="1" stopColor="rgba(255,159,10,0)" />
            </radialGradient>
          </defs>
          <rect width="240" height="140" fill="url(#taddyDots)" />
          <g fill="rgba(0,0,0,0.10)">
            {Array.from({ length: 34 }).map((_, i) => {
              const x = (i * 29) % 240;
              const y = (i * 17) % 140;
              const r = 1.2 + (i % 3) * 0.55;
              return <circle key={i} cx={x} cy={y} r={r} />;
            })}
          </g>
        </svg>
      </div>

      <div className="relative flex items-center gap-3">
        <div className={cn('shrink-0', compact ? 'h-11 w-11' : 'h-14 w-14')}>
          <PigIcon className="h-full w-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.10)]" />
        </div>

        <div className="min-w-0">
          {title && (
            <p className="text-sm font-semibold tracking-tight text-dark-text">
              {title}
            </p>
          )}
          <p className={cn('text-sm text-dark-secondary', title && 'mt-0.5')}>
            {subtitle ?? line}
          </p>
        </div>
      </div>
    </Card>
  );
}

