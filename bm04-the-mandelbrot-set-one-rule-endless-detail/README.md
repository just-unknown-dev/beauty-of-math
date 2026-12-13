# BM04 · The Mandelbrot Set: One Rule, Endless Detail

Episode 4 of **Beauty of Math** on the Just Known YouTube channel. It shows how one rule, z → z² + c repeated from zero, draws the Mandelbrot set, and zooms about 484 million times into seahorse valley to a small copy of the whole set. On the way it finds last episode's heart in the set, and π.

## What's here

| File | What it does |
|---|---|
| `mandelbrot.ts` | the rule z → z² + c: orbits, escape times, Julia sets, bulb and copy centres (Newton's method), a copy's size and turn, and the zoom between two views |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `short-timeline.ts` | the Short's timeline (what appears when) and its zoom onto the period-156 copy, shared by the video and `sonify.mjs` |
| `sonify.mjs` | makes the Short's sound from the maths: a ring around the zoom's centre, pushed outwards where points escape slowly, traced 220 times a second (left = x, right = y); writes `out/zoom-ring.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- The rule: z₀ = 0, then z → z² + c, over and over (the orbit of c).
- The Mandelbrot set: every c whose orbit never runs off to infinity.
- Once |z| is more than 2, the orbit always escapes, so the set fits inside the circle of radius 2.
- The main body: c = e^(it)/2 − e^(2it)/4, the cardioid. Inside it, orbits home in on one point.
- Bulbs on the heart: period q, and q spokes where the antenna branches (counting the stem). Between the bulbs of period 2 and 3 sits one of period 5.
- Copies of the whole set are dense along the edge (McMullen), and the set is connected (Douady and Hubbard, 1982).
- π: c = −3/4 + εi escapes after about π/ε steps (3,141,593 for ε = 0.000001).

Comments in the code name the video's scenes as S01–S15.
