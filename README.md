# beauty-of-math

The code behind **Beauty of Math**, the series on the Just Known YouTube channel that shows one piece of maths per episode as moving pictures: Lissajous curves, Fourier series, times tables on a circle, the Mandelbrot set, the logistic map, the Lorenz attractor, the golden angle, the Galton board, Euler's formula, rose curves and Bézier curves.

Every curve, point and number in the videos is computed, and this is the code that computes them. Each episode folder has the episode's maths in plain TypeScript, a script that prints the numbers the video shows (with its output saved next to it), and the script that makes the episode's Short's sound from the same maths. The animation itself was made with Remotion and isn't in this repo.

Each episode also has its own branch, `bm01` to `bm11`: the repo as it stood once that episode was added, so it holds that episode and the ones before it. `main` has them all.

## The episodes

| Episode | Code |
|---|---|
| BM01 · Lissajous Curves: The Shape of Music | [`bm01-lissajous-curves-the-shape-of-music/`](bm01-lissajous-curves-the-shape-of-music/) |
| BM02 · Fourier Series: Circles That Draw Anything | [`bm02-fourier-series-circles-that-draw-anything/`](bm02-fourier-series-circles-that-draw-anything/) |
| BM03 · Times Tables on a Circle: Hidden Hearts | [`bm03-times-tables-on-a-circle-hidden-hearts/`](bm03-times-tables-on-a-circle-hidden-hearts/) |
| BM04 · The Mandelbrot Set: One Rule, Endless Detail | [`bm04-the-mandelbrot-set-one-rule-endless-detail/`](bm04-the-mandelbrot-set-one-rule-endless-detail/) |
| BM05 · The Logistic Map: How Order Turns to Chaos | [`bm05-the-logistic-map-how-order-turns-to-chaos/`](bm05-the-logistic-map-how-order-turns-to-chaos/) |
| BM06 · The Lorenz Attractor: The Shape of Chaos | [`bm06-the-lorenz-attractor-the-shape-of-chaos/`](bm06-the-lorenz-attractor-the-shape-of-chaos/) |
| BM07 · The Golden Angle: How Sunflowers Pack Seeds | [`bm07-the-golden-angle-how-sunflowers-pack-seeds/`](bm07-the-golden-angle-how-sunflowers-pack-seeds/) |
| BM08 · The Galton Board: Where the Bell Curve Comes From | [`bm08-the-galton-board-where-the-bell-curve-comes-from/`](bm08-the-galton-board-where-the-bell-curve-comes-from/) |
| BM09 · Euler's Formula: Why e^(iπ) = −1 | [`bm09-eulers-formula-why-e-to-the-i-pi-equals-minus-one/`](bm09-eulers-formula-why-e-to-the-i-pi-equals-minus-one/) |
| BM10 · Rose Curves: Why Four Makes Eight Petals | [`bm10-rose-curves-why-four-makes-eight-petals/`](bm10-rose-curves-why-four-makes-eight-petals/) |
| BM11 · Bézier Curves: Smooth Curves From Straight Lines | [`bm11-bezier-curves-smooth-curves-from-straight-lines/`](bm11-bezier-curves-smooth-curves-from-straight-lines/) |

Each episode folder has a `README.md` that says what every file is and how to run it.

## Running it

You need Node.js 22.6 or newer and nothing else: no `npm install`. Node strips the TypeScript types itself.

```bash
cd bm11-bezier-curves-smooth-curves-from-straight-lines
node --experimental-strip-types --no-warnings numbers.ts    # prints the numbers the video shows
node --experimental-strip-types --no-warnings sonify.mjs    # writes the Short's sound to out/
```

From Node 22.18 (and 23.6) type stripping is on by default, so `node numbers.ts` works without the flag.

## Notes

- The sound scripts rebuild each Short's audio exactly: the WAV a script writes is, byte for byte, the one in the video.
- The files were written for the video project and copied here with shorter names; the maths is unchanged. Comments in the code name the video's scenes as S01 to S15.
- BM09, BM10 and BM11 have a `try-it.js`: the snippet from the video's description, which draws the episode's curve in any browser.
- `tsconfig.json` is only for editors and type checking (`npx -p typescript tsc`). Running the code needs nothing but Node.
- BM11's `glyph.ts` holds the outline of the letter g from Noto Serif, © 2022 The Noto Project Authors, under the SIL Open Font License 1.1 (`OFL.txt` in that folder).
