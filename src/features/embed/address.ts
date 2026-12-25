export const EMBED_HEIGHT = 352;

export const isEmbed = (path: string | null) => Boolean(path?.startsWith('/embed/'));

const safe = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

export function embedCode(path: string, title: string, origin: string): string {
  const src = new URL(`/embed${path}`, origin).toString();
  return `<iframe src="${safe(src)}" title="${safe(title)} on Gatefold" width="100%" height="${EMBED_HEIGHT}" style="border:0;border-radius:20px" loading="lazy" allow="autoplay; encrypted-media"></iframe>`;
}
