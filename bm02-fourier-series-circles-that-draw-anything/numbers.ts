// BM02 · Fourier series: prints the numbers the video shows or says, scene by scene.
// Run from this folder: node --experimental-strip-types --no-warnings numbers.ts
// The circles come from fourier.ts (PI_FOURIER, LISSAJOUS_32_FOURIER, pen). fourier.ts has no square wave, so the
// square wave's sum (S05, S07) is computed below from its formula.
import {LISSAJOUS_32_FOURIER, PI_FOURIER, PI_POINTS, pen, type Term} from './fourier.ts';
import {AUDIO_LAP_HZ} from './short-timeline.ts';

const TAU = 2 * Math.PI;
const {center, terms} = PI_FOURIER;
const N = PI_POINTS.length;
const termOf = (k: number) => terms.find((t) => t.k === k) as Term;
const degrees = (rad: number) => Math.round((((rad * 180) / Math.PI) % 360) + 360) % 360;
/** A speed as the video writes it: −2, +3. */
const speed = (k: number, plus = false) => (k < 0 ? `−${-k}` : `${plus ? '+' : ''}${k}`);
const count = (n: number) => n.toLocaleString('en-US');

/** The farthest the first `circles` circles stray from the π path, over all 1,024 points. */
function biggestMiss(circles: number): string {
	let worst = 0;
	for (let n = 0; n < N; n++) {
		const [x, y] = pen(center, terms, n / N, circles);
		worst = Math.max(worst, Math.hypot(x - PI_POINTS[n][0], y - PI_POINTS[n][1]));
	}
	return worst.toFixed(worst < 0.01 ? 4 : 3);
}
/** The square wave's sum with the first n odd terms: (4/π)(sin t + sin 3t/3 + … + sin((2n − 1)t)/(2n − 1)). */
function squareSum(t: number, n: number): number {
	let sum = 0;
	for (let j = 1; j <= n; j++) sum += Math.sin((2 * j - 1) * t) / (2 * j - 1);
	return (4 / Math.PI) * sum;
}

// S01: π is drawn by the 200 biggest of its circles; BM01's 3:2 curve has only four that aren't zero.
const nonZero = LISSAJOUS_32_FOURIER.terms.filter((t) => t.amp > 1e-9).length;
console.log('S01 · the cold open');
console.log(`  π: the 200 biggest of its ${count(terms.length)} circles · last episode's curve: ${nonZero} circles`);

// S05: shift by half a cycle and flip. The square wave and the odd waves come back unchanged; the even ones don't.
function flipGap(f: (t: number) => number): string {
	let worst = 0;
	for (let i = 0; i < 1000; i++) {
		const t = (TAU * i) / 1000;
		worst = Math.max(worst, Math.abs(-f(t + Math.PI) - f(t)));
	}
	return worst.toFixed(3);
}
const sine = (k: number) => (t: number) => Math.sin(k * t);
const flips = [
	`square wave ${flipGap((t) => squareSum(t, 50))}`,
	`sin t ${flipGap(sine(1))}`,
	`sin 3t ${flipGap(sine(3))}`,
	`sin 2t ${flipGap(sine(2))}`,
];
console.log('S05 · shifted half a cycle and flipped: largest change (so the even waves come out 0)');
console.log(`  ${flips.join(' · ')}`);

// S07: the first peak after the jump at t = 0 is at t = π/(2n); it stays at 1.179, 8.95% of the jump (−1 to 1).
const peaks = [50, 250, 1000].map((n) => `${n} terms ${squareSum(Math.PI / (2 * n), n).toFixed(3)}`);
const overshoot = ((squareSum(Math.PI / 2000, 1000) - 1) / 2) * 100;
const ripples = [20, 50, 200].map((c) => `${c} circles ${biggestMiss(c)}`);
console.log('S07 · the overshoot next to a jump');
console.log(`  peak: ${peaks.join(' · ')}`);
console.log(`  overshoot: ${overshoot.toFixed(2)}% of the jump (about nine percent)`);
console.log(`  π has no jump, so its ripples fade (biggest miss): ${ripples.join(' · ')}`);

// S09: spin the 1,024 points (centre removed) backwards at speed 2 and average them: that's the circle for speed 2.
let sx = 0;
let sy = 0;
for (let n = 0; n < N; n++) {
	const a = (-TAU * 2 * n) / N;
	const [x, y] = [PI_POINTS[n][0] - center[0], PI_POINTS[n][1] - center[1]];
	sx += x * Math.cos(a) - y * Math.sin(a);
	sy += x * Math.sin(a) + y * Math.cos(a);
}
const k2 = termOf(2);
const averaged = `size ${Math.hypot(sx / N, sy / N).toFixed(2)}, angle ${degrees(Math.atan2(sy, sx))}°`;
const biggest = terms.slice(0, 3).map((t) => `speed ${speed(t.k)} ${t.amp.toFixed(3)}`);
console.log('S09 · finding the circles');
console.log(`  π sampled as ${count(N)} points along one pen stroke`);
console.log(`  spun back at speed 2 and averaged: ${averaged} (dft: ${k2.amp.toFixed(2)}, ${degrees(k2.phase)}°)`);
console.log(`  biggest circles: ${biggest.join(' · ')}`);

// S10: adding circles biggest first; the biggest miss shrinks as the count steps 1, 3, 8, 20, 200.
console.log('S10 · building π: biggest miss from the path');
console.log(`  ${[1, 3, 8, 20, 200].map((c) => `${c} → ${biggestMiss(c)}`).join(' · ')}`);

// S11: traced 220 times a second, a circle of speed k plays at |k| × 220 Hz; speeds k and −k share one bar
// (√ of the sum of their sizes squared).
const bar = (n: number) => Math.hypot(...terms.filter((t) => Math.abs(t.k) === n).map((t) => t.amp));
console.log(`S11 · hearing the circles: π traced ${AUDIO_LAP_HZ}× per second`);
console.log(`  2 laps of π = ${((2 / AUDIO_LAP_HZ) * 1000).toFixed(1)} ms of sound`);
console.log(`  bars: ${[1, 2, 3, 4].map((n) => `${n * AUDIO_LAP_HZ} Hz ${bar(n).toFixed(2)}`).join(' · ')} …`);

// S12: BM01's curve x = sin 3t, y = sin 2t through the same averaging: four circles of size ½, every other one 0.
const lis = LISSAJOUS_32_FOURIER.terms;
const four = lis.filter((t) => t.amp > 1e-9).sort((p, q) => Math.abs(q.k) - Math.abs(p.k) || q.k - p.k);
const others = lis.filter((t) => t.amp <= 1e-9).map((t) => t.amp);
const rest = Math.max(Math.hypot(...LISSAJOUS_32_FOURIER.center), ...others);
console.log('S12 · last episode, in circles: x = sin 3t, y = sin 2t');
console.log(`  ${four.map((t) => `speed ${speed(t.k, true)}: ${t.amp.toFixed(1)}`).join(' · ')}`);
console.log(`  every other circle: at most ${rest.toExponential(0)} (zero up to rounding)`);
