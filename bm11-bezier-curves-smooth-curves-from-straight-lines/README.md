# BM11 · Bézier Curves: Smooth Curves From Straight Lines

Episode 11 of **Beauty of Math** on the Just Known YouTube channel. A Bézier curve is drawn by one move, repeated: sliding a point along a straight line. The episode builds the cubic curve from four points, finds Pascal's triangle in its weights, and shows why the curve stays inside its cage, how it splits in half, why four of them can't quite make a circle, and how a letter is stored as points.

## What's here

| File | What it does |
|---|---|
| `bezier.ts` | Bézier curves by de Casteljau's construction: points, weights (Pascal's triangle), splitting, the cage, the four-cubic circle, CSS timing curves, a tilted Galton board, and the pieces of the g's outline |
| `glyph.ts` | the letter g from Noto Serif (85 points), as stored in the font |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: every straight line is plucked like a string, pitched by its length, then every piece of the g plays as it finishes drawing; writes `out/string-notes.wav` |
| `try-it.js` | the snippet from the video's description: draws a cubic Bézier curve through four points, by de Casteljau's construction, in your browser |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

To try `try-it.js`: open a blank browser tab (about:blank), open the developer console, paste the file and press Enter. (Chrome and Firefox ask you to type "allow pasting" the first time.)

## The maths

- Lerp (the slide): (1 − t)·A + t·B, with t from 0 (at A) to 1 (at B).
- De Casteljau's algorithm: slide along every leg with the same t, join the new points, and repeat until one point is left. That point is the curve at t.
- Three points: (1 − t)²·P0 + 2(1 − t)t·P1 + t²·P2, a piece of a parabola (string art).
- Four points (cubic): (1 − t)³·P0 + 3(1 − t)²t·P1 + 3(1 − t)t²·P2 + t³·P3.
- Weights: a row of Pascal's triangle (1 3 3 1), always summing to 1. They are the same chances as a Galton board tilted so balls go right with chance t.
- Ends: the curve leaves P0 heading at P1 (speed 3 × the handle) and arrives at P3 from P2's direction.
- Cage: the curve stays inside the convex hull of its points. Moving, turning or stretching the points moves the curve exactly.
- Split at t = ½: the construction's left edge and right edge are the two halves' control points. Each cut brings the cages about 4× closer.
- Circle: four cubics with handles 0.5523 × radius (4/3·(√2 − 1)) are off by at most 0.027%.
- Quadratic → cubic: put both handles two thirds of the way to the middle point.

Comments in the code name the video's scenes as S01–S15.

The letter g in `glyph.ts` is from Noto Serif, © 2022 The Noto Project Authors, under the SIL Open Font License 1.1 (see `OFL.txt`).
