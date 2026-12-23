import type { Metadata } from 'next';
import Link from 'next/link';
import { Footer } from '@/features/landing/landing';
import { Logo } from '@/ui/logo';

export const metadata: Metadata = {
  title: 'Sources and licences',
  description: 'Where the music on Gatefold comes from and the terms it carries.',
};

const link = 'text-ink underline decoration-dust underline-offset-3 hover:decoration-label';

const SOURCES = [
  {
    name: 'Audius',
    text: 'Songs, charts, most albums and artist pages. Artists upload their own music. Unless an artist states another licence, it is offered to players like this one under the Audius Open Music License.',
    links: [
      ['Open Music License', 'https://audius.org/open-music-license.pdf'],
      ['API terms', 'https://audius.co/documents/ApiTerms.pdf'],
      ['Privacy policy', 'https://audius.co/legal/privacy-policy'],
    ],
  },
  {
    name: 'The Internet Archive',
    text: 'Live concert tapes from the Live Music Archive, and netlabel releases under Creative Commons licences. Bands in the Live Music Archive allow non-commercial sharing. Recordings marked stream-only are left out.',
    links: [
      ['Live Music Archive', 'https://archive.org/details/etree'],
      ['Netlabels', 'https://archive.org/details/netlabels'],
      ['Terms of use', 'https://archive.org/about/terms'],
    ],
  },
];

export default function CreditsPage() {
  return (
    <div className="pb-(--player)">
      <main id="main" className="gutter">
        <header className="py-6">
          <Link href="/" aria-label="Gatefold front page">
            <Logo />
          </Link>
        </header>
        <h1 className="mt-12 max-w-[9em] text-4xl spine">Where the music comes from</h1>
        <p className="mt-8 max-w-xl text-lg text-dust">
          Gatefold hosts no audio. Each track plays straight from the service that holds it, and its
          page shows the licence and a link back.
        </p>
        {SOURCES.map((source) => (
          <section
            key={source.name}
            className="mt-14 grid gap-x-16 gap-y-4 border-t border-crease pt-8 md:grid-cols-[1fr_1.6fr]"
          >
            <h2 className="text-2xl spine">{source.name}</h2>
            <div>
              <p className="max-w-xl text-dust">{source.text}</p>
              <p className="mt-5 flex flex-wrap gap-x-7 gap-y-2">
                {source.links.map(([label, url]) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={link}
                  >
                    {label}
                  </a>
                ))}
              </p>
            </div>
          </section>
        ))}
        <section className="mt-14 grid gap-x-16 gap-y-4 border-t border-crease pt-8 md:grid-cols-[1fr_1.6fr]">
          <h2 className="text-2xl spine">What we keep</h2>
          <p className="max-w-xl text-dust">
            For people with an account: references to the music they save, their playlists and their
            listening history. Titles and artwork are read from the source each time. For everyone
            else, only the player’s own settings and place in the queue, in the browser. There is no
            advertising and no tracking.
          </p>
        </section>
        <section className="mt-14 grid gap-x-16 gap-y-4 border-t border-crease pt-8 md:grid-cols-[1fr_1.6fr]">
          <h2 className="text-2xl spine">Your music is here by mistake?</h2>
          <p className="max-w-xl text-dust">
            Change or remove it at the source and it disappears here too. Audius also lets artists
            switch off access for players like this one in their account settings.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
