# Architecture

Gatefold is three deep modules, and a small one that joins two of them, with screens on top. Each hides a lot behind a small interface, and screens never reach past it. ESLint blocks the shortcuts.

## Catalogue

`src/modules/catalog`

```ts
catalog.search(query, filters)   catalog.album(ref)    catalog.similar(ref)
catalog.category(category)       catalog.artist(ref)   catalog.summaries(refs)
catalog.front()                  catalog.tracks(refs)
```

**The seam:** `Provider` in `provider.ts`. Audius and the Internet Archive are its two adapters. A provider returns our types and only returns music it can stream.

To add a source, write one adapter in `providers/`, add its id to `PROVIDERS` in `types.ts` and to the `provider` enum in Prisma, then list it in `server.ts`.

**One provider failing never empties a page.** Answers carry `unavailable`, and screens say which source is missing.

**A track is a reference**, such as `audius:D7KyD`. That is all the app stores. Titles and artwork are read from the provider when shown, because Audius limits caching to the session. The server shares a response for two minutes (fifteen for the Archive) to avoid asking the same thing twice.

## Playback

`src/modules/playback`

One engine is created per page load and lives outside React. The player sits in the root layout, so changing pages never touches it.

- `queue.ts` is pure functions over the play order.
- `engine.ts` decides what plays next, when to preload, and when to give up on a dead stream.
- `rack.ts` is the only file that knows about audio elements. It holds **two decks** feeding one chain: equalizer, bass, leveller, volume. A crossfade needs two tracks sounding at once, which one audio element cannot do.

**When a host blocks audio processing**, a deck falls back to a plain element. The music plays and the interface says the equalizer is off. Both current providers allow processing, checked in Chrome in December 2026.

The clock is a separate store from the rest of the state, so four updates a second redraw the progress bar and nothing else.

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

1. `useLibraryActions` is the only way for a screen to change a library. For a guest it opens sign-in instead, over the page they are on, and finishes what they started once they are in.
2. `guestHome` refuses every change, so a screen that forgot would still save nothing.
3. `/api/library` answers 401 without a valid session before it reads the request, and every write names the owner.

- Prisma connects as the table owner, which bypasses row-level security. Every write in `library/server.ts` therefore names the owner, and tests check that a stranger's id matches nothing.
- Row-level security is on for every table with no policies, so Supabase's public API returns no rows even with the publishable key. The Supabase advisor notes this as information. It is deliberate.
- Sign-in state is checked against the token's signature on the server. The return path after sign-in only accepts addresses on this site.

## The 3D crate

Three.js loads on its own, after the page is usable, and only where WebGL works, motion is welcome and data saving is off. A CSS crate is already on screen and stays if anything fails. The scene draws on demand, so a still crate costs nothing.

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
