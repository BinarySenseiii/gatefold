'use client';

import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { useTracks } from '@/modules/catalog/react';
import type { Live } from '@/modules/room/live';
import type { Room } from '@/modules/room/room';
import { SAYINGS, type RoomItem, type RoomPerson } from '@/modules/room/state';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { Field } from '@/ui/field';
import { Folded } from '@/ui/folded';
import { count } from '@/ui/format';
import { IconButton } from '@/ui/icon-button';
import { Wings } from '@/ui/wings/wings';
import { useListener } from '../library/library-provider';
import { ArtistLink } from '../music/artists';
import { Levels } from '../music/levels';
import { copyLink } from '../music/track-menu';
import { enterRoom, isRoomId, leaveRoom, useRoom } from './room-store';

const NAME = 'gatefold.name';
const never = () => () => {};
function nameKept() {
  try {
    return localStorage.getItem(NAME) ?? '';
  } catch {
    return '';
  }
}

export function RoomPage({ id, live }: { id: string; live: Live | null }) {
  const { room, joining } = useRoom();
  if (!live || !isRoomId(id))
    return (
      <div className="gutter">
        <Empty
          title="There is no such room"
          action={
            <Link href="/rooms" className={buttonVariants()}>
              Open your own
            </Link>
          }
        >
          Check the link, or ask for it again.
        </Empty>
      </div>
    );
  if (room?.id === id) return <Inside room={room} />;
  return <AtTheDoor id={id} live={live} joining={joining === id} />;
}

const shortName = (name: string) => name.split(/[\s@]/)[0]!.slice(0, 12);

function AtTheDoor({ id, live, joining }: { id: string; live: Live; joining: boolean }) {
  const { listener } = useListener();
  const [typed, setTyped] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const kept = useSyncExternalStore(never, nameKept, () => '');
  const name = typed ?? kept;

  function enter() {
    const said = name.trim().slice(0, 40) || 'A guest';
    try {
      if (!listener) localStorage.setItem(NAME, name.trim());
    } catch {}
    setFailed(false);
    const who = listener ?? { id: `guest-${crypto.randomUUID()}`, name: said };
    enterRoom({ live, id, who, opening: false }).catch(() => {
      leaveRoom();
      setFailed(true);
    });
  }

  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text="Come in" />
      <form
        className="mt-10 max-w-md space-y-7"
        onSubmit={(event) => {
          event.preventDefault();
          enter();
        }}
      >
        <p className="text-lg">
          Someone is playing music here. Join in and you will hear the same song at the same second.
          It replaces what you are playing now.
        </p>
        {!listener && (
          <Field
            label="Your name"
            value={name}
            maxLength={40}
            autoComplete="nickname"
            onChange={(event) => setTyped(event.target.value)}
          />
        )}
        {failed && (
          <p role="alert" className="text-fault">
            The room could not be reached. Check your connection and try again.
          </p>
        )}
        <Button type="submit" size="lg" disabled={joining}>
          {joining ? 'Finding the beat' : 'Join in'}
        </Button>
      </form>
    </div>
  );
}

function Inside({ room }: { room: Room }) {
  const { status, state, people, said } = useStore(room.view);
  const host = people.find((one) => one.id === state?.host);
  const mine = state?.host === room.me.id;
  const others = people.length - 1;
  const title = mine ? 'Your room' : host ? `${shortName(host.name)}’s room` : 'The room';

  return (
    <div className="gutter pt-4 md:pt-6">
      <Folded text={title} />
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button size="lg" onClick={() => void copyLink(`/room/${room.id}`)}>
          Copy the link
        </Button>
        <Button variant="outline" size="lg" onClick={leaveRoom}>
          Leave
        </Button>
        <p role="status" className="text-dust">
          {status === 'joining'
            ? 'Finding out what is playing'
            : status === 'lost'
              ? 'The connection dropped. Trying again.'
              : others
                ? `Listening with ${count(others, 'other')}`
                : 'Nobody else is here yet. Send the link.'}
        </p>
      </div>

      <section aria-label="Who is here" className="mt-10">
        <ul className="flex flex-wrap gap-x-4 gap-y-6">
          {people.map((one) => (
            <Person key={one.key} person={one} me={one.key === room.me.key} />
          ))}
        </ul>
        <div className="mt-6 flex min-h-11 flex-wrap items-center gap-x-1 gap-y-1">
          {SAYINGS.map((say) => (
            <Button key={say} variant="ghost" onClick={() => room.say(say)}>
              {say}
            </Button>
          ))}
        </div>
        <div aria-live="polite" className="h-9">
          <AnimatePresence mode="popLayout">
            {said && (
              <motion.p
                key={said.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="spine text-2xl text-label"
              >
                {said.name}: {said.say}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </section>

      {status === 'empty' ? (
        <Empty
          title="Everyone has gone home"
          action={<Button onClick={() => room.reopen()}>Open it again</Button>}
        >
          Nobody is in this room now. Open it again and it is yours.
        </Empty>
      ) : (
        state && <Playing room={room} items={state.items} cursor={state.cursor} />
      )}
      {state && mine && (
        <label className="mt-10 flex max-w-xl items-center justify-between gap-6 border-t border-crease py-5">
          <span>
            <span className="block text-lg font-semibold">Everyone can choose the music</span>
            <span className="block text-dust">
              Turn this off to be the only one at the controls.
            </span>
          </span>
          <Switch
            aria-label="Everyone can choose the music"
            checked={state.open}
            onCheckedChange={(open) => room.act({ type: 'open', open })}
          />
        </label>
      )}
    </div>
  );
}

function Person({ person, me }: { person: RoomPerson; me: boolean }) {
  return (
    <li className="w-28 text-center">
      <Wings seed={person.id} className="h-24 w-full" />
      <span className="mt-1 block truncate font-semibold">{me ? 'You' : person.name}</span>
    </li>
  );
}

function Playing({ room, items, cursor }: { room: Room; items: RoomItem[]; cursor: number }) {
  const { here } = useTracks(items.map((item) => item.ref));
  const found = new Map<string, Track>(here.map((track) => [track.ref, track]));
  if (!items.length)
    return (
      <Empty
        title="Nothing is playing yet"
        action={
          <Link href="/explore" className={buttonVariants()}>
            Find some music
          </Link>
        }
      >
        Play anything on Gatefold and everyone in here will hear it.
      </Empty>
    );
  const shown = items.slice(Math.max(0, cursor));
  return (
    <section className="mt-12">
      <h2 className="mb-3 spine text-3xl">On now, and next</h2>
      <ol className="max-w-3xl">
        {shown.map((item, at) => {
          const track = found.get(item.ref);
          const now = at === 0 && cursor >= 0;
          return (
            <li key={item.id} className="group relative flex min-h-19 items-center gap-4 py-2">
              <Button
                variant="plain"
                size="none"
                disabled={!track || now}
                aria-label={`Play ${track?.title ?? 'this'} for everyone now`}
                onClick={() => room.act({ type: 'go', id: item.id })}
                className="absolute inset-0 -outline-offset-2 disabled:opacity-100"
              />
              <Cover
                artwork={track?.artwork ?? null}
                title={track?.title ?? ''}
                sizes="64px"
                className="pointer-events-none w-15! shrink-0"
              />
              <div className="pointer-events-none min-w-0 flex-1">
                <p
                  className={cn(
                    'truncate pb-[0.08em] spine text-xl leading-tight',
                    now && 'text-label',
                  )}
                >
                  {track?.title ?? 'No longer available'}
                </p>
                <p className="truncate text-sm text-dust">
                  {track && (
                    <span className="pointer-events-auto relative">
                      <ArtistLink track={track} />
                    </span>
                  )}
                  {track && ', '}
                  added by {item.by === room.me.name ? 'you' : item.by}
                </p>
              </div>
              {now ? (
                <Levels paused={false} className="mr-3" />
              ) : (
                <IconButton
                  label={`Take ${track?.title ?? 'this'} out`}
                  tip={false}
                  onClick={() => room.act({ type: 'remove', id: item.id })}
                >
                  <X className="size-4.5" />
                </IconButton>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-dust">Play anything on Gatefold and it plays for everyone.</p>
    </section>
  );
}
