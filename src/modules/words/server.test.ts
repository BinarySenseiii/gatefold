import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isPublicHost, readTranscript } from './server';

const VTT = 'WEBVTT\n\n00:01.000 --> 00:02.000\nHello.';
let answers: Record<string, () => Response>;
let asked: string[];

beforeEach(() => {
  asked = [];
  answers = {};
  vi.stubGlobal('fetch', async (url: URL) => {
    asked.push(url.toString());
    return answers[url.toString()]?.() ?? new Response('', { status: 404 });
  });
  return () => vi.unstubAllGlobals();
});

describe('a transcript somewhere else', () => {
  it('is never looked for inside our own network', async () => {
    for (const host of ['127.0.0.1', '10.1.2.3', '169.254.169.254', '192.168.0.1', '[::1]'])
      expect(await isPublicHost(host), host).toBe(false);
    expect(await isPublicHost('[::ffff:10.0.0.1]')).toBe(false);
    expect(await isPublicHost('8.8.8.8')).toBe(true);
    for (const url of [
      'https://169.254.169.254/latest',
      'http://8.8.8.8/a.vtt',
      'file:///etc/passwd',
    ])
      await expect(readTranscript([{ url, type: 'text/vtt' }])).rejects.toThrow();
    expect(asked).toEqual([]);
  });

  it('is not followed into our own network either', async () => {
    answers['https://8.8.8.8/a.vtt'] = () =>
      new Response(null, { status: 302, headers: { location: 'https://10.0.0.1/secret' } });
    await expect(
      readTranscript([{ url: 'https://8.8.8.8/a.vtt', type: 'text/vtt' }]),
    ).rejects.toThrow();
    expect(asked).toEqual(['https://8.8.8.8/a.vtt']);
  });

  it('prefers one with times in it, and falls back when it fails', async () => {
    answers['https://8.8.8.8/a.txt'] = () => new Response('Plain.');
    const both = [
      { url: 'https://8.8.8.8/a.txt', type: 'text/plain' },
      { url: 'https://8.8.8.8/a.vtt', type: 'text/vtt' },
    ];
    expect((await readTranscript(both))?.timed).toBe(false);
    answers['https://8.8.8.8/a.vtt'] = () => new Response(VTT);
    expect(await readTranscript(both)).toEqual({
      timed: true,
      lines: [{ at: 1, who: null, text: 'Hello.' }],
    });
    expect(await readTranscript([])).toBeNull();
  });
});
