import { describe, expect, it, vi } from 'vitest';
import { createReporter, type Report } from './reporter';

function setUp() {
  const sent: Report[] = [];
  let now = 0;
  const report = createReporter(
    async (trouble) => void sent.push(trouble),
    () => now,
  );
  return { report, sent, wait: (minutes: number) => (now += minutes * 60_000) };
}

const named = (name: string, message = 'x') => Object.assign(new Error(message), { name });

describe('telling the maker about trouble', () => {
  it('says what broke and where, and keeps the lines of code', async () => {
    const { report, sent } = setUp();
    await report(new TypeError('tracks is not iterable'), '/explore/ambient');
    expect(sent[0]).toMatchObject({
      during: '/explore/ambient',
      error: { name: 'TypeError', message: 'tracks is not iterable' },
    });
    expect(sent[0]!.error.stack).toMatch(/^TypeError: tracks is not iterable\n\s+at .*reporter/);
  });

  it('leaves out keys, words that were typed and email addresses', async () => {
    const { report, sent } = setUp();
    await report(new Error('No answer from /room/8f1c?name=Sam for sam@example.com'), '/room/8f1c');
    expect(sent[0]!.during).toBe('/room/[id]');
    expect(sent[0]!.error.message).toBe('No answer from /room/[id] for [email]');
    expect(JSON.stringify([sent[0]!.error.stack])).not.toMatch(/8f1c|Sam|sam@/);
  });

  it('stays quiet about what is not a fault of the app', async () => {
    const { report, sent } = setUp();
    const extension = Object.assign(new Error('x'), {
      stack: 'Error: x\n at chrome-extension://abc/in.js:1:1',
    });
    for (const expected of [
      named('AbortError'),
      named('CatalogError', 'audius answered 503'),
      new TypeError('Failed to fetch'),
      Object.assign(new Error('x'), { digest: 'NEXT_REDIRECT;/home' }),
      extension,
      null,
      'a word',
    ])
      await report(expected, '/home');
    expect(sent).toEqual([]);
  });

  it('says the same thing once in ten minutes, and never floods', async () => {
    const { report, sent, wait } = setUp();
    await report(new Error('down'), '/a');
    await report(new Error('down'), '/b');
    expect(sent).toHaveLength(1);
    wait(10);
    await report(new Error('down'), '/a');
    expect(sent).toHaveLength(2);
    for (let i = 0; i < 100; i++) await report(new Error(`one of many ${i}`), '/a');
    expect(sent).toHaveLength(31);
  });

  it('never makes trouble of its own', async () => {
    const send = vi.fn(async () => Promise.reject(new Error('offline')));
    await expect(createReporter(send)(new Error('x'), '/')).resolves.toBeUndefined();
  });
});
