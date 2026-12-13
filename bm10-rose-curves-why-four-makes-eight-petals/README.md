# BM10 · Rose Curves: Why Four Makes Eight Petals

Episode 10 of **Beauty of Math** on the Just Known YouTube channel. The rule r = cos(kθ) draws a flower: k = 3 gives three petals, but k = 4 gives eight. The episode shows why, then what fractions and √2 do, the two circles inside every rose, and why every petal fills exactly half its slice of the circle.

## What's here

| File | What it does |
|---|---|
| `rose.ts` | the rose r = cos(kθ): its points, petal counts and the fraction rule, petal areas, the two arrows, the wheel in a ring and Maurer roses |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: every petal tip is a note, pitched by the direction it points; writes `out/rose-notes.wav` |
| `try-it.js` | the snippet from the video's description: draws the eight-petal rose (k = 4) in your browser |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

To try `try-it.js`: open a blank browser tab (about:blank), open the developer console, paste the file and press Enter. (Chrome and Firefox ask you to type "allow pasting" the first time.)

## The maths

- Rose curve: r = cos(kθ), a distance that rises and falls as the angle θ turns. A negative r means walk backwards, to the opposite side of the centre.
- Whole k: odd k → k petals (the curve closes after half a turn); even k → 2k petals (after a full turn). k = 1, 2, 3, 4, 5, 6 → 1, 4, 3, 8, 5, 12.
- Why: walking backwards is the same as jumping half a turn. For odd k that lands on a forward petal, for even k in a gap.
- Each petal is 180°/k wide.
- Fractions k = p/q in lowest terms: both odd → p petals, closes after q half turns; otherwise 2p petals, after q full turns (3/2 → 6, 5/3 → 5, 7/4 → 14).
- Irrational k (like √2): the curve never closes, and its line comes as close as you like to every point of the disk.
- Two circles: cos(kθ)·e^(iθ) = ½e^(i(k+1)θ) + ½e^(−i(k−1)θ).
- Area: every petal fills exactly half its slice of the circle, so even roses cover half the circle and odd roses a quarter.
- Maurer rose: points on r = sin(nθ) at 0°, d°, 2d°, … joined by straight lines (n = 6, d = 71).

Comments in the code name the video's scenes as S01–S15.
