# Roadmap

Phases 0 to 2 are built, along with private playlists and radio from phase 3.

| Phase | What                                                                                        | State |
| ----- | ------------------------------------------------------------------------------------------- | ----- |
| 0     | Audio proof with both providers                                                             | Done  |
| 1     | Design system, front page, accounts, layout, database                                       | Done  |
| 2     | Search, artists, albums, player, queue, saved session, library                              | Done  |
| 3     | Shared and collaborative playlists, smart playlists, recommendations from listening history | Next  |
| 4     | Podcasts, listening statistics, notifications, lyrics where a source has clear rights       |       |
| 5     | Profiles, activity, listening rooms, yearly recap, more visualizers                         |       |
| 6     | Installable offline shell, downloads where a licence allows, monitoring                     |       |

## Notes for later phases

- **Podcasts:** Podcast Index needs a free key and secret. Podcast hosts often redirect audio through trackers that block cross-origin reads, so expect the equalizer to be off there.
- **Downloads:** Audius wants cached content gone when the session ends, so downloads can only cover openly licensed Archive files and podcasts that allow it.
- **Lyrics:** no free source with clear rights to the text turned up. Build the adapter with an honest "not available" state first.
- **Jamendo:** a good third provider for a non-commercial project. It needs a free client ID.
- **Payments:** stay out while the project depends on non-commercial licences.
- **Light theme:** colours are already tokens in `globals.css`. The room light needs its own treatment on a pale ground.
