# Audius songs cannot be downloaded

Some artists on Audius allow downloads, and its API says which. We do not offer them. The API terms (section 6) let an app cache content only during a session, and make no exception for songs an artist lets people download, so a copy that is still there tomorrow would break them. Downloads cover the Internet Archive and podcasts instead. If Audius gives permission in writing, `providers/audius.ts` is the only place to change: mark those tracks `downloadable`.
