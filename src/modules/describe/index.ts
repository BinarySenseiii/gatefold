import { z } from 'zod';
import type { Track } from '@/modules/catalog';
import { fixedChance } from '@/lib/chance';
import { mixOrder } from '@/modules/playback/dj';
import { LEXICON, STYLES, FEELINGS, type Meaning } from './lexicon';

export const LONGEST_WISH = 200;
export const READINGS_A_DAY = 15;

const tempo = z.tuple([z.number().min(30).max(260), z.number().min(30).max(260)]);

const known = <T extends string>(names: readonly T[], most: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((given) =>
      [...new Set(given)].filter((one): one is T => names.includes(one as T)).slice(0, most),
    );

export const wishSchema = z.object({
  styles: known(STYLES, 6),
  feelings: known(FEELINGS, 5),
  without: known([...STYLES, ...FEELINGS], 12),
  tempo: tempo.nullable().catch(null),
  minutes: z.number().min(5).max(480).nullable().catch(null),
  arc: z.enum(['steady', 'rising', 'falling']).catch('steady'),
  voices: z.boolean().catch(true),
  words: z.string().max(80).catch(''),
});
export type Wish = z.infer<typeof wishSchema>;
export type Told = {
  wish: Wish;
  tracks: Track[];
  by: 'model' | 'words' | 'words-for-today';
};

const NOTHING: Wish = {
  styles: [],
  feelings: [],
  without: [],
  tempo: null,
  minutes: null,
  arc: 'steady',
  voices: true,
  words: '',
};

const NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  half: 0.5,
  an: 1,
  a: 1,
};
const LENGTH =
  /\b(\d+(?:\.\d+)?|one|two|three|four|half an?|an?)[\s-]*(hours?|hrs?|h|minutes?|mins?|m)\b/;
const PACE = /\b(\d{2,3})(?:\s*(?:to|-|–)\s*(\d{2,3}))?\s*bpm\b/;
const NO_VOICES =
  /\b(?:no|without|zero)\s+(?:any\s+)?(?:vocals?|voices?|singing|lyrics|words)\b|\binstrumentals?\b/;
const RISING =
  /\b(?:build(?:s|ing)?(?: up)?|ris(?:e|es|ing)|speeds? up|gets? (?:faster|louder|bigger))\b/;
const FALLING =
  /\b(?:wind(?:s|ing)? down|slows? down|gets? (?:slower|quieter|calmer)|fad(?:e|es|ing) out)\b/;
const REFUSAL =
  /\b(?:no|not|without|never|nothing|less|except|but not|isn'?t|don'?t want)\s+(?:too\s+|any\s+|very\s+|much\s+)?$/;
const SMALL = new Set(
  'a about around an and any near roughly approximately between are as at be been but by can could do feel feels for from get give good had has have i if in into is it its just kind like little long lot make maybe me more most music my no not nice of off on or our out play playlist please put really should so some something song songs sound sounding sounds soft than that the their them then there these thing things this those time to too track tracks up very vibe vibes want was way we when where which while who will with without would you your yes hour hours minute minutes min mins half bpm'.split(
    ' ',
  ),
);

const overlapOf = ([low, high]: [number, number], [from, to]: [number, number]) =>
  [Math.max(low, from), Math.min(high, to)] as [number, number];

export function understand(said: string): Wish {
  let text = ` ${said
    .toLowerCase()
    .slice(0, LONGEST_WISH)
    .replace(/[“”"!?;:()]/g, ' ')} `;
  const wish: Wish = structuredClone(NOTHING);
  const take = (pattern: RegExp): RegExpExecArray | null => {
    const found = pattern.exec(text);
    if (found) text = text.replace(found[0], ' ');
    return found;
  };

  const pace = take(PACE);
  if (pace) {
    const [low, high] = [Number(pace[1]), Number(pace[2] ?? pace[1])];
    wish.tempo = pace[2] ? [Math.min(low, high), Math.max(low, high)] : [low - 6, low + 6];
  }
  const long = take(LENGTH);
  if (long) {
    const amount = NUMBERS[long[1]!.split(' ')[0]!] ?? Number(long[1]);
    wish.minutes = Math.round(
      Math.min(480, Math.max(5, amount * (long[2]!.startsWith('h') ? 60 : 1))),
    );
  }
  if (take(NO_VOICES)) wish.voices = false;
  if (take(RISING)) wish.arc = 'rising';
  else if (take(FALLING)) wish.arc = 'falling';

  const styles = new Set<string>();
  const feelings = new Set<string>();
  const without = new Set<string>();
  const hints: { styles: Set<string>; feelings: Set<string> } = {
    styles: new Set(),
    feelings: new Set(),
  };
  let range = wish.tempo;
  const add = ({ styles: s = [], feelings: f = [], tempo: t, hint }: Meaning) => {
    for (const one of s) (hint ? hints.styles : styles).add(one);
    for (const one of f) (hint ? hints.feelings : feelings).add(one);
    if (t && !pace) {
      const both: [number, number] | null = range && overlapOf(range, t);
      range = both && both[1] - both[0] >= 12 ? both : (range ?? t);
    }
  };
  for (const [pattern, meaning] of LEXICON) {
    const match = new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, 'u').exec(text);
    if (!match) continue;
    const before = text.slice(0, match.index);
    const refused = REFUSAL.exec(before);
    if (refused) {
      for (const one of [...(meaning.styles ?? []), ...(meaning.feelings ?? [])]) without.add(one);
      text = `${before.slice(0, refused.index)} ${text.slice(match.index + match[0].length)}`;
      continue;
    }
    add(meaning);
    text = `${before} ${text.slice(match.index + match[0].length)}`;
  }

  const keep = (asked: Set<string>, hinted: Set<string>, most: number) =>
    [...(asked.size ? asked : hinted)].filter((one) => !without.has(one)).slice(0, most);
  const words = text
    .split(/[^\p{L}\p{N}'&-]+/u)
    .filter((word) => word.length > 2 && !SMALL.has(word))
    .slice(0, 4)
    .join(' ');
  return wishSchema.parse({
    ...wish,
    styles: keep(styles, hints.styles, 6),
    feelings: keep(feelings, hints.feelings, 5),
    without: [...without],
    tempo: range,
    words,
  });
}

export const isEmpty = ({ styles, feelings, tempo, words }: Wish) =>
  !styles.length && !feelings.length && !tempo && !words;

const VOICELESS = new Set([
  'Ambient',
  'Lo-Fi',
  'Classical',
  'Soundtrack',
  'Techno',
  'Electronic',
  'Downtempo',
  'Deep House',
  'Drum & Bass',
  'Jazz',
]);
const NOT_MUSIC = new Set(['Podcasts', 'Audiobooks', 'Spoken Word', 'Comedy', 'Kids']);

export function choose(wish: Wish, found: Track[], take = 0): Track[] {
  const without = new Set<string>(wish.without);
  const [low, high] = wish.tempo ?? [0, Infinity];
  const styles = new Set<string>(wish.styles);
  const feelings = new Set<string>(wish.feelings);
  const needles = wish.words.toLowerCase().split(' ').filter(Boolean);
  const inTempo = (bpm: number) =>
    [bpm, bpm * 2, bpm / 2].some((pulse) => pulse >= low - 2 && pulse <= high + 2);

  const seen = new Set<string>();
  const scored = found.flatMap((track) => {
    const { ref, genre, mood, bpm, title, artist } = track;
    if (seen.has(ref) || (genre && (without.has(genre) || NOT_MUSIC.has(genre)))) return [];
    if ((mood && without.has(mood)) || track.duration < 45 || track.duration > 1500) return [];
    if (wish.tempo && bpm && !inTempo(bpm)) return [];
    seen.add(ref);
    const text = `${title} ${artist.name}`.toLowerCase();
    const score =
      (genre && styles.has(genre) ? 2 : 0) +
      (mood && feelings.has(mood) ? 2 : 0) +
      (wish.tempo && bpm ? 1 : 0) +
      (needles.some((word) => text.includes(word)) ? 1.2 : 0) +
      (!wish.voices && genre && VOICELESS.has(genre) ? 1.5 : 0) +
      fixedChance(`${take} ${ref}`) * 1.4;
    return [{ track, score }];
  });
  scored.sort((a, b) => b.score - a.score);

  const seconds = (wish.minutes ?? 90) * 60;
  const picked: Track[] = [];
  const artists = new Map<string, number>();
  let total = 0;
  for (const { track } of scored) {
    if (picked.length >= 100 || (!wish.minutes && picked.length >= 25)) break;
    if (total >= seconds) break;
    if (wish.minutes && picked.length && total + track.duration > seconds + 150) continue;
    const times = artists.get(track.artist.name) ?? 0;
    if (times >= 2) continue;
    artists.set(track.artist.name, times + 1);
    picked.push(track);
    total += track.duration;
  }
  if (wish.arc === 'steady')
    return picked.length < 3
      ? picked
      : [picked[0]!, ...mixOrder(picked[0]!, picked.slice(1), (track) => track)];
  const way = wish.arc === 'rising' ? 1 : -1;
  return picked.sort((a, b) => way * ((a.bpm ?? 100) - (b.bpm ?? 100)));
}

const list = (values: readonly string[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(values);

export function saidBack(wish: Wish): string {
  const { styles, feelings, tempo: pace, minutes, arc, voices, without, words } = wish;
  const parts = [
    styles.length ? list(styles) : feelings.length || pace ? 'Any style' : '',
    feelings.length ? `feeling ${list(feelings.map((one) => one.toLowerCase()))}` : '',
    pace ? `around ${Math.round(pace[0])} to ${Math.round(pace[1])} BPM` : '',
    minutes
      ? `about ${minutes >= 60 ? `${+(minutes / 60).toFixed(1)} ${minutes === 60 ? 'hour' : 'hours'}` : `${minutes} minutes`} long`
      : '',
    arc === 'rising' ? 'starting slow and building up' : '',
    arc === 'falling' ? 'winding down as it goes' : '',
    without.length ? `without ${list(without.map((one) => one.toLowerCase()))}` : '',
    words ? `with “${words}” somewhere in it` : '',
  ].filter(Boolean);
  const first = parts.join(', ');
  const voice = voices
    ? ''
    : ' Nobody marks songs as instrumental here, so these lean towards styles that rarely have singing.';
  return first ? `${first}.${voice}` : voice.trim();
}

export function nameFor(said: string): string {
  const text = said.trim().replace(/\s+/g, ' ');
  const short = text.length > 60 ? `${text.slice(0, 57).replace(/\s+\S*$/, '')}…` : text;
  return short.charAt(0).toUpperCase() + short.slice(1);
}
