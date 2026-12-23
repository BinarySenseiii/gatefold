'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { toast } from 'sonner';
import { deleteAccount, signOut, type FormState } from '@/modules/auth/actions';
import { forgetMix } from '@/modules/mix';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Choices } from '@/ui/choices';
import { Confirm } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { SettingRow, SwitchRow } from '@/ui/setting';
import { SignInLink } from '../auth/sign-in-link';
import { PickTaste } from '../home/hello';
import { useLibrary, useLibraryActions, useListener } from '../library/library-provider';
import { BassBoost, Bands, Crossfade, Presets } from '../player/sound';
import { SHORTCUTS } from '../shell/shortcuts';
import { ThemeChoices } from '../theme/theme';

const PLACES = [
  ['appearance', 'Appearance'],
  ['playback', 'Playback'],
  ['equalizer', 'Equalizer'],
  ['taste', 'What you like'],
  ['library', 'Library'],
  ['account', 'Account'],
  ['keys', 'Keyboard'],
] as const;

export function SettingsPage() {
  const { listener } = useListener();
  const places = PLACES.filter(([id]) => listener || id !== 'library');
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="text-3xl spine">Settings</h1>
      <div className="mt-10 grid gap-x-16 lg:grid-cols-[11rem_minmax(0,46rem)]">
        <nav aria-label="Settings" className="hidden lg:block">
          <ul className="sticky top-12 space-y-1">
            {places.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="block py-1.5 text-dust hover:text-ink">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-16">
          <Appearance />
          <Playback />
          <Equalizer />
          <Taste />
          {listener && <LibraryData />}
          <AccountSection />
          <Keys />
        </div>
      </div>
    </div>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-10">
      <h2 className="mb-2 text-2xl spine">{title}</h2>
      {children}
    </section>
  );
}

const RATES = [0.75, 1, 1.25, 1.5, 2].map((rate) => ({
  value: String(rate),
  label: `${rate}×`,
}));

function Appearance() {
  return (
    <Part id="appearance" title="Appearance">
      <SettingRow title="Theme" note="Kept in this browser.">
        <ThemeChoices />
      </SettingRow>
    </Part>
  );
}

function Playback() {
  const { level, autoplay, rate } = usePlayback((state) => state.settings);
  const { set } = getPlayback();
  return (
    <Part id="playback" title="Playback">
      <SettingRow
        title="Crossfade"
        note="How long one track overlaps the next. At zero they play back to back."
      >
        <Crossfade />
      </SettingRow>
      <SwitchRow
        title="Even out loudness"
        note="Brings quiet recordings up and loud ones down. Useful for live tapes."
        on={level}
        onChange={(on) => set({ level: on })}
      />
      <SwitchRow
        title="Keep playing"
        note="When the queue runs out, carry on with similar music."
        on={autoplay}
        onChange={(on) => set({ autoplay: on })}
      />
      <SettingRow title="Speed">
        <Choices
          label="Speed"
          options={RATES}
          value={String(rate)}
          onChange={(value) => set({ rate: Number(value) })}
        />
      </SettingRow>
    </Part>
  );
}

function Equalizer() {
  const processed = usePlayback((state) => state.processed);
  return (
    <Part id="equalizer" title="Equalizer">
      {!processed && (
        <p className="mt-3 text-sm text-dust">
          The host of the track playing now blocks audio processing, so these changes start with the
          next one.
        </p>
      )}
      <div className="mt-5">
        <Presets />
      </div>
      <div className="mt-8">
        <Bands />
      </div>
      <div className="mt-4">
        <SettingRow title="Bass boost">
          <BassBoost />
        </SettingRow>
      </div>
    </Part>
  );
}

function Taste() {
  const { genres, moods } = useLibrary((state) => state.snapshot.taste);
  const chosen = genres.length + moods.length;
  return (
    <Part id="taste" title="What you like">
      <SettingRow
        title="Genres and moods"
        note={
          chosen
            ? `You picked ${chosen}. They shape your home page.`
            : 'Pick a few and your home page will follow.'
        }
      >
        <PickTaste>{chosen ? 'Change them' : 'Pick some'}</PickTaste>
      </SettingRow>
    </Part>
  );
}

function LibraryData() {
  const snapshot = useLibrary((state) => state.snapshot);
  const { change } = useLibraryActions();
  const { listener } = useListener();
  const queries = useQueryClient();

  async function clearHistory() {
    if (!(await change({ type: 'history.clear' }))) return;
    if (listener) forgetMix(listener.id);
    queries.removeQueries({ queryKey: ['mix'] });
    toast('History cleared');
  }

  function exportLibrary() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }),
    );
    const link = Object.assign(document.createElement('a'), {
      href: url,
      download: 'gatefold-library.json',
    });
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Part id="library" title="Library">
      <SettingRow title="Take a copy" note="Everything you saved, as one JSON file.">
        <Button variant="outline" onClick={exportLibrary}>
          <Download className="size-4" />
          Export library
        </Button>
      </SettingRow>
      <SettingRow
        title="Listening history"
        note="Used for Played recently, your smart playlists and your daily mix. Nobody else sees it."
      >
        <Button
          variant="outline"
          disabled={!snapshot.recent.length}
          onClick={() => void clearHistory()}
        >
          Clear history
        </Button>
      </SettingRow>
    </Part>
  );
}

const START: FormState = { status: 'idle' };

function AccountSection() {
  const { listener, onAccount } = useListener();
  const [asking, setAsking] = useState(false);
  const [state, action, pending] = useActionState(deleteAccount, START);

  if (!listener) {
    return (
      <Part id="account" title="Account">
        <SettingRow
          title="You are not signed in"
          note="Listening is open to everyone. Sign in to like songs, make playlists and keep your history."
        >
          <div className="flex gap-3">
            <SignInLink className={buttonVariants({ variant: 'outline' })}>Sign in</SignInLink>
            <Link href="/sign-up?next=/settings" className={buttonVariants()}>
              Make an account
            </Link>
          </div>
        </SettingRow>
      </Part>
    );
  }
  return (
    <Part id="account" title="Account">
      <SettingRow title={listener.name} note={listener.email}>
        <form action={signOut}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </SettingRow>
      <SettingRow title="Password" note="We send a link to your email.">
        <Link href="/forgot-password" className={buttonVariants({ variant: 'outline' })}>
          Change password
        </Link>
      </SettingRow>
      <SettingRow
        title="Delete account"
        note={
          onAccount
            ? 'Removes your account, library and history for good.'
            : 'Needs the database to be connected first.'
        }
      >
        <Button variant="destructive" disabled={!onAccount} onClick={() => setAsking(true)}>
          Delete account
        </Button>
      </SettingRow>
      <Confirm
        open={asking}
        onOpenChange={setAsking}
        title="Delete your account?"
        description="Your likes, playlists and history go with it, and there is no way to bring them back. Export your library first if you want a copy."
      >
        <form action={action} className="space-y-6">
          <Field
            label={`Type ${listener.email} to confirm`}
            name="confirm"
            autoComplete="off"
            error={state.fields?.confirm}
          />
          {state.message && (
            <p role="alert" className="text-sm text-fault">
              {state.message}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setAsking(false)}>
              Keep my account
            </Button>
            <Button type="submit" variant="destructive" disabled={pending}>
              Delete account
            </Button>
          </div>
        </form>
      </Confirm>
    </Part>
  );
}

function Keys() {
  return (
    <Part id="keys" title="Keyboard">
      <dl className="mt-3 grid gap-x-12 sm:grid-cols-2">
        {SHORTCUTS.map(([keys, what]) => (
          <div
            key={keys}
            className="flex items-center justify-between gap-6 border-b border-crease py-2.5"
          >
            <dt className="text-sm text-dust">{what}</dt>
            <dd className="flex items-center gap-1.5 text-sm whitespace-nowrap text-dust">
              {keys
                .split(/ (or|\+) /)
                .map((part, index) =>
                  index % 2 ? (
                    part === 'or' ? (
                      <span key={index}>or</span>
                    ) : null
                  ) : (
                    <Kbd key={index}>{part}</Kbd>
                  ),
                )}
            </dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
