# BM08 · The Galton Board: Where the Bell Curve Comes From

Episode 8 of **Beauty of Math** on the Just Known YouTube channel. Balls fall through 12 rows of pins, each pin a coin flip, and pile up into a bell. The episode shows why the middle always wins (Pascal's triangle counts the paths), how the heap turns into the bell curve, why the same bell shows up in nature, and where it breaks.

## What's here

| File | What it does |
|---|---|
| `galton.ts` | the board's maths: Pascal's triangle and each slot's chance, the bell (normal) curve, seeded simulated balls, how far a heap is from the prediction, and sums of dice |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: every ball that lands is a note, its slot on a pentatonic scale, so the middle slots ring most often; writes `out/ball-notes.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- Row 12 of Pascal's triangle: 1 12 66 220 495 792 924 792 495 220 66 12 1, 4,096 paths in all.
- Chances on a 12-row board: the middle slot 924/4,096 = 22.6%, each edge 1 in 4,096 (0.024%).
- n rows: the heap's middle is n/2 and its spread √n/2 slots (12 rows: 1.73; 200 rows: 7.07). Four times the rows, twice as wide.
- The bell (normal) curve is shaped like e^(−x²/2) (de Moivre, 1733): 68% lands within one spread of the middle, 95% within two.
- A tilted board, right with chance p: the middle moves to n·p (p = 0.6, 12 rows: 7.2).
- The central limit theorem (Laplace, 1810): add up enough independent pieces of almost any shape, and the total follows the bell.
- Galton's two-stage board: 6 rows, then 6 more, gives exactly the 12-row heap, wider than the one halfway down (1.22 → 1.73 slots).
- When the pieces multiply instead of adding, the heap gets a long right tail (incomes, city sizes).

Comments in the code name the video's scenes as S01–S15.
