'use client';

import { useEffect } from 'react';
import { getPlayback, useCurrentTrack } from '@/modules/playback/react';
import { useLibraryActions } from '../library/library-provider';
import { setUi, toggleSide } from './ui-store';

export const SHORTCUTS: [string, string][] = [
  ['Space', 'Play or pause'],
  ['Shift + →', 'Next track'],
  ['Shift + ←', 'Previous track'],
  ['→ or ←', 'Skip ten seconds'],
  ['↑ or ↓', 'Volume, in the full player'],
  ['M', 'Mute'],
  ['S', 'Shuffle'],
  ['R', 'Change repeat'],
  ['L', 'Like the playing track'],
  ['Q', 'Show what is next'],
  ['F', 'Open the full player'],
  ['Ctrl or ⌘ + K', 'Search and commands'],
];

const REPEATS = ['off', 'all', 'one'] as const;

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

/** Keys that a focused control already uses are left to that control. */
function claimed(event: KeyboardEvent): boolean {
  if (!(event.target instanceof HTMLElement)) return false;
  // A menu on its way out still holds the focus for a moment, but is done with it.
  if (event.target.closest('[role=menu][data-state=closed]')) return false;
  const role = event.target.closest('[role]')?.getAttribute('role') ?? '';
  if (
    /^(slider|menu|menuitem|dialog|tab|radio|switch|option|combobox)$/.test(role) &&
    role !== 'dialog'
  )
    return true;
  return event.code === 'Space' && Boolean(event.target.closest('button, a, summary'));
}

export function Shortcuts() {
  const track = useCurrentTrack();
  const { toggleSaved } = useLibraryActions();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setUi((state) => ({ command: !state.command }));
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target) || claimed(event))
        return;
      const playback = getPlayback();
      const { settings } = playback.state.getState();
      const { position } = playback.clock.getState();
      const act: Record<string, () => void> = {
        Space: () => playback.toggle(),
        ArrowRight: () => (event.shiftKey ? playback.next() : playback.seek(position + 10)),
        ArrowLeft: () => (event.shiftKey ? playback.previous() : playback.seek(position - 10)),
        KeyM: () => playback.set({ muted: !settings.muted }),
        KeyS: () => playback.set({ shuffle: !settings.shuffle }),
        KeyR: () => playback.set({ repeat: REPEATS[(REPEATS.indexOf(settings.repeat) + 1) % 3] }),
        KeyL: () => track && void toggleSaved('track', track.ref, track.title),
        KeyQ: () => toggleSide('queue'),
        KeyF: () => track && setUi((state) => ({ fullPlayer: !state.fullPlayer })),
      };
      const run = act[event.code];
      if (!run || (!track && !['KeyM', 'KeyS', 'KeyR', 'KeyQ'].includes(event.code))) return;
      event.preventDefault();
      run();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [track, toggleSaved]);

  return null;
}
