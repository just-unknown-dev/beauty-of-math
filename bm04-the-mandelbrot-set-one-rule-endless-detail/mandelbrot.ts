// Beauty of Math · the Mandelbrot set (BM04 on). Pure math, no React and no runtime imports: Node loads it with type
// stripping (sonify.mjs), and the scenes import it. The video's GPU renderer is not in this repo.
//
// The rule: start at z = 0 and repeat z → z² + c. The set is every c whose orbit never runs off to infinity (once
// |z| > 2 it always does). Deep zooms use perturbation: one reference orbit Z_n computed here in double precision, and
// each pixel follows only its small difference δ_n from it (the video's GPU shader), so the view can be ~10⁻¹³ wide.

export type Pt = [number, number];
export const TAU = 2 * Math.PI;

/** The orbit of c: z_0 = 0, z_1 = c, z_2 = c² + c, … (n + 1 points, stops early once |z| > 1e3). */
export function orbit([cx, cy]: Pt, n: number): Pt[] {
	const out: Pt[] = [[0, 0]];
	let x = 0;
	let y = 0;
	for (let i = 0; i < n; i++) {
		const nx = x * x - y * y + cx;
		y = 2 * x * y + cy;
		x = nx;
		out.push([x, y]);
		if (x * x + y * y > 1e6) break;
	}
	return out;
}

/**
 * Escape time of c: −1 if the orbit stays within |z| ≤ 2 for maxIter steps (taken as inside), else a smooth count
 * (n + 1 − log₂ log₂|z| with a large bailout, so bands blend).
 */
export function escape(cx: number, cy: number, maxIter = 500): number {
	const q = (cx - 0.25) * (cx - 0.25) + cy * cy;
	if (q * (q + (cx - 0.25)) <= 0.25 * cy * cy) return -1; // main cardioid
	if ((cx + 1) * (cx + 1) + cy * cy <= 1 / 16) return -1; // period-2 disc
	let x = 0;
	let y = 0;
	for (let i = 0; i < maxIter; i++) {
		const x2 = x * x;
		const y2 = y * y;
		if (x2 + y2 > 1e6) return i + 1 - Math.log2(Math.log2(x2 + y2) / 2);
		y = 2 * x * y + cy;
		x = x2 - y2 + cx;
	}
	return -1;
}

/** Escape time of z0 under z → z² + c (the Julia set of c): −1 if bounded for maxIter steps. */
export function juliaEscape(zx: number, zy: number, [cx, cy]: Pt, maxIter = 300): number {
	let x = zx;
	let y = zy;
	for (let i = 0; i < maxIter; i++) {
		const x2 = x * x;
		const y2 = y * y;
		if (x2 + y2 > 1e6) return i + 1 - Math.log2(Math.log2(x2 + y2) / 2);
		y = 2 * x * y + cy;
		x = x2 - y2 + cx;
	}
	return -1;
}

/** The reference orbit for the GPU (x, y pairs as float32), computed in double; stops once |Z| > 1e3. */
export function referenceOrbit([cx, cy]: Pt, maxIter: number): Float32Array {
	const buf = new Float32Array(2 * (maxIter + 1));
	let x = 0;
	let y = 0;
	let n = 0;
	for (; n <= maxIter; n++) {
		buf[2 * n] = x;
		buf[2 * n + 1] = y;
		if (x * x + y * y > 1e6) break;
		const nx = x * x - y * y + cx;
		y = 2 * x * y + cy;
		x = nx;
	}
	return buf.subarray(0, 2 * Math.min(n + 1, maxIter + 1));
}

/** The main cardioid's edge, c = e^(it)/2 − e^(2it)/4 (t: 0 → 1 per lap): BM03's heart. */
export function cardioidEdge(t: number): Pt {
	const a = TAU * t;
	return [Math.cos(a) / 2 - Math.cos(2 * a) / 4, Math.sin(a) / 2 - Math.sin(2 * a) / 4];
}

/** The bulb with rotation number p/q touches the main cardioid at c(p/q) and has centre ≈ its nucleus (period q). */
export function bulbRoot(p: number, q: number): Pt {
	return cardioidEdge(p / q);
}

/**
 * Nucleus of period `period` near the guess c0 (Newton's method on z_period(c) = 0, iterating dz/dc alongside).
 * The nucleus is the centre of a bulb or of a mini copy of the set; its orbit returns exactly to 0 every `period` steps.
 */
export function nucleus(c0: Pt, period: number, steps = 60): Pt {
	let [cx, cy] = c0;
	for (let s = 0; s < steps; s++) {
		let x = 0;
		let y = 0;
		let dx = 0;
		let dy = 0;
		for (let i = 0; i < period; i++) {
			// dz/dc ← 2 z dz/dc + 1, then z ← z² + c
			const ndx = 2 * (x * dx - y * dy) + 1;
			const ndy = 2 * (x * dy + y * dx);
			dx = ndx;
			dy = ndy;
			const nx = x * x - y * y + cx;
			y = 2 * x * y + cy;
			x = nx;
		}
		const d2 = dx * dx + dy * dy;
		if (d2 === 0) break;
		// c ← c − z/z'
		const sx = (x * dx + y * dy) / d2;
		const sy = (y * dx - x * dy) / d2;
		cx -= sx;
		cy -= sy;
		if (Math.hypot(sx, sy) < 1e-17) break;
	}
	return [cx, cy];
}

/** The period of the attracting cycle the orbit of c settles into (0 if none found within the limits). */
export function cyclePeriod([cx, cy]: Pt, warm = 4000, maxPeriod = 64, tol = 1e-9): number {
	let x = 0;
	let y = 0;
	for (let i = 0; i < warm; i++) {
		const nx = x * x - y * y + cx;
		y = 2 * x * y + cy;
		x = nx;
		if (x * x + y * y > 4) return 0;
	}
	const sx = x;
	const sy = y;
	for (let p = 1; p <= maxPeriod; p++) {
		const nx = x * x - y * y + cx;
		y = 2 * x * y + cy;
		x = nx;
		if (Math.hypot(x - sx, y - sy) < tol) return p;
	}
	return 0;
}

// ---------- mini copies ----------

const cmul = (a: Pt, b: Pt): Pt => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cdiv = (a: Pt, b: Pt): Pt => {
	const d = b[0] * b[0] + b[1] * b[1];
	return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};

/**
 * The mini copy of the set with nucleus c and period p is, to a good approximation, c + s·M: the whole set scaled by
 * |s| and turned by arg s. Estimate s = 1/(b·λ²), λ = Π 2z_i, b = Σ 1/Π 2z_j (i, j = 1…p−1), the standard
 * "minibrot size" estimate.
 */
export function miniScale(c: Pt, p: number): Pt {
	let z: Pt = [0, 0];
	let l: Pt = [1, 0];
	let b: Pt = [1, 0];
	for (let i = 1; i < p; i++) {
		z = [z[0] * z[0] - z[1] * z[1] + c[0], 2 * z[0] * z[1] + c[1]];
		l = cmul([2 * z[0], 2 * z[1]], l);
		const inv = cdiv([1, 0], l);
		b = [b[0] + inv[0], b[1] + inv[1]];
	}
	return cdiv([1, 0], cmul(b, cmul(l, l)));
}

/**
 * A better fit for framing: measure the copy itself. Its own period-2 bulb has period 2p, with its nucleus near
 * c − s (the whole set's period-2 nucleus is −1, its main nucleus 0); Newton finds it, and the map 0 → c, −1 → that
 * nucleus gives the scale and turn of the copy's heart and bulb exactly.
 */
export function miniScaleFit(c: Pt, p: number): Pt {
	const s0 = miniScale(c, p);
	const n2 = nucleus([c[0] - s0[0], c[1] - s0[1]], 2 * p, 80);
	return [c[0] - n2[0], c[1] - n2[1]];
}

/** A view that frames the mini copy (nucleus c, scale s) exactly as `home` frames the whole set, turned upright. */
export function miniView(c: Pt, s: Pt, home: View = HOME_VIEW): {view: View; rotation: number} {
	const [hx, hy] = home.center;
	return {view: {center: [c[0] + s[0] * hx - s[1] * hy, c[1] + s[0] * hy + s[1] * hx], width: home.width * Math.hypot(s[0], s[1])}, rotation: Math.atan2(s[1], s[0])};
}
const HOME_VIEW: View = {center: [-0.75, 0], width: 3.6};

// ---------- zoom paths ----------

/** A view: centre (double) and width in complex units across the frame. */
export type View = {center: Pt; width: number};

/**
 * Zoom from view a towards target b: width falls exponentially (constant speed on screen) and the centre slides so the
 * target point stays put on screen while it approaches the middle. u: 0 → 1.
 */
export function zoomView(a: View, b: View, u: number): View {
	const k = Math.max(0, Math.min(1, u));
	const width = a.width * (b.width / a.width) ** k;
	// fraction of the way: the centre's offset from the target shrinks with the width
	const f = (width - b.width) / (a.width - b.width || 1);
	return {width, center: [b.center[0] + (a.center[0] - b.center[0]) * f, b.center[1] + (a.center[1] - b.center[1]) * f]};
}

/** Iterations worth spending at a given view width (deeper zooms need more). */
export function itersFor(width: number, base = 220): number {
	const mag = Math.max(1, 3 / width);
	return Math.round(base + 120 * Math.log10(mag) ** 1.6);
}

// ---------- well-known places (doubles: good to about 10⁻¹⁵) ----------

/** The classic deep-zoom point in seahorse valley (spirals all the way down). */
export const SEAHORSE: Pt = [-0.7436438870371587, 0.1318259042053120];
/** Elephant valley, on the main cardioid's right side. */
export const ELEPHANT: Pt = [0.2925755, -0.0149977];
/** The whole set, framed for 16:9. */
export const HOME: View = {center: [-0.75, 0], width: 3.6};
