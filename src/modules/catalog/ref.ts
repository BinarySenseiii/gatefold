import { PROVIDERS, type ProviderId, type Ref } from './types';

export function makeRef(provider: ProviderId, id: string): Ref {
  return `${provider}:${id}`;
}

export function parseRef(value: string): { provider: ProviderId; id: string } | null {
  const at = value.indexOf(':');
  if (at < 1) return null;
  const provider = value.slice(0, at);
  const id = value.slice(at + 1);
  if (!id || id.length > 400) return null;
  if (!(PROVIDERS as readonly string[]).includes(provider)) return null;
  return { provider: provider as ProviderId, id };
}

export function isRef(value: unknown): value is Ref {
  return typeof value === 'string' && parseRef(value) !== null;
}

export function refPath(kind: 'album' | 'artist', ref: Ref): string {
  const parsed = parseRef(ref);
  if (!parsed) return '/home';
  return `/${kind}/${parsed.provider}/${encodeURIComponent(parsed.id)}`;
}
