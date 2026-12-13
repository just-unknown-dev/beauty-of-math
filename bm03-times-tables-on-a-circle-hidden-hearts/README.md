# BM03 · Times Tables on a Circle: Hidden Hearts

Episode 3 of **Beauty of Math** on the Just Known YouTube channel. Put 200 points around a circle and join each number to its double: the straight lines outline a heart, a cardioid. The episode shows why (each line swings about a pivot a third of the way along), and finds the same curves in rolling coins, light in a cup, musical notes and the Mandelbrot set.

## What's here

| File | What it does |
|---|---|
| `times-tables.ts` | numbered points on a circle, the line from n to m·n, the pivot where it touches its curve, the curve (envelope) and its cusps, the curve as two spinning circles, the rolling coin, light bouncing inside a ring, and the Mandelbrot set's main cardioid |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: the ×m curve traced 220 times a second, x in the left speaker and y in the right, so you hear 220 Hz plus m × 220 Hz (an octave for the heart, then the next harmonic for each table); writes `out/times-hearts.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- Times table on a circle: N points, join each n to m·n, counting round past N like a clock (modular arithmetic).
- ×2 makes a cardioid (1 cusp), ×3 a nephroid (2 cusps), and ×m makes m − 1 cusps.
- The ×2 line touches the heart a third of the way along, from its slow end: at (2P + Q)/3.
- A coin rolled round an equal coin traces the cardioid, and spins twice on the way.
- A light on the rim of a round mirror: the bounced rays are the ×2 lines. Parallel light: the ×3 lines.
- The ×m curve is two spinning circles, speeds 1 and m: traced 220 times a second, it sounds 220 Hz and m × 220 Hz.
- On 200 points, ×67 draws the same lines as ×3, because 3 × 67 = 201.
- The Mandelbrot set's main body is an exact cardioid: c = e^(it)/2 − e^(2it)/4.

Comments in the code name the video's scenes as S01–S15.
