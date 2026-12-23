import type { Playback } from './engine';
import { currentItem } from './queue';

/** Lock-screen artwork, headphone buttons and keyboard media keys. */
export function connectMediaSession(playback: Playback): () => void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return () => {};
  const session = navigator.mediaSession;
  const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
    ['play', () => playback.toggle()],
    ['pause', () => playback.pause()],
    ['nexttrack', () => playback.next()],
    ['previoustrack', () => playback.previous()],
    ['seekto', ({ seekTime }) => seekTime !== undefined && playback.seek(seekTime)],
  ];
  for (const [action, handler] of handlers) session.setActionHandler(action, handler);

  let shown = '';
  const stop = playback.state.subscribe(({ queue, status }) => {
    const item = currentItem(queue);
    session.playbackState = status === 'playing' ? 'playing' : item ? 'paused' : 'none';
    if (!item || item.uid === shown) return;
    shown = item.uid;
    const { title, artist, album, artwork } = item.track;
    session.metadata = new MediaMetadata({
      title,
      artist: artist.name,
      album: album?.title ?? '',
      artwork: artwork
        ? [
            { src: artwork.medium, sizes: '480x480' },
            { src: artwork.large, sizes: '1000x1000' },
          ]
        : [],
    });
  });

  return () => {
    stop();
    for (const [action] of handlers) session.setActionHandler(action, null);
  };
}
