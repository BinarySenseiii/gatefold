import type { Metadata } from 'next';
import Link from 'next/link';
import { READINGS_A_DAY } from '@/modules/describe';
import { aiHost } from '@/modules/describe/server';
import { troubleIsReported } from '@/modules/trouble';

export const metadata: Metadata = {
  title: 'Sources and licences',
  description: 'Where the music on Gatefold comes from and the terms it carries.',
};

const link = 'font-medium underline underline-offset-4 hover:text-label';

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
    <article className="gutter pt-3">
      <h1 className="text-3xl heading">Where the music comes from</h1>
      <p className="mt-3 max-w-xl text-lg text-dust">
        Gatefold hosts no audio. What you download is kept in your own browser. Each track plays
        straight from the service that holds it, and its page shows the licence and a link back.
      </p>
      {SOURCES.map((source) => (
        <section key={source.name} className="mt-12 grid gap-x-10 gap-y-2 @3xl:grid-cols-[1fr_2fr]">
          <h2 className="text-xl heading">{source.name}</h2>
          <div>
            <p className="max-w-xl">{source.text}</p>
            <p className="mt-5 flex flex-wrap gap-x-7 gap-y-2">
              {source.links.map(([label, url]) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer" className={link}>
                  {label}
                </a>
              ))}
            </p>
          </div>
        </section>
      ))}
      <section className="mt-12 grid gap-x-10 gap-y-2 @3xl:grid-cols-[1fr_2fr]">
        <h2 className="text-xl heading">What we keep</h2>
        <p className="max-w-xl">
          For people with an account: references to the music they save, their playlists, their
          listening history and how far they are into each podcast episode. Titles and artwork are
          read from the source each time. For everyone else, only the player’s own settings and
          place in the queue, in the browser. There is no advertising, and nobody is followed from
          one website to another.
        </p>
        <p className="max-w-xl @3xl:col-start-2">
          In a room, the name you type is shown to the people in it and is gone when the room
          closes. A file of words you open stays in your browser. Players on other websites keep
          nothing about who listens.
        </p>
        {aiHost && (
          <p className="max-w-xl @3xl:col-start-2">
            When you are signed in, what you type on{' '}
            <Link href="/describe" className={link}>
              Describe it
            </Link>{' '}
            is sent to an AI service at {aiHost}, which works out the styles and feelings you mean.
            Your name, email and library are not sent. The answer is kept for a day, without who
            asked. We keep one number for you, how many wishes it read today, because everyone gets
            up to {READINGS_A_DAY}.
          </p>
        )}
        {process.env.VISITOR_COUNTS && (
          <p className="max-w-xl @3xl:col-start-2">
            Visits are counted with Vercel Web Analytics, which uses no cookies and forgets a
            visitor after 24 hours. It learns which page was opened, the country and city, the kind
            of browser and device, and which website led here. Room addresses, playlist addresses
            and what you type are left out.
          </p>
        )}
        {troubleIsReported && (
          <p className="max-w-xl @3xl:col-start-2">
            When something breaks, a report goes to Sentry so it can be fixed. It holds the error,
            the page it happened on and the kind of browser. It does not say who you are.
          </p>
        )}
      </section>
      <section className="mt-12 grid gap-x-10 gap-y-2 @3xl:grid-cols-[1fr_2fr]">
        <h2 className="text-xl heading">Your music is here by mistake?</h2>
        <p className="max-w-xl">
          Change or remove it at the source and it disappears here too. Audius also lets artists
          switch off access for players like this one in their account settings.
        </p>
      </section>
    </article>
  );
}
