# BM05 · The Logistic Map: How Order Turns to Chaos

Episode 5 of **Beauty of Math** on the Just Known YouTube channel. It turns the one knob r of the logistic map x → r·x·(1 − x) from a steady population through two, four and eight values into chaos, and measures Feigenbaum's number 4.669 on the way. Then it finds the whole picture along the spine of the Mandelbrot set.

## What's here

| File | What it does |
|---|---|
| `logistic.ts` | the rule x → r·x·(1 − x): orbits, cycles and their periods, where the period doubles, Feigenbaum's numbers, the bifurcation diagram, and the link c = r/2 − r²/4 |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when): the knob's holds and glides, shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: every year of the rule is one note, eight a second, pitched by the population x, so period two is a trill and chaos a tune that never repeats; writes `out/knob-notes.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- The rule: next year = r · x · (1 − x), with x between 0 and 1.
- r below 1: the population dies out. Between 1 and 3: it settles at 1 − 1/r (the slope there is 2 − r).
- Period doubling: 2 values at r = 3, 4 at 1 + √6 ≈ 3.449, 8 at 3.544, …, chaos from 3.5699.
- Feigenbaum: the gaps between doublings shrink by δ = 4.6692… (and the forks' heights by α = 2.5029…), for any hump rounded like a parabola at the top.
- r = 4: x = sin²θ, and each year doubles θ (one binary digit shifts away).
- The window of three opens at 1 + √8 ≈ 3.828. Period three implies every period (Li and Yorke, 1975; Sharkovsky, 1964).
- The Mandelbrot set: c = r/2 − r²/4 puts the diagram along the set's spine (r = 3 ↔ c = −3/4, r = 4 ↔ c = −2).

Comments in the code name the video's scenes as S01–S15.
