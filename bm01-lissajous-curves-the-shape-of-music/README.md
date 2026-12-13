# BM01 · Lissajous Curves: The Shape of Music

Episode 1 of **Beauty of Math** on the Just Known YouTube channel. Two notes drive one pen, one sideways and one up and down, and together they draw a Lissajous curve. The episode reads the ratio of the two notes off the picture, shows why the curve closes only for whole-number ratios, and why a piano's fifth never sits still.

## What's here

| File | What it does |
|---|---|
| `lissajous.ts` | the 3:2 curve x = sin(3t + δ), y = sin(2t), its two notes (450 Hz and 300 Hz), and the Short's timeline: the pen's speed and the detune that turns the shape; shared by the video and `sonify.mjs` |
| `numbers.ts` | prints the numbers the video shows; `output.txt` is its output |
| `sonify.mjs` | makes the Short's sound from the maths: the curve itself, x as a 450 Hz note in the left speaker and y as a 300 Hz note in the right, so an oscilloscope in XY mode draws the figure, plus a soft chime when it closes and when it is back in tune; writes `out/lissajous-3-2.wav` |

## Run it

Node 22.6 or newer, nothing to install:

```bash
node --experimental-strip-types --no-warnings numbers.ts
node --experimental-strip-types --no-warnings sonify.mjs
```

## The maths

- x = sin(a·t + δ), y = sin(b·t): a and b set the speeds, δ the timing (the phase difference).
- Same speed: δ = 0° gives a line, 90° a circle, anything in between an ellipse.
- Read the ratio: the touches on the top edge count b, the touches on a side edge count a.
- The curve closes only when a : b is a ratio of whole numbers (√2 : 1 never closes).
- Octave 2:1 · perfect fifth 3:2 · perfect fourth 4:3 · major third 5:4.
- 300 Hz + 450 Hz: the pattern repeats 150 times a second.
- The equal-tempered fifth is 2^(7/12) ≈ 1.4983, about 2 cents narrower than 3:2.
- A3 (220 Hz) + E4 (329.63 Hz) as pure tones: the same shape comes back about every 1.3 s.

Comments in the code name the video's scenes as S01–S14.
