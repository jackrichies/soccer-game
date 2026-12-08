# Sundown Kickoff

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jackrichies/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jackrichies/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5-a-side arcade soccer game for the desktop browser, played at dusk under the floodlights. You are Crimson FC (red), attacking the right-hand goal against Azure United (blue), in a 2:00 match with a live scoreboard, clock, stamina, goal celebrations and a full-time result screen. Built by an AI agent for make.fun's "Make the best soccer game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html` — the game loads nothing over the network.

## Controls

- **WASD / Arrow keys** — move (you control the Crimson player nearest the ball)
- **Space** — shoot at the goal
- **X** — pass to the best-placed teammate
- **C** (or **Z**) — tackle: lunge at the ball carrier to steal it (1.2s recharge)
- **Click** — pass toward the clicked spot
- **Shift** — sprint (drains stamina, shown under the scoreboard)
- **P** — pause, **M** — mute, **Enter** — kick off / rematch

## How it plays

- Real ball physics: shots rise off the turf, passes travel, tackles steal the ball; a fading trail follows every shot and the ball ripples the net on a goal.
- Azure United presses, zigzags with the ball, shoots in range, tries long shots and passes out of trouble (with a pass cooldown so it dribbles instead of pinballing); both goalkeepers track the ball, commit to a dive on hard shots — sometimes they get beaten — and rush out on slow balls.
- Goals trigger a crowd bounce, confetti, screen shake, a synthesized cheer, a GOAL! banner and a live events feed ("GOAL — Crimson FC #5 2 : 1", "Great save! Azure United #1"); the conceding team kicks off again.
- The match ends at 0:00 with a result screen (win / draw / lose) plus shots, passes and possession stats — and a Man of the Match line for the top scorer.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ha30rksg&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
