'use client';

import { useEffect, useState } from 'react';
import { connectMediaSession, createOwnPlayback } from '@/modules/playback/react';

export function useOwnPlayer() {
  const [player] = useState(createOwnPlayback);
  useEffect(() => {
    const disconnect = connectMediaSession(player);
    return () => {
      player.pause();
      disconnect();
    };
  }, [player]);
  return player;
}
