'use client';

import Link from 'next/link';
import { Fragment, useActionState, useState } from 'react';
import { toSignUp } from '@/lib/address';
import { deleteAccount, signOut, type FormState } from '@/modules/auth/actions';
import { getPlayback, usePlayback } from '@/modules/playback/react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Choices } from '@/ui/choices';
import { Confirm } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { SettingRow, SwitchRow } from '@/ui/setting';
import { SignInLink } from '../auth/sign-in-link';
import { PickTaste } from '../home/hello';
import { useDownloads } from '@/modules/downloads/react';
import { Clear } from '../downloads/downloads-page';
import { InstallRow } from '../downloads/install';
import { useLibrary, useEdits, useListener } from '../library/library-provider';
import { BassBoost, Bands, Crossfade, Presets } from '../player/sound';
import { SPEEDS, keyList, speedWritten } from '../player/commands';
import { ThemeChoices } from '../theme/theme';

const PLACES = [
  ['appearance', 'Appearance'],
  ['playback', 'Playback'],
  ['equalizer', 'Equalizer'],
  ['app', 'App and downloads'],
  ['taste', 'What you like'],
  ['library', 'Library'],
  ['account', 'Account'],
  ['keys', 'Keyboard'],
] as const;

export function SettingsPage() {
  const { listener } = useListener();
  const places = PLACES.filter(([id]) => listener || id !== 'library');
  return (
    <div className="gutter pt-3">
      <h1 className="text-2xl heading">Settings</h1>
      <div className="mt-6 grid gap-x-10 @4xl:grid-cols-[10rem_minmax(0,44rem)]">
        <nav aria-label="Settings" className="hidden @4xl:block">
          <ul className="sticky top-24 -ml-4">
            {places.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="flex h-10 items-center rounded-full px-4 text-dust transition-colors hover:bg-panel hover:text-ink"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-4">
          <Appearance />
          <Playback />
          <Equalizer />
          <AppAndDownloads />
          <Taste />
          {listener && <LibraryData />}
          <AccountSection />
          <Keys />
          <p className="px-5 py-4 text-dust md:px-7">
            Gatefold hosts no music.{' '}
            <Link href="/credits" className="text-ink underline underline-offset-4">
              Sources and licences
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-xl bg-panel p-5 md:p-7">
      <h2 className="mb-2 text-xl heading">{title}</h2>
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
  const { level, autoplay, rate, speech, dj } = usePlayback((state) => state.settings);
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
        title="DJ mode"
        note="Puts songs with a similar tempo and key next to each other, and blends each one into the next. Turns shuffle off."
        on={dj}
        onChange={(on) => set({ dj: on })}
      />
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
      <SettingRow title="Podcast speed" note="Kept apart, so music stays as it was made.">
        <Choices
          label="Podcast speed"
          options={SPEEDS.toSorted((a, b) => a - b).map((one) => ({
            value: String(one),
            label: speedWritten(one),
          }))}
          value={String(speech)}
          onChange={(value) => set({ speech: Number(value) })}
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
        <p className="mt-3 text-dust">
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

function AppAndDownloads() {
  const downloads = useDownloads((state) => state.downloads);
  return (
    <Part id="app" title="App and downloads">
      <InstallRow />
      <SettingRow title="Downloads" note="Music kept on this device, to play with no internet.">
        <Link href="/downloads" className={buttonVariants({ variant: 'outline' })}>
          See your downloads
        </Link>
      </SettingRow>
      {downloads.length > 0 && <Clear downloads={downloads} />}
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
  const { status, snapshot } = useLibrary((state) => state);
  const { clearHistory } = useEdits();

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
        <Button variant="outline" disabled={status !== 'ready'} onClick={exportLibrary}>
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
          <div className="flex items-center gap-2">
            <SignInLink className={buttonVariants({ variant: 'outline' })}>Sign in</SignInLink>
            <Link href={toSignUp({ next: '/settings' })} className={buttonVariants()}>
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
      <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
        {keyList().map(({ what, keys }) => (
          <div key={what} className="flex items-center justify-between gap-6 py-2">
            <dt>{what}</dt>
            <dd className="flex items-center gap-1.5 text-sm whitespace-nowrap text-dust">
              {keys.map((together, index) => (
                <Fragment key={together.join()}>
                  {index > 0 && 'or'}
                  {together.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </Fragment>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Part>
  );
}
