# Tetris

TetrisJS is browser based implementation of famous tetris game.
It follows the regular tetris brick shapes and allows to speed up brick placement by using down arrow or space key.

Tetris is well known game and now it has well defined rules: <https://tetris.fandom.com/wiki/Tetris_Guideline> - follow the rules!

## Visuals

- Each shape has different color

## Controls 
Controls are:

- left/right - move to the sides
- up  / x - rotate clockwise
- z / left ctrl - rotate anti clockwise
- down - slower drop down
- space - drop to position
- c - hold piece
- r - restart after game over
- Enter - start, resume, or play again
- p / Escape - pause or resume

On small screens, use the on-screen controls. Leaving the tab or window
automatically pauses the game. The personal best is saved in local storage
when available; gameplay also works with storage disabled.

## Development

```sh
npm install     # installs TypeScript (dev-only, no runtime dependencies)
npm run build   # compiles src/ to dist/
npm start       # serves the game at http://localhost:8321
npm test        # builds and runs the headless logic smoke tests
```

Requires Node.js 20 or newer. `npm start` also builds automatically. Set
`PORT` to use a different local port, for example `PORT=8322 npm start`.
No runtime libraries, external fonts, or remote assets are required.

The game follows the Guideline: 7-bag randomizer, Super Rotation System
wall kicks, ghost piece, hold, next queue, lock delay, Guideline scoring
and gravity, and top-out on a blocked spawn.

### Rules and implementation

- 10 × 20 visible cells, plus 20 hidden spawn rows; standard piece colors.
- Five next pieces, a landing ghost, and hold available once per placement.
- 500 ms lock delay with up to 15 grounded movement/rotation resets.
- Soft drop at 20× gravity (1 point per cell); hard drop locks immediately
  (2 points per cell).
- Line clears, full/mini T-spins, combos, back-to-back difficult clears, and
  perfect clears score at the level before the clear.
- Every 10 lines increases the level. Play is endless; gravity follows the
  marathon curve and caps at its level-15 speed.
- A blocked spawn or a piece locking entirely above the visible field ends
  the game. Line clears can rescue a piece from the hidden rows.

Rule references: [Guideline](https://tetris.wiki/Tetris_Guideline),
[SRS](https://tetris.wiki/Super_Rotation_System), and
[scoring](https://tetris.wiki/Scoring).

### Project layout

- `src/game.ts` — browser-independent board, movement, timing, hold, and top-out.
- `src/pieces.ts` — tetromino geometry, SRS kick tables, and seven-bag randomizer.
- `src/scoring.ts` — scoring and gravity functions.
- `src/input.ts` — keyboard repeat, touch input, and automatic pause.
- `src/renderer.ts` — responsive, high-DPI canvas rendering.
- `src/main.ts` — interface, game loop, and personal-best persistence.
- `index.html`, `styles.css` — game screen and instructions.
- `server.mjs` — local static server using Node's standard library.
- `tests/` — deterministic game scenarios and HTTP smoke tests using `node:test`.

## Technologies

- Game should be implemented in browser, with TypeScript
- Make a dependency-free, well structured and performant code
- Keep the code simple and readable
