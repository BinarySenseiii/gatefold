<p align="center">
  <img src="docs/cover.jpg" alt="Gatefold: every record has its own light. The home screen and the phone player, each lit in the colour of its cover." width="100%">
</p>

# Gatefold

An open-source player for independent artists, openly licensed records, live concert tapes and podcasts. Covers on one side, the song on the other, and the player glows in the colour of whatever is playing.

Gatefold hosts no audio. Songs stream from [Audius](https://audius.co), concerts and netlabel releases from the [Internet Archive](https://archive.org/details/audio), and podcasts from their makers, found through the [Podcast Index](https://podcastindex.org).

## Run it

You need Node 20.19 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Music plays straight away, with no keys and no account. Saving anything (likes, playlists, history) needs an account.

### Turn on accounts and podcasts

Copy `.env.example` to `.env.local` and fill in what you want:

| Setting                                                            | What it turns on                                                                             |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sign-up, sign-in and password reset                                                          |
| `DATABASE_URL`, `DIRECT_URL`                                       | Libraries that follow the account. Without them, each account's library stays in the browser |
| `NEXT_PUBLIC_AUTH_GOOGLE=1`                                        | The Google button, once you have added Google credentials in Supabase                        |
| `PODCAST_INDEX_API_KEY`, `PODCAST_INDEX_API_SECRET`                | Podcasts, with a free key from [Podcast Index](https://api.podcastindex.org)                 |
| `DESCRIBE_AI_URL`, `DESCRIBE_AI_KEY`, `DESCRIBE_AI_MODEL`          | Optional: an AI service that helps "Describe it" with unusual wishes                         |
| `VISITOR_COUNTS=1`                                                 | Optional: visits counted by Vercel Web Analytics, once it is on for the project              |
| `NEXT_PUBLIC_SENTRY_DSN`                                           | Optional: an email from Sentry when something breaks                                         |

For "Describe it", [Groq](https://console.groq.com) has a free plan that fits: use `https://api.groq.com/openai/v1/chat/completions` as the address and `openai/gpt-oss-120b` as the model. Each listener gets 15 new readings a day, so nobody uses up the rest. When a limit runs out, the built-in word list takes over. The credits page tells listeners about the service once it is set up.

Keys belong in `.env.local` or your host's settings, never in the repository. Only names that start with `NEXT_PUBLIC_` reach the browser. Put a value with a `$` in single quotes and write it as `\$`.

Both database addresses are in the Supabase dashboard under **Connect**, then **ORMs**, then **Prisma**. Paste them in as they are, then run `npm run db:connect`: it asks for the database password, checks it, and fills it in for you. Run `npm run db:deploy` for a new database, and again whenever an update adds a migration.

In Supabase, under **Authentication**, then **URL Configuration**, add `http://localhost:3000/**` and your live address to the redirect list. Before opening sign-up to the public, connect your own mail service there too, because the built-in one is only meant for testing.

## What works

- **Playback:** one engine that survives page changes, near-gapless changeovers, crossfade, DJ mode that orders and blends songs by key and tempo, seven-band equalizer, bass boost, levelling, speed, shuffle, repeat, media keys, and the same second after a reload
- **Finding music:** trending, 12 genres, 11 moods, search with filters, artist pages, albums, radio from any track
- **Podcasts:** shows by topic, search, follows, a place kept in every episode, and controls made for speech
- **Words:** transcripts that podcast makers publish, following the voice line by line. For a song, open your own `.lrc` file
- **Describe it:** say what you want to hear in a sentence and get a playlist, with what it understood said back to you
- **With no internet:** install it like an app, download records, live tapes and episodes, and play them offline. Plays made offline reach your history later
- **Library:** likes, albums, artists, playlists with drag and keyboard reordering, history, JSON export
- **Together:** share a playlist by link, or invite people to build one with you. Each track shows who added it. Open a room and everyone in it hears the same second
- **News:** new episodes, new songs by artists you follow, and what friends add to playlists you share
- **On other websites:** a player for any album, show or open playlist, from one line of code
- **Your listening:** hours, artists, songs, days in a row, your day hour by hour, and your year with a picture to share
- **For you:** smart playlists that fill themselves from rules you write as a sentence, and a daily mix that says why each track is in it
- **Accounts:** listening is open to everyone, and saving asks you to sign in without leaving the page or stopping the music. Email sign-up, reset, deletion
- **Everywhere:** keyboard shortcuts, Ctrl or ⌘ + K, phone layout, reduced motion, and a front page that works without WebGL

What is not built yet is in [docs/roadmap.md](docs/roadmap.md).

## Check it

```bash
npm run check                 # types, lint, unit tests
npx playwright install chromium
npm run build && npm run e2e  # real browser, real audio, stand-in providers
```

Husky checks every commit once you have run `npm install`. It formats and lints the staged files, and the message has to follow [Conventional Commits](https://www.conventionalcommits.org), such as `feat(playback): add sleep timer`.

The database tests run when `TEST_DATABASE_URL` points at an empty Postgres with the migration applied, and the browser tests then keep their libraries there too. Never point it at a database you care about.

## How it is put together

[docs/architecture.md](docs/architecture.md) explains the modules and the decisions behind them. The short version:

```
src/modules/catalog    what can be played, from any provider
src/modules/playback   the queue, two decks and the audio chain
src/modules/listening  what counts as a play, and the history made of them
src/modules/library    what a listener keeps, on a device or in an account
src/modules/mix        the daily mix
src/modules/describe   a sentence turned into a playlist
src/modules/words      transcripts and lyric files, read line by line
src/modules/room       listening in step with friends
src/modules/news       what is new since the listener last looked
src/modules/auth       Supabase sign-in
src/features           screens and the parts they share
src/ui                 colour from covers, dialogs, menus, covers
```

## Licence

The code is under the [MIT licence](LICENSE). The music is not ours to license: every track shows its own terms, and [the credits page](<src/app/(app)/credits/page.tsx>) links to each provider's. Read those before using Gatefold for anything that earns money. Most Archive recordings here are for non-commercial use.
