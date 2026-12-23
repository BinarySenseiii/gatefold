# Architecture

Gatefold is a few deep modules with screens on top. Each hides a lot behind a small interface, and screens never reach past it. ESLint blocks the shortcuts. The words used here are defined in [CONTEXT.md](../CONTEXT.md), and decisions that would surprise a newcomer are in [adr](adr).

## Catalogue

`src/modules/catalog`

```ts
catalog.search(query, filters)   catalog.album(ref)    catalog.similar(ref)
catalog.category(category)       catalog.artist(ref)   catalog.summaries(refs)
catalog.front()                  catalog.tracks(refs)
```

**The seam:** `Provider` in `provider.ts`. Audius and the Internet Archive are its two adapters. A provider returns our types and only returns music it can stream.

To add a source, write one adapter in `providers/`, add its id to `PROVIDERS` in `types.ts` and to the `provider` enum in Prisma, describe it in `sources.ts`, then list it in `server.ts`. No screen changes: screens ask `sourceOf` what a source is called and good for.

**One provider failing never empties a page.** Answers carry `unavailable`, and screens say which source is missing.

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

**When a host blocks audio processing**, a deck falls back to a plain element. The music plays and the interface says the equalizer is off. Both current providers allow processing, checked in Chrome in December 2026.

The clock is a separate store from the rest of the state, so four updates a second redraw the progress bar and nothing else.

## Listening history

`src/modules/listening`

What counts as a play, what is kept about one, and the list everything else reads. A play carries its own id, so sending it twice counts once, and the artist's reference, because that cannot be looked up after a track is withdrawn. The browser and Postgres build the same list, and a test holds them together. The daily mix notices for itself when history is cleared.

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

**Two rooms.** Every colour is a token in `globals.css`, named for what it is in a record shop: `room`, `sleeve`, `ink`, `dust`, and `label` for the one accent, ivory at night and brass by day. The shadcn names (`background`, `primary` and so on) point at the same tokens. Anything printed over artwork uses `chalk` or `paper`, which do not change. The theme is kept in the browser by `next-themes` and set before the first paint. Dark is the default.

**The only other colour comes off a sleeve.** At night it lights the room. By day it tints the wall with `mix-blend-mode: color`, which keeps the wall's own lightness, so text stays readable whatever is playing.

### Movement

| What                          | Where                          | What it tells you                             |
| ----------------------------- | ------------------------------ | --------------------------------------------- |
| The curtain between pages     | `src/ui/curtain`               | Which way you went: along the menu, in or out |
| A sleeve flying to its page   | `ViewTransition` in `sleeve`   | It is the same record                         |
| The sleeve in the bar growing | `layoutId` in `dock`           | The full player is the bar, picked up         |
| The record on the seek bar    | `src/features/player/scrubber` | Where you will land                           |
| The card out of a button      | `src/ui/fluid`                 | Where it came from, and where it will go back |
| Marks that slide              | `Choices`, `Underline`, menu   | What was picked before, and what is now       |

- **The curtain costs no time.** It is a view transition, so the next page is already rendered when it starts. `shape.ts` works out the hems and is tested without a browser. Parts marked `data-frame` stand still. Any press or key finishes it at once, and Back and Forward skip it.
- `<html>` carries `view-transition-name: root` in its own style. Without that, React leaves the page itself out of the transition.
- People who ask for less motion get none of it.

The curtain, the seek bar and the card were inspired by Motion's Curtains and by Aceternity's Preview Slider and Fluid Notch. Those are paid components, so none of their code is here: these are our own.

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
