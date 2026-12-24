import type { Metadata } from 'next';
import Link from 'next/link';
import { aiHost } from '@/modules/describe/server';
import { Footer } from '@/features/landing/landing';
import { Folded } from '@/ui/folded';
import { Logo } from '@/ui/logo';

export const metadata: Metadata = {
  title: 'Sources and licences',
  description: 'Where the music on Gatefold comes from and the terms it carries.',
};

const link = 'font-semibold underline underline-offset-4 hover:decoration-2';

const SOURCES = [
  {
    name: 'Audius',
    text: 'Songs, charts, most albums and artist pages. Artists upload their own music. Unless an artist states another licence, it is offered to players like this one under the Audius Open Music License. Its terms let apps stream songs but not keep them, so they cannot be downloaded here.',
    links: [
      ['Open Music License', 'https://audius.org/open-music-license.pdf'],
      ['API terms', 'https://audius.co/documents/ApiTerms.pdf'],
      ['Privacy policy', 'https://audius.co/legal/privacy-policy'],
    ],
  },
  {
    name: 'The Internet Archive',
    text: 'Live concert tapes from the Live Music Archive, and netlabel releases under Creative Commons licences. Bands in the Live Music Archive allow non-commercial sharing. Recordings marked stream-only are left out. The rest can be downloaded, to play with no internet.',
    links: [
      ['Live Music Archive', 'https://archive.org/details/etree'],
      ['Netlabels', 'https://archive.org/details/netlabels'],
      ['Terms of use', 'https://archive.org/about/terms'],
    ],
  },
  {
    name: 'Podcast Index',
    text: 'Where podcasts are found. It is an open index of shows that anyone can publish to. The sound comes straight from each show’s own host, and the show belongs to the people who make it.',
    links: [
      ['Podcast Index', 'https://podcastindex.org'],
      ['Terms of service', 'https://github.com/Podcastindex-org/legal/blob/main/TermsOfService.md'],
      ['Privacy policy', 'https://github.com/Podcastindex-org/legal/blob/main/PrivacyPolicy.md'],
    ],
  },
];

export default function CreditsPage() {
  return (
    <div className="pb-(--strip)">
      <main id="main" className="gutter">
        <header className="py-6">
          <Link href="/" aria-label="Gatefold front page">
            <Logo />
          </Link>
        </header>
        <div className="mt-10">
          <Folded text="Where the music comes from" max={9} />
        </div>
        <p className="mt-8 max-w-xl text-xl">
          Gatefold hosts no audio. What you download is kept in your own browser. Each track plays
          straight from the service that holds it, and its page shows the licence and a link back.
        </p>
        {SOURCES.map((source) => (
          <section
            key={source.name}
            className="mt-16 grid gap-x-16 gap-y-4 md:grid-cols-[1fr_1.6fr]"
          >
            <h2 className="spine text-3xl">{source.name}</h2>
            <div>
              <p className="max-w-xl text-lg">{source.text}</p>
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
        <section className="mt-16 grid gap-x-16 gap-y-4 md:grid-cols-[1fr_1.6fr]">
          <h2 className="spine text-3xl">What we keep</h2>
          <p className="max-w-xl text-lg">
            For people with an account: references to the music they save, their playlists, their
            listening history and how far they are into each podcast episode. Titles and artwork are
            read from the source each time. For everyone else, only the player’s own settings and
            place in the queue, in the browser. There is no advertising and no tracking.
          </p>
          <p className="max-w-xl text-lg md:col-start-2">
            In a room, the name you type is shown to the people in it and is gone when the room
            closes. A file of words you open stays in your browser. Players on other websites keep
            nothing about who listens.
          </p>
          {aiHost && (
            <p className="max-w-xl text-lg md:col-start-2">
              When you are signed in, what you type on{' '}
              <Link href="/describe" className={link}>
                Describe it
              </Link>{' '}
              is sent to an AI service at {aiHost}, which works out the styles and feelings you
              mean. Your name, email and library are not sent. The answer is kept for a day, without
              who asked.
            </p>
          )}
        </section>
        <section className="mt-16 grid gap-x-16 gap-y-4 md:grid-cols-[1fr_1.6fr]">
          <h2 className="spine text-3xl">Your music is here by mistake?</h2>
          <p className="max-w-xl text-lg">
            Change or remove it at the source and it disappears here too. Audius also lets artists
            switch off access for players like this one in their account settings.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
