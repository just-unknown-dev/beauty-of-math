// BM01 · Lissajous curves: prints the numbers the video shows or says, scene by scene.
// Run from this folder: node --experimental-strip-types --no-warnings numbers.ts
// lissajous.ts holds the Short's 3:2 curve and its tuning. It has no function for other ratios or for the piano's
// fifth, so those are computed below with the same equation: x = sin(a·t + δ), y = sin(b·t).
import {BASE_HZ, BEAT, X_HZ, Y_HZ, detuneHz, point} from './lissajous.ts';

const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
type Pt = [number, number];
type Curve = (t: number) => Pt;

/** Any Lissajous curve (lissajous.ts's `point` is the 3:2 one only). */
const curve = (a: number, b: number, delta: number): Curve => (t) => [Math.sin(a * t + delta), Math.sin(b * t)];
/** The 3:2 curve from lissajous.ts at a fixed δ. */
const fifth = (delta: number): Curve => (t) => point(t, delta);
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const dist = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Walks once round the curve and counts the distinct places it touches the top edge and the right-hand edge. */
function touches(f: Curve): {top: number; side: number} {
	const N = 20000;
	const at = (i: number) => f((TAU * (((i % N) + N) % N)) / N);
	const top: number[] = [];
	const side: number[] = [];
	for (let i = 0; i < N; i++) {
		const [px, py] = at(i - 1);
		const [cx, cy] = at(i);
		const [nx, ny] = at(i + 1);
		if (cy >= py && cy > ny && cy > 0.999 && !top.some((v) => Math.abs(v - cx) < 0.02)) top.push(cx);
		if (cx >= px && cx > nx && cx > 0.999 && !side.some((v) => Math.abs(v - cy) < 0.02)) side.push(cy);
	}
	return {top: top.length, side: side.length};
}

/** The largest distance between f(t) and g(map(t)) over one loop. */
function largestGap(f: Curve, g: Curve, map: (t: number) => number): number {
	let worst = 0;
	for (let i = 0; i <= 4000; i++) {
		const t = (TAU * i) / 4000;
		worst = Math.max(worst, dist(f(t), g(map(t))));
	}
	return worst;
}

// S01: the Short's two notes, and how far the left one goes out of tune (the peak of detuneHz).
let sharpest = 0;
for (let t = BEAT.detuneFrom; t <= BEAT.detuneTo; t += 0.01) sharpest = Math.max(sharpest, detuneHz(t));
console.log('S01 · two notes, one pen');
console.log(`  sideways note: ${X_HZ} Hz, up-and-down note: ${Y_HZ} Hz`);
console.log(`  ratio: ${X_HZ / BASE_HZ} : ${Y_HZ / BASE_HZ} (a perfect fifth)`);
console.log(`  out of tune, at its most: ${(X_HZ + sharpest).toFixed(1)} Hz`);

// S04: equal pitches, x = sin(t + δ), y = sin(t). The half-widths along the two diagonals: line, ellipse or circle.
console.log('S04 · same pitch: half-widths along the two diagonals');
const shapes: [number, string][] = [
	[0, 'a diagonal line'],
	[30, 'a thin ellipse'],
	[90, 'a circle'],
	[180, 'the other diagonal'],
];
for (const [deg, name] of shapes) {
	const f = curve(1, 1, deg * DEG);
	let u = 0;
	let v = 0;
	for (let i = 0; i < 3600; i++) {
		const [x, y] = f((TAU * i) / 3600);
		u = Math.max(u, (x + y) / Math.SQRT2);
		v = Math.max(v, (x - y) / Math.SQRT2);
	}
	console.log(`  δ = ${deg}°: ${u.toFixed(2)} and ${v.toFixed(2)} (${name})`);
}

// S06: count the touches on the top edge (the up-and-down note's number) and the side edge (the sideways note's).
const t32 = touches(fifth(0));
const t43 = touches(curve(4, 3, 0));
const unknownHz = (300 * t43.side) / t43.top;
console.log('S06 · read the ratio: touches on the top edge, on a side edge');
console.log(`  3 : 2 figure: top ${t32.top}, side ${t32.side} → ${t32.side} : ${t32.top}`);
console.log(`  4 : 3 figure: top ${t43.top}, side ${t43.side} → ${t43.side} : ${t43.top}`);
console.log(`  known 300 Hz up and down → unknown = 300 × ${t43.side} ÷ ${t43.top} = ${unknownHz} Hz`);

// S07: after one loop the 3:2 pen is back on its start; the √2 : 1 pen comes close but never lands on it.
const f32 = fifth(0);
const root2 = curve(Math.SQRT2, 1, 0);
let closest = Infinity;
for (let k = 1; k <= 1000; k++) closest = Math.min(closest, dist(root2(TAU * k), root2(0)));
console.log('S07 · closed, or never closing');
console.log(`  3 : 2 after one loop: ${dist(f32(TAU), f32(0)).toFixed(3)} from its start (closed)`);
console.log(`  √2 : 1, closest return in 1,000 up-and-down swings: ${closest.toFixed(4)} (never 0)`);

// S08: the intervals, and how many up-and-down swings each picture takes before it repeats (b ÷ gcd(a, b)).
const intervals: [string, number, number][] = [
	['octave', 2, 1],
	['fifth', 3, 2],
	['fourth', 4, 3],
	['major third', 5, 4],
	['tritone', 45, 32],
];
console.log('S08 · ratios are music: up-and-down swings before the picture repeats');
console.log(`  ${intervals.map(([name, a, b]) => `${name} ${a} : ${b} → ${b / gcd(a, b)}`).join(' · ')}`);

// S09: 450 Hz and 300 Hz line up again every 1/gcd seconds.
const g = gcd(X_HZ, Y_HZ);
console.log('S09 · the fifth at real speed');
console.log(`  every 1/${g} s: ${X_HZ} Hz makes ${X_HZ / g} vibrations, ${Y_HZ} Hz makes ${Y_HZ / g}`);
console.log(`  so the shape is traced ${g} times a second`);

// S10: out of tune. A note 0.4 Hz sharp drifts δ by 0.4 turns a second; the piano's fifth is narrow (A4 = 440 Hz).
const etFifth = 2 ** (7 / 12);
const e4 = 220 * etFifth;
const gap = 330 - e4;
const cents = (1200 * Math.log2(1.5) - 700).toFixed(3);
const halfTurn = largestGap(fifth(0.7), fifth(0.7 + Math.PI), (t) => t - Math.PI).toFixed(3);
console.log('S10 · out of tune');
console.log(`  ${(X_HZ + sharpest).toFixed(1)} Hz against ${Y_HZ} Hz: δ drifts ${sharpest.toFixed(1)} turns a second`);
console.log(`  equal-tempered fifth: 2^(7/12) ≈ ${etFifth.toFixed(4)} (not 1.5), ${cents} cents narrow (about 2)`);
console.log(`  A3 = 220 Hz, perfect fifth = 330 Hz, piano's E4 = ${e4.toFixed(2)} Hz, gap = ${gap.toFixed(2)} Hz`);
console.log(`  δ wraps every ${(1 / gap).toFixed(1)} s, but 3 : 2 at δ and δ + 180° is one picture (gap ${halfTurn})`);
console.log(`  so the same shape comes back every ${(1 / (2 * gap)).toFixed(2)} s: a ${(2 * gap).toFixed(3)} Hz beat`);

// S13: at δ = 45° the 3:2 pen turns back at t = 3π/4, so its way back retraces its way out: an open curve.
const fold = (t: number) => 1.5 * Math.PI - t;
const open45 = largestGap(fifth(45 * DEG), fifth(45 * DEG), fold).toFixed(3);
const open0 = largestGap(fifth(0), fifth(0), fold).toFixed(3);
console.log('S13 · 3 : 2 at δ = 45° folds into an open curve');
console.log(`  δ = 45°: the way back retraces the way out (gap ${open45})`);
console.log(`  δ = 0°: it doesn't (gap ${open0}), a closed loop`);
