# Roadmap

Phases 0 to 4 are built, and most of phases 5 and 6.

| Phase | What                                                                                        | State |
| ----- | ------------------------------------------------------------------------------------------- | ----- |
| 0     | Audio proof with both providers                                                             | Done  |
| 1     | Design system, front page, accounts, layout, database                                       | Done  |
| 2     | Search, artists, albums, player, queue, saved session, library                              | Done  |
| 3     | Shared and collaborative playlists, smart playlists, recommendations from listening history | Done  |
| 4     | Listening statistics, podcasts, news, words where a source has clear rights                 | Done  |
| 5     | Rooms, a year to unfold, DJ mode, describe it, players on other websites                    | Done  |
|       | Profiles, activity, more visualizers                                                        |       |
| 6     | Installable app that opens offline, downloads where the maker allows them                   | Done  |
|       | Monitoring                                                                                  |       |

## Notes for later phases

- **Shared playlists:** editors catch up by reading the playlist every six seconds while it is open. Rooms now have a live channel, so this could move to one like it.
- **Rooms:** the browsers in a room enforce that only the host steers, and the address is the key. If rooms ever become public, move that rule to a server and turn on Realtime authorization in Supabase.
- **DJ mode:** it matches key and tempo, and does not line up single beats. That needs the first beat of each song, which means analysing the audio.
- **News:** it shows inside the app. Push messages would need a scheduler, a key pair and a table of subscriptions.
- **Podcasts:** hosts often redirect audio through trackers that block cross-origin reads, so expect the equalizer to be off there.
- **Downloads:** Audius songs are streaming only, see [the decision](adr/0003-audius-songs-cannot-be-downloaded.md). A playlist keeps the songs it had when it was downloaded, and does not follow later changes. Episodes whose host blocks cross-origin reads cannot be kept, which is about half of them. Fetching those would need a server in between, and would cost bandwidth.
- **Lyrics:** no free source with clear rights to the text of songs turned up. Audius has no lyrics field, and the open lyrics databases are filled by volunteers with no licence for the words. A paid licence such as Musixmatch is the honest way to get them, and would be one more source in `words`.
- **Jamendo:** a good third provider for a non-commercial project. It needs a free client ID.
- **Payments:** stay out while the project depends on non-commercial licences.
