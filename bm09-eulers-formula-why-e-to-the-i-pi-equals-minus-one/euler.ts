// Euler's formula (BM09 on): complex numbers as points on a plane, e^(iθ) on the unit circle, and the three roads to
// e^(iπ) = −1 that the episode draws: the sideways push (speed = i × position), the n-step product (1 + iθ/n)^n and the
// power series Σ (iθ)^k / k!. Pure math with no React, so Node scripts (the Short's sonify) can import it.

/** A complex number [re, im]. */
export type Cx = readonly [number, number];

export const ONE: Cx = [1, 0];
export const I: Cx = [0, 1];
export const MINUS_ONE: Cx = [-1, 0];
export const ZERO: Cx = [0, 0];

export const add = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
export const scale = (a: Cx, s: number): Cx => [a[0] * s, a[1] * s];
export const mul = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const div = (a: Cx, b: Cx): Cx => {
	const d = b[0] * b[0] + b[1] * b[1];
	return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
/** Length (distance from 0). */
export const abs = (a: Cx): number => Math.hypot(a[0], a[1]);
/** Angle from the positive real axis, −π…π (counterclockwise positive). */
export const arg = (a: Cx): number => Math.atan2(a[1], a[0]);
export const dist = (a: Cx, b: Cx): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lerpCx = (a: Cx, b: Cx, t: number): Cx => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** r·e^(iθ). */
export const polar = (r: number, theta: number): Cx => [r * Math.cos(theta), r * Math.sin(theta)];
/** e^(iθ) = cos θ + i sin θ: the point at angle θ on the unit circle. */
export const expi = (theta: number): Cx => [Math.cos(theta), Math.sin(theta)];
/** e^z for any complex z = e^a · e^(ib). */
export const cexp = (z: Cx): Cx => polar(Math.exp(z[0]), z[1]);
/** Whole-number power by repeated multiplication (exact steps, as the episode multiplies). */
export function cpow(z: Cx, n: number): Cx {
	let out: Cx = ONE;
	for (let k = 0; k < n; k++) out = mul(out, z);
	return out;
}

/** e^(iπ)'s neighbours: i^i = e^(−π/2) (its main value; going round the circle k more times gives e^(−π/2 − 2πk)). */
export const I_TO_I = Math.exp(-Math.PI / 2);
export const iToIValue = (k: number) => Math.exp(-Math.PI / 2 - 2 * Math.PI * k);

// ── Road 1: the sideways push ─────────────────────────────────────────────────────────────────────────────────────

/**
 * Euler-method steps of z' = c·z from z0 (c = 1: ordinary growth along the line; c = i: the push is a quarter turn
 * from the position, so the point goes round a circle). Returns n + 1 points over a time T. With small dt the c = i path
 * spirals out very slightly (each step is a little longer than the radius): use `expi` for the exact circle and this
 * only to show the idea with visible steps.
 */
export function pushPath(c: Cx, z0: Cx, T: number, n: number): Cx[] {
	const out: Cx[] = [z0];
	const dt = T / n;
	let z = z0;
	for (let k = 0; k < n; k++) {
		z = add(z, scale(mul(c, z), dt));
		out.push(z);
	}
	return out;
}

// ── Road 2: (1 + iθ/n)^n ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * (1 + iθ/n)^k for k = 0…n: start at 1 and multiply n times by the same step 1 + iθ/n (a number a little longer than
 * one, turned by atan(θ/n)). θ = π: n = 1 lands at 1 + 3.14i, n = 2 at −1.47 + 3.14i, n = 4 at −2.32 + 1.20i, n = 10 at
 * −1.59 + 0.16i, n = 100 at −1.05 + 0.001i (within 0.051 of −1), n = 1,000 is 0.0049 from −1.
 */
export function stepPath(theta: number, n: number): Cx[] {
	const step: Cx = [1, theta / n];
	const out: Cx[] = [ONE];
	let z: Cx = ONE;
	for (let k = 0; k < n; k++) {
		z = mul(z, step);
		out.push(z);
	}
	return out;
}

/** A point part-way along a polyline: u in 0…pts.length − 1 (fractional = between two points). */
export function pathAt(pts: readonly Cx[], u: number): Cx {
	const last = pts.length - 1;
	if (u <= 0) return pts[0];
	if (u >= last) return pts[last];
	const k = Math.floor(u);
	return lerpCx(pts[k], pts[k + 1], u - k);
}

/** (1 + 1/n)^n: a dollar at 100% a year, paid in n parts (1 → 2, 2 → 2.25, 12 → 2.613, 365 → 2.7146). */
export const compound = (n: number): number => (1 + 1 / n) ** n;

/** The balance after each of the n payments: n + 1 values from 1 to (1 + 1/n)^n. */
export function compoundSteps(n: number): number[] {
	const out = [1];
	for (let k = 1; k <= n; k++) out.push(out[k - 1] * (1 + 1 / n));
	return out;
}

// ── Road 3: the power series ──────────────────────────────────────────────────────────────────────────────────────

/** Terms (iθ)^k / k! for k = 0…K−1. For θ = π their lengths are 1, 3.14, 4.93, 5.17, 4.06, 2.55, 1.34, 0.60, 0.24, … */
export function seriesTerms(theta: number, K: number): Cx[] {
	const out: Cx[] = [];
	let t: Cx = ONE;
	for (let k = 0; k < K; k++) {
		if (k > 0) t = mul(t, [0, theta / k]);
		out.push(t);
	}
	return out;
}

/** Partial sums: S_0 = 0, S_k = the first k terms added (the corners of the arrow chain). S_k → e^(iθ). */
export function seriesPartials(theta: number, K: number): Cx[] {
	const terms = seriesTerms(theta, K);
	const out: Cx[] = [ZERO];
	for (const t of terms) out.push(add(out[out.length - 1], t));
	return out;
}

/** Real-valued series for e^x (x real): 1 + x + x²/2 + x³/6 + … partial sums S_0…S_K. */
export function realSeriesPartials(x: number, K: number): number[] {
	const out = [0];
	let t = 1;
	for (let k = 0; k < K; k++) {
		if (k > 0) t *= x / k;
		out.push(out[out.length - 1] + t);
	}
	return out;
}

/** k! for small k. */
export function factorial(k: number): number {
	let f = 1;
	for (let j = 2; j <= k; j++) f *= j;
	return f;
}

// ── Payoffs ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The n solutions of z^n = 1, starting at 1 and going counterclockwise (corners of a regular n-gon). */
export function rootsOfUnity(n: number): Cx[] {
	const out: Cx[] = [];
	for (let k = 0; k < n; k++) out.push(expi((2 * Math.PI * k) / n));
	return out;
}

// ── Text ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const MINUS = '−';

/** A real number with a true minus sign and fixed decimals ("−1.47"); −0.00 prints as "0.00". */
export function fmtNum(x: number, d = 2): string {
	const s = Math.abs(x).toFixed(d);
	return x < 0 && Number(s) !== 0 ? MINUS + s : s;
}

/**
 * A complex number for the screen: "−1.47 + 3.14i", "2i", "−1". With `compact`, a zero part (at this precision) is
 * dropped and a unit imaginary part prints as "i".
 */
export function fmtCx(z: Cx, d = 2, compact = false): string {
	const re = fmtNum(z[0], d);
	const imAbs = Math.abs(z[1]).toFixed(d);
	const reZero = Number(Math.abs(z[0]).toFixed(d)) === 0;
	const imZero = Number(imAbs) === 0;
	if (compact) {
		const imTxt = Number(imAbs) === 1 ? 'i' : `${Number(imAbs)}i`;
		const reTxt = `${Number(Math.abs(z[0]).toFixed(d)) * (z[0] < 0 ? -1 : 1)}`.replace('-', MINUS);
		if (imZero) return reTxt;
		if (reZero) return (z[1] < 0 ? MINUS : '') + imTxt;
		return `${reTxt} ${z[1] < 0 ? MINUS : '+'} ${imTxt}`;
	}
	return `${re} ${z[1] < 0 && !imZero ? MINUS : '+'} ${imAbs}i`;
}

/** Degrees, for labels. */
export const deg = (rad: number): number => (rad * 180) / Math.PI;
