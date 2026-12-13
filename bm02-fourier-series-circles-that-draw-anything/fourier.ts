// Beauty of Math: Fourier series kit (BM02 on). Pure math, no runtime imports, so Node scripts can load it with
// `--experimental-strip-types` (sonify.mjs uses it for the Short's sound).
//
// A closed path in the plane is a list of complex numbers z(t), t from 0 to 1. Its Fourier series writes it as a sum
// of rotating arrows ("circles"): z(t) = Σ c_k · e^(2πi·k·t), arrow k turning k times per lap (negative k turns the
// other way). The coefficients c_k come from the discrete Fourier transform of evenly spaced samples of the path.

export type Pt = [number, number];
/** One circle: turns `k` times per lap, radius `amp`, starting angle `phase` (radians). */
export type Term = {k: number; re: number; im: number; amp: number; phase: number};

const TAU = 2 * Math.PI;

/** Smooths a polyline through its points (centripetal-ish Catmull–Rom, open ends). */
export function catmullRom(points: Pt[], perSeg = 24): Pt[] {
	const out: Pt[] = [];
	const p = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
	for (let i = 0; i < points.length - 1; i++) {
		const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
		for (let s = 0; s < perSeg; s++) {
			const t = s / perSeg;
			const t2 = t * t;
			const t3 = t2 * t;
			const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
			out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
		}
	}
	out.push(points[points.length - 1]);
	return out;
}

/** `n` points evenly spaced by arc length along a closed path. */
export function resample(path: Pt[], n: number): Pt[] {
	const pts = [...path, path[0]];
	const seg: number[] = [];
	let total = 0;
	for (let i = 1; i < pts.length; i++) {
		const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
		seg.push(d);
		total += d;
	}
	const out: Pt[] = [];
	let i = 0;
	let acc = 0;
	for (let j = 0; j < n; j++) {
		const target = (j / n) * total;
		while (i < seg.length - 1 && acc + seg[i] < target) acc += seg[i++];
		const u = seg[i] === 0 ? 0 : (target - acc) / seg[i];
		out.push([pts[i][0] + u * (pts[i + 1][0] - pts[i][0]), pts[i][1] + u * (pts[i + 1][1] - pts[i][1])]);
	}
	return out;
}

/** The discrete Fourier transform of a closed path: every circle, largest first (k = 0, the centre, excluded). */
export function dft(points: Pt[]): {center: Pt; terms: Term[]} {
	const N = points.length;
	const terms: Term[] = [];
	let center: Pt = [0, 0];
	for (let k = -Math.floor(N / 2); k < Math.ceil(N / 2); k++) {
		let re = 0;
		let im = 0;
		for (let n = 0; n < N; n++) {
			const a = (-TAU * k * n) / N;
			const [x, y] = points[n];
			re += x * Math.cos(a) - y * Math.sin(a);
			im += x * Math.sin(a) + y * Math.cos(a);
		}
		re /= N;
		im /= N;
		if (k === 0) center = [re, im];
		else terms.push({k, re, im, amp: Math.hypot(re, im), phase: Math.atan2(im, re)});
	}
	terms.sort((p, q) => q.amp - p.amp);
	return {center, terms};
}

/** The chain of arm joints at time t (0…1 per lap) using the first `count` circles; the last joint is the pen. */
export function chain(center: Pt, terms: Term[], t: number, count: number): Pt[] {
	const joints: Pt[] = [center];
	let [x, y] = center;
	const n = Math.min(count, terms.length);
	for (let i = 0; i < n; i++) {
		const {k, amp, phase} = terms[i];
		const a = TAU * k * t + phase;
		x += amp * Math.cos(a);
		y += amp * Math.sin(a);
		joints.push([x, y]);
	}
	return joints;
}

/** Just the pen position (the sum of the first `count` circles) at time t. */
export function pen(center: Pt, terms: Term[], t: number, count: number): Pt {
	let [x, y] = center;
	const n = Math.min(count, terms.length);
	for (let i = 0; i < n; i++) {
		const {k, amp, phase} = terms[i];
		const a = TAU * k * t + phase;
		x += amp * Math.cos(a);
		y += amp * Math.sin(a);
	}
	return [x, y];
}

/** Count can be fractional: the next circle fades in (its radius grows from 0), so adding circles never jumps. */
export function penSmooth(center: Pt, terms: Term[], t: number, count: number): Pt {
	const whole = Math.floor(count);
	const [x, y] = pen(center, terms, t, whole);
	const frac = count - whole;
	if (frac <= 0 || whole >= terms.length) return [x, y];
	const {k, amp, phase} = terms[whole];
	const a = TAU * k * t + phase;
	return [x + frac * amp * Math.cos(a), y + frac * amp * Math.sin(a)];
}

// ---------- the series' π: one continuous pen stroke ----------
// Drawn in a box from −1 to 1 (y up). The pen goes along the top bar, down each leg and back up (the drawing retraces
// its strokes, like tracing a letter with a pen without lifting it), and returns to its start: a closed path.
const barY = (x: number) => 0.6 + 0.045 * x + 0.07 * Math.cos((Math.PI * x) / 2.1);
const bar = (x0: number, x1: number, n = 12): Pt[] => Array.from({length: n + 1}, (_, i) => {
	const x = x0 + ((x1 - x0) * i) / n;
	return [x, barY(x)] as Pt;
});
const LEFT_LEG: Pt[] = catmullRom([[-0.4, barY(-0.4)], [-0.41, 0.25], [-0.45, -0.2], [-0.53, -0.58], [-0.66, -0.82], [-0.8, -0.86]], 16);
const RIGHT_LEG: Pt[] = catmullRom([[0.36, barY(0.36)], [0.35, 0.2], [0.36, -0.3], [0.41, -0.62], [0.52, -0.8], [0.66, -0.84], [0.78, -0.76], [0.84, -0.62]], 16);
const rev = (p: Pt[]) => [...p].reverse();
const STROKE: Pt[] = [
	...bar(-0.95, -0.4),
	...LEFT_LEG,
	...rev(LEFT_LEG),
	...bar(-0.4, 0.36),
	...RIGHT_LEG,
	...rev(RIGHT_LEG),
	...bar(0.36, 0.95),
	...rev(bar(-0.95, 0.95, 30)),
];

/** The π path, 1024 points evenly spaced, and its Fourier series. */
export const PI_POINTS: Pt[] = resample(STROKE, 1024);
export const PI_FOURIER = dft(PI_POINTS);

// ---------- BM01's 3:2 Lissajous curve, as circles ----------
// x = sin 3t, y = sin 2t is exactly four circles, all radius ½, speeds +3, −3, +2, −2 (every other circle is 0).
const TAU_ = 2 * Math.PI;
export const LISSAJOUS_32_POINTS: Pt[] = Array.from({length: 256}, (_, n) => {
	const t = (TAU_ * n) / 256;
	return [Math.sin(3 * t), Math.sin(2 * t)] as Pt;
});
export const LISSAJOUS_32_FOURIER = dft(LISSAJOUS_32_POINTS);
