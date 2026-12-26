'use client';

import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useStore } from 'zustand';
import { Button, buttonVariants } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useTracks } from '@/modules/catalog/react';
import type { Live } from '@/modules/room/live';
import type { Room } from '@/modules/room/room';
import { SAYINGS, type RoomItem, type RoomPerson } from '@/modules/room/state';
import { Cover } from '@/ui/cover';
import { Empty } from '@/ui/empty';
import { Field } from '@/ui/field';
import { count } from '@/ui/format';
import { glowOf } from '@/ui/glow';
import { IconButton } from '@/ui/icon-button';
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
    void enterRoom({ live, id, who, opening: false }).then((inside) => setFailed(!inside));
  }

  return (
    <div className="gutter pt-3">
      <h1 className="text-3xl heading">Come in</h1>
      <form
        className="mt-3 max-w-md space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          enter();
        }}
      >
        <p className="text-dust">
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
    <div className="gutter pt-3">
      <h1 className="text-3xl heading">{title}</h1>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="lg" onClick={() => void copyLink(`/room/${room.id}`)}>
          Copy the link
        </Button>
        <Button variant="outline" size="lg" onClick={leaveRoom}>
          Leave
        </Button>
        <p role="status" className="ml-2 text-dust">
          {status === 'joining'
            ? 'Finding out what is playing'
            : status === 'lost'
              ? 'The connection dropped. Trying again.'
              : others
                ? `Listening with ${count(others, 'other')}`
                : 'Nobody else is here yet. Send the link.'}
        </p>
      </div>

      <section aria-label="Who is here" className="mt-6 rounded-xl bg-panel p-6">
        <ul className="flex flex-wrap gap-4">
          {people.map((one) => (
            <Person key={one.key} person={one} me={one.key === room.me.key} />
          ))}
        </ul>
        <div className="mt-5 flex min-h-11 flex-wrap items-center gap-2">
          {SAYINGS.map((say) => (
            <Button key={say} variant="outline" onClick={() => room.say(say)}>
              {say}
            </Button>
          ))}
        </div>
        <div aria-live="polite" className="mt-2 h-8">
          <AnimatePresence mode="popLayout">
            {said && (
              <motion.p
                key={said.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-lg font-medium text-label"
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
        <label className="mt-6 flex max-w-xl items-center justify-between gap-6 py-3">
          <span>
            <span className="block text-lg font-medium">Everyone can choose the music</span>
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
    <li className="w-20 animate-swap text-center">
      <span
        aria-hidden
        style={{ background: glowOf(person.id).bright }}
        className="mx-auto grid size-16 place-items-center rounded-full text-xl font-medium text-night"
      >
        {[...person.name][0]?.toUpperCase()}
      </span>
      <span className="mt-2 block truncate">{me ? 'You' : person.name}</span>
    </li>
  );
}

const NOT_HERE = {
  coming: 'Finding this one',
  withdrawn: 'No longer available',
  'out-of-reach': 'Out of reach just now',
};

function Playing({ room, items, cursor }: { room: Room; items: RoomItem[]; cursor: number }) {
  const { of } = useTracks(items.map((item) => item.ref));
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
    <section className="mt-9">
      <h2 className="mb-2 text-xl heading">On now, and next</h2>
      <ol className="max-w-3xl">
        {shown.map((item, at) => {
          const standing = of(item.ref);
          const track = standing.is === 'here' ? standing.item : null;
          const now = at === 0 && cursor >= 0;
          return (
            <li
              key={item.id}
              className="group relative -mx-2 flex h-17 items-center gap-3.5 rounded-lg px-2 transition-colors hover:bg-panel"
            >
              <Button
                variant="plain"
                size="none"
                disabled={!track || now}
                aria-label={`Play ${track?.title ?? 'this'} for everyone now`}
                onClick={() => room.act({ type: 'go', id: item.id })}
                className="absolute inset-0 rounded-lg -outline-offset-2 disabled:opacity-100"
              />
              <Cover
                artwork={track?.artwork ?? null}
                title={track?.title ?? ''}
                sizes="52px"
                className="pointer-events-none w-13! shrink-0 rounded-md"
              />
              <div className="pointer-events-none min-w-0 flex-1">
                <p className={cn('truncate font-medium', now && 'text-label')}>
                  {track?.title ?? NOT_HERE[standing.is as keyof typeof NOT_HERE]}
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
                <Levels paused={false} className="mr-3 text-label" />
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
      <p className="mt-4 text-dust">Play anything on Gatefold and it plays for everyone.</p>
    </section>
  );
}
