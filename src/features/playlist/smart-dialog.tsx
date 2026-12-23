'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { GENRES } from '@/modules/catalog';
import { SMART_START, type Playlist, type SmartRules } from '@/modules/library';
import { Button } from '@/ui/button';
import { Dialog } from '@/ui/dialog';
import { Field } from '@/ui/field';
import { count } from '@/ui/format';
import { useLibrary, useLibraryActions } from '../library/library-provider';
import { setUi, useUi } from '../shell/ui-store';
import { PRESETS, WORDS, useSmartTracks } from './smart';

/** Sits in the root layout, so the menu, the palette and the library can all open it. */
export function SmartPlaylistDialog() {
  const smart = useUi((state) => state.smart);
  const playlist = useLibrary((state) =>
    state.snapshot.playlists.find((one) => one.id === smart?.id),
  );
  const close = () => setUi({ smart: null });
  return (
    <Dialog
      open={smart !== null}
      onOpenChange={(open) => !open && close()}
      title={playlist ? 'Change the rules' : 'New smart playlist'}
      description="It fills itself from what you like and play, and keeps up as you do."
      className="sm:max-w-xl"
    >
      {smart && <SmartForm playlist={playlist} onDone={close} />}
    </Dialog>
  );
}

const GENRE_WORDS: Record<string, string> = {
  '': 'in any genre',
  ...Object.fromEntries(GENRES.map((genre) => [genre.slug, `in ${genre.name}`])),
};

function SmartForm({ playlist, onDone }: { playlist: Playlist | undefined; onDone: () => void }) {
  const router = useRouter();
  const { change, createPlaylist } = useLibraryActions();
  const [rules, setRules] = useState<SmartRules>(playlist?.rules ?? SMART_START);
  const [title, setTitle] = useState(playlist?.title ?? '');
  const [error, setError] = useState<string>();
  const { tracks, pending, isError } = useSmartTracks(rules);
  const set = (next: Partial<SmartRules>) => setRules((now) => ({ ...now, ...next }));
  const named = PRESETS.some((preset) => preset.name === title);

  function save() {
    const name = title.trim();
    if (!name) {
      setError('Give it a name');
      return;
    }
    onDone();
    if (playlist) {
      const { id, description } = playlist;
      void change({ type: 'playlist.edit', id, title: name, description, rules });
      return;
    }
    const id = createPlaylist(name, [], '', rules);
    if (id) router.push(`/playlist/${id}`);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {!playlist && (
        <div className="-mx-2 mb-5 flex flex-wrap gap-y-1">
          {PRESETS.map((preset) => (
            <Button
              key={preset.name}
              tone="quiet"
              onClick={() => {
                setRules(preset.rules);
                if (!title.trim() || named) setTitle(preset.name);
                setError(undefined);
              }}
            >
              {preset.name}
            </Button>
          ))}
        </div>
      )}
      <p className="text-xl leading-[1.75] font-medium text-dust">
        Songs{' '}
        <Choice
          label="Which songs"
          words={WORDS.from}
          value={rules.from}
          onChange={(from) => set({ from })}
        />
        ,{' '}
        <Choice
          label="Last heard"
          words={WORDS.heard}
          value={rules.heard}
          onChange={(heard) => set({ heard })}
        />
        , played{' '}
        <Choice
          label="Times played"
          words={WORDS.times}
          value={String(rules.times)}
          onChange={(times) => set({ times: Number(times) })}
        />
        ,{' '}
        <Choice
          label="Genre"
          words={GENRE_WORDS}
          value={rules.genre ?? ''}
          onChange={(genre) => set({ genre: genre || null })}
        />
        ,{' '}
        <Choice
          label="Length"
          words={WORDS.length}
          value={rules.length}
          onChange={(length) => set({ length })}
        />
        .{' '}
        <Choice
          label="Order"
          words={WORDS.order}
          value={rules.order}
          onChange={(order) => set({ order })}
        />
        ,{' '}
        <Choice
          label="Most tracks"
          words={WORDS.limit}
          value={String(rules.limit)}
          onChange={(limit) => set({ limit: Number(limit) })}
        />
        .
      </p>
      <p role="status" className="mt-4 min-h-6 text-sm text-dust figures">
        {isError
          ? 'The catalogue did not answer, so matches cannot be counted just now.'
          : pending
            ? 'Counting'
            : tracks.length
              ? `${count(tracks.length, 'track')} right now, starting with ${tracks[0]!.title}`
              : 'Nothing matches yet. It will fill up as you like and play music.'}
      </p>
      <Field
        label="Name"
        value={title}
        error={error}
        maxLength={100}
        className="mt-6"
        onChange={(event) => {
          setTitle(event.target.value);
          setError(undefined);
        }}
      />
      <div className="mt-7 flex justify-end gap-3">
        <Button tone="quiet" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">{playlist ? 'Save rules' : 'Create playlist'}</Button>
      </div>
    </form>
  );
}

/** A native select that reads as words in a sentence and is only as wide as its answer. */
function Choice<Value extends string>({
  label,
  words,
  value,
  onChange,
}: {
  label: string;
  words: { readonly [Key in Value]: string } | Record<string, string>;
  value: NoInfer<Value>;
  onChange: (value: NoInfer<Value>) => void;
}) {
  const options = Object.entries<string>(words);
  return (
    <span className="relative inline-block rounded-cut text-ivory underline decoration-ivory/40 decoration-2 underline-offset-[5px] transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ivory hover:decoration-ivory">
      <span aria-hidden>{options.find(([key]) => key === value)?.[1] ?? value}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as Value)}
        className="absolute inset-0 size-full cursor-pointer text-base opacity-0 *:bg-sleeve *:text-ink"
      >
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </span>
  );
}
