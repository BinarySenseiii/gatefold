import type { Licence } from './types';

const OPEN_MUSIC_LICENCE: Licence = {
  label: 'Audius Open Music License',
  url: 'https://audius.org/open-music-license.pdf',
};

const LIVE_ARCHIVE: Licence = {
  label: 'Shared by permission of the band, non-commercial',
  url: 'https://archive.org/details/etree',
};

export function licenceFromUrl(url: string | null | undefined): Licence | null {
  if (!url) return null;
  if (/publicdomain/i.test(url)) return { label: 'Public domain', url };
  const match = /licenses\/([a-z-]+)\/(\d\.\d)/i.exec(url);
  if (!match?.[1]) return null;
  return {
    label: `CC ${match[1].toUpperCase()} ${match[2] ?? ''}`.trim(),
    url: url.replace(/^http:/, 'https:'),
  };
}

/** Audius returns the uploader's words, such as "Attribution-NonCommercial CC BY-NC". */
export function licenceFromAudius(stated: string | null | undefined): Licence {
  if (!stated) return OPEN_MUSIC_LICENCE;
  const cc = /\bCC (BY(?:-[A-Z]{2})*)\b/.exec(stated);
  if (cc?.[1]) {
    return {
      label: `CC ${cc[1]} 4.0`,
      url: `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/4.0/`,
    };
  }
  return { label: `${stated}, streamed through Audius`, url: OPEN_MUSIC_LICENCE.url };
}

export function licenceForLive(url: string | null | undefined): Licence {
  return licenceFromUrl(url) ?? LIVE_ARCHIVE;
}

export const LICENCE_NOT_STATED: Licence = { label: 'No licence stated', url: null };
