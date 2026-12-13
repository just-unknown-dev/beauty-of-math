// BM06 · The Lorenz attractor: prints the numbers the video shows or says, scene by scene, computed with lorenz.ts
// (RK4 at dt = 0.005 in the model's own time units, as in the video). Takes about a second.
// Run it from this folder:
//   node --experimental-strip-types --no-warnings numbers.ts
import * as Lz from './lorenz.ts';

type V3 = Lz.V3;
const DT = 0.005;
const steps = (units: number) => Math.round(units / DT);
const heading = (title: string) => console.log(title);
const show = (label: string, value: string | number) => console.log(`  ${label}: ${value}`);
const point = (p: V3, d = 2) => `(${p.map((v) => v.toFixed(d)).join(', ')})`;
const pct = (v: number) => `${+(100 * v).toFixed(1)}%`;
const rho = (r: number): Lz.LorenzParams => ({...Lz.CLASSIC, rho: r});

/** The first time (interpolated) the gap between two paths passes 1. */
function passesOne(a: V3[], b: V3[]): number {
	let prev = Math.log10(Lz.dist(a[0], b[0]));
	for (let i = 1; i < a.length; i++) {
		const g = Math.log10(Lz.dist(a[i], b[i]));
		if (g >= 0 && prev < 0) return (i - 1 + -prev / (g - prev)) * DT;
		prev = g;
	}
	return NaN;
}

// One long run on the shape: 2,000 units of time from ON_SHAPE, a peak of z per loop (for S06, S07, S10 and S13).
const LONG = Lz.trajectory(Lz.ON_SHAPE, steps(2000));
const PEAKS = Lz.zPeaks(LONG, DT);
const LOOPS_PER_UNIT = PEAKS.length / 2000;

// S03: Lorenz's restart from a printout with fewer decimals, replayed on the three rules from ON_SHAPE.
heading('S03 · a coffee break');
const round = (p: V3, d: number) => p.map((v) => Math.round(v * 10 ** d) / 10 ** d) as V3;
const [six, three] = [round(Lz.ON_SHAPE, 6), round(Lz.ON_SHAPE, 3)];
show('ON_SHAPE to six decimals', point(six, 6));
const [run6, run3] = [Lz.trajectory(six, steps(12)), Lz.trajectory(three, steps(12))];
const split = run6.findIndex((p, i) => Lz.dist(p, run3[i]) > 1) * DT;
const apart = Lz.dist(six, three).toExponential(1);
show('rounded to three', `a gap of ${apart}; the runs are more than 1 apart at t = ${split.toFixed(1)}`);
show('0.506127 printed as 0.506', `1 part in ${Math.round(0.506127 / (0.506127 - 0.506)).toLocaleString('en-US')}`);

// S05: Lorenz's numbers.
heading('S05 · three rules');
show('σ, ρ, β', `${Lz.CLASSIC.sigma}, ${Lz.CLASSIC.rho}, ${Lz.CLASSIC.beta.toFixed(4)} (8/3)`);

// S06: which wing each loop is on (read at each peak of z), and how the wings take turns over 2,000 units.
heading('S06 · following the point');
show('wings from ON_SHAPE, first 10 units', Lz.wingWord(Lz.trajectory(Lz.ON_SHAPE, steps(10))).split('').join(' '));
const word = PEAKS.map((pk) => (pk.x >= 0 ? 'R' : 'L')).join('');
const switches = word.split('').filter((w, i) => i > 0 && w !== word[i - 1]).length / (word.length - 1);
const longest = Math.max(...(word.match(/R+|L+/g) ?? []).map((s) => s.length));
const perUnit = LOOPS_PER_UNIT.toFixed(2);
show('over 2,000 units', `${perUnit} loops per unit, ${pct(switches)} switch wing, longest run ${longest}`);

// S07: the eyes and the origin, all three unstable; how a path spirals out round an eye.
heading('S07 · two eyes');
const [eyeR, eyeL] = Lz.eyes();
show('eyes', `${point(eyeR)} and ${point(eyeL)}; the third is the origin`);
const e = Lz.eyeEigen();
const loop = (2 * Math.PI) / e.im;
const beside = `a loop takes ${loop.toFixed(3)}, × ${Math.exp(e.re * loop).toFixed(2)} wider`;
show('at an eye', `${e.re.toFixed(3)} ± ${e.im.toFixed(2)}i and ${e.real.toFixed(2)} (${beside})`);
// The origin: −β, and the roots of λ² + (σ + 1)λ − σ(ρ − 1) = 0; one is positive, so it's unstable too.
const {sigma, rho: heat, beta} = Lz.CLASSIC;
const root = Math.sqrt((sigma + 1) ** 2 + 4 * sigma * (heat - 1));
show('at the origin', [(root - sigma - 1) / 2, -beta, (-root - sigma - 1) / 2].map((v) => v.toFixed(2)).join(', '));
// The bright stretch in the video, 913 units on from ON_SHAPE: a run round the right eye, each pass down through
// z = 27. Then the same growth over 2,000 units: each loop's peak height above the eyes against the last one's.
const seg = Lz.trajectory(Lz.advance(Lz.ON_SHAPE, 182600), 2000);
const flips = seg.flatMap((p, i) => (i > 0 && Lz.wing(p) !== Lz.wing(seg[i - 1]) ? [i] : []));
const run = seg.slice(flips[0], flips[1]);
const passes = Lz.sectionCrossings(run.slice(20, -20), 27).map(([x, y]) => Lz.dist([x, y, 27], eyeR));
show('a run round the right eye, distance at z = 27', passes.map((d) => d.toFixed(2)).join(', '));
const growth = PEAKS.slice(1).flatMap((pk, i) => {
	const last = PEAKS[i];
	return Math.sign(pk.x) === Math.sign(last.x) ? [(pk.z - 27) / (last.z - 27)] : [];
});
const median = growth.sort((u, v) => u - v)[growth.length >> 1];
show('on the whole shape, a loop on the same wing', `× ${median.toFixed(2)} (median)`);

// S08: the dimension (Kaplan–Yorke): 2 + λ₁/|λ₃|, where λ₃ = −(σ + 1 + β) − λ₁, because the three exponents add up to
// the squeeze (S09) and the middle one is 0.
heading('S08 · never crossing');
const lambda = Lz.lyapunov();
show('fractal dimension', (2 + lambda / (Lz.contraction() + lambda)).toFixed(2));

// S09: every blob of starts shrinks by e^−(σ + 1 + β) in each unit of time.
heading('S09 · every start ends up here');
const squeeze = Lz.contraction();
show('σ + 1 + β', squeeze.toFixed(2));
show('a volume, per unit of time', `× e^-${squeeze.toFixed(2)} = × ${Math.exp(-squeeze).toExponential(1)}`);

// S10: two starts 10⁻⁶ apart (in x) at ON_SHAPE, and a start a million times closer (10⁻¹²).
// The description says about 0.906 per unit: longer fact-check runs gave 0.902 to 0.907 from different starts, and
// lorenz.ts's lyapunov() gives 0.908, which the video's chart uses.
heading('S10 · the butterfly effect');
const perLoop = Math.exp(lambda / LOOPS_PER_UNIT);
const doubling = `a gap doubles every ${(Math.LN2 / lambda).toFixed(2)} units, × ${perLoop.toFixed(2)} a loop`;
show('largest Lyapunov exponent', `${lambda.toFixed(3)} per unit (${doubling})`);
const A = Lz.trajectory(Lz.ON_SHAPE, steps(32));
const [x0, y0, z0] = Lz.ON_SHAPE;
const nudged = (gap: number) => Lz.trajectory([x0 + gap, y0, z0], steps(32));
const [t6, t9, t12] = [1e-6, 1e-9, 1e-12].map((gap) => passesOne(A, nudged(gap)));
show('gap passes 1, from 10^-6 / 10^-9 / 10^-12', `t = ${[t6, t9, t12].map((t) => t.toFixed(2)).join(' / ')}`);
const extra = Lz.zPeaks(A, DT).filter((pk) => pk.t > t6 && pk.t <= t12).length;
show('10^-12 instead of 10^-6, here', `+${(t12 - t6).toFixed(1)} units, +${extra} loops`);
const buys = Math.log(1e6) / lambda;
show('on average', `+${buys.toFixed(1)} units, +${Math.round(buys * LOOPS_PER_UNIT)} loops`);

// S11: 1,000 starts within 0.01 of ON_SHAPE (seed 7, as the video): tight, then spread over both wings.
heading('S11 · why forecasts run out');
/** The largest distance between two points of a cloud. */
const widest = (pts: V3[]) => {
	let most = 0;
	for (let i = 0; i < pts.length; i++) {
		for (let j = i + 1; j < pts.length; j++) most = Math.max(most, Lz.dist(pts[i], pts[j]));
	}
	return most;
};
let cloud = Lz.ball(1000, Lz.ON_SHAPE, 0.01, 7);
let now = 0;
const share: string[] = [];
for (const t of [4, 5, 6, 7, 8]) {
	cloud = Lz.advanceAll(cloud, steps(t - now));
	now = t;
	if (t === 4) show('width of the cloud at t = 4', widest(cloud).toFixed(2));
	share.push(pct(cloud.filter((p) => Lz.wing(p) === 1).length / cloud.length));
}
show('on the right wing at t = 4, 5, 6, 7, 8', share.join(', '));

// S12: the heating knob ρ. Each path starts at (1, 1, 1) and runs 50 units.
heading('S12 · turn up the heat');
for (const r of [0.5, 10, 20]) show(`ρ = ${r}, after 50 units`, point(Lz.advance([1, 1, 1], steps(50), DT, rho(r))));
show('ρ = 20, its first loops', Lz.wingWord(Lz.trajectory([1, 1, 1], steps(5), {k: rho(20)})).slice(0, 6));
show('the eyes stop holding at ρ', Lz.rhoHopf().toFixed(2));
/** The repeating loop at a high ρ: its wing letters after 50 units, starting where a run of L begins. */
const loopAt = (r: number, n: number) => {
	const settled = Lz.advance([1, 1, 1], steps(50), DT, rho(r));
	const w = Lz.wingWord(Lz.trajectory(settled, steps(4), {k: rho(r)}));
	const j = w.indexOf('RL') + 1;
	return w.slice(j, j + n);
};
show('ρ = 160 / ρ = 350, the loop repeats', `${loopAt(160, 4)} / ${loopAt(350, 2)}`);

// S13: each peak of z against the next (2,000 units): a thin tent, steeper than 1 at both ends.
heading('S13 · the rule inside');
const zs = PEAKS.map((pk) => pk.z);
const [zLo, zHi] = [Math.min(...zs), Math.max(...zs)];
show('peaks of z', `${zs.length.toLocaleString('en-US')}, from ${zLo.toFixed(1)} to ${zHi.toFixed(1)}`);
const tip = zs.slice(0, -1).reduce((best, _z, i) => (zs[i + 1] > zs[best + 1] ? i : best), 0);
show("the tent's tip, at peak", zs[tip].toFixed(2));
/** Least-squares slope of next peak against this peak, over the pairs where this peak is in [lo, hi]. */
const slope = (lo: number, hi: number) => {
	const pairs = zs.slice(0, -1).flatMap((z, i) => (z >= lo && z <= hi ? [[z, zs[i + 1]]] : []));
	const [mx, my] = [0, 1].map((k) => pairs.reduce((sum, pair) => sum + pair[k], 0) / pairs.length);
	const num = pairs.reduce((sum, [x, y]) => sum + (x - mx) * (y - my), 0);
	return num / pairs.reduce((sum, [x]) => sum + (x - mx) ** 2, 0);
};
show('slope within 1 of the low / high end', `${slope(zLo, zLo + 1).toFixed(2)} / ${slope(zHi - 1, zHi).toFixed(2)}`);

// S14: the code in the description: 40,000 plain (Euler) steps from (1, 1, 1), a dot at (300 + 12x, 580 − 11z).
heading('S14 · draw it yourself');
let p: V3 = [1, 1, 1];
const [xs, ys]: number[][] = [[], []];
for (let i = 0; i < 40000; i++) {
	p = Lz.euler(p, DT);
	xs.push(300 + p[0] * 12);
	ys.push(580 - p[2] * 11);
}
const span = (v: number[]) => `${Math.min(...v).toFixed(1)} to ${Math.max(...v).toFixed(1)} px`;
show('dots on the 600 × 600 canvas', `x ${span(xs)}, y ${span(ys)}`);
