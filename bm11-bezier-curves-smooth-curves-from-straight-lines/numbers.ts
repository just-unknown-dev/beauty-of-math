// BM11 · Bézier curves: prints the numbers the video shows or says, scene by scene, computed with bezier.ts and
// glyph.ts (the Noto Serif g). Run from this folder (Node 22.6 or newer):
//   node --experimental-strip-types --no-warnings numbers.ts
import {
	EASES,
	G_GLYPH,
	G_SEGMENTS,
	KAPPA,
	RUN,
	SHAPES,
	bez,
	bezSamples,
	binom,
	cageGap,
	circleAngleAt,
	circleRadiusAt,
	cssTiming,
	deriv,
	dist,
	galtonBalls,
	hull,
	inHull,
	landedAverage,
	levels,
	quadToCubic,
	slotCounts,
	split,
	subdivide,
	weights,
	type Pt,
} from './bezier.ts';

/** A number with d decimals, a real minus sign and no "−0.000". */
const num = (x: number, d: number) => {
	const s = Math.abs(x).toFixed(d);
	return x < 0 && Number(s) !== 0 ? `−${s}` : s;
};
const pt = (p: Pt, d = 3) => `(${num(p[0], d)}, ${num(p[1], d)})`;
/** A point with up to 5 decimals and no trailing zeros, e.g. (0.5375, 0.70625). */
const ptShort = (p: Pt) => `(${Number(p[0].toFixed(5))}, ${Number(p[1].toFixed(5))})`;
const deg = (r: number) => (r * 180) / Math.PI;
const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
/** The t in [a, b] where f changes sign (bisection). */
const root = (f: (t: number) => number, a: number, b: number) => {
	for (let i = 0; i < 60; i++) {
		const m = (a + b) / 2;
		if (Math.sign(f(m)) === Math.sign(f(a))) a = m;
		else b = m;
	}
	return (a + b) / 2;
};

// S01, S12: the g from Noto Serif as stored in the font: its points, and the pieces of outline they make.
const all = G_GLYPH.contours.flat();
const on = all.filter((q) => q[2] === 1).length;
const segs = G_SEGMENTS.flat();
const curves = segs.filter((s) => s.kind === 'Q');
const outlines = G_GLYPH.contours.length;
console.log('S01, S12 · the Noto Serif g');
const pieces = `${curves.length} three-point curves, ${segs.length - curves.length} straight lines`;
console.log(`  ${outlines} outlines, ${all.length} points (${on} on the outline, ${all.length - on} off), ${pieces}`);
// each three-point curve rewritten as a four-point one (handles ⅔ of the way to the middle point): the largest gap
let q2c = 0;
for (const s of curves) {
	const c = quadToCubic(s.p);
	for (let i = 0; i <= 20; i++) q2c = Math.max(q2c, dist(bez(s.p, i / 20), bez(c, i / 20)));
}
console.log(`  each as a four-point curve: largest gap ${num(q2c, 3)} font units (the same curve)`);

// S03: one slider: at t = 0.3 the point is 70% of the first point and 30% of the second.
const [w0, w1] = weights(1, 0.3);
console.log('S03 · one slider');
console.log(`  t = 0.3: ${Math.round(w0 * 100)}% of P0 + ${Math.round(w1 * 100)}% of P1`);

// S04: three points (the scene's own, in px): at t = ½ the curve is half way from the middle of P0P2 up to P1, and
// the line between the two sliders passes through the curve point along the curve's direction (string art).
const P3: Pt[] = [[520, 860], [960, 240], [1400, 860]];
const top = bez(P3, 0.5);
const mid = bez([P3[0], P3[2]], 0.5);
const up = dist(mid, top) / dist(mid, P3[1]);
let off = 0;
for (let i = 1; i <= 15; i++) {
	const [, [a, b], [c]] = levels(P3, i / 16);
	off = Math.max(off, Math.abs(cross(sub(b, a), sub(c, a))), Math.abs(cross(sub(b, a), deriv(P3, i / 16))));
}
console.log('S04 · three points');
const way = up === 0.5 ? 'half' : num(up, 2);
console.log(`  at t = ½: ${pt(top, 0)}, ${way} way from the middle of P0P2 ${pt(mid, 0)} up to P1 ${pt(P3[1], 0)}`);
console.log(`  the line between the sliders touches the curve (15 values of t): ${off < 1e-6 ? 'yes' : 'no'}`);

// S05: the running example at t = 0.3, level by level (slide, join, slide again), and how it leaves and arrives.
const L = levels(RUN, 0.3);
const v0 = deriv(RUN, 0);
console.log('S05 · four points (the running example, t = 0.3)');
console.log(`  first slides: ${L[1].map((p) => pt(p)).join(', ')}`);
console.log(`  second slides: ${L[2].map((p) => pt(p)).join(', ')}; the point: ${pt(L[3][0])}`);
const times = num(Math.hypot(...v0) / dist(RUN[0], RUN[1]), 0);
console.log(`  leaves P0 at ${pt(v0, 2)} = ${times} × (P1 − P0); arrives at P3 at ${pt(deriv(RUN, 1), 2)}`);

// S06: shapes a cubic can make: where the S bends the other way, where the loop crosses itself, the cusp's speed.
/** The second derivative: the velocity of the velocity's own control points 3(P[i + 1] − P[i]). */
const accel = (P: Pt[], t: number) =>
	deriv([0, 1, 2].map((i): Pt => [3 * (P[i + 1][0] - P[i][0]), 3 * (P[i + 1][1] - P[i][1])]), t);
const sBend = root((t) => cross(deriv(SHAPES.s, t), accel(SHAPES.s, t)), 0.2, 0.8);
const loopT = root((t) => bez(SHAPES.loop, t)[0] - 0.5, 0.05, 0.45); // the loop is mirror-symmetric about x = ½
const cusp = Math.round(Math.hypot(...deriv(SHAPES.cusp, 0.5)) * 100) / 100;
console.log('S06 · handles');
const crossing = `t = ${num(loopT, 2)} and ${num(1 - loopT, 2)}`;
const stop = cusp === 0 ? '0' : num(cusp, 2);
console.log(`  S bends back at t = ${num(sBend, 2)}; loop crosses itself at ${crossing}; cusp: speed ${stop} at t = ½`);

// S07: the weights (1 − t)³, 3(1 − t)²t, 3(1 − t)t², t³ at t = 0.3, and the rows of Pascal's triangle in front.
const w3 = weights(3, 0.3);
const row = (n: number) => Array.from({length: n + 1}, (_, i) => binom(n, i)).join(' ');
console.log('S07 · the recipe');
console.log(`  weights at t = 0.3: ${w3.map((w) => num(w, 3)).join(', ')} (sum ${num(w3.reduce((a, b) => a + b), 3)})`);
console.log(`  Pascal's triangle: ${[1, 2, 3, 4].map(row).join(' / ')}`);

// S08: a Galton board tilted so balls go right with chance t; the slot chances are the weights. Seeded run, t = 0.3.
const balls = galtonBalls(0.3, 2000, 11);
console.log('S08 · a tilted board');
console.log(`  slot chances at t = ½: ${weights(3, 0.5).map((w) => `${Math.round(w * 8)}/8`).join(', ')}`);
for (const n of [200, 2000]) {
	const gap = num(dist(landedAverage(balls, n, RUN) as Pt, bez(RUN, 0.3)), 3);
	const counts = slotCounts(balls, n).join('/');
	console.log(`  ${n.toLocaleString('en-US')} balls: ${counts}; average ${gap} from the curve point`);
}

// S09: the curve stays inside its cage (the convex hull of its points); moving the points moves the curve exactly.
const shapes: [string, Pt[]][] = [['running example', RUN], ...Object.entries(SHAPES)];
const inside = shapes.every(([, P]) => bezSamples(P, 0, 1, 200).every((p) => inHull(p, hull(P))));
const move = (p: Pt): Pt => [1.5 * p[0] + 0.6 * p[1] + 2, -0.8 * p[0] + 1.2 * p[1] - 1]; // turn, stretch, shear, shift
let moved = 0;
for (let i = 0; i <= 100; i++) moved = Math.max(moved, dist(bez(RUN.map(move), i / 100), move(bez(RUN, i / 100))));
console.log('S09 · the cage');
const names = shapes.map(([n]) => (n === 's' ? 'S' : n)).join(', ');
const same = moved < 1e-12 ? 'exact' : num(moved, 15);
console.log(`  inside its cage (${names}): ${inside ? 'yes' : 'no'}; moved points → moved curve: ${same}`);

// S10: split at t = ½ (the construction's left and right edges), then keep cutting: the largest gap between the
// cages and the curve, in px as on screen, for the curve drawn 1,920 px wide (cageGap is slow: 63 calls, ~0.1 s).
const [left, right] = split(RUN, 0.5);
const xs = bezSamples(RUN, 0, 1, 600).map((p) => p[0]);
const unit = 1920 / (Math.max(...xs) - Math.min(...xs)); // px per unit
const gaps = [0, 1, 2, 3, 4, 5].map((c) => Math.max(...subdivide(RUN, c).map((p) => cageGap(p))) * unit);
const fmtGap = (v: number) => (v >= 10 ? String(Math.round(v)) : v >= 1 ? v.toFixed(1) : v.toFixed(2));
console.log('S10 · cut in half');
console.log(`  left half: ${left.map(ptShort).join(' ')}`);
console.log(`  right half: ${right.map(ptShort).join(' ')}`);
console.log(`  largest gap, 1,920 px wide, for 1, 2, 4, 8, 16, 32 pieces: ${gaps.map(fmtGap).join(', ')} px`);
const ratios = gaps.slice(1).map((g, i) => `÷${(gaps[i] / g).toFixed(1)}`).join(', ');
console.log(`  each cut: ${ratios}; 32 pieces: ${32 * 3} straight lines, at most ${fmtGap(gaps[5])} px off`);

// S11: four cubics for a circle, handles κ = 4/3·(√2 − 1) × radius: the midpoint is on it, elsewhere it bulges out.
let tMax = 0;
for (let i = 0; i <= 5000; i++) if (circleRadiusAt(i / 10000) > circleRadiusAt(tMax)) tMax = i / 10000;
const bulge = circleRadiusAt(tMax) - 1;
const at = `${num(deg(circleAngleAt(tMax)), 1)}° and ${num(deg(circleAngleAt(1 - tMax)), 1)}°`;
console.log('S11 · almost a circle');
const midR = circleRadiusAt(0.5).toFixed(6);
console.log(`  handles κ = ${KAPPA.toFixed(4)} × radius; radius at each quarter's midpoint: ${midR}`);
console.log(`  bulges out by at most ${(bulge * 100).toFixed(3)}% (at ${at} of each quarter)`);
console.log(`  radius 1,920 px → off by ${(bulge * 1920).toFixed(2)} px`);

// S14: CSS's ease = cubic-bezier(0.25, 0.1, 0.25, 1): how much is done at a quarter and at half of the time.
const ease = (x: number) => `${Math.round(cssTiming(...EASES.ease, x) * 100)}%`;
console.log('S14 · ease');
const css = `cubic-bezier(${EASES.ease.join(', ')})`;
console.log(`  ${css}: ${ease(0.25)} done at a quarter of the time, ${ease(0.5)} at half`);

// S15 (the next episode's teaser): from the top of a flipped cycloid (wheel radius 1) to its bottom, π across and 2
// down: the cycloid takes π·√(1/g), the straight ramp √(π² + 4)·√(1/g).
const race = Math.PI / Math.sqrt(Math.PI ** 2 + 4);
console.log('S15 · next: the cycloid');
console.log(`  the cycloid arrives in ${Math.round(race * 100)}% of the straight ramp's time`);
