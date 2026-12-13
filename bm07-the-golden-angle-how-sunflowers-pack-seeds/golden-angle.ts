// Beauty of Math, golden-angle kit (BM07 on): pure math, no React, so Node scripts (the Short's sound, checks) can load it.
// Vogel's sunflower (1979): seed n (n = 1, 2, 3, …) sits at angle n·α and radius c·√n. With α = the golden angle the
// seeds pack evenly at every size and the visible spirals come in Fibonacci pairs.

export type P2 = [number, number];
export type V3 = [number, number, number];

/** The golden ratio φ = (1 + √5)/2 = 1.6180340. */
export const PHI = (1 + Math.sqrt(5)) / 2;
/** The golden angle as a fraction of a turn: 1/φ² = 0.381966. */
export const GOLDEN_TURN = 1 / (PHI * PHI);
/** The golden angle: 360°/φ² = 360° − 360°/φ = 137.50776° (137° 30′ 27.95″). */
export const GOLDEN_DEG = 360 * GOLDEN_TURN;
/** The Lucas angle, 360°/(2 + φ) = 99.50°: the other, rarer angle plants (and bud models) settle on. */
export const LUCAS_DEG = 360 / (2 + PHI);
/** Nearest-neighbour spacing of a perfect honeycomb whose cells each have area π (the area per seed when c = 1). */
export const HEX = Math.sqrt((2 * Math.PI) / Math.sqrt(3));

const RAD = Math.PI / 180;

/** Seed n of Vogel's model in model units (radius √n), angle measured counterclockwise from +x. */
export const seed = (n: number, alphaDeg: number): P2 => {
	const r = Math.sqrt(n);
	const a = n * alphaDeg * RAD;
	return [r * Math.cos(a), r * Math.sin(a)];
};

/** Seeds 1…N as flat arrays (index n − 1), model units. */
export function seeds(N: number, alphaDeg: number): {xs: Float64Array; ys: Float64Array} {
	const xs = new Float64Array(N);
	const ys = new Float64Array(N);
	const a = alphaDeg * RAD;
	for (let n = 1; n <= N; n++) {
		const r = Math.sqrt(n);
		xs[n - 1] = r * Math.cos(n * a);
		ys[n - 1] = r * Math.sin(n * a);
	}
	return {xs, ys};
}

/** Fibonacci numbers F1 = 1, F2 = 1, 2, 3, 5, 8, … (FIB[0] = 1 = F1). */
export const FIB: number[] = (() => {
	const f = [1, 1];
	while (f.length < 40) f.push(f[f.length - 1] + f[f.length - 2]);
	return f;
})();

/** The first n terms of x's continued fraction [a0; a1, a2, …]. */
export function contFrac(x: number, n: number): number[] {
	const out: number[] = [];
	for (let i = 0; i < n; i++) {
		const a = Math.floor(x + 1e-12);
		out.push(a);
		const f = x - a;
		if (f < 1e-12) break;
		x = 1 / f;
	}
	return out;
}

/** The convergents p/q of a continued fraction. */
export function convergents(cf: number[]): [number, number][] {
	const out: [number, number][] = [];
	let [p0, q0, p1, q1] = [1, 0, cf[0], 1];
	out.push([p1, q1]);
	for (let i = 1; i < cf.length; i++) {
		const p = cf[i] * p1 + p0;
		const q = cf[i] * q1 + q0;
		out.push([p, q]);
		[p0, q0, p1, q1] = [p1, q1, p, q];
	}
	return out;
}

/** The golden angle's best fractions of a turn: 1/2, 1/3, 2/5, 3/8, 5/13, 8/21, … (as [p, q] and degrees). */
export const GOLDEN_FRACTIONS: {p: number; q: number; deg: number}[] = Array.from({length: 14}, (_, k) => {
	const p = FIB[k];
	const q = FIB[k + 2];
	return {p, q, deg: (360 * p) / q};
});

/**
 * Nearest-neighbour distance of every seed 1…N (model units; divide by HEX for "share of the honeycomb ideal").
 * A grid of buckets keeps it O(N), so it's fine to call every frame while the angle animates.
 */
export function nearestDist(N: number, alphaDeg: number, pts = seeds(N, alphaDeg)): {dist: Float64Array; other: Int32Array} {
	const {xs, ys} = pts;
	const R = Math.sqrt(N) + 1;
	const cell = 2.2;
	const G = Math.ceil((2 * R) / cell);
	const head = new Int32Array(G * G).fill(-1);
	const next = new Int32Array(N);
	const key = (x: number, y: number) => Math.min(G - 1, Math.max(0, Math.floor((x + R) / cell))) + G * Math.min(G - 1, Math.max(0, Math.floor((y + R) / cell)));
	for (let i = 0; i < N; i++) {
		const k = key(xs[i], ys[i]);
		next[i] = head[k];
		head[k] = i;
	}
	const dist = new Float64Array(N);
	const other = new Int32Array(N);
	for (let i = 0; i < N; i++) {
		const gx = Math.min(G - 1, Math.max(0, Math.floor((xs[i] + R) / cell)));
		const gy = Math.min(G - 1, Math.max(0, Math.floor((ys[i] + R) / cell)));
		let best = Infinity;
		let bj = -1;
		for (let ring = 1; ring <= G; ring++) {
			for (let yy = gy - ring; yy <= gy + ring; yy++) {
				if (yy < 0 || yy >= G) continue;
				for (let xx = gx - ring; xx <= gx + ring; xx++) {
					if (xx < 0 || xx >= G) continue;
					for (let j = head[xx + G * yy]; j !== -1; j = next[j]) {
						if (j === i) continue;
						const d = (xs[i] - xs[j]) ** 2 + (ys[i] - ys[j]) ** 2;
						if (d < best) {
							best = d;
							bj = j;
						}
					}
				}
			}
			// every cell within `ring` is searched, so anything closer than (ring − 1)·cell has been found
			if (best <= ((ring - 1) * cell) ** 2 || ring > 6) break;
		}
		dist[i] = Math.sqrt(best);
		other[i] = bj + 1;
	}
	return {dist, other};
}

/** How evenly the seeds pack: each seed's nearest-neighbour distance as a share of the honeycomb ideal, worst and mean over seeds from…N. */
export function evenness(N: number, alphaDeg: number, from = 30): {worst: number; mean: number; worstSeed: number} {
	const {dist} = nearestDist(N, alphaDeg);
	let worst = Infinity;
	let worstSeed = 0;
	let sum = 0;
	for (let n = from; n <= N; n++) {
		const d = dist[n - 1] / HEX;
		if (d < worst) {
			worst = d;
			worstSeed = n;
		}
		sum += d;
	}
	return {worst, mean: sum / (N - from + 1), worstSeed};
}

/** Which index differences are nearest neighbours among seeds lo…hi (counting each seed's `k` nearest), most common first. */
export function nearestGaps(N: number, alphaDeg: number, lo: number, hi: number, k = 4): [number, number][] {
	const {xs, ys} = seeds(N, alphaDeg);
	const count = new Map<number, number>();
	for (let n = lo; n <= hi; n++) {
		const ds: [number, number][] = [];
		for (let m = Math.max(1, n - 400); m <= Math.min(N, n + 400); m++) {
			if (m === n) continue;
			ds.push([(xs[n - 1] - xs[m - 1]) ** 2 + (ys[n - 1] - ys[m - 1]) ** 2, Math.abs(m - n)]);
		}
		ds.sort((a, b) => a[0] - b[0]);
		for (let i = 0; i < k && i < ds.length; i++) count.set(ds[i][1], (count.get(ds[i][1]) ?? 0) + 1);
	}
	return [...count.entries()].sort((a, b) => b[1] - a[1]);
}

/**
 * The seeds (by number) where Fibonacci spiral family F is visible at the golden angle: F is one of most seeds' two
 * nearest neighbours from about F²/10 to F²/3 (measured: 13 → 14–57, 21 → 41–141, 34 → 114–355, 55 → 311–907, 89 → 836–).
 */
export const familyBand = (F: number): [number, number] => [Math.max(1, Math.round((F * F) / 10)), Math.round((F * F) / 3)];
/** A steady drift for budSim that settles near the golden angle (137.6° at G = 0.5, from every start tried); steady
 * drifts only do this in a band (G ≈ 0.2–0.5), so the narrated demo uses BUD_SLOWING. */
export const BUD_G = 0.5;

/** A budSim run: each bud's angle (radians) and birth step, the divergence angle (degrees, 0–180) between successive
 * buds (div[t − 1] is bud t's), and the drift rate per step G[t] with its running sum cum[t] (index 0 = the start). */
export type BudRun = {angle: number[]; born: number[]; div: number[]; G: Float64Array; cum: Float64Array};

/** ∫G from step 0 to time T (continuous; constant G(1) before the start and G(last) after the end). */
export function budCum(run: BudRun, T: number): number {
	const n = run.G.length - 1;
	if (T <= 0) return T * run.G[1];
	if (T >= n) return run.cum[n] + (T - n) * run.G[n];
	const i = Math.floor(T);
	return run.cum[i] + (T - i) * run.G[i + 1];
}

/**
 * Buds on a ring (the growing tip, radius 1) that drift outward, r = e^{∫G}; each new bud appears at the angle where the
 * push Σ 1/d³ from the others is least (Douady & Couder's idea). G is a number (a steady drift) or a function of the
 * step (Douady & Couder slowed it down: `BUD_SLOWING`). `start` = the first buds' angles in degrees.
 */
export function budSim(G: number | ((step: number) => number), steps: number, start: number[] = [0], res = 1440): BudRun {
	const Gs = new Float64Array(steps + 1);
	const cum = new Float64Array(steps + 1);
	for (let t = 1; t <= steps; t++) {
		Gs[t] = typeof G === 'number' ? G : G(t);
		cum[t] = cum[t - 1] + Gs[t];
	}
	Gs[0] = Gs[1];
	const run: BudRun = {angle: start.map((a) => a * RAD), born: start.map((_, i) => i - start.length + 1), div: [], G: Gs, cum};
	const cs = new Float64Array(res);
	const sn = new Float64Array(res);
	for (let k = 0; k < res; k++) {
		cs[k] = Math.cos((k / res) * 2 * Math.PI);
		sn[k] = Math.sin((k / res) * 2 * Math.PI);
	}
	for (let t = 1; t <= steps; t++) {
		const now = budCum(run, t);
		const near: [number, number][] = [];
		for (let i = 0; i < run.angle.length; i++) {
			const r = Math.exp(now - budCum(run, run.born[i]));
			if (r < 40) near.push([r * Math.cos(run.angle[i]), r * Math.sin(run.angle[i])]);
		}
		const energy = (c: number, s: number) => {
			let E = 0;
			for (const [x, y] of near) {
				const d2 = (c - x) ** 2 + (s - y) ** 2;
				E += 1 / (d2 * Math.sqrt(d2));
			}
			return E;
		};
		let bestK = 0;
		let bestE = Infinity;
		for (let k = 0; k < res; k++) {
			const E = energy(cs[k], sn[k]);
			if (E < bestE) {
				bestE = E;
				bestK = k;
			}
		}
		// refine between the neighbouring grid angles (golden-section search)
		let lo = ((bestK - 1) / res) * 2 * Math.PI;
		let hi = ((bestK + 1) / res) * 2 * Math.PI;
		for (let i = 0; i < 30; i++) {
			const m1 = lo + (hi - lo) * 0.382;
			const m2 = lo + (hi - lo) * 0.618;
			if (energy(Math.cos(m1), Math.sin(m1)) < energy(Math.cos(m2), Math.sin(m2))) hi = m2;
			else lo = m1;
		}
		const a = (lo + hi) / 2;
		let d = ((a - run.angle[run.angle.length - 1]) / RAD) % 360;
		if (d < 0) d += 360;
		run.div.push(d > 180 ? 360 - d : d);
		run.angle.push(a);
		run.born.push(t);
	}
	return run;
}

/** Douady & Couder's slowing drift: fast at first (buds alternate at 180°), then slower (a spiral forms), settling at
 * 137.47° from every start tried. Use with BUD_STEPS. */
export const BUD_SLOWING = (t: number) => (t <= 400 ? Math.pow(0.02, t / 400) : 0.02);
export const BUD_STEPS = 480;

/** Where bud i of a budSim run is at time T (ring radius 1; null before it's born). */
export const budAt = (run: BudRun, i: number, T: number): P2 | null => {
	if (T < run.born[i]) return null;
	const r = Math.exp(budCum(run, T) - budCum(run, run.born[i]));
	return [r * Math.cos(run.angle[i]), r * Math.sin(run.angle[i])];
};

/** N points spread almost evenly over a unit sphere: heights evenly spaced, each a golden angle further round. */
export function fibSphere(N: number): V3[] {
	const out: V3[] = [];
	for (let i = 0; i < N; i++) {
		const z = 1 - (2 * i + 1) / N;
		const r = Math.sqrt(1 - z * z);
		const a = i * GOLDEN_DEG * RAD;
		out.push([r * Math.cos(a), r * Math.sin(a), z]);
	}
	return out;
}

/** A logarithmic spiral that widens `perTurn` times every full turn: points over `turns` turns, radius 1 at the end. */
export function logSpiral(perTurn: number, turns: number, steps = 400): P2[] {
	const out: P2[] = [];
	const b = Math.log(perTurn) / (2 * Math.PI);
	const end = turns * 2 * Math.PI;
	for (let i = 0; i <= steps; i++) {
		const t = (i / steps) * end;
		const r = Math.exp(b * (t - end));
		out.push([r * Math.cos(t), r * Math.sin(t)]);
	}
	return out;
}

/** The distinct gap sizes (fractions of a turn) between the first n seeds' directions: never more than three. */
export function threeGaps(n: number, turn = GOLDEN_TURN): number[] {
	const pos = Array.from({length: n}, (_, i) => ((i + 1) * turn) % 1).sort((a, b) => a - b);
	const gaps = pos.map((p, i) => (i + 1 < n ? pos[i + 1] : pos[0] + 1) - p);
	return [...new Set(gaps.map((g) => Math.round(g * 1e9) / 1e9))].sort((a, b) => b - a);
}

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
