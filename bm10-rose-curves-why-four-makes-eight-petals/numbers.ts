// BM10 · Rose curves: prints the numbers the video shows or says, scene by scene, computed with rose.ts.
// Run from this folder (Node 22.6 or newer):
//   node --experimental-strip-types --no-warnings numbers.ts
import {
	areaFraction,
	maurer,
	missFromStart,
	petalArea,
	petalCount,
	petalsDrawn,
	petalTips,
	petalWidth,
	roseR,
	roseRule,
	sliceArea,
	spiro,
	twoArms,
} from './rose.ts';

const PI = Math.PI;
const rad = (deg: number) => (deg * PI) / 180;
const deg = (r: number) => Math.round((r * 180) / PI) % 360;
/** A number with d decimals, a real minus sign and no "−0.000". */
const num = (x: number, d: number) => {
	const s = Math.abs(x).toFixed(d);
	return x < 0 && Number(s) !== 0 ? `−${s}` : s;
};
/** A decimal as the simplest fraction p/q (q up to 100), e.g. 0.6667 → "2/3". */
const asFrac = (x: number) => {
	for (let q = 1; q <= 100; q++) {
		const p = Math.round(x * q);
		if (Math.abs(x * q - p) < 1e-9) return q === 1 ? `${p}` : `${p}/${q}`;
	}
	return num(x, 4);
};
/** The petal tips met while θ runs from `from` to `to` (degrees), as "0° fwd, 240° back, …"; `sign` keeps one kind. */
const tips = (k: number, from: number, to: number, sign?: 1 | -1) =>
	petalTips(k, rad(to))
		.filter((t) => t.theta >= rad(from) - 1e-9 && (sign === undefined || t.sign === sign))
		.map((t) => (sign ? `${deg(t.dir)}°` : `${deg(t.dir)}° ${t.sign > 0 ? 'fwd' : 'back'}`))
		.join(', ');

// S01, S06: the petal count for whole k (odd k → k, even k → 2k).
const ks = [1, 2, 3, 4, 5, 6, 7, 8];
console.log('S01 · petals for k = 1…8');
console.log(`  k = ${ks.join(', ')} → ${ks.map(petalCount).join(', ')} petals`);

// S04–S05: k = 3 swept from θ = −30°: each hump of cos(3θ) is a petal; the second half turn redraws the same three.
console.log('S04–S05 · k = 3');
console.log(`  each petal: 180°/k = ${deg(petalWidth(3))}° wide`);
console.log(`  first half turn (θ −30°…150°): tips at ${tips(3, 0, 150)}`);
console.log(`  second half turn (θ 150°…330°): tips at ${tips(3, 180, 330)}`);
const half3 = petalsDrawn(3, rad(-30), rad(150));
console.log(`  petals after half a turn: ${half3}, after a full turn: ${petalsDrawn(3, rad(-30), rad(330))}`);

// S06: k = 4: the backward petals land in the gaps. A dip of the wave plus half a turn: a peak (odd k) or a dip (even).
console.log('S06 · k = 4');
console.log(`  each petal: ${deg(petalWidth(4))}° wide`);
console.log(`  forward petals at ${tips(4, 0, 337.5, 1)}; backward at ${tips(4, 0, 337.5, -1)}`);
console.log(`  petals after a full turn: ${petalsDrawn(4, rad(-22.5), rad(337.5))}`);
const jump = (k: number) => num(roseR(k, PI / k + PI), 0); // the first dip (θ = 180°/k), plus 180°
console.log(`  a dip + 180°: k = 3 → cos = ${jump(3)} (a peak), k = 4 → cos = ${jump(4)} (a dip)`);

// S07: fractions k = p/q: petals, and turns until the curve closes.
console.log('S07 · fractions');
for (const [p, q] of [[3, 2], [5, 3], [7, 4]]) {
	const r = roseRule(p, q);
	console.log(`  ${p}/${q} → ${r.petals} petals, closes after ${r.turns} turns`);
}

// S08: k = √2 never closes: how far it misses its start (1, 0) after 2.5 turns (near 7/5) and 14.5 turns (near 41/29).
console.log('S08 · never closing');
console.log(`  √2 = ${Math.SQRT2.toFixed(5)}…`);
for (const [p, q] of [[7, 5], [41, 29]]) {
	const r = roseRule(p, q);
	const miss = missFromStart(Math.SQRT2, r.closeAt);
	const shown = miss > 0.001 ? `${num(miss, 3)} (about 1/${Math.round(1 / miss)})` : num(miss, 4);
	const value = p === 7 ? `${p / q}` : num(p / q, 5);
	console.log(`  ≈ ${p}/${q} = ${value}: ${r.petals} petals, ${r.turns} turns; √2 then misses by ${shown}`);
}

// S09: the rose as two half-length arrows: one forward, k + 1 times as fast as the ray, one backward, k − 1 times.
console.log('S09 · two circles');
console.log(`  k = 3: arrows ×${3 + 1} forward, ×${3 - 1} backward; k = 4: ×${4 + 1}, ×${4 - 1}`);
const reach = (k: number, theta: number) => num(Math.hypot(...twoArms(k, theta)[2]), 0);
console.log(`  k = 3, lined up at θ = 0°: distance ${reach(3, 0)}; opposite at θ = 30°: distance ${reach(3, rad(30))}`);

// S10: the wheel in a ring (radius 1, 96 teeth) that draws the rose; t = (k + 1)θ is the wheel centre's angle.
console.log('S10 · a wheel in a ring');
for (const k of [3, 4]) {
	const s = spiro(k, 0);
	const laps = ((k + 1) * roseRule(k).closeAt) / (2 * PI);
	const pen = asFrac(s.pen / s.wheel) === '1/2' ? 'halfway' : asFrac(s.pen / s.wheel);
	const teeth = Math.round(96 * s.wheel);
	console.log(`  k = ${k}: wheel ${asFrac(s.wheel)} of the ring (${teeth} teeth), pen ${pen} out, ${laps} laps`);
}
const s3 = spiro(3, 0);
const mid = Math.hypot(...spiro(3, (3 + 1) * rad(30)).penAt); // at the rose's θ = 30° the two arms point opposite ways
const arm = Math.hypot(...s3.centre); // the wheel centre's distance from the middle
console.log(`  k = 3: pen to wheel centre ${num(s3.pen, 3)} = wheel centre to middle ${num(arm, 3)}`);
console.log(`  k = 3: rose ${asFrac(s3.size)} the ring's size; at θ = 30° the pen is ${num(mid, 3)} from the middle`);

// S11: every petal is half its slice; even roses cover half the circle, odd roses a quarter.
console.log('S11 · half the slice');
const pA = petalArea(4);
const sA = sliceArea(4);
const den = (a: number) => Math.round(PI / a); // π/16, π/8
console.log(`  k = 4 petal: π/${den(pA)} = ${num(pA, 3)} = ½ × slice π/${den(sA)} (${num(sA, 3)})`);
// ½ ∫ r² dθ over one k = 4 petal (θ −22.5°…22.5°), and the average of cos²(4θ) over one wave, by the midpoint rule
const n = 100000;
let area = 0;
let sq = 0;
for (let i = 0; i < n; i++) {
	area += 0.5 * roseR(4, -PI / 8 + ((i + 0.5) * PI) / (4 * n)) ** 2 * (PI / (4 * n));
	sq += roseR(4, ((i + 0.5) * PI) / (2 * n)) ** 2 / n;
}
console.log(`  ½ ∫ r² dθ over that petal: ${num(area, 3)}; cos² averages ${num(sq, 3)} over a wave`);
const cover = (k: number) => `${(areaFraction(k) * 100).toFixed(1)}%`;
const even = [2, 4, 6, 20];
const odd = [3, 5, 7];
const covers = (ks: number[]) => `k = ${ks.join(', ')} cover ${ks.map(cover).join(', ')}`;
console.log(`  even: 8 × ${num(pA, 3)} = ${num(8 * pA, 3)}; ${covers(even)}`);
const p3 = petalArea(3);
console.log(`  odd: 3 × ${num(p3, 3)} = ${num(3 * p3, 3)}; ${covers(odd)}`);

// S12: the Maurer rose: 361 points on r = sin(6θ) (12 petals), 71° apart, joined in order by straight lines.
const m = maurer(6, 71);
console.log('S12 · Maurer rose');
console.log(`  n = 6 (${petalCount(6)} petals), d = 71°: ${m.length} points, ${m.length - 1} jumps`);
