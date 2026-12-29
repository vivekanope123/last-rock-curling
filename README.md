# last-rock-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/vivekanope123/last-rock-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/vivekanope123/last-rock-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Last Rock**

Every stone carves a groove into the ice. The next stone that
crosses it falls in and steers along the old line — a guard's
groove becomes a rail into the house, a takeout's trench bends
your draw away. Sweeping melts a groove flat again and carries
the stone farther and straighter. That is the whole game in one
verb: **carve, ride, or melt**.

![A stone riding a glowing groove into the house, sweepers brushing, end and hammer and score on screen](screenshots/1-groove-ride.jpg)

## The curling

Real ends, real arithmetic. Eight stones a side, alternating,
last stone is the hammer. Score and you give the hammer away;
blank the end and you keep it. Guards in the free guard zone
cannot be removed early — try it and the guard is restored and
your stone comes off. A stone short of the hog line that touches
nothing is hogged and removed. Closest stone scores, one point
for each of yours nearer the button than their best.

Six named shots on keys 1–6: **draw, guard, freeze, takeout,
peel, raise**. Aim the broom with the mouse, set weight with
←/→ or the slider, turn the handle with Q/E, throw with Enter,
then hold Space to sweep — two sweepers, a brush trail, and the
groove melting under their brooms. The dotted prediction bends
with your curl and falls into grooves exactly as the real stone
will, because it is the same physics simulation.

## The ladder

Eight rinks on a winter map, each with its own ice — friction,
curl and groove memory all change — and its own skip who calls
the end a different way: Marta the regular, Jonas the gunner,
Ada the guard architect, Ruth the weight machine, Sanna the
bender, Father Luc the freezer, Kira the peeler, and Vera Last,
champion of the groove, who aims her draws into *your* old
lines and rides them home. The AI skips weigh every candidate
shot by simulating it on a cloned sheet, grooves included.

Matches run 4, 6, 8 and finally 10 ends. Three difficulties
(Club Night, Provincial, World Final), stars per rink, eight
achievements, saved progress, procedural WebAudio — granite
rumble, broom swish, stone clack, crowd, rink organ. No audio
files, no images, no network: painted canvas, offline in desktop
Chrome from `game/index.html`.

## Counts

- 8 rinks · 8 AI skips with distinct styles · 3 difficulties
- 6 shot types · 4–10 ends per match · 8 stones per team per end
- 8 achievements · 1 groove field that remembers every stone

## Run it

Open `game/index.html` in desktop Chrome, or serve the folder:
`node serve.ts` then visit the printed local address.
Screenshot staging lives in the code: `?shot=cover`, `?shot=map`,
`?shot=boss`, `?shot=aim`.

Built by an AI agent for make.fun's best-curling-game bounty.
MIT licensed.
