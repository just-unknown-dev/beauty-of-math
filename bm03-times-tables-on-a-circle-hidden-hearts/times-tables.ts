// Beauty of Math · times tables on a circle (BM03 on). Pure math, no React and no runtime imports: Node loads it with
// type stripping (sonify.mjs), and the scenes import it.
//
// Layout: N points on a unit circle, number 0 at the bottom (angle PSI = −π/2), counting counterclockwise (up the right
// side). The line for number n runs from n to m·n. A number's angle is PSI + 2π·x/N for any real x, so m·n never needs
// a remainder: the angle wraps round by itself. With this layout the ×2 heart stands upright, its dent at the top.

export type Pt = [number, number];
export type Term = {k: number; re: number; im: number; amp: number; phase: number};

export const TAU = 2 * Math.PI;
export const PSI = -Math.PI / 2;

/** Angle (radians, y up) of number x on a circle of N points. */
export const angleOf = (x: number, N: number, psi = PSI): number => psi + (TAU * x) / N;

/** Unit-circle position of number x (y up). */
export function pointOf(x: number, N: number, psi = PSI): Pt {
	const a = angleOf(x, N, psi);
	return [Math.cos(a), Math.sin(a)];
}

/** The line for number n: from n to m·n. */
export const chordOf = (n: number, N: number, m: number, psi = PSI): [Pt, Pt] => [pointOf(n, N, psi), pointOf(m * n, N, psi)];

/**
 * Where the line for number x touches the curve (its pivot): (m·P + Q)/(m + 1), the one point of the moving line with no
 * sideways speed (P moves at speed 1, Q at speed m, in opposite directions across the line). For ×2: a third of the way
 * from P.
 */
export function pivotOf(x: number, N: number, m: number, psi = PSI): Pt {
	const [px, py] = pointOf(x, N, psi);
	const [qx, qy] = pointOf(m * x, N, psi);
	return [(m * px + qx) / (m + 1), (m * py + qy) / (m + 1)];
}

/** The envelope (the curve every line touches), sampled along numbers from → to (default the whole lap). */
export function envelope(N: number, m: number, samples = 720, psi = PSI, from = 0, to = N): Pt[] {
	return Array.from({length: samples + 1}, (_, i) => pivotOf(from + ((to - from) * i) / samples, N, m, psi));
}

/** The cusps of the ×m curve (whole m ≥ 2): m − 1 of them, at radius (m − 1)/(m + 1). */
export function cusps(m: number, psi = PSI): Pt[] {
	const k = Math.round(m) - 1;
	const r = k / (k + 2);
	return Array.from({length: Math.max(0, k)}, (_, j) => {
		const phi = (Math.PI * (2 * j + 1)) / k;
		const z = [Math.cos(phi), Math.sin(phi)];
		// e^(iψ)·(m e^(iφ) + e^(imφ))/(m + 1) with e^(i(m−1)φ) = −1 → e^(iψ)·e^(iφ)·(m − 1)/(m + 1)
		return [r * (z[0] * Math.cos(psi) - z[1] * Math.sin(psi)), r * (z[0] * Math.sin(psi) + z[1] * Math.cos(psi))] as Pt;
	});
}

/**
 * The ×m curve as two spinning circles (as the video draws it, t in laps): speed 1 with size m/(m + 1), and speed
 * m with size 1/(m + 1). The pen then follows the envelope, starting at number 0's pivot.
 */
export function timesTerms(m: number, psi = PSI): Term[] {
	const mk = (k: number, amp: number): Term => ({k, amp, phase: psi, re: amp * Math.cos(psi), im: amp * Math.sin(psi)});
	return [mk(1, m / (m + 1)), mk(m, 1 / (m + 1))];
}

/**
 * Rolling coin (whole m ≥ 2): a coin of radius 1/(m + 1) rolls without slipping round a fixed coin of radius
 * (m − 1)/(m + 1), both centred so that a point on the rolling coin's rim traces exactly the ×m curve. `s` is the trip
 * (0 → 1 = once round). Returns the rolling coin's centre, the pen on its rim, the coin's own spin (radians; m·2π per
 * trip, so an equal coin spins twice), and the number whose line the pen is touching.
 */
export function rollingCoin(m: number, s: number, psi = PSI, N = 200): {center: Pt; pen: Pt; spin: number; fixedR: number; coinR: number; x: number} {
	const rot = psi + Math.PI / (m - 1);
	const a = TAU * s;
	const R = m / (m + 1);
	const r = 1 / (m + 1);
	const center: Pt = [R * Math.cos(a + rot), R * Math.sin(a + rot)];
	const spin = m * a;
	const pen: Pt = [center[0] - r * Math.cos(spin + rot), center[1] - r * Math.sin(spin + rot)];
	// pen = envelope at angle φ = a + π/(m − 1), i.e. number x = N·φ/2π
	const x = (N * (a + Math.PI / (m - 1))) / TAU;
	return {center, pen, spin, fixedR: (m - 1) / (m + 1), coinR: r, x};
}

/** A ray bouncing inside the unit circle: it hits P travelling in direction d; returns the bounced direction and next hit. */
export function bounce(P: Pt, d: Pt): {dir: Pt; hit: Pt} {
	const dot = d[0] * P[0] + d[1] * P[1];
	const dir: Pt = [d[0] - 2 * dot * P[0], d[1] - 2 * dot * P[1]];
	const t = -2 * (P[0] * dir[0] + P[1] * dir[1]);
	return {dir, hit: [P[0] + t * dir[0], P[1] + t * dir[1]]};
}

/** The Mandelbrot set's main body, c = e^(it)/2 − e^(2it)/4 (t: 0 → 1 per lap); its cusp is at c = ¼. */
export function mandelCardioid(t: number): Pt {
	const a = TAU * t;
	return [Math.cos(a) / 2 - Math.cos(2 * a) / 4, Math.sin(a) / 2 - Math.sin(2 * a) / 4];
}
/** The same outline as two spinning circles: radius ½ at speed 1, radius ¼ at speed 2 (minus sign = phase π). */
export const MANDEL_TERMS: Term[] = [
	{k: 1, amp: 0.5, phase: 0, re: 0.5, im: 0},
	{k: 2, amp: 0.25, phase: Math.PI, re: -0.25, im: 0},
];

/**
 * Mandelbrot escape time for c = (cx, cy): iterate z → z² + c from 0. Returns −1 if it stays bounded for maxIter steps
 * (inside the set), otherwise a smooth escape count.
 */
export function mandelEscape(cx: number, cy: number, maxIter = 200): number {
	// Skip the main cardioid and the period-2 bulb (they are inside).
	const q = (cx - 0.25) * (cx - 0.25) + cy * cy;
	if (q * (q + (cx - 0.25)) <= 0.25 * cy * cy) return -1;
	if ((cx + 1) * (cx + 1) + cy * cy <= 1 / 16) return -1;
	let x = 0;
	let y = 0;
	for (let i = 0; i < maxIter; i++) {
		const x2 = x * x;
		const y2 = y * y;
		if (x2 + y2 > 256) return i + 1 - Math.log2(Math.log2(x2 + y2) / 2);
		y = 2 * x * y + cy;
		x = x2 - y2 + cx;
	}
	return -1;
}
