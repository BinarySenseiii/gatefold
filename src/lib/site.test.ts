import { afterEach, describe, expect, it, vi } from 'vitest';
import { siteAddress, withoutKeys } from './site';

describe('what may be told about an address', () => {
  it.each([
    ['/explore/ambient', '/explore/ambient'],
    ['/album/audius/D7KyD', '/album/audius/D7KyD'],
    ['/room/8f1c-22', '/room/[id]'],
    ['/playlist/e270/join?key=secret', '/playlist/[id]/join'],
    ['/embed/playlist/e270#top', '/embed/playlist/[id]'],
    ['/rooms', '/rooms'],
    ['/describe?q=songs%20for%20my%20ex', '/describe'],
    ['https://gatefold.example/room/8f1c?x=1', 'https://gatefold.example/room/[id]'],
    ['Failed at /room/8f1c?name=Sam and stopped', 'Failed at /room/[id] and stopped'],
    ['Is this a question? Yes', 'Is this a question? Yes'],
  ])('%s', (given, told) => expect(withoutKeys(given)).toBe(told));
});

describe('the address of the site', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is the one that was set, then the live one, then this computer', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '');
    expect(siteAddress()).toBe('http://localhost:3000');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'gatefold.example');
    expect(siteAddress()).toBe('https://gatefold.example');
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://music.example');
    expect(siteAddress()).toBe('https://music.example');
  });
});
