// BM03 · Times tables on a circle: prints the numbers the video shows or says, scene by scene.
// Run from this folder: node --experimental-strip-types --no-warnings numbers.ts
// Everything comes from times-tables.ts and short-timeline.ts; the few one-line formulas the module has no function
// for (the remainder, squaring a point, the microphone, the note E5) are written out below.
import {
	MANDEL_TERMS,
	type Pt,
	bounce,
	chordOf,
	cusps,
	envelope,
	mandelCardioid,
	pivotOf,
	pointOf,
	rollingCoin,
	timesTerms,
} from './times-tables.ts';
import {AUDIO_LAP_HZ, N_POINTS} from './short-timeline.ts';

const TAU = 2 * Math.PI;
const N = N_POINTS; // 200
const dist = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** Three decimals, with rounding noise (below 0.0005) shown as 0. */
const fmt = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);

/** The numbered point (0 … n − 1) nearest to position p on the circle. */
function nearestPoint(p: Pt, n: number): number {
	let best = 0;
	for (let k = 1; k < n; k++) if (dist(pointOf(k, n), p) < dist(pointOf(best, n), p)) best = k;
	return best;
}
/** The numbered point that number x lands on: its angle wraps round by itself, no remainder needed. */
const landsOn = (x: number, n: number) => nearestPoint(pointOf(x, n), n);
/** The lines of the ×m table on N points, as "a-b" pairs of point numbers (a line drawn twice counts once). */
function linesOf(m: number): Set<string> {
	const set = new Set<string>();
	for (let n = 0; n < N; n++) {
		const end = landsOn(m * n, N);
		set.add(`${Math.min(n, end)}-${Math.max(n, end)}`);
	}
	return set;
}

// S03: ten points; each number joined to its double, counting round past 9 like a clock.
const doubles = Array.from({length: 10}, (_, n) => [n, 2 * n, landsOn(2 * n, 10)]);
console.log('S03 · ten points, each number to its double');
console.log(`  ${doubles.slice(1, 5).map(([n, d]) => `${n} × 2 = ${d}`).join(' · ')}`);
console.log(`  ${doubles.slice(5).map(([n, d, at]) => `${n} × 2 = ${d} → ${at}`).join(' · ')}`);

// S04: keep only the remainder. On a 12-hour clock, 4 hours after 10 o'clock lands on 2.
console.log('S04 · clock arithmetic');
console.log(`  14 ÷ 10 = ${Math.floor(14 / 10)}, remainder ${14 % 10}; on ten points, 14 lands on ${landsOn(14, 10)}`);
console.log(`  10 o'clock + 4 hours = ${landsOn(10 + 4, 12)} o'clock`);

// S06: the ×2 line from P to Q (at double the angle) swings like a seesaw. On every line on 200 points (n = 1 … 199),
// the pivot (2P + Q)/3 sits a third of the way along and has no sideways speed; the midpoint, for contrast, does.
// Speeds are per radian that P turns, so P moves at speed 1 and Q at speed 2.
const h = 1e-4;
const perRadian = N / (TAU * 2 * h);
const midOf = (x: number): Pt => {
	const [p, q] = chordOf(x, N, 2);
	return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
};
const along: number[] = [];
let pivotSideways = 0;
let midSideways = 0;
for (let n = 1; n < N; n++) {
	const [P, Q] = chordOf(n, N, 2);
	const u: Pt = [(Q[0] - P[0]) / dist(P, Q), (Q[1] - P[1]) / dist(P, Q)];
	const sideways = (a: Pt, b: Pt) => Math.abs((b[0] - a[0]) * u[1] - (b[1] - a[1]) * u[0]) * perRadian;
	along.push(dist(P, pivotOf(n, N, 2)) / dist(P, Q));
	pivotSideways = Math.max(pivotSideways, sideways(pivotOf(n - h, N, 2), pivotOf(n + h, N, 2)));
	midSideways = Math.max(midSideways, sideways(midOf(n - h), midOf(n + h)));
}
const [lo, hi] = [Math.min(...along).toFixed(3), Math.max(...along).toFixed(3)];
console.log('S06 · why a heart: the pivot');
console.log(`  the pivot sits ${lo === hi ? lo : `${lo} to ${hi}`} of the way along, from the slow end (a third)`);
console.log(`  sideways speed: pivot ${fmt(pivotSideways)}, midpoint up to ${midSideways.toFixed(2)}`);

// S07: an equal coin rolled round a fixed one: its rim point traces the heart, and it spins twice on the trip.
// The same heart as two spinning circles, speed 1 and speed 2.
const coin = rollingCoin(2, 0);
let coinGap = 0;
for (let i = 0; i <= 720; i++) {
	const c = rollingCoin(2, i / 720, undefined, N);
	coinGap = Math.max(coinGap, dist(c.pen, pivotOf(c.x, N, 2)));
}
const spins = rollingCoin(2, 1).spin / TAU;
const [big, small] = timesTerms(2);
console.log('S07 · two coins, two circles');
console.log(`  coins: fixed ${fmt(coin.fixedR)}, rolling ${fmt(coin.coinR)} (equal, ⅓ of the big circle)`);
console.log(`  the rolling coin spins ${spins} times per trip; its pen is on the heart (gap ${fmt(coinGap)})`);
const circlePair = `speed ${big.k} size ${fmt(big.amp)}, speed ${small.k} size ${fmt(small.amp)}`;
console.log(`  two circles: ${circlePair} (size ratio ${small.amp / big.amp}: half)`);

// S08: times m makes m − 1 cusps, at (m − 1)/(m + 1) of the radius; its rolling coin is 1/(m − 1) of the fixed one.
const cuspRow = [2, 3, 4, 5].map((m) => `×${m}: ${cusps(m).length} at ${fmt(Math.hypot(...cusps(m)[0]))}`);
const coinSize = (m: number) => Math.round(rollingCoin(m, 0).fixedR / rollingCoin(m, 0).coinR);
console.log('S08 · turn the knob: cusps, and where they sit (fraction of the radius)');
console.log(`  ${cuspRow.join(' · ')}`);
console.log(`  rolling coin: ×3 1/${coinSize(3)} the size · ×4 1/${coinSize(4)} the size`);

// S09: a light on the rim at 0: the ray that hits n bounces on to 2n. Parallel light from the left: on to 3n.
const source = pointOf(0, N);
const bounced = (n: number, d: Pt) => bounce(pointOf(n, N), d).hit;
const fromSource = (n: number): Pt => {
	const P = pointOf(n, N);
	return [(P[0] - source[0]) / dist(P, source), (P[1] - source[1]) / dist(P, source)];
};
let lampMiss = 0;
let sunMiss = 0;
for (let n = 1; n < N; n++) lampMiss = Math.max(lampMiss, dist(bounced(n, fromSource(n)), pointOf(2 * n, N)));
for (let n = 1; n < N / 2; n++) sunMiss = Math.max(sunMiss, dist(bounced(n, [1, 0]), pointOf(3 * n, N)));
const example = nearestPoint(bounced(25, fromSource(25)), N);
console.log('S09 · light in a cup');
console.log(`  light at 0: the ray to 25 bounces to ${example}; every ray to n bounces to 2n (miss ${fmt(lampMiss)})`);
console.log(`  sunlight from the left: every ray that hits n bounces on to 3n (miss ${fmt(sunMiss)})`);

// S10: the ×m curve is two circles, speeds 1 and m; traced 220 times a second they play k × 220 Hz.
const notes = (m: number) => timesTerms(m).map((t) => t.k * AUDIO_LAP_HZ).join(' + ');
console.log(`S10 · hearing the hearts: traced ${AUDIO_LAP_HZ}× per second`);
const tables: [number, string][] = [[2, 'an octave'], [3, 'an octave and a fifth'], [4, 'two octaves']];
console.log(`  ${tables.map(([m, name]) => `×${m}: ${notes(m)} Hz (${name})`).join(' · ')}`);
console.log(`  660 Hz ≈ E5 = ${(440 * 2 ** (7 / 12)).toFixed(2)} Hz`);

// S11: in between, and big multipliers on 200 points.
const same = (p: Set<string>, q: Set<string>) => p.size === q.size && [...p].every((l) => q.has(l));
const [l3, l67] = [linesOf(3), linesOf(67)];
const zeroLength = [...l3].filter((l) => l.split('-')[0] === l.split('-')[1]).length;
const halves = (odd: number) => Array.from({length: N / 2}, (_, i) => 2 * i + odd);
const evens = halves(0).filter((n) => landsOn(102 * n, N) === landsOn(2 * n, N));
const odds = halves(1).filter((n) => landsOn(102 * n, N) === landsOn(2 * n + 100, N));
const end = 29 * 2.5;
const gaps = `${fmt(dist(pointOf(end, N), pointOf(72, N)))} and ${fmt(dist(pointOf(end, N), pointOf(73, N)))}`;
console.log('S11 · in between, and big multipliers');
console.log(`  ×2.5: 29 × 2.5 = ${end}, halfway between points 72 and 73 (${gaps} from each)`);
const shared = `${same(l3, l67) ? 'yes' : 'no'} (${l3.size} distinct, ${zeroLength} of them zero length)`;
console.log(`  ×67: 3 × 67 = ${3 * 67} → ${landsOn(3 * 67, N)}; ×67 and ×3 draw the same lines: ${shared}`);
console.log(`  ×102: even n go to 2n (${evens.length} of 100), odd n to 2n + 100, opposite (${odds.length} of 100)`);

// S12: the Mandelbrot set's main body, c = e^(it)/2 − e^(2it)/4: two circles (½ at speed 1, ¼ at speed 2), cusp at ¼.
// Squaring doubles a point's angle, so the ×2 lines on the circle of radius ¾ about 0, with point 0 at c = −¾
// (turned a quarter turn clockwise from our layout), have exactly that outline as their edge.
const z: Pt = [Math.cos((40 * Math.PI) / 180), Math.sin((40 * Math.PI) / 180)];
const z2: Pt = [z[0] * z[0] - z[1] * z[1], 2 * z[0] * z[1]];
let bodyGap = 0;
envelope(N, 2, 720).forEach(([x, y], i) => {
	bodyGap = Math.max(bodyGap, dist([0.75 * y, -0.75 * x], mandelCardioid(i / 720 + 0.5)));
});
const circles = MANDEL_TERMS.map((t) => `${t.amp} at speed ${t.k}`).join(', ');
console.log('S12 · a famous heart: the Mandelbrot set');
console.log(`  main body: circles ${circles}; its cusp at c = ${mandelCardioid(0)[0]}`);
console.log(`  squaring doubles the angle: 40° → ${Math.round((Math.atan2(z2[1], z2[0]) * 180) / Math.PI)}°`);
console.log(`  ×2 heart on radius ¾, point 0 at c = −¾, against the main body: gap ${fmt(bodyGap)}`);

// S13: the ideal cardioid microphone hears (1 + cos θ)/2 of a sound from angle θ.
const mic = (deg: number) => ((1 + Math.cos((deg * Math.PI) / 180)) / 2).toFixed(2);
console.log('S13 · cardioid microphone, (1 + cos θ)/2');
console.log(`  front ${mic(0)} · side ${mic(90)} · behind ${mic(180)}`);
