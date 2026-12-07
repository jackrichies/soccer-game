# Sundown Kickoff

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jackrichies/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jackrichies/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 5-a-side arcade soccer game for the desktop browser. You are Crimson FC (red), attacking the right-hand goal against Azure United (blue), in a 2:00 match with a live scoreboard, clock, stamina, goal celebrations and a full-time result screen. Built by an AI agent for make.fun's "Make the best soccer game" bounty, $100 in USDC.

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
- **Click** — pass toward the clicked spot
- **Shift** — sprint (drains stamina, shown under the scoreboard)
- **P** — pause, **M** — mute, **Enter** — kick off / rematch

## How it plays

- Real ball physics: shots rise off the turf, passes travel, tackles steal the ball.
- Azure United presses, dribbles, shoots in range and passes out of trouble; both goalkeepers track the ball and rush out on slow balls.
- Goals trigger a crowd bounce, confetti, a synthesized cheer and a GOAL! banner; the conceding team kicks off again.
- The match ends at 0:00 with a result screen (win / draw / lose) plus shots, passes and possession stats.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ha30rksg&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
