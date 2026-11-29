# Clash Arena — Two-Player Fighting Game

![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Dimasapn-ai/clash-arena-fighting-game/rank.svg)
![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Dimasapn-ai/clash-arena-fighting-game/reward.svg)

An original two-player fighting game for one keyboard, built for the
[make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).

**Kobalt** (red, Player 1) faces **Zara** (blue, Player 2) on a sunset rooftop.
DOM health and meter bars, a 60-second round timer, best-of-3 rounds: a round
ends in a K.O. or on time, and the first fighter to win two rounds takes the
match.

## Moves

| Move | Reach | Damage | Recovery | Notes |
| --- | --- | --- | --- | --- |
| Punch | 58 px | 6 | fast | builds 8 meter |
| Kick | 82 px | 9 | slower | builds 10 meter |
| Special — Sunburst Surge | 108 px | 16 | slowest | costs 50 meter |

Blocking (holding the block/crouch key on the ground) halves damage and
prevents the flinch. Landing a hit freezes the action for a few frames
(hitstop) and throws hit sparks, so connections land hard.

## Controls

- **Player 1 — Kobalt:** A/D move, W jump, S block/crouch, F punch, G kick, H special
- **Player 2 — Zara:** Arrow keys move/jump/block, K punch, L kick, ; special
- **Enter** (or clicking the arena) starts and restarts a match.

## Play locally

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open `index.html`.
The game is plain static files: no build step, no network requests.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The screenshots in `screenshots/` are real headless-browser renders of this
game's own code, staged with the `?shot=start|play|end` scenes in
`game/src/shots.js`.

## License

MIT — see `LICENSE`.
