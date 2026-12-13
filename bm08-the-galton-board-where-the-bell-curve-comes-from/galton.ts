// Beauty of Math, Galton-board kit (BM08 on): pure math, no React, so Node scripts (the Short's sound, checks) can load it.
// A ball falls through `rows` rows of pins; at each pin it goes right with chance p (½ on a fair board), so it lands in
// slot k = the number of rights (0…rows). Heaps are simulated with a seeded generator, never typed.

/** n choose k (exact for the sizes used here). */
export function binom(n: number, k: number): number {
	if (k < 0 || k > n) return 0;
	let c = 1;
	for (let i = 0; i < Math.min(k, n - k); i++) c = (c * (n - i)) / (i + 1);
	return Math.round(c);
}

/** Row n of Pascal's triangle: the number of paths to each slot after n rows. */
export const pascalRow = (n: number): number[] => Array.from({length: n + 1}, (_, k) => binom(n, k));

/** The chance of slot k after n rows, right with chance p (log-space, fine for hundreds of rows). */
export function pmf(n: number, k: number, p = 0.5): number {
	if (k < 0 || k > n) return 0;
	let lg = 0;
	for (let i = 0; i < k; i++) lg += Math.log((n - i) / (i + 1));
	return Math.exp(lg + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** All slot chances after n rows. */
export const pmfRow = (n: number, p = 0.5): number[] => Array.from({length: n + 1}, (_, k) => pmf(n, k, p));

/** The normal (bell) curve with middle mu and spread sd. */
export const normalPdf = (x: number, mu: number, sd: number) => Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));

/** The bell curve matching n rows (middle n·p, spread √(n·p·(1−p))). */
export const boardCurve = (n: number, p = 0.5) => ({mu: n * p, sd: Math.sqrt(n * p * (1 - p))});

/** A seeded random generator in [0, 1) (mulberry32). */
export function rng(seedValue: number): () => number {
	let s = seedValue >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** N simulated balls: steps[i·rows + r] = 1 if ball i went right at row r; slot[i] = its number of rights. */
export type Balls = {N: number; rows: number; p: number; steps: Uint8Array; slot: Uint16Array};

export function simulateBalls(N: number, rows: number, seed: number, p = 0.5): Balls {
	const r = rng(seed);
	const steps = new Uint8Array(N * rows);
	const slot = new Uint16Array(N);
	for (let i = 0; i < N; i++) {
		let k = 0;
		for (let j = 0; j < rows; j++) {
			const s = r() < p ? 1 : 0;
			steps[i * rows + j] = s;
			k += s;
		}
		slot[i] = k;
	}
	return {N, rows, p, steps, slot};
}

/** Where ball i is after the first `r` rows (its count of rights so far). */
export function rightsAfter(balls: Balls, i: number, r: number): number {
	let k = 0;
	for (let j = 0; j < Math.min(r, balls.rows); j++) k += balls.steps[i * balls.rows + j];
	return k;
}

/** Ball i's choices as letters, e.g. "RLLRR…" (R = right). */
export const pathLetters = (balls: Balls, i: number): string[] => Array.from({length: balls.rows}, (_, j) => (balls.steps[i * balls.rows + j] ? 'R' : 'L'));

/** Slot counts of the first `count` balls (count is floored). */
export function binsAfter(balls: Balls, count: number): number[] {
	const out = new Array(balls.rows + 1).fill(0);
	const n = Math.max(0, Math.min(balls.N, Math.floor(count)));
	for (let i = 0; i < n; i++) out[balls.slot[i]]++;
	return out;
}

/**
 * How far a heap is from the prediction: the share of balls that would have to move to another slot to match it
 * exactly (total variation distance, 0–1).
 */
export function offBy(counts: number[], n: number, p = 0.5): number {
	const total = counts.reduce((a, b) => a + b, 0);
	if (total === 0) return 0;
	let tv = 0;
	for (let k = 0; k <= n; k++) tv += Math.abs((counts[k] ?? 0) / total - pmf(n, k, p));
	return tv / 2;
}

/** The distribution of the sum of two independent distributions (arrays of chances or counts, index = value offset). */
export function convolve(a: number[], b: number[]): number[] {
	const out = new Array(a.length + b.length - 1).fill(0);
	for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
	return out;
}

/** The distribution of a piece added to itself `times` times. */
export function sumOf(piece: number[], times: number): number[] {
	let d = [1];
	for (let i = 0; i < times; i++) d = convolve(d, piece);
	return d;
}

/** Ways to roll each sum with d dice: index 0 = sum d … index 5d = sum 6d (total 6^d). */
export const diceDist = (d: number): number[] => sumOf([1, 1, 1, 1, 1, 1], d);

/** Within ± w spreads of the middle: the board's share vs the bell curve's. */
export function withinSpreads(n: number, w: number, p = 0.5): {board: number; curve: number} {
	const {mu, sd} = boardCurve(n, p);
	let board = 0;
	for (let k = 0; k <= n; k++) if (Math.abs(k - mu) <= w * sd + 1e-9) board += pmf(n, k, p);
	// the normal curve's share within ± w: erf(w / √2)
	const erf = (x: number) => {
		const t = 1 / (1 + 0.3275911 * Math.abs(x));
		const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
		return x >= 0 ? y : -y;
	};
	return {board, curve: erf(w / Math.SQRT2)};
}
