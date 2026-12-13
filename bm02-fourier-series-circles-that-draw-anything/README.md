# BM02 · Fourier Series: Circles That Draw Anything

Episode 2 of **Beauty of Math** on the Just Known YouTube channel. A spinning circle is two sine waves at once, and circles riding on circles can trace almost any closed drawing. The episode finds the circles for a drawing of π by averaging (a Fourier transform), shows the overshoot at a square wave's jumps, and why last episode's Lissajous curve needs exactly four circles.

## What's here

| File | What it does |
|---|---|
| `fourier.ts` | the discrete Fourier transform of a closed path (its circles, biggest first), the pen that adds them up, the π drawing as 1,024 points, and BM01's 3:2 curve as circles |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when), shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: the π drawing traced 220 times a second, x in the left speaker and y in the right, so each circle of speed k adds a harmonic at |k| × 220 Hz; writes `out/pi-circles.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- A circle at steady speed = a sine wave (its height) and a cosine (its sideways position), a quarter turn out of step.
- Square wave = (4/π)(sin t + sin 3t/3 + sin 5t/5 + …): odd harmonics only.
- At a jump, the sum overshoots by about 9% of the jump, however many terms you add (the Gibbs phenomenon).
- A closed drawing = a sum of spinning arrows, z(t) = Σ c_k e^(ikt), with speeds k = …, −2, −1, 0, 1, 2, …
- To find c_k, turn the drawing back k times per lap and average (a Fourier transform).
- x = sin 3t, y = sin 2t is exactly 4 circles, all of radius 0.5, at speeds ±2 and ±3.

Comments in the code name the video's scenes as S01–S15.
