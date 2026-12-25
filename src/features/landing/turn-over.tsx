'use client';

import { useEffect, useState } from 'react';
import { sourceOf, type Track } from '@/modules/catalog';
import { Cover } from '@/ui/cover';
import { longDate } from '@/ui/format';
import { glowOf, useGlow } from '@/ui/glow';
import { useMedia } from '@/ui/use-media';

const EACH = 5600;

export function TurnOver({ track }: { track: Track | null }) {
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const [turned, setTurned] = useState(false);
  const [touched, setTouched] = useState(false);
  const glow = useGlow(track) ?? glowOf('gatefold');

  useEffect(() => {
    if (calm || touched) return;
    const timer = setInterval(() => setTurned((now) => !now), EACH);
    return () => clearInterval(timer);
  }, [calm, touched]);

  const facts = track
    ? [
        ['Artist', track.artist.name],
        ['Released', longDate(track.releasedAt)],
        ['Genre', track.genre],
        ['Mood', track.mood],
        ['Tempo', track.bpm && `${Math.round(track.bpm)} BPM`],
        ['Licence', track.licence.label],
        ['From', sourceOf(track.ref).name],
      ].filter(([, value]) => value)
    : [
        ['Artist', 'Who made it'],
        ['Licence', 'How you may use it'],
        ['From', 'Where they posted it'],
      ];

  return (
    <div className="relative aspect-square perspective-[1800px]">
      <div
        aria-hidden
        style={{ background: glow.bright }}
        className="absolute inset-[8%] rounded-full opacity-35 blur-[80px]"
      />
      <button
        type="button"
        aria-label="Turn the cover over"
        aria-pressed={turned}
        onClick={() => {
          setTouched(true);
          setTurned(!turned);
        }}
        style={{ transform: turned ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        className="absolute inset-0 size-full rounded-md text-left transition-transform duration-1200 ease-turn transform-3d"
      >
        <span className="face block overflow-hidden rounded-md">
          {track ? (
            <Cover
              artwork={track.artwork}
              title={track.title}
              alt={`${track.title} by ${track.artist.name}`}
              sizes="460px"
            />
          ) : (
            <img src="/covers/hills.webp" alt="" className="size-full object-cover" />
          )}
        </span>
        <span
          style={{
            background: `linear-gradient(150deg, color-mix(in oklab, ${glow.bright} 22%, #15131b), color-mix(in oklab, ${glow.bright} 8%, #15131b))`,
          }}
          className="face flex rotate-y-180 flex-col justify-between overflow-hidden rounded-md p-6 md:p-8.5"
        >
          <span className="line-clamp-3 text-[1.5625rem] poster leading-[1.1] md:text-[1.875rem]">
            {track?.title ?? 'Every record'}
          </span>
          <span className="block space-y-2 text-base">
            {facts.map(([name, value]) => (
              <span key={name} className="flex gap-4">
                <span className="w-20 shrink-0" style={{ color: glow.bright }}>
                  {name}
                </span>
                <span className="min-w-0 truncate">{value}</span>
              </span>
            ))}
          </span>
        </span>
      </button>
    </div>
  );
}
