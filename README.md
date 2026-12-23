<p align="center">
  <img src="docs/cover.jpg" alt="Gatefold: Discover. Listen. Feel. The name runs across a folded sheet, with the home and album screens beside it." width="100%">
</p>

# Gatefold

An open-source player for independent artists, openly licensed records and live concert tapes. The whole app is one folded sheet: the page on one side, the song on the other, and every song opens its own wings as it plays.

Gatefold hosts no audio. Songs stream from [Audius](https://audius.co), concerts and netlabel releases from the [Internet Archive](https://archive.org/details/audio).

## Run it

You need Node 20.19 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Music plays straight away, with no keys and no account. Saving anything (likes, playlists, history) needs an account.

### Turn on accounts

Copy `.env.example` to `.env.local` and fill in what you want:

| Setting                                                            | What it turns on                                                                             |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sign-up, sign-in and password reset                                                          |
| `DATABASE_URL`, `DIRECT_URL`                                       | Libraries that follow the account. Without them, each account's library stays in the browser |
| `NEXT_PUBLIC_AUTH_GOOGLE=1`                                        | The Google button, once you have added Google credentials in Supabase                        |

Both database addresses are in the Supabase dashboard under **Connect**, then **ORMs**, then **Prisma**. Paste them in as they are, then run `npm run db:connect`: it asks for the database password, checks it, and fills it in for you. Run `npm run db:deploy` for a new database, and again whenever an update adds a migration.

In Supabase, under **Authentication**, then **URL Configuration**, add `http://localhost:3000/**` and your live address to the redirect list. Before opening sign-up to the public, connect your own mail service there too, because the built-in one is only meant for testing.

## What works

- **Playback:** one engine that survives page changes, near-gapless changeovers, crossfade, seven-band equalizer, bass boost, levelling, speed, shuffle, repeat, media keys, and the same second after a reload
- **Finding music:** trending, 12 genres, 11 moods, search with filters, artist pages, albums, radio from any track
- **Library:** likes, albums, artists, playlists with drag and keyboard reordering, history, JSON export
- **Together:** share a playlist by link, or invite people to build one with you. Each track shows who added it
- **Your listening:** hours, artists, songs, days in a row, and a day of your own drawn as wings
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
src/modules/auth       Supabase sign-in
src/features           screens and the parts they share
src/ui                 wings, folding type, dialogs, covers
```

## Licence

The code is under the [MIT licence](LICENSE). The music is not ours to license: every track shows its own terms, and [the credits page](src/app/credits/page.tsx) links to each provider's. Read those before using Gatefold for anything that earns money. Most Archive recordings here are for non-commercial use.
