export class CatalogError extends Error {
  constructor(
    readonly kind: 'not-found' | 'unavailable',
    message: string,
  ) {
    super(message);
    this.name = 'CatalogError';
  }
}

type Options = { fresh?: number; timeout?: number };

const RETRY_AFTER_MS = 350;

/** GET JSON with a deadline, one retry on a server fault, and a short shared cache. */
export async function getJson<T>(
  url: string,
  { fresh = 120, timeout = 9000 }: Options = {},
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeout),
        headers: { accept: 'application/json' },
        next: { revalidate: fresh },
      });
      // Audius answers 400, not 404, to an id it cannot read.
      if (response.status === 404 || response.status === 400)
        throw new CatalogError('not-found', `Nothing at ${new URL(url).pathname}`);
      if (response.ok) return (await response.json()) as T;
      if (response.status < 500 || attempt > 0) {
        throw new CatalogError('unavailable', `${new URL(url).host} answered ${response.status}`);
      }
    } catch (error) {
      if (error instanceof CatalogError) throw error;
      if (attempt > 0) {
        const reason = error instanceof Error ? error.message : 'network error';
        throw new CatalogError('unavailable', `${new URL(url).host}: ${reason}`);
      }
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_MS));
  }
}

export function plainText(html: string | null | undefined, max = 1600): string | null {
  if (!html) return null;
  const text = html
    .replace(/<(br|\/p|\/div|\/li)\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
  if (!text) return null;
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

export function safeUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}
