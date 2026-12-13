# BM06 · The Lorenz Attractor: The Shape of Chaos

Episode 6 of **Beauty of Math** on the Just Known YouTube channel. It follows Edward Lorenz's three rules for a rolling fluid to the Lorenz attractor, a path that loops around two eyes and never repeats, and shows why two starts a millionth apart soon split. Then it finds a one-dimensional rule hiding inside: each peak of z decides the next.

## What's here

| File | What it does |
|---|---|
| `lorenz.ts` | the three rules: RK4 and Euler steps, paths, the eyes and their eigenvalues, the squeeze, the Lyapunov exponent, the peaks of z, seeded clouds of starts, and a simple 3D camera |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when): one point on the shape, then a second a millionth away, shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: every loop is a note, pitched by the height of z at its peak and panned to the wing it's on; the second point plays the same notes until the two split; writes `out/loop-notes.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- The rules: dx/dt = σ(y − x), dy/dt = x(ρ − z) − y, dz/dt = xy − βz, with σ = 10, ρ = 28, β = 8/3.
- x: how fast the fluid rolls (and which way). y: warm side minus cool side. z: how bent the temperature profile is.
- The eyes: x = y = ±√72 ≈ ±8.49, z = 27 (steady rolling); the origin: no rolling. All three are unstable at ρ = 28.
- Volumes shrink to about a millionth every unit of time (σ + 1 + β = 13.67). The shape's dimension is about 2.06.
- Two nearby paths split at about 0.91 per unit of time (the largest Lyapunov exponent): the gap roughly doubles every loop.
- ρ: below 1, rest; from 1 to about 24, steady rolling; chaos from about 24.06 (the eyes give way at 24.74); at 160 and 350, repeating loops.
- The peaks of z: each one against the next falls on a thin tent, steeper than 1 everywhere (Lorenz, 1963).

Comments in the code name the video's scenes as S01–S15.
