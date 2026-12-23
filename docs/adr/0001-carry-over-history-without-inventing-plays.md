# Carry over history without inventing plays

A browser's history knows how often a track was heard, but not when or for how long each time. Bringing one into an account used to write up to fifty made-up plays per track, all at the same moment and thirty seconds long, which would have ruined any statistics built on them. Now each track becomes one row marked `carried`, with its count and no listening time.

## Consequences

- Anything that adds up listening time or compares weeks must leave `carried` rows out. Play counts may include them.
- A track that already has a history in the account keeps it, and the browser's count is dropped. Adding the two together could not be told apart from bringing the same history in twice.
- Plays recorded before migration `0003` have no artist and may include made-up ones. They were left as they are, because a real play and an invented one look the same.
