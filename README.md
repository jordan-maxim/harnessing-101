# Bot Arena

A real-time 3D (Three.js) tank game with synthesized sound effects and music on a 30×30 grid with walls. You drive one tank against 3 bots that try to destroy you. Tanks move, turn and shoot; each hit costs 1 HP (tanks start with 3). **The last tank standing wins**, with no time limit. Every ~5.5 s a magenta shield power-up appears; the tank that picks it up survives one hit.

## Install

Requires Node 20+.

```sh
npm install
```

## Play

```sh
npm run dev
```

Open the URL Vite prints. The camera follows your tank from behind. Controls: ↑/W move (hold to keep moving), ←/→ or A/D turn, Space fire (hold to keep firing, one shot in flight at a time), R restart, M mute.

Options go in the URL, e.g. `/?bots=hunter,wanderer,hunter&you=1&seed=7&map=arena-20`.

## Tests and checks

```sh
scripts/check      # typecheck, lint and tests: the definition of done
scripts/simulate   # 100 headless matches with power-ups on
git config core.hooksPath .githooks   # once: pre-commit runs scripts/check
```
