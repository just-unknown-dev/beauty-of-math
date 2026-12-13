// BM10's pure maths: rose curves r = cos(kθ). Node-loadable (no runtime imports), so scripts can share it.
//
// A point on the rose at angle θ sits at distance r = cos(kθ) along the ray at θ. When r is negative the point is
// on the opposite side of the centre ("walking backwards"). Whole k: odd → k petals, closed after half a turn; even
// → 2k petals, closed after a full turn. k = p/q in lowest terms: both odd → p petals after q half turns; otherwise
// 2p petals after q full turns. Every rose is two half-length arrows: ½·e^(i(k+1)θ) + ½·e^(−i(k−1)θ).

/** A complex number as [re, im] (as euler.ts in BM09). */
export type Cx = readonly [number, number];

const TAU = 2 * Math.PI;

/** The signed distance r = cos(kθ). */
export const roseR = (k: number, theta: number): number => Math.cos(k * theta);

/** The point at angle θ: r·(cos θ, sin θ), with r signed (negative r lands on the opposite side). */
export const rosePt = (k: number, theta: number): Cx => {
	const r = Math.cos(k * theta);
	return [r * Math.cos(theta), r * Math.sin(theta)];
};

export type RoseSample = {theta: number; r: number; z: Cx};

/** n + 1 samples of the rose from θ0 to θ1 (radians), each with its signed r. */
export function roseSamples(k: number, theta0: number, theta1: number, n: number): RoseSample[] {
	const out: RoseSample[] = [];
	for (let i = 0; i <= n; i++) {
		const theta = theta0 + ((theta1 - theta0) * i) / n;
		const r = Math.cos(k * theta);
		out.push({theta, r, z: [r * Math.cos(theta), r * Math.sin(theta)]});
	}
	return out;
}

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

export type RoseRule = {p: number; q: number; petals: number; bothOdd: boolean; halfTurns: number; turns: number; closeAt: number};

/**
 * The petal rule for k = p/q (reduced to lowest terms): both odd → p petals, the curve closes after q half turns;
 * otherwise 2p petals after q full turns (2q half turns). `closeAt` is that angle in radians.
 */
export function roseRule(p: number, q = 1): RoseRule {
	const g = gcd(p, q);
	const pp = p / g;
	const qq = q / g;
	const bothOdd = pp % 2 === 1 && qq % 2 === 1;
	const halfTurns = bothOdd ? qq : 2 * qq;
	return {p: pp, q: qq, petals: bothOdd ? pp : 2 * pp, bothOdd, halfTurns, turns: halfTurns / 2, closeAt: halfTurns * Math.PI};
}

/** Petal count for a whole k (odd k → k, even k → 2k). */
export const petalCount = (k: number): number => (k % 2 === 1 ? k : 2 * k);

/** Each petal's angular width, 180°/k, in radians. */
export const petalWidth = (k: number): number => Math.PI / k;

/**
 * Petal tips (where |r| = 1, every 180°/k of θ) reached for θ in [0, θ1]: the θ of each tip, its sign and the
 * direction it points to (0…2π), in drawing order.
 */
export function petalTips(k: number, theta1: number): {theta: number; sign: 1 | -1; dir: number}[] {
	const out: {theta: number; sign: 1 | -1; dir: number}[] = [];
	for (let m = 0; (m * Math.PI) / k <= theta1 + 1e-9; m++) {
		const theta = (m * Math.PI) / k;
		const sign: 1 | -1 = m % 2 === 0 ? 1 : -1;
		let dir = sign > 0 ? theta : theta + Math.PI;
		dir = ((dir % TAU) + TAU) % TAU;
		out.push({theta, sign, dir});
	}
	return out;
}

/**
 * Distinct petals completed while θ ran from θ0 to θ (a petal counts once θ is 90°/k past its tip, so start θ0 at
 * −90°/k to count the first petal whole). Retraced petals count once.
 */
export function petalsDrawn(k: number, theta0: number, theta: number): number {
	const dirs: number[] = [];
	const end = theta - Math.PI / (2 * k) + 1e-9;
	for (let m = Math.ceil((theta0 * k) / Math.PI - 1e-9); (m * Math.PI) / k <= end; m++) {
		const t = (m * Math.PI) / k;
		let dir = m % 2 === 0 ? t : t + Math.PI;
		dir = ((dir % TAU) + TAU) % TAU;
		if (!dirs.some((d) => Math.min(Math.abs(d - dir), TAU - Math.abs(d - dir)) < 1e-6)) dirs.push(dir);
	}
	return dirs.length;
}

/** One petal's area, π/(4k): exactly half its slice. */
export const petalArea = (k: number): number => Math.PI / (4 * k);
/** The slice (sector of the unit circle) a petal sits in: 180°/k wide, area π/(2k). */
export const sliceArea = (k: number): number => Math.PI / (2 * k);
/** The fraction of the unit circle a whole-k rose covers: ½ for even k, ¼ for odd k. */
export const areaFraction = (k: number): number => (petalCount(k) * petalArea(k)) / Math.PI;

/**
 * The two arrows whose sum is the rose point at θ: the first ½·e^(i(k+1)θ) (turning forwards, k + 1 times as fast as
 * the ray), the second ½·e^(−i(k−1)θ) (backwards, k − 1 times as fast). Returns [first, second, tip = first + second].
 */
export function twoArms(k: number, theta: number): [Cx, Cx, Cx] {
	const a: Cx = [0.5 * Math.cos((k + 1) * theta), 0.5 * Math.sin((k + 1) * theta)];
	const b: Cx = [0.5 * Math.cos((k - 1) * theta), -0.5 * Math.sin((k - 1) * theta)];
	return [a, b, [a[0] + b[0], a[1] + b[1]]];
}

export type Spiro = {
	/** Ring radius 1; the wheel's radius and the pen's distance from the wheel's centre. */
	wheel: number;
	pen: number;
	/** The wheel's centre (on a circle of radius 1 − wheel). */
	centre: Cx;
	/** How far the wheel itself has turned (radians, negative = clockwise), for drawing its teeth/spokes. */
	spin: number;
	/** The pen (= the rose point at θ = t/(k + 1), scaled by the rose size). */
	penAt: Cx;
	/** The rose's size as a fraction of the ring: 2·(1 − wheel) = (k − 1)/k. */
	size: number;
};

/**
 * A toothed wheel rolling inside a ring of radius 1 (a hypotrochoid) set up to draw the k-petal rose: wheel radius
 * (k + 1)/(2k), pen (k − 1)/(2k) from the wheel's centre, the same as the wheel centre's distance from the middle.
 * `t` is the angle of the wheel's centre around the ring (the rose's θ is t/(k + 1)).
 */
export function spiro(k: number, t: number): Spiro {
	const wheel = (k + 1) / (2 * k);
	const arm = 1 - wheel;
	const pen = arm;
	const centre: Cx = [arm * Math.cos(t), arm * Math.sin(t)];
	// rolling without slipping inside the ring: the wheel turns by −(arm/wheel)·t relative to the fixed frame
	const spin = -(arm / wheel) * t;
	const penAt: Cx = [centre[0] + pen * Math.cos(spin), centre[1] + pen * Math.sin(spin)];
	return {wheel, pen, centre, spin, penAt, size: 2 * arm};
}

/** A general wheel (radius w) in a ring of radius 1 with the pen d from its centre, at centre angle t. */
export function hypotrochoid(w: number, d: number, t: number): {centre: Cx; spin: number; penAt: Cx} {
	const arm = 1 - w;
	const centre: Cx = [arm * Math.cos(t), arm * Math.sin(t)];
	const spin = -(arm / w) * t;
	return {centre, spin, penAt: [centre[0] + d * Math.cos(spin), centre[1] + d * Math.sin(spin)]};
}

/**
 * A Maurer rose: points on r = sin(nθ) at θ = 0°, d°, 2d°, …, (count − 1)·d° (count 361 by default), to be joined
 * in order by straight lines.
 */
export function maurer(n: number, d: number, count = 361): Cx[] {
	const out: Cx[] = [];
	for (let m = 0; m < count; m++) {
		const theta = (((m * d) % 360) * Math.PI) / 180;
		const r = Math.sin(n * theta);
		out.push([r * Math.cos(theta), r * Math.sin(theta)]);
	}
	return out;
}

/** The square root of two's near-fractions: the rose each looks like, when it closes, and how far √2's curve then is from its start. */
export const SQRT2_NEAR = [
	{p: 7, q: 5, petals: 7, turns: 2.5, miss: 0.0248},
	{p: 17, q: 12, petals: 34, turns: 12, miss: 0.0171},
	{p: 41, q: 29, petals: 41, turns: 14.5, miss: 0.0007},
	{p: 99, q: 70, petals: 198, turns: 70, miss: 0.0005},
] as const;

/** How far the k-rose's point at θ is from its starting point (1, 0). */
export const missFromStart = (k: number, theta: number): number => {
	const z = rosePt(k, theta);
	return Math.hypot(z[0] - 1, z[1]);
};

/** "3/2" or "4" (no reduction). */
export const fmtFrac = (p: number, q = 1): string => (q === 1 ? `${p}` : `${p}/${q}`);
