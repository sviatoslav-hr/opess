# TODO

## Board

- [ ] Add clear button for openings selector _small_
- [ ] Board should rotate accordingly to the current color (but also respect the rotation button) _small_
- [ ] Improve colors for the board _medium_ **UI**
- [ ] Improve buttons layout on the board _medium_ **UI**
- [ ] Show taken pieces and score (piece difference) _medium_
- [ ] Add sounds for moves, captures, checks and checkmate _medium_
- [ ] Add arrow drawing for moves _medium_
- [ ] Add a way to upload PGN from a real game and app should evaluate did the player played the opening correctly _medium_
- [ ] Move game/trainer orchestration out of `src/routes/+page.svelte` into a dedicated controller/store. _medium_ **REFACTOR**
      The page currently owns board state, opening validation, auto-play sequencing, alerts, and layout, which will make future board changes harder than necessary.
- [ ] Add Grunfeld defense opening _large_
- [ ] When player tries to do an invalid move, highlight why is it invalid. (highlight some squares?) _large_ **NEEDS MORE DATA**

## Editor

- [ ] Put opening in both game and editor to the url query so it stays after reload (extract opening id from the name) _small_
- [ ] Allow to change the opening in the editor (disable is opening is being played) _small_
- [ ] Instead of straight lines between move nodes, have `E` shaped lines _small_
- [ ] Scaling _medium_
  - [ ] Add scale to the url query so it stays after reload _small_
  - [ ] On the scale slider 100% should be in the middle _small_
  - [ ] Scaling should scale to the center, not to the top left corner _small_
- [ ] Add depth limit to editor that would automagically collapse all nodes that exceed the limit _medium_
- [ ] Define Opening service layer in `$lib/chess` to manage openings. _medium_ **REFACTOR**
- [ ] Move graph logic into `$lib/chess` _medium_ **REFACTOR**
- [ ] Use chess board for manipulating the opening tree in the editor instead of custom node thing. _medium_
- [ ] Add export to PGN string from PGN nodes (large, not needed right now) _large_

## Engine

- [ ] Require a friendly rook on its home square when applying castling. _small_
      With `skipValidation`, the current code can move a friendly knight from that square as if it were the rook.
- [ ] Reject `O-O` and `O-O-O` in algebraic notation and PGN unless the matched move is actually castling. _small_
      Right now `O-O` can be read as an ordinary rook move.
- [ ] Add move-legality regression tests: _small_
  - [ ] Applying castling fails if the rook's home square is empty or holds the wrong piece, even with `skipValidation`. _small_
  - [ ] Queenside castling is blocked when `b1` or `b8` is the only occupied square between the king and rook. _small_
  - [ ] En passant is rejected if it exposes the moving side's king to check. _small_
  - [ ] Algebraic notation and PGN reject `O-O` and `O-O-O` when the matching move is an ordinary rook move. _small_
- [ ] FEN - implement features from `it.todo(...)` in tests (validation) _medium_
