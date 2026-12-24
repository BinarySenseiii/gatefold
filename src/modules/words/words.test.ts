import { describe, expect, it } from 'vitest';
import { formatOf, lineAt, readWords } from '.';

const VTT = `WEBVTT

NOTE made by hand

1
00:00:01.000 --> 00:00:03.000
<v Ann Host>Hello and

2
00:00:03.200 --> 00:00:05.000
<v Ann Host>welcome back.

00:01:02.500 --> 00:01:04.000
<v Bo>Thanks &amp; hi.`;

const SRT = `1\r
00:00:01,000 --> 00:00:02,000\r
Ann: First thing.\r
\r
2\r
01:00:00,500 --> 01:00:02,000\r
Second thing.`;

describe('words', () => {
  it('joins short captions into lines, and knows who is speaking', () => {
    expect(readWords(VTT, 'vtt')).toEqual({
      timed: true,
      lines: [
        { at: 1, who: 'Ann Host', text: 'Hello and welcome back.' },
        { at: 62.5, who: 'Bo', text: 'Thanks & hi.' },
      ],
    });
  });

  it('reads subtitles from other tools', () => {
    expect(readWords(SRT, 'srt')?.lines).toEqual([
      { at: 1, who: 'Ann', text: 'First thing.' },
      { at: 3600.5, who: 'Ann', text: 'Second thing.' },
    ]);
  });

  it('reads the podcast index format', () => {
    const text = JSON.stringify({
      version: '1.0.0',
      segments: [{ speaker: 'Ann', startTime: 0.5, endTime: 2, body: 'Good morning.' }],
    });
    expect(readWords(text, 'json')?.lines).toEqual([
      { at: 0.5, who: 'Ann', text: 'Good morning.' },
    ]);
    expect(readWords('not json', 'json')).toBeNull();
  });

  it('reads timed words for a song, with repeats and an offset', () => {
    const text =
      '[ar:Test]\n[offset:500]\n[00:10.00][00:30.00]Over again\n[00:20.50]<00:20.60>In between';
    expect(readWords(text, 'lrc')?.lines.map(({ at, text }) => [at, text])).toEqual([
      [9.5, 'Over again'],
      [20, 'In between'],
      [29.5, 'Over again'],
    ]);
  });

  it('keeps plain words as they are, gaps and all', () => {
    const words = readWords('\nOne\n\nTwo\n\n', 'text');
    expect(words?.timed).toBe(false);
    expect(words?.lines.map(({ text }) => text)).toEqual(['One', '', 'Two']);
    expect(readWords(' \n ', 'text')).toBeNull();
    expect(
      readWords('<html><head><title>x</title></head><p>Hi<br>there</p></html>', 'html')?.lines,
    ).toMatchObject([{ text: 'Hi' }, { text: 'there' }]);
  });

  it('finds the line for a moment', () => {
    const words = readWords(VTT, 'vtt')!;
    expect([0, 1, 40, 62.5, 900].map((at) => lineAt(words, at))).toEqual([-1, 0, 0, 1, 1]);
  });

  it('tells formats apart by type first, then by name', () => {
    expect(formatOf('https://a.test/x', 'application/x-subrip')).toBe('srt');
    expect(formatOf('https://a.test/x.vtt?token=1')).toBe('vtt');
    expect(formatOf('Song.LRC')).toBe('lrc');
    expect(formatOf('notes.txt')).toBe('text');
  });
});
