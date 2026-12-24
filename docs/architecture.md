# Architecture

Gatefold is a few deep modules with screens on top. Each hides a lot behind a small interface, and screens never reach past it. ESLint blocks the shortcuts. The words used here are defined in [CONTEXT.md](../CONTEXT.md), and decisions that would surprise a newcomer are in [adr](adr).

## Catalogue

`src/modules/catalog`

```ts
catalog.search(query, filters)   catalog.album(ref)    catalog.similar(ref)
catalog.category(category)       catalog.artist(ref)   catalog.summaries(refs)
catalog.front()                  catalog.tracks(refs)
```

**The seam:** `Provider` in `provider.ts`. Audius, the Internet Archive and Podcast Index are its adapters. A provider returns our types and only returns music it can stream.

To add a source, write one adapter in `providers/`, add its id to `PROVIDERS` in `types.ts` and to the `provider` enum in Prisma, describe it in `sources.ts`, then list it in `server.ts`. No screen changes: screens ask `sourceOf` what a source is called and good for.

**One provider failing never empties a page.** Answers carry `unavailable`, and screens say which source is missing.

**Podcasts are music with a few differences.** A show is an album and an episode is a track, so search, the queue, playlists and the library take them with no special case. `isPodcast(ref)` is asked only where speech really differs: speed, skipping, the kept place, crossfade and the statistics. Requests to Podcast Index are signed on the server, and the key and secret never leave it.

**A track is a reference**, such as `audius:D7KyD`. That is all the app stores. Titles and artwork are read from the provider when shown, because Audius limits caching to the session. The server shares a response for two minutes (fifteen for the Archive) to avoid asking the same thing twice.

### Music by reference

```ts
useTracks(refs)  useAlbums(refs)  useArtists(refs)   // in catalog/react.ts
{ here, of(ref), coming, withdrawn, outOfReach, silent, retry }
```

Every list of saved music starts here. `lookup.ts` keeps one answer for each reference and shares it across the page, so adding a track to a playlist looks up one track. **Withdrawn is not the same as out of reach.** A source that did not answer never makes a screen say that music is gone, and a queue is never saved over with less than was stored.

## Playback

`src/modules/playback`

One engine is created per page load and lives outside React. The player sits in the root layout, so changing pages never touches it.

- `queue.ts` is pure functions over the play order.
- `engine.ts` decides what plays next, when to preload, and when to give up on a dead stream.
- `rack.ts` is the only file that knows about audio elements. It holds **two decks** feeding one chain: equalizer, bass, leveller, volume. A crossfade needs two tracks sounding at once, which one audio element cannot do.

- `dj.ts` puts a queue in an order where key and tempo stay close, and says how long two songs should overlap and how far to bend the tempo. The engine asks it only while DJ mode is on.
- `createOwnPlayback` makes a second engine that remembers nothing, for the player on other websites.

**When a host blocks audio processing**, a deck falls back to a plain element. The music plays and the interface says the equalizer is off. Both current providers allow processing, checked in Chrome in December 2026.

The clock is a separate store from the rest of the state, so four updates a second redraw the progress bar and nothing else.

## Downloads

`src/modules/downloads`

```ts
downloads.keep(tracks, set?)   downloads.remove(refs)   downloads.urlOf(ref)
downloads.cancel(refs)         downloads.removeSet(key) downloads.trackOf(ref)
```

**The seam:** `Vault`. `browser-vault.ts` keeps sound in IndexedDB, and the tests keep it in memory. The store brings two songs at a time, says why one failed, and never fetches a track that is not marked `downloadable` by its provider.

The engine knows nothing about downloads. It is given `urlOf`, which answers with the kept copy when there is one, and `canPlay`, which makes it pass over songs that need a connection.

**Opening with no internet** is `public/sw.js`. It keeps one page, `/downloads`, and the files that page needs. Every visit with a connection refreshes them. Any other page opened offline leads there. It never answers for the API, sign-in or embedded players.

**Plays made offline** wait in `library/later.ts` and are sent when the connection is back. A play carries its own id and time, so sending it late or twice is safe.

## Listening history

`src/modules/listening`

What counts as a play, what is kept about one, and the list everything else reads. A play carries its own id, so sending it twice counts once, and the artist's reference, because that cannot be looked up after a track is withdrawn. The browser and Postgres build the same list, and a test holds them together. The daily mix notices for itself when history is cleared.

`statistics.server.ts` adds plays up in Postgres, on the listener's own clock: the browser sends its time zone, and hours, days and weekends are read in it. Carried over plays are left out, because they have no true time. `statistics.ts` holds the shape of the answer and the sums that need no database. `features/listening/draw-day.ts` turns the hours into wings: the fold is a day from 6 am to 6 am, weekdays open to the left and the weekend to the right.

`year.server.ts` gathers one calendar year the same way, and `features/listening/draw-year.ts` draws the picture to share on a canvas in the browser, so it is sent nowhere until the listener shares it.

**A place** is how far a listener is into an episode. `reach` decides which of two places is newer, in the browser and in Postgres alike.

## Words

`src/modules/words`

It reads VTT, SRT, JSON, LRC, HTML and plain text into the same lines, some with a time and some without. `/api/words` fetches a transcript only for an episode whose maker published one, refuses addresses inside private networks, and stops at a size limit. Song lyrics are never fetched, because no free source has the right to give them out.

## Describe it

`src/modules/describe`

`understand` turns a sentence into a `Wish`: styles, feelings, tempo, length, arc, and what to leave out. The word list in `lexicon.ts` does it with no service at all. When an AI service is set up it fills in the same `Wish`, which is checked before use, so it can only ask the catalogue for things the catalogue knows. The screen says back what was understood.

## Rooms

`src/modules/room`

A room lives in a Supabase Realtime channel and is stored nowhere. The host sends what plays and since when. Everyone measures how far their clock is from the server's with `/api/time`, works out the second they should be at, and closes a small gap by bending the speed a little and a large one by jumping. `conduct` in `playback/react.ts` hands the controls to the room while a listener is in one, so every button still works and means "for all of us". Only the clients keep guests from steering. The address is the key to a room.

## News

`src/modules/news`

`newsFrom` is a pure function: a library, new episodes and new songs go in, one list comes out. Nothing is stored except when the listener last looked, so there are no messages to deliver, expire or clean up.

## Players on other websites

`src/app/embed`, `src/features/embed`

These pages are the only ones that may be shown in a frame; `next.config.ts` refuses it everywhere else, so nobody can lay a trap over a page with an account in it. `Frame` leaves the shell, the account and the library out of them. A playlist is read as a stranger would read it, so a private one is not found.

## Library

`src/modules/library`

```ts
interface LibraryHome {
  load(): Promise<Snapshot>;
  playlist(id: string): Promise<Playlist | null>;
  apply(change: LibraryChange): Promise<void>;
}
```

Every edit is one `LibraryChange`. The same validated value drives the instant update on screen, the browser's storage and the Postgres transaction. If a change cannot be kept, only that change is undone.

**Screens never see a change.** They call `Edits` (`edits.ts`) in the listener's words: `moveTrack`, `leave`, `letGo`. It works out keys and order, asks guests to sign in and finishes what they started, says so once something is kept, and passes on the reason when it is refused. What it needs from the app is four functions, so all of it is tested without a browser.

**A change means the same in every home.** The screen (`apply.ts`) and Postgres (`server.ts`) are written separately, because one is instant and the other is safe. `contract.test.ts` runs the same changes through every home, and after each one compares what a reload would bring with what was on screen. Put every new kind of change in there.

**The seam:** `LibraryHome`. `accountHome` uses the server. `deviceHome` uses the browser, one library per account, for a copy with no database. `guestHome` is the third, for people who are not signed in: it is always empty and refuses every change.

**Playlist order is a sortable text key** (`position.ts`). A key can always be made between two others, so moving a track writes one row, and two people reordering a shared list do not overwrite each other. Two people adding at the same moment can get the same key. The item id then decides the order, and `drop` spreads the keys out if someone moves a track in between. The Postgres column uses the `C` collation so both sides sort the same way.

### Sharing

A playlist is private until its owner says otherwise, in one of two ways:

| Turned on                       | Who gets in                       | What they can do                 |
| ------------------------------- | --------------------------------- | -------------------------------- |
| Anyone with the link can listen | Whoever has the address, or guest | Play it, and keep their own copy |
| Invite people to edit           | Signed-in people with the key     | Add, remove and reorder tracks   |

- The key is 24 random bytes. Only the owner is ever sent it, and letting an editor go replaces it, so an old link cannot be used to come back.
- Opening an invite changes nothing. Joining takes a press.
- `seenBy` in `library/viewer.ts` says what someone may do with a playlist, who made it, and who added what. Screens ask it and never look at roles.
- `present` in `library/server.ts` decides what each viewer is told. Someone who is only listening sees the owner's name, not who the editors are or who added what.
- Every change holds the playlist's row until it is done, so people editing at once take turns.
- `Library.refresh` reads one playlist again. It waits behind changes already made here, so a slow answer never undoes them on screen.

### Smart playlists

A smart playlist stores rules, never tracks. `smartRefs` answers what the library alone can tell, and `smartTracks` checks genre and length against the catalogue. They run in the browser, so a like or a play shows up at once. They cannot be shared, because that would show what someone listens to. Saving one as a normal playlist is how to pass it on.

## Daily mix

`src/modules/mix`

```ts
dailyMix(listenerId, snapshot, catalog, now): Promise<{ track; because }[]>
```

It picks up to five tracks the listener likes or plays most, with recent ones counting for more, and asks each one's provider for similar music. It takes from those answers in turn, with at most two tracks by any artist and nothing already liked or heard in the last two weeks. Every pick carries the track it was chosen for, and the screen says so. A mix is kept for the day as references in the browser, so it does not change while someone listens to it.

## Accounts and data safety

**Listening is open, saving needs an account.** Guests can browse, search, play, queue, and change how playback sounds. Likes, the shelf, follows, playlists, taste, history and recent searches belong to an account. Three layers hold that line, so no screen has to remember it:

1. `useEdits` is the only way for a screen to change a library. For a guest it opens sign-in instead, over the page they are on, and finishes what they started once they are in.
2. `guestHome` refuses every change, so a screen that forgot would still save nothing.
3. `/api/library` answers 401 without a valid session before it reads the request, and every write names the owner.

- Prisma connects as the table owner, which bypasses row-level security. Every write in `library/server.ts` therefore names the owner, and tests check that a stranger's id matches nothing.
- Row-level security is on for every table with no policies, so Supabase's public API returns no rows even with the publishable key. The Supabase advisor notes this as information. It is deliberate.
- Sign-in state is checked against the token's signature on the server. The return path after sign-in only accepts addresses on this site.

## The address

`src/lib/address.ts`

Everything kept in the address is described once, with [nuqs](https://nuqs.dev): what a page reads, what it falls back to, and how a link to it is written. Pages use `useQueryStates` or a loader, and links are made with `toSearch`, `toLibrary`, `toSignIn` and the like, so a link cannot say something its page does not understand. Changing a filter never asks the server for the page again.

## Player commands

`src/features/player/commands.ts`

One list says what each command is called, its key, when it applies and what it does. The keyboard, the list of keys in settings, the palette and the buttons all read it.

## The look of it

**Two layers.** `src/components/ui` holds shadcn/ui components, drawn in our colours and corners. `components.json` points there, so `npx shadcn add` puts new ones beside them. `src/ui` holds what we build from those: a `Dialog` with a title, one set of menu items for both kinds of menu, a `Pick` that can sit inside a sentence. Screens use either, and do not style a bare `<button>` or `<select>`.

**One folded sheet.** The whole app is a sheet of paper with one fold. The page you are reading lies on the left leaf, the song lies on the right one, and the song runs down the fold between them. Opening the player turns the page over that fold. On a phone the fold runs across, above the player.

| Part                                       | Where                                            |
| ------------------------------------------ | ------------------------------------------------ |
| The two leaves, and where the fold is      | `src/features/shell/fold.tsx` and `stage.tsx`    |
| The four corners, the name and `Playlists` | `src/features/shell/nav.tsx`                     |
| Seek bar and controls on the fold          | `src/features/player/dock.tsx`, `scrubber.tsx`   |
| The listening view                         | `src/features/player/full-player.tsx`            |
| The sheet for pages outside the app        | `src/features/shell/open-sheet.tsx`, `landing/*` |

**Every song has its own wings.** `src/ui/wings/shape.ts` turns a reference such as `audius:123` into the same pair of wings every time, with no image and nothing stored. `drawWings` draws them open as far as the song has played, so the drawing is the progress bar. `Wings` is a still one for lists, drawn once when it comes into view. `LiveWings` is the moving one: it listens to the sound, runs at 31 frames a second, draws more simply where that is too much, and stops when nothing changes.

**Every song brings its own colours.** `src/ui/wings/worlds.ts` holds ten pairs of colours, and a song always gets the same pair. `World` puts them on `<html>` as `--deep`, `--back`, `--page`, `--night` and `--mark`, and every other colour is mixed from those five in `globals.css`: `room`, `sleeve`, `ink`, `dust`, `label` and the shadcn names. `on-page` and `on-deep` say which leaf an element is printed on. A test holds every pair to a contrast of at least 4.5. When nothing plays, the page can lend its own colours with `LightFrom`.

**Light and dark.** Light prints the page in the pair's pale colour, dark in its night colour. Light is the default. The theme and the last colours are kept in the browser and set before the first paint.

**Type that folds.** Anybody can be anything from half to one and a half times its normal width. `Folded` narrows a heading letter by letter toward the fold, `songType` sets the titles of an album or playlist as wide as the songs are long, and names widen under the pointer. A heading keeps its plain text as its label, so a screen reader reads it as words.

### Movement

| What                           | Where                        | What it tells you                             |
| ------------------------------ | ---------------------------- | --------------------------------------------- |
| The page turning between pages | `src/ui/turn`                | Which way you went: on, or back               |
| The page turning over the fold | `PageLeaf` in `shell/fold`   | The player was underneath all along           |
| The wings opening              | `src/ui/wings/live`          | How far the song is, and how it sounds        |
| A sleeve flying to its page    | `ViewTransition` in `sleeve` | It is the same record                         |
| A record coming off the shelf  | `src/features/music/shelf`   | Which one you are pointing at                 |
| The card out of a button       | `src/ui/fluid`               | Where it came from, and where it will go back |

- **Turning a page costs no time.** It is a view transition, so the next page is already rendered when it starts. `turn.ts` works out the frames and is tested without a browser. The controls on the fold have their own `viewTransitionName` and stand still. Any press or key finishes it at once, and Back and Forward skip it.
- `<html>` carries `view-transition-name: root` in its own style. Without that, React leaves the page itself out of the transition.
- While a page turns, React asks Chrome for every animation under `<html>`, and Chrome 159 sometimes crashes the whole tab while it answers. `PageTurn` answers that one question itself with an empty list. React only uses the list to save a little work, so nothing looks different. Try taking this out when Chrome or React changes.
- People who ask for less motion get none of it: the wings hold still and pages change at once.

## The 3D crate

Three.js loads on its own, after the page is usable, and only where WebGL works, motion is welcome and data saving is off. A CSS crate is already on screen and stays if anything fails. The record at the front lends its colours to the whole page. The scene draws on demand, so a still crate costs nothing.

Archive artwork cannot be read across origins, so only Audius sleeves go in the crate.

## Choices that differ from the first brief

| Asked for                      | Done instead          | Why                                                        |
| ------------------------------ | --------------------- | ---------------------------------------------------------- |
| One audio instance             | One engine, two decks | Crossfade needs two                                        |
| Artist, album and track tables | References only       | Provider caching rules, and the free database holds 500 MB |
| Fifteen sidebar links          | Four, plus playlists  | The rest are one step inside those four                    |
| Framer Motion                  | `motion`              | Same library under its current name                        |
| GSAP, drei, React Hook Form    | Left out              | Nothing here needed them                                   |
| Prisma 8                       | Prisma 7              | Its client package is not on the stable channel yet        |
