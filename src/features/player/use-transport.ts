'use client';

import { trackIn, useOtherPlayer, usePlayback, usePlayer } from '@/modules/playback/react';
import { TRANSPORT, writtenKey, type PlayerNow, type TransportId } from './commands';

export function useNow(): PlayerNow {
  const track = usePlayback(trackIn);
  const status = usePlayback((state) => state.status);
  const settings = usePlayback((state) => state.settings);
  return { track, status, settings };
}

export function useTransport(id: TransportId) {
  const playback = usePlayer();
  const elsewhere = useOtherPlayer();
  const now = useNow();
  const { name, run } = TRANSPORT[id];
  return {
    now,
    button: {
      label: name(now),
      keys: writtenKey(id),
      tip: !elsewhere,
      onClick: () => run({ playback }, now),
    },
  };
}
