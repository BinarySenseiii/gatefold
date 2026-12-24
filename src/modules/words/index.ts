export type Line = { at: number | null; who: string | null; text: string };
export type Words = { lines: Line[]; timed: boolean };
export type Format = 'vtt' | 'srt' | 'json' | 'lrc' | 'html' | 'text';

const LONGEST = 5000;
const LINE = 110;
const PAUSE = 4;

const clean = (text: string) =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

function seconds(clock: string): number {
  return clock
    .replace(',', '.')
    .split(':')
    .reduce((total, part) => total * 60 + Number(part), 0);
}

const CUE = /((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*(?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3}/;
const VOICE = /<v(?:\.[^ >]*)?\s+([^>]+)>/;
const NAMED = /^([A-Z][\p{L}.'’ -]{0,30}):\s+(?=\S)/u;

function cues(text: string): Line[] {
  let who: string | null = null;
  return text.split(/\r?\n\s*\r?\n/).flatMap((block) => {
    const rows = block.split(/\r?\n/);
    const at = rows.findIndex((row) => CUE.test(row));
    if (at < 0) return [];
    const said = rows.slice(at + 1).join(' ');
    const voice = VOICE.exec(said)?.[1]?.trim();
    let words = clean(said);
    const named = NAMED.exec(words);
    if (named) words = words.slice(named[0].length);
    who = voice ?? named?.[1] ?? who;
    return words ? [{ at: seconds(CUE.exec(rows[at]!)![1]!), who, text: words }] : [];
  });
}

type Segment = { startTime?: number; speaker?: string; body?: string };

function segments(text: string): Line[] {
  const parsed = JSON.parse(text) as { segments?: Segment[] } | null;
  return (parsed?.segments ?? []).flatMap(({ startTime, speaker, body }) =>
    body?.trim() ? [{ at: startTime ?? null, who: speaker || null, text: clean(body) }] : [],
  );
}

const STAMP = /\[(\d{1,3}:\d{2}(?:[.:]\d{1,3})?)\]/g;

function lyric(text: string): Line[] {
  const offset = Number(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(text)?.[1] ?? 0) / 1000;
  return text
    .split(/\r?\n/)
    .flatMap((row) => {
      const stamps = [...row.matchAll(STAMP)].map((match) =>
        seconds(match[1]!.replace(/^(\d+:\d+):/, '$1.')),
      );
      const words = clean(row.replace(STAMP, '').replace(/<\d+:\d+(?:\.\d+)?>/g, ''));
      return stamps.map((at) => ({ at: Math.max(0, at - offset), who: null, text: words }));
    })
    .sort((a, b) => a.at - b.at);
}

const plain = (text: string): Line[] =>
  text.split(/\r?\n/).map((row) => ({ at: null, who: null, text: clean(row) }));

function page(html: string): Line[] {
  const body = html
    .replace(/<(script|style|head)[\s\S]*?<\/\1>/gi, '')
    .replace(/<time[^>]*>[\s\S]*?<\/time>/gi, '')
    .replace(/<cite[^>]*>([\s\S]*?)<\/cite>/gi, (_, name: string) => `\n${clean(name)} `)
    .replace(/<(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, '\n');
  return plain(body);
}

function gather(lines: Line[]): Line[] {
  const joined: Line[] = [];
  let last = 0;
  for (const line of lines) {
    const before = joined.at(-1);
    const ended = before && /[.!?…]["”']?$/.test(before.text);
    const gap = line.at !== null && line.at - last > PAUSE * 2;
    if (
      before &&
      before.who === line.who &&
      !ended &&
      !gap &&
      before.text.length + line.text.length < LINE
    )
      before.text += ` ${line.text}`;
    else joined.push({ ...line });
    last = line.at ?? last;
  }
  return joined;
}

export function formatOf(name: string, type = ''): Format {
  const said = type.toLowerCase();
  const ending = name.toLowerCase().split(/[?#]/)[0]!;
  if (said.includes('vtt') || ending.endsWith('.vtt')) return 'vtt';
  if (said.includes('srt') || said.includes('subrip') || ending.endsWith('.srt')) return 'srt';
  if (said.includes('json') || ending.endsWith('.json')) return 'json';
  if (ending.endsWith('.lrc')) return 'lrc';
  return said.includes('html') || /\.html?$/.test(ending) ? 'html' : 'text';
}

export function readWords(text: string, format: Format): Words | null {
  const read = (): Line[] => {
    switch (format) {
      case 'vtt':
      case 'srt':
        return gather(cues(text));
      case 'json':
        return gather(segments(text));
      case 'html':
        return page(text);
      case 'lrc':
      case 'text': {
        const timed = lyric(text);
        return timed.length > 1 ? timed : plain(text);
      }
    }
  };
  try {
    const lines = read().slice(0, LONGEST);
    while (lines.length && !lines[0]!.text) lines.shift();
    while (lines.length && !lines.at(-1)!.text) lines.pop();
    if (!lines.some((line) => line.text)) return null;
    return { lines, timed: lines.every((line) => line.at !== null) };
  } catch {
    return null;
  }
}

export function lineAt({ lines, timed }: Words, position: number): number {
  if (!timed) return -1;
  let [low, high] = [0, lines.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (lines[middle]!.at! <= position + 0.15) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
