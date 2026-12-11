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

## Development

```sh
npm install     # installs TypeScript (dev-only, no runtime dependencies)
npm run build   # compiles src/ to dist/
npm start       # serves the game at http://localhost:8321
npm test        # builds and runs the headless logic smoke tests
```

The game follows the Guideline: 7-bag randomizer, Super Rotation System
wall kicks, ghost piece, hold, next queue, lock delay, Guideline scoring
and gravity, and top-out on a blocked spawn.

## Technologies

- Game should be implemented in browser, with TypeScript
- Make a dependency-free, well structured and performant code
- Keep the code simple and readable

## Playing Starfall

The browser game in this workspace is **Starfall**, an original falling-block
puzzle. Run `npm install` and `npm start`, then open <http://localhost:8321>.
The first move starts the clock. The outlined piece shows where a hard drop
will land. You can hold or swap once per placement.

The 10 × 18 board starts with three stars buried in colored blocks. Clear
their rows to collect them. The third star awards 1,000 points times your
current level and pushes a new wave up from below. Keep room for the incoming
rows. The game ends if blocks spill over the top or a new piece cannot enter.

Use the keys above or the on-screen controls. Press **P** or **Escape** to
pause, **M** to toggle sound, and **?** for help. The browser saves your best
score and sound preference locally when storage is available.
