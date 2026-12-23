# Roadmap

Phases 0 to 3 are built, with light and dark themes and movement between pages added after them.

| Phase | What                                                                                        | State |
| ----- | ------------------------------------------------------------------------------------------- | ----- |
| 0     | Audio proof with both providers                                                             | Done  |
| 1     | Design system, front page, accounts, layout, database                                       | Done  |
| 2     | Search, artists, albums, player, queue, saved session, library                              | Done  |
| 3     | Shared and collaborative playlists, smart playlists, recommendations from listening history | Done  |
| 4     | Podcasts, listening statistics, notifications, lyrics where a source has clear rights       | Next  |
| 5     | Profiles, activity, listening rooms, yearly recap, more visualizers                         |       |
| 6     | Installable offline shell, downloads where a licence allows, monitoring                     |       |

## Notes for later phases

- **Shared playlists:** editors catch up by reading the playlist every six seconds while it is open. If listening rooms arrive in phase 5, move this to the same live channel.
- **Listening statistics:** compute them in Postgres from `plays`, inside `src/modules/listening`. Smart playlists and the daily mix only see the last 500 different tracks. Leave `carried` rows out of anything about time, and work out weeks in the listener's own time zone. Artists are recorded from migration `0003` on.
- **Podcasts:** Podcast Index needs a free key and secret. Podcast hosts often redirect audio through trackers that block cross-origin reads, so expect the equalizer to be off there.
- **Downloads:** Audius wants cached content gone when the session ends, so downloads can only cover openly licensed Archive files and podcasts that allow it.
- **Lyrics:** no free source with clear rights to the text turned up. Build the adapter with an honest "not available" state first.
- **Jamendo:** a good third provider for a non-commercial project. It needs a free client ID.
- **Payments:** stay out while the project depends on non-commercial licences.
