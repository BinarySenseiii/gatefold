'use client';

import { useMemo } from 'react';
import { getPlayback, useCurrentTrack, usePlayback } from '@/modules/playback/react';
import { useEdits, useSaved } from '../library/library-provider';
import { setUi, toggleSide, useUi } from '../shell/ui-store';
import {
  command,
  writtenKey,
  type Command,
  type CommandId,
  type Means,
  type Now,
} from './commands';

export function useCommands() {
  const track = useCurrentTrack();
  const status = usePlayback((state) => state.status);
  const settings = usePlayback((state) => state.settings);
  const fullPlayer = useUi((state) => state.fullPlayer);
  const liked = useSaved('track', track?.ref ?? '');
  const { toggleSaved } = useEdits();
  return useMemo(() => {
    const now: Now = { track, status, settings, fullPlayer, liked };
    const means: Means = {
      playback: getPlayback(),
      like: ({ ref, title }) => void toggleSaved('track', ref, title),
      toggleQueue: () => toggleSide('queue'),
      toggleWords: () => toggleSide('words'),
      toggleFullPlayer: () => setUi((state) => ({ fullPlayer: !state.fullPlayer })),
      togglePalette: () => setUi((state) => ({ command: !state.command })),
    };
    return {
      now,
      run: (one: Command) => one.run(means, now),
      button: (id: CommandId) => ({
        label: command(id).name(now),
        keys: writtenKey(id),
        onClick: () => command(id).run(means, now),
      }),
    };
  }, [track, status, settings, fullPlayer, liked, toggleSaved]);
}
