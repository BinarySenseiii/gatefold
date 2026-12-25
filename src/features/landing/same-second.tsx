'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { clockTime } from '@/ui/format';

const LONG = 279;
const FRIENDS = [
  { first: 'Y', tint: '#f3a9cf', left: -70 },
  { first: 'S', tint: '#f7cb4d', left: -27 },
  { first: 'B', tint: '#8fabff', left: 16 },
];

export function SameSecond() {
  const [seconds, setSeconds] = useState(104);
  const [together, setTogether] = useState(true);
  const played = `${((seconds / LONG) * 100).toFixed(2)}%`;
  const Icon = together ? Pause : Play;

  useEffect(() => {
    if (!together) return;
    const timer = setInterval(() => setSeconds((now) => (now + 1) % LONG), 1000);
    return () => clearInterval(timer);
  }, [together]);

  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute inset-[0_10%_10%] rounded-full bg-[#1f9a7a] opacity-26 blur-[90px]"
      />
      <div className="relative pt-2 md:pt-5">
        <div aria-hidden className="relative h-18.5" style={{ marginLeft: played }}>
          {FRIENDS.map(({ first, tint, left }, index) => (
            <span
              key={first}
              style={{ left, background: tint, animationDelay: `${index * -0.5}s` }}
              className={cn(
                'absolute top-0 grid size-14.5 animate-bob place-items-center rounded-full text-lg font-semibold text-[#0e0d12] shadow-[0_0_0_4px_#0e0d12]',
                !together && '[animation-play-state:paused]',
              )}
            >
              {first}
            </span>
          ))}
        </div>
        <div aria-hidden className="flex h-11 items-center">
          <span className="h-11 shrink-0 overflow-hidden" style={{ width: played }}>
            <span
              className={cn(
                'wave block h-6 w-[calc(100%+32px)] origin-left animate-wave bg-[#6fd6b9]',
                !together && '[animation-play-state:paused]',
              )}
              style={{ marginTop: 10 }}
            />
          </span>
          <span className="h-8.5 w-[5px] shrink-0 rounded-full bg-[#f2efe9]" />
          <span className="ml-2 h-1 flex-1 rounded-full bg-[#34323b]" />
        </div>
        <div className="mt-4.5 flex items-center justify-between">
          <span className="text-[3.625rem] leading-none tracking-[-0.05em] [font-stretch:112%] md:text-[4.875rem]">
            {clockTime(seconds)}
          </span>
          <button
            type="button"
            aria-label={together ? 'Pause for everyone' : 'Play for everyone'}
            onClick={() => setTogether(!together)}
            className="grid size-16 press place-items-center rounded-full bg-[#6fd6b9] text-[#0e0d12]"
          >
            <Icon className="size-6 fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
}
