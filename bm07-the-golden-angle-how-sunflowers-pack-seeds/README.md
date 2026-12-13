# BM07 · The Golden Angle: How Sunflowers Pack Seeds

Episode 7 of **Beauty of Math** on the Just Known YouTube channel. Place each seed the same angle further round than the last and push it out by the square root of its number: at 137.5°, the golden angle, you get a sunflower. The episode shows why that one angle packs the seeds so evenly, why the spirals come in Fibonacci numbers, and how a plant finds the angle without measuring anything.

## What's here

| File | What it does |
|---|---|
| `golden-angle.ts` | Vogel's sunflower model, the golden angle and its fractions of a turn, continued fractions, nearest-neighbour spacing and spiral families, and the bud simulation (buds on a ring that push each other apart) |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: every seed is a note, pitched and panned by the direction it points, so a fraction of a turn loops a few notes and the golden angle never repeats; writes `out/seed-notes.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- Vogel's model (1979): seed n sits at angle n × α and distance c × √n from the center; √n gives every seed the same area.
- The golden ratio φ = (1 + √5)/2 = 1.6180340; the golden angle = 360°/φ² = 137.50776° = 137° 30′ 28″. It splits the turn in the golden ratio: 222.49° ÷ 137.51° = φ.
- A fraction p/q of a turn makes q straight spokes; 137.0° makes 21 bent spokes, 138.2° makes 13 arms.
- The golden angle's best fractions of a turn are 1/2, 1/3, 2/5, 3/8, 5/13, 8/21, 13/34, 21/55 … (ratios of Fibonacci numbers).
- Continued fractions: π = [3; 7, 15, 1, 292, …], so 22/7 and 355/113 come close; φ = [1; 1, 1, 1, …], the hardest number to match with fractions.
- Spirals in a 1,000-seed head: 8 and 13 near the center, then 13 and 21, 21 and 34, 34 and 55, and 55 and 89 at the rim.
- The closest pair of seeds at the golden angle is 0.84 of the honeycomb spacing; at 137.3° or 137.7°, below 0.6.

Comments in the code name the video's scenes as S01–S15.
