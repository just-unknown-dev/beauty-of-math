// Beauty of Math, the logistic map (BM05 on): x → r·x·(1 − x), its orbits, cycles, the period-doubling cascade and the
// bifurcation diagram, and its link to the Mandelbrot set (c = r/2 − r²/4). Pure math (no React): the scenes, the
// Short's sound script (sonify.mjs, through Node's type stripping) and the checks all import this file.

export type Pt = [number, number];

/** One year: next = r·x·(1 − x). */
export const step = (r: number, x: number): number => r * x * (1 - x);

/** [x₀, x₁, …, xₙ]. */
export function orbit(r: number, x0: number, n: number): number[] {
	const o = [x0];
	let x = x0;
	for (let i = 0; i < n; i++) o.push((x = step(r, x)));
	return o;
}

/** The long-run cycle: `p` values in orbit order, after `warm` years from x0 (0.5 by default). */
export function cycle(r: number, p: number, warm = 20000, x0 = 0.5): number[] {
	let x = x0;
	for (let i = 0; i < warm; i++) x = step(r, x);
	const c: number[] = [];
	for (let i = 0; i < p; i++) c.push((x = step(r, x)));
	return c;
}

/** The period the orbit settles into (1, 2, 4, 3 …), or Infinity when it doesn't repeat (chaos) within maxP. */
export function periodOf(r: number, maxP = 256, warm = 100000, tol = 1e-7): number {
	let x = 0.4;
	for (let i = 0; i < warm; i++) x = step(r, x);
	const x0 = x;
	for (let p = 1; p <= maxP; p++) {
		x = step(r, x);
		if (Math.abs(x - x0) < tol) return p;
	}
	return Infinity;
}

/** The steady state, where next year equals this year (for r > 1). */
export const fixedPoint = (r: number): number => 1 - 1 / r;
/** The slope of the hump at x: r·(1 − 2x). At the fixed point it is 2 − r. */
export const slopeAt = (r: number, x: number): number => r * (1 - 2 * x);

/** The 2-cycle for 3 < r < 1 + √6 (exact): [low, high]. */
export function twoCycle(r: number): [number, number] {
	const s = Math.sqrt((r + 1) * (r - 3));
	return [(r + 1 - s) / (2 * r), (r + 1 + s) / (2 * r)];
}

/** Where the period doubles: 1 → 2 at 3, 2 → 4 at 1 + √6, then 8, 16, 32, 64, 128, 256. */
export const R_DOUBLINGS = [3, 1 + Math.sqrt(6), 3.5440903595519, 3.5644072660954, 3.5687594194, 3.5696916098, 3.5698912594, 3.569934019];
/** The end of the cascade: the onset of chaos. */
export const R_INF = 3.5699456718709449;
/** The period-3 window opens at 1 + √8. */
export const R_THREE = 1 + Math.sqrt(8);
/** Feigenbaum's δ (gap ratio) and α (the forks' height ratio). */
export const FEIGENBAUM = 4.66920160910299;
export const FEIGENBAUM_ALPHA = 2.50290787509589;

/** The same rule as z → z² + c (with z = r(½ − x)): c = r/2 − r²/4. r = 1 → ¼, 3 → −¾, 4 → −2. */
export const cOf = (r: number): number => r / 2 - (r * r) / 4;
/** The inverse for r ≥ 1. */
export const rOf = (c: number): number => 1 + Math.sqrt(1 - 4 * c);

/** At r = 4, x = sin²(πθ) and a year doubles θ (mod 1). */
export const xOfAngle = (theta: number): number => Math.sin(Math.PI * theta) ** 2;

/** Average stretch per year, as a log (Lyapunov exponent): ln 2 at r = 4, negative where the orbit settles. */
export function lyapunov(r: number, n = 20000, warm = 2000): number {
	let x = 0.3;
	for (let i = 0; i < warm; i++) x = step(r, x);
	let s = 0;
	for (let i = 0; i < n; i++) {
		x = step(r, x);
		s += Math.log(Math.max(1e-300, Math.abs(r * (1 - 2 * x))));
	}
	return s / n;
}

export type BifurcationOptions = {
	/** The window: r from r0 to r1 (left to right), x from x0 to x1 (bottom to top). */
	r0: number;
	r1: number;
	x0?: number;
	x1?: number;
	/** Histogram size (columns × rows). */
	cols: number;
	rows: number;
	/** Years run first to forget the start, then years plotted. */
	transient?: number;
	keep?: number;
	/** The map: the logistic map by default; S12 uses r·sin(πx)/4·… for its second hump. */
	map?: (r: number, x: number) => number;
	/** Start value(s) per column (more than one fills thin windows evenly). */
	starts?: number[];
};

/**
 * The bifurcation diagram as a hit histogram: for each column's r, the long-run values counted into rows.
 * Returns counts (cols × rows, row 0 at the top = x1) and the largest count.
 */
export function bifurcation(o: BifurcationOptions): {counts: Float32Array; max: number} {
	const {r0, r1, cols, rows, x0 = 0, x1 = 1, transient = 600, keep = 1200, map = step, starts = [0.5, 0.31, 0.77]} = o;
	const counts = new Float32Array(cols * rows);
	let max = 0;
	const per = Math.ceil(keep / starts.length);
	for (let c = 0; c < cols; c++) {
		const r = r0 + ((c + 0.5) / cols) * (r1 - r0);
		for (const s of starts) {
			let x = s;
			for (let i = 0; i < transient; i++) x = map(r, x);
			for (let i = 0; i < per; i++) {
				x = map(r, x);
				const row = Math.floor(((x1 - x) / (x1 - x0)) * rows);
				if (row < 0 || row >= rows) continue;
				const k = row * cols + c;
				const v = ++counts[k];
				if (v > max) max = v;
			}
		}
	}
	return {counts, max};
}
