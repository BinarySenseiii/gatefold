# Roadmap

Phases 0 to 3 are built.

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
- **Smart playlists:** they see the last 500 different tracks someone heard. Statistics in phase 4 will need the full history, so compute them in Postgres rather than in the browser.
- **Podcasts:** Podcast Index needs a free key and secret. Podcast hosts often redirect audio through trackers that block cross-origin reads, so expect the equalizer to be off there.
- **Downloads:** Audius wants cached content gone when the session ends, so downloads can only cover openly licensed Archive files and podcasts that allow it.
- **Lyrics:** no free source with clear rights to the text turned up. Build the adapter with an honest "not available" state first.
- **Jamendo:** a good third provider for a non-commercial project. It needs a free client ID.
- **Payments:** stay out while the project depends on non-commercial licences.
- **Light theme:** colours are already tokens in `globals.css`. The room light needs its own treatment on a pale ground.
