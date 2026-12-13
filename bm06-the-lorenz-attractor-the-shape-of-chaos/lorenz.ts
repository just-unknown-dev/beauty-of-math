// Beauty of Math, the Lorenz attractor (BM06 on): Edward Lorenz's 1963 convection model
//   dx/dt = σ(y − x),  dy/dt = x(ρ − z) − y,  dz/dt = xy − βz
// its paths (RK4), fixed points, the volume it squeezes, how fast two paths split, the peaks of z (Lorenz's own 1D map),
// and a simple camera for drawing the 3D shape. Pure math (no React): the scenes, the Short's sound script
// (sonify.mjs, through Node's type stripping) and the checks all import this file.

export type V3 = [number, number, number];
export type LorenzParams = {sigma: number; rho: number; beta: number};

/** Lorenz's own numbers (1963): σ = 10, ρ = 28, β = 8/3. */
export const CLASSIC: LorenzParams = {sigma: 10, rho: 28, beta: 8 / 3};

/** How fast each number is changing right now. */
export const deriv = ([x, y, z]: V3, k: LorenzParams = CLASSIC): V3 => [k.sigma * (y - x), x * (k.rho - z) - y, x * y - k.beta * z];

/** One Runge–Kutta (RK4) step of size dt. */
export function rk4(p: V3, dt: number, k: LorenzParams = CLASSIC): V3 {
	const a = deriv(p, k);
	const b = deriv([p[0] + (dt / 2) * a[0], p[1] + (dt / 2) * a[1], p[2] + (dt / 2) * a[2]], k);
	const c = deriv([p[0] + (dt / 2) * b[0], p[1] + (dt / 2) * b[1], p[2] + (dt / 2) * b[2]], k);
	const d = deriv([p[0] + dt * c[0], p[1] + dt * c[1], p[2] + dt * c[2]], k);
	return [p[0] + (dt / 6) * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), p[1] + (dt / 6) * (a[1] + 2 * b[1] + 2 * c[1] + d[1]), p[2] + (dt / 6) * (a[2] + 2 * b[2] + 2 * c[2] + d[2])];
}

/** One plain (Euler) step: move along the arrow for dt. What the S14 code does. */
export const euler = (p: V3, dt: number, k: LorenzParams = CLASSIC): V3 => {
	const v = deriv(p, k);
	return [p[0] + dt * v[0], p[1] + dt * v[1], p[2] + dt * v[2]];
};

export type TrajectoryOptions = {
	/** Step size in model time (default 0.005). */
	dt?: number;
	k?: LorenzParams;
	/** Keep every n-th point (default 1). Point i of the result is at time (skip + i·every)·dt. */
	every?: number;
	/** Steps run first and thrown away (to forget the start). */
	skip?: number;
};

/** The path from `start`: n + 1 points (the start included, unless `skip`). */
export function trajectory(start: V3, n: number, {dt = 0.005, k = CLASSIC, every = 1, skip = 0}: TrajectoryOptions = {}): V3[] {
	let p = start;
	for (let i = 0; i < skip; i++) p = rk4(p, dt, k);
	const out: V3[] = [p];
	for (let i = 0; i < n; i++) {
		p = rk4(p, dt, k);
		if ((i + 1) % every === 0) out.push(p);
	}
	return out;
}

/** Runs `steps` RK4 steps from p and returns where it lands. */
export function advance(p: V3, steps: number, dt = 0.005, k: LorenzParams = CLASSIC): V3 {
	let q = p;
	for (let i = 0; i < steps; i++) q = rk4(q, dt, k);
	return q;
}

/** A point on the shape: (1, 1, 1) run for 20 units of time, past its slow first spiral. ≈ (13.794, 12.954, 34.903). */
export const ON_SHAPE: V3 = advance([1, 1, 1], 4000);

/** The two "eyes": steady rolling one way or the other, x = y = ±√(β(ρ − 1)), z = ρ − 1 (for ρ > 1). */
export function eyes(k: LorenzParams = CLASSIC): [V3, V3] {
	const s = Math.sqrt(k.beta * (k.rho - 1));
	return [
		[s, s, k.rho - 1],
		[-s, -s, k.rho - 1],
	];
}

/** Volumes shrink by e^(−(σ + 1 + β)) per unit of time, everywhere. */
export const contraction = (k: LorenzParams = CLASSIC): number => k.sigma + 1 + k.beta;

/** Above this ρ the eyes stop holding (σ(σ + β + 3)/(σ − β − 1) = 24.74 for Lorenz's σ and β). */
export const rhoHopf = (k: LorenzParams = CLASSIC): number => (k.sigma * (k.sigma + k.beta + 3)) / (k.sigma - k.beta - 1);

/** Eigenvalues at an eye (the roots of λ³ + (σ + β + 1)λ² + β(σ + ρ)λ + 2σβ(ρ − 1)): one real, and a pair re ± i·im. */
export function eyeEigen(k: LorenzParams = CLASSIC): {real: number; re: number; im: number} {
	const a = k.sigma + k.beta + 1;
	const b = k.beta * (k.sigma + k.rho);
	const c = 2 * k.sigma * k.beta * (k.rho - 1);
	const f = (l: number) => ((l + a) * l + b) * l + c;
	// The real root is negative: bisect on [−a − 50, 0].
	let lo = -a - 50;
	let hi = 0;
	for (let i = 0; i < 200; i++) {
		const m = (lo + hi) / 2;
		if (f(lo) * f(m) <= 0) hi = m;
		else lo = m;
	}
	const real = (lo + hi) / 2;
	// Divide it out: the cubic is (λ − real)(λ² + pλ + q) with p = a + real and q = −c/real.
	const p = a + real;
	const q = -c / real;
	const disc = p * p - 4 * q;
	return disc < 0 ? {real, re: -p / 2, im: Math.sqrt(-disc) / 2} : {real, re: (-p + Math.sqrt(disc)) / 2, im: 0};
}

export const dist = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The largest Lyapunov exponent (Benettin): the average stretch rate of a tiny gap, per unit time. */
export function lyapunov(start: V3 = [1, 1, 1], {dt = 0.005, k = CLASSIC, time = 2000, renorm = 0.5, d0 = 1e-8, skip = 4000} = {}): number {
	let a = advance(start, skip, dt, k);
	let b: V3 = [a[0] + d0, a[1], a[2]];
	const per = Math.round(renorm / dt);
	const blocks = Math.round(time / renorm);
	let sum = 0;
	for (let i = 0; i < blocks; i++) {
		a = advance(a, per, dt, k);
		b = advance(b, per, dt, k);
		const d = dist(a, b);
		sum += Math.log(d / d0);
		b = [a[0] + ((b[0] - a[0]) * d0) / d, a[1] + ((b[1] - a[1]) * d0) / d, a[2] + ((b[2] - a[2]) * d0) / d];
	}
	return sum / (blocks * renorm);
}

/** The peaks of z along a path (local maxima, refined by a parabola through the three points): {i, t, z}. */
export function zPeaks(pts: V3[], dt = 0.005): {i: number; t: number; z: number; x: number}[] {
	const out: {i: number; t: number; z: number; x: number}[] = [];
	for (let i = 1; i < pts.length - 1; i++) {
		const [a, b, c] = [pts[i - 1][2], pts[i][2], pts[i + 1][2]];
		if (b > a && b >= c) {
			const den = a - 2 * b + c;
			const off = den === 0 ? 0 : (0.5 * (a - c)) / den;
			out.push({i, t: (i + off) * dt, z: b - 0.25 * (a - c) * off, x: pts[i][0]});
		}
	}
	return out;
}

/** Where a path passes down through the plane z = z0: the (x, y) of each crossing, interpolated. */
export function sectionCrossings(pts: V3[], z0 = 27): [number, number][] {
	const out: [number, number][] = [];
	for (let i = 1; i < pts.length; i++) {
		const [p, q] = [pts[i - 1], pts[i]];
		if (p[2] > z0 && q[2] <= z0) {
			const f = (p[2] - z0) / (p[2] - q[2]);
			out.push([p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]);
		}
	}
	return out;
}

/** A small seeded random generator (mulberry32), so every "random" cloud is the same in every frame and render. */
export function rng(seed: number): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** n points spread evenly through a ball (seeded). */
export function ball(n: number, center: V3, radius: number, seed = 1): V3[] {
	const r = rng(seed);
	const out: V3[] = [];
	while (out.length < n) {
		const v: V3 = [2 * r() - 1, 2 * r() - 1, 2 * r() - 1];
		if (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] <= 1) out.push([center[0] + radius * v[0], center[1] + radius * v[1], center[2] + radius * v[2]]);
	}
	return out;
}

/** n points spread evenly through a box (seeded). */
export function box(n: number, lo: V3, hi: V3, seed = 1): V3[] {
	const r = rng(seed);
	const out: V3[] = [];
	for (let i = 0; i < n; i++) out.push([lo[0] + (hi[0] - lo[0]) * r(), lo[1] + (hi[1] - lo[1]) * r(), lo[2] + (hi[2] - lo[2]) * r()]);
	return out;
}

/** Moves every point of a cloud forward by `steps` RK4 steps. */
export const advanceAll = (cloud: V3[], steps: number, dt = 0.005, k: LorenzParams = CLASSIC): V3[] => cloud.map((p) => advance(p, steps, dt, k));

/** The value of one coordinate (0 = x, 1 = y, 2 = z) at time t along a path sampled every dt, linearly interpolated. */
export function sampleAt(pts: V3[], axis: 0 | 1 | 2, t: number, dt = 0.005): number {
	const f = Math.max(0, Math.min(pts.length - 1, t / dt));
	const i = Math.floor(f);
	const j = Math.min(pts.length - 1, i + 1);
	return pts[i][axis] + (pts[j][axis] - pts[i][axis]) * (f - i);
}

/** Which wing a point is on: +1 right (x > 0), −1 left. */
export const wing = (p: V3): 1 | -1 => (p[0] >= 0 ? 1 : -1);

/** The sequence of wings a path visits ('R'/'L', one letter per loop, read at each peak of z). */
export const wingWord = (pts: V3[]): string => zPeaks(pts).map((pk) => (pk.x >= 0 ? 'R' : 'L')).join('');

/**
 * A simple camera. yaw turns the shape about the vertical z axis, pitch tips it: positive = seen from a little BELOW (far
 * points sit lower on screen), negative = from above (use negative when axes must read as going into the screen). On the
 * bare shape the sign hardly shows. With yaw = pitch = 0 you look along y: x across, z up (the classic "butterfly" picture).
 */
export type Camera = {yaw: number; pitch?: number; scale: number; cx: number; cy: number; center?: V3; persp?: number};

/** Screen x, screen y, and depth (larger = farther away) of a point. */
export function project(p: V3, cam: Camera): [number, number, number] {
	const [ox, oy, oz] = cam.center ?? [0, 0, 25];
	const x = p[0] - ox;
	const y = p[1] - oy;
	const z = p[2] - oz;
	const c = Math.cos(cam.yaw);
	const s = Math.sin(cam.yaw);
	const across = x * c - y * s;
	const depth0 = x * s + y * c;
	const cp = Math.cos(cam.pitch ?? 0);
	const sp = Math.sin(cam.pitch ?? 0);
	const up = z * cp - depth0 * sp;
	const depth = depth0 * cp + z * sp;
	const f = cam.persp ? 1 / Math.max(0.2, 1 + depth * cam.persp) : 1;
	return [cam.cx + cam.scale * across * f, cam.cy - cam.scale * up * f, depth];
}
