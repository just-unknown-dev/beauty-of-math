# BM09 · Euler's Formula: Why e^(iπ) = −1

Episode 9 of **Beauty of Math** on the Just Known YouTube channel. Multiplying by i is a quarter turn, and e is growth whose speed equals its size; push that growth sideways with i and it goes round a circle, so after a time π it is halfway round, at −1. The episode gets there three ways: the sideways push, many small steps (1 + iπ/n)^n, and the power series.

## What's here

| File | What it does |
|---|---|
| `euler.ts` | complex numbers as points on a plane, e^(iθ) on the unit circle, and the three roads to e^(iπ) = −1: the sideways push, the n-step product (1 + iθ/n)^n and the power series |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: a note every 30° of the turn, pitched by the point's height (you hear the sine), then a note per step of (1 + iπ/n)^n, pitched by the point's angle; writes `out/euler-notes.wav` |
| `try-it.js` | the snippet from the video's description: draws 100 small steps from 1, each × (1 + iπ/100), as dots that curl round half the unit circle to just outside −1, in your browser |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

To try `try-it.js`: open a blank browser tab (about:blank), open the developer console, paste the file and press Enter. (Chrome and Firefox ask you to type "allow pasting" the first time.)

## The maths

- Euler's formula: e^(iθ) = cos θ + i sin θ, the point at angle θ (in radians) on the unit circle.
- Euler's identity: e^(iπ) = −1, or e^(iπ) + 1 = 0; a full turn: e^(2πi) = 1.
- Multiplying complex numbers: lengths multiply, angles add (1 + i has length √2 at 45°; (1 + i)² = 2i).
- e = 2.71828…: a dollar at 100% a year, paid n times, gives (1 + 1/n)^n: 2, 2.25, 2.61 monthly, 2.71 daily, never past e.
- e^x is the limit of (1 + x/n)^n, also for x = iπ: 100 steps land 0.051 from −1, 1,000 steps 0.0049.
- e^x = 1 + x + x²/2 + x³/6 + …: with x = iπ the terms turn a quarter turn each and spiral in to −1.
- i^i = e^(−π/2) ≈ 0.2079, a real number (other values: e^(−π/2 − 2πk)).
- z⁵ = 1 has five answers 72° apart, the corners of a regular pentagon.

Comments in the code name the video's scenes as S01–S15.
