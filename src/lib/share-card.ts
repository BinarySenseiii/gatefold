import type { Metadata } from 'next';

type OpenGraph = NonNullable<Metadata['openGraph']>;

const CARD = {
  type: 'website',
  siteName: 'Gatefold',
  images: [
    {
      url: '/share.jpg',
      width: 1200,
      height: 630,
      alt: 'Gatefold playing a song, with its wings open across the fold',
    },
  ],
} satisfies OpenGraph;

export function shareCard(picture?: string | null): OpenGraph {
  return picture ? { ...CARD, images: [picture] } : CARD;
}
