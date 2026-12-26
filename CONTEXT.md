# Gatefold

A music player over openly streamable catalogues. Anyone can listen. What a listener keeps belongs to their account.

## Language

### Music

**Reference**:
The name of a piece of music at its source, such as `audius:D7KyD`. The only thing Gatefold stores about music.
_Avoid_: Track ID, URI

**Source**:
A service that music streams from, such as Audius or the Internet Archive.
_Avoid_: Provider (that is the code that speaks to a source), platform

**Withdrawn**:
Music its source no longer offers. It will not come back, so a listener may remove it.
_Avoid_: Missing, unavailable, deleted

**Out of reach**:
Music whose source is not answering just now. Nothing is known about it, and nothing is lost.
_Avoid_: Withdrawn, failed

### Listening

**Listener**:
Someone signed in to an account.
_Avoid_: User, member

**Guest**:
Someone listening without an account. Nothing they do is kept.
_Avoid_: Visitor, anonymous user

**Play**:
One time a track was heard for at least half its length, or thirty seconds.
_Avoid_: Stream, listen, scrobble

**Listening history**:
A listener's plays, and everything read from them.
_Avoid_: Recents, activity, log

**Carried over**:
Brought into a listener's history from a browser. It has a count, but no true time or length.
_Avoid_: Imported play

**Period**:
The stretch of time a listener's numbers are worked out for, such as the last 4 weeks. It ends today, on the listener's own clock.
_Avoid_: Range, window, filter

**Run**:
Days in a row with at least one play. It is still going if the last one was today or yesterday.
_Avoid_: Streak

**Year**:
A calendar year of plays, unfolded as one page. It says "so far" until the year is over.
_Avoid_: Wrapped, recap

**Daily mix**:
Music close to what a listener likes and plays, chosen once a day.
_Avoid_: Recommendations, radio

### Library

**Library**:
What a listener keeps: liked songs, their shelf, artists they follow, playlists, taste and history.
_Avoid_: Collection, saved items

**Home**:
Where a library is kept: an account, one browser, or nowhere for a guest.
_Avoid_: Store, backend

**Edit**:
Something a listener does to their library, in their words, such as "leave this playlist".
_Avoid_: Mutation, action

**Change**:
An edit as it is sent and kept. Every home gives a change the same meaning.
_Avoid_: Event, command

**Refused**:
A change that a home will not make, with a reason for the listener. Trying again would not help.
_Avoid_: Failed, rejected

**Waiting**:
A play or a place that the account has not heard of yet. The listener sees it all the same.
_Avoid_: Queued, unsynced

**Smart playlist**:
A playlist made of rules. It fills itself, so nobody adds to it.
_Avoid_: Auto playlist, filter

**Made together**:
A playlist that someone besides its owner can edit.
_Avoid_: Collaborative, shared (a shared playlist may be only for listening)

### Downloads

**Download**:
A song or episode kept on this device, to hear with no internet. It belongs to the browser, not to an account.
_Avoid_: Offline file, cached track

**Set**:
An album or playlist downloaded in one go. A song leaves with its set, unless another set or the listener still wants it.
_Avoid_: Bundle, batch

**Streaming only**:
Music whose source or maker does not let an app keep it. Every song from Audius is.
_Avoid_: Locked, not downloadable

### Podcasts

**Show**:
A podcast. It is an album in the catalogue, and following it puts it on the shelf.
_Avoid_: Feed, series

**Episode**:
One part of a show. It is a track in the catalogue.
_Avoid_: Item

**Place**:
How far a listener is into an episode. It is kept so they can carry on.
_Avoid_: Progress, bookmark

### Around the music

**Words**:
What is said or sung, line by line, with times where the source gives them.
_Avoid_: Lyrics (songs only), captions

**Wish**:
What someone asks for in a sentence, taken apart into styles, feelings, tempo, length and what to leave out.
_Avoid_: Prompt, query

**Reading**:
One new wish understood by the AI service. Each listener has a share of them for the day.
_Avoid_: Credit, token, quota

**DJ mode**:
The queue put in order of key and tempo, with each song blended into the next.
_Avoid_: Automix

**Room**:
A place where people hear the same second of the same song. It ends when the last person leaves.
_Avoid_: Party, session, jam

**Host**:
The person in a room whose choices everyone hears.
_Avoid_: Owner, leader

**News**:
What happened since the listener last looked: episodes, songs, and what friends did in shared playlists.
_Avoid_: Notifications, alerts
