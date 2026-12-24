import 'server-only';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { CatalogError } from '@/modules/catalog/server';
import { formatOf, readWords, type Words } from './index';

export type Written = { url: string; type: string };

const LARGEST = 3_000_000;
const HOPS = 4;
const TIMEOUT = 9000;

const inside = { 4: new BlockList(), 6: new BlockList() };
for (const [address, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 3],
] as const)
  inside[4].addSubnet(address, bits);
for (const [address, bits] of [
  ['::', 127],
  ['::ffff:0:0', 96],
  ['64:ff9b::', 96],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const)
  inside[6].addSubnet(address, bits, 'ipv6');

export async function isPublicHost(hostname: string): Promise<boolean> {
  const bare = hostname.replace(/^\[|\]$/g, '');
  const found = isIP(bare)
    ? [{ address: bare, family: isIP(bare) }]
    : await lookup(bare, { all: true }).catch(() => []);
  return (
    found.length > 0 &&
    found.every(({ address, family }) =>
      family === 6 ? !inside[6].check(address, 'ipv6') : !inside[4].check(address),
    )
  );
}

async function readText(address: string, trusted: string | null): Promise<string> {
  let url = new URL(address);
  for (let hop = 0; hop < HOPS; hop++) {
    const known = url.host === trusted;
    if (!known && (url.protocol !== 'https:' || !(await isPublicHost(url.hostname)))) break;
    const response = await fetch(url, {
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const next = response.headers.get('location');
    if (response.status >= 300 && response.status < 400 && next) {
      url = new URL(next, url);
      continue;
    }
    if (!response.ok || !response.body) break;
    let text = '';
    let size = 0;
    const decoder = new TextDecoder();
    const reader = response.body.getReader();
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.byteLength;
      if (size > LARGEST) throw new CatalogError('unavailable', 'That transcript is too large');
      text += decoder.decode(part.value, { stream: true });
    }
    return text + decoder.decode();
  }
  throw new CatalogError('unavailable', 'That transcript could not be read');
}

const LIKED = ['vtt', 'srt', 'json', 'html', 'text', 'lrc'];

export async function readTranscript(
  written: Written[],
  trusted: string | null = null,
): Promise<Words | null> {
  const best = written
    .map(({ url, type }) => ({ url, format: formatOf(url, type) }))
    .sort((a, b) => LIKED.indexOf(a.format) - LIKED.indexOf(b.format));
  let failed: unknown = null;
  for (const { url, format } of best.slice(0, 3)) {
    try {
      const words = readWords(await readText(url, trusted), format);
      if (words) return words;
    } catch (error) {
      failed = error;
    }
  }
  if (failed) throw failed;
  return null;
}
