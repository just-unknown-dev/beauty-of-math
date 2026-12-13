// BM11's maths: Bézier curves by de Casteljau's construction (slide, join, slide again), their weights (Bernstein
// polynomials = a row of Pascal's triangle), splitting, the cage (convex hull), the four-cubic circle, CSS timing
// curves, a tilted Galton board, and the Noto Serif g. Pure and Node-loadable (no React, no DOM). Points are [x, y]
// in whatever units the caller uses; `place` maps the unit-box examples (y up) into a pixel box (y down).

import {G_GLYPH, type GlyphPoint} from './glyph.ts';

export type Pt = [number, number];

/** The slide: (1 − t)·a + t·b. */
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Every level of de Casteljau's construction at t: [the control points, the first slides, …, [the point]]. */
export function levels(pts: Pt[], t: number): Pt[][] {
	const L: Pt[][] = [pts];
	while (L[L.length - 1].length > 1) {
		const p = L[L.length - 1];
		const next: Pt[] = [];
		for (let i = 0; i + 1 < p.length; i++) next.push(lerp(p[i], p[i + 1], t));
		L.push(next);
	}
	return L;
}

/** The point on the curve at t (any number of control points). */
export function bez(pts: Pt[], t: number): Pt {
	const L = levels(pts, t);
	return L[L.length - 1][0];
}

/** n + 1 points along the curve from t0 to t1. */
export function bezSamples(pts: Pt[], t0 = 0, t1 = 1, n = 120): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i <= n; i++) out.push(bez(pts, t0 + ((t1 - t0) * i) / n));
	return out;
}

/** Velocity dB/dt: degree × the curve of the point differences (cubic: 3(P1 − P0) at t = 0, 3(P3 − P2) at t = 1). */
export function deriv(pts: Pt[], t: number): Pt {
	const n = pts.length - 1;
	if (n < 1) return [0, 0];
	const d: Pt[] = [];
	for (let i = 0; i < n; i++) d.push([n * (pts[i + 1][0] - pts[i][0]), n * (pts[i + 1][1] - pts[i][1])]);
	return bez(d, t);
}

export function binom(n: number, k: number): number {
	let r = 1;
	for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
	return r;
}

/** Bernstein weight of point i among n + 1 points: C(n, i)·t^i·(1 − t)^(n − i). */
export const bern = (n: number, i: number, t: number) => binom(n, i) * t ** i * (1 - t) ** (n - i);

/** All n + 1 weights at t (they sum to 1). */
export const weights = (n: number, t: number): number[] => Array.from({length: n + 1}, (_, i) => bern(n, i, t));

/** Split at t: the left piece's control points (first point of every level) and the right piece's (last points). */
export function split(pts: Pt[], t: number): [Pt[], Pt[]] {
	const L = levels(pts, t);
	return [L.map((l) => l[0]), L.map((l) => l[l.length - 1]).reverse()];
}

/** Cut in half `cuts` times: 2^cuts pieces in order. */
export function subdivide(pts: Pt[], cuts: number): Pt[][] {
	let pieces: Pt[][] = [pts];
	for (let c = 0; c < cuts; c++) pieces = pieces.flatMap((p) => split(p, 0.5));
	return pieces;
}

/** Distance from point p to segment ab. */
export function segDist(p: Pt, a: Pt, b: Pt): number {
	const vx = b[0] - a[0];
	const vy = b[1] - a[1];
	const L = vx * vx + vy * vy;
	let u = L ? ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L : 0;
	u = Math.max(0, Math.min(1, u));
	return Math.hypot(p[0] - a[0] - u * vx, p[1] - a[1] - u * vy);
}

/** The largest distance from the cage (the legs between control points) to the curve: how far the cage strays. */
export function cageGap(pts: Pt[], curveN = 400, legN = 40): number {
	const curve = bezSamples(pts, 0, 1, curveN);
	let m = 0;
	for (let i = 0; i + 1 < pts.length; i++)
		for (let j = 0; j <= legN; j++) {
			const q = lerp(pts[i], pts[i + 1], j / legN);
			let best = Infinity;
			for (const c of curve) best = Math.min(best, dist(c, q));
			m = Math.max(m, best);
		}
	return m;
}

/** Convex hull (the rubber band), counter-clockwise in a y-up frame (clockwise on screen); collinear points dropped. */
export function hull(pts: Pt[]): Pt[] {
	const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	if (p.length < 3) return p;
	const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lower: Pt[] = [];
	for (const q of p) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
		lower.push(q);
	}
	const upper: Pt[] = [];
	for (let i = p.length - 1; i >= 0; i--) {
		const q = p[i];
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
		upper.push(q);
	}
	return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Is p inside (or on) a convex polygon given in either winding? */
export function inHull(p: Pt, h: Pt[]): boolean {
	if (h.length < 3) return false;
	let sign = 0;
	for (let i = 0; i < h.length; i++) {
		const a = h[i];
		const b = h[(i + 1) % h.length];
		const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
		if (Math.abs(c) < 1e-12) continue;
		const s = Math.sign(c);
		if (sign === 0) sign = s;
		else if (s !== sign) return false;
	}
	return true;
}

/** A three-point (quadratic) curve as the same curve with four points: handles ⅔ of the way to the middle point. */
export const quadToCubic = (q: Pt[]): Pt[] => [q[0], lerp(q[0], q[1], 2 / 3), lerp(q[2], q[1], 2 / 3), q[2]];

/** The handle length (× radius) that puts each quarter arc's midpoint on the circle: 4/3·(√2 − 1) = 0.5523. */
export const KAPPA = (4 / 3) * (Math.SQRT2 - 1);

/** The four quarter arcs of a circle (maths frame, y up): from 0° to 90°, 90° to 180°, … */
export function circleCubics(cx: number, cy: number, r: number, kappa = KAPPA): Pt[][] {
	const out: Pt[][] = [];
	for (let q = 0; q < 4; q++) {
		const a = (q * Math.PI) / 2;
		const c = Math.cos(a);
		const s = Math.sin(a);
		const rot = (x: number, y: number): Pt => [cx + r * (x * c - y * s), cy + r * (x * s + y * c)];
		out.push([rot(1, 0), rot(1, kappa), rot(kappa, 1), rot(0, 1)]);
	}
	return out;
}

/** Distance from the centre of the unit quarter arc at t (1 at t = 0, ½ and 1; up to 1.000273 for KAPPA). */
export const circleRadiusAt = (t: number, kappa = KAPPA) => Math.hypot(...bez([[1, 0], [1, kappa], [kappa, 1], [0, 1]], t));

/** The angle (radians, 0…π/2) of the unit quarter arc's point at t. */
export const circleAngleAt = (t: number, kappa = KAPPA) => {
	const p = bez([[1, 0], [1, kappa], [kappa, 1], [0, 1]], t);
	return Math.atan2(p[1], p[0]);
};

/** CSS cubic-bezier(x1, y1, x2, y2) timing: the progress (y) at a fraction x of the time. */
export function cssTiming(x1: number, y1: number, x2: number, y2: number, x: number): number {
	if (x <= 0) return 0;
	if (x >= 1) return 1;
	const pts: Pt[] = [[0, 0], [x1, y1], [x2, y2], [1, 1]];
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 50; i++) {
		const m = (lo + hi) / 2;
		if (bez(pts, m)[0] < x) lo = m;
		else hi = m;
	}
	return bez(pts, (lo + hi) / 2)[1];
}

/** Named timing curves: CSS's and the ones this video's own animations use. */
export const EASES = {
	ease: [0.25, 0.1, 0.25, 1],
	easeIn: [0.42, 0, 1, 1],
	easeOut: [0, 0, 0.58, 1],
	easeInOut: [0.42, 0, 0.58, 1],
	/** EASE_OUT in this video's animation code. */
	video: [0.16, 1, 0.3, 1],
	/** EASE_IN_OUT in this video's animation code. */
	videoInOut: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** The running example in a unit box (y up): an arch leaning right. */
export const RUN: Pt[] = [
	[0.05, 0.15],
	[0.25, 0.95],
	[0.85, 0.85],
	[0.95, 0.1],
];

/** Shapes a cubic can make (unit coordinates, y up). S bends the other way at t ≈ 0.50; loop crosses itself at
 *  t ≈ 0.19 and 0.81; cusp stops dead (velocity 0) at t = ½. */
export const SHAPES = {
	arch: [[0, 0], [0.15, 0.9], [0.85, 0.9], [1, 0]] as Pt[],
	s: [[0, 0], [0.25, 1], [0.75, -0.6], [1, 0.4]] as Pt[],
	loop: [[0, 0], [1.4, 1], [-0.4, 1], [1, 0]] as Pt[],
	cusp: [[0, 0], [1, 1], [0, 1], [1, 0]] as Pt[],
};

/** A pixel box: unit (0, 0) lands at the bottom-left corner (x, y + h), unit (1, 1) at the top-right (x + w, y). */
export type Box = {x: number; y: number; w: number; h: number};
export const placePt = (p: Pt, b: Box): Pt => [b.x + p[0] * b.w, b.y + (1 - p[1]) * b.h];
export const place = (pts: Pt[], b: Box): Pt[] => pts.map((p) => placePt(p, b));

/** Small seeded random numbers (mulberry32). */
export function mulberry32(seed: number): () => number {
	let s = seed | 0;
	return () => {
		s = (s + 0x6d2b79f5) | 0;
		let a = Math.imul(s ^ (s >>> 15), 1 | s);
		a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
		return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
	};
}

/** Balls through a tilted Galton board: each row, right with chance t. `steps` = 0 left / 1 right per row; slot =
 *  number of rights (0 … rows). Seed 11 with t = 0.3 gives 71/71/50/8 after 200 balls and 680/874/387/59 after 2,000. */
export function galtonBalls(t: number, n: number, seed: number, rows = 3): {steps: number[]; slot: number}[] {
	const rnd = mulberry32(seed);
	const out: {steps: number[]; slot: number}[] = [];
	for (let b = 0; b < n; b++) {
		const steps: number[] = [];
		for (let r = 0; r < rows; r++) steps.push(rnd() < t ? 1 : 0);
		out.push({steps, slot: steps.reduce((a, c) => a + c, 0)});
	}
	return out;
}

/** Counts per slot after the first `upTo` balls. */
export function slotCounts(balls: {slot: number}[], upTo: number, rows = 3): number[] {
	const c = new Array(rows + 1).fill(0);
	for (let i = 0; i < Math.min(upTo, balls.length); i++) c[balls[i].slot]++;
	return c;
}

/** The average of the control points the first `upTo` balls landed on (null before the first ball). */
export function landedAverage(balls: {slot: number}[], upTo: number, pts: Pt[]): Pt | null {
	const n = Math.min(Math.floor(upTo), balls.length);
	if (n <= 0) return null;
	let x = 0;
	let y = 0;
	for (let i = 0; i < n; i++) {
		x += pts[balls[i].slot][0];
		y += pts[balls[i].slot][1];
	}
	return [x / n, y / n];
}

// ---------------------------------------------------------------------------------------------------------------
// The Noto Serif g (font units, y up).

export {G_GLYPH};
export type {GlyphPoint};

/** One piece of an outline: a three-point curve (Q) or a straight line (L), in font units. `src` = indices of the
 *  stored points it uses (−1 for an implied on-curve point halfway between two off-curve points). */
export type Seg = {kind: 'Q'; p: [Pt, Pt, Pt]; src: [number, number, number]} | {kind: 'L'; p: [Pt, Pt]; src: [number, number]};

/** A TrueType contour → its segments, starting at the first on-curve point. */
export function glyphSegments(contour: GlyphPoint[]): Seg[] {
	const n = contour.length;
	const start = contour.findIndex((q) => q[2] === 1);
	const at = (i: number) => contour[(start + i) % n];
	const idx = (i: number) => (start + i) % n;
	const segs: Seg[] = [];
	let cur: Pt = [at(0)[0], at(0)[1]];
	let curSrc = idx(0);
	let i = 1;
	while (i <= n) {
		const q = at(i);
		if (q[2] === 1) {
			segs.push({kind: 'L', p: [cur, [q[0], q[1]]], src: [curSrc, idx(i)]});
			cur = [q[0], q[1]];
			curSrc = idx(i);
			i++;
		} else {
			const nx = at(i + 1);
			const c: Pt = [q[0], q[1]];
			if (nx[2] === 1) {
				const e: Pt = [nx[0], nx[1]];
				segs.push({kind: 'Q', p: [cur, c, e], src: [curSrc, idx(i), idx(i + 1)]});
				cur = e;
				curSrc = idx(i + 1);
				i += 2;
			} else {
				const e: Pt = [(q[0] + nx[0]) / 2, (q[1] + nx[1]) / 2];
				segs.push({kind: 'Q', p: [cur, c, e], src: [curSrc, idx(i), -1]});
				cur = e;
				curSrc = -1;
				i += 1;
			}
		}
	}
	return segs;
}

/** The g's segments, one list per contour (outer, upper bowl, lower loop). 56 Q + 2 L. */
export const G_SEGMENTS: Seg[][] = G_GLYPH.contours.map(glyphSegments);

/** Font units → pixels: the g's bounding box centred on (cx, cy), `height` px tall (y flipped). */
export function glyphPlace(cx: number, cy: number, height: number): {s: number; map: (p: Pt) => Pt} {
	const [x0, y0, x1, y1] = G_GLYPH.bbox;
	const s = height / (y1 - y0);
	const mx = (x0 + x1) / 2;
	const my = (y0 + y1) / 2;
	return {s, map: (p) => [cx + (p[0] - mx) * s, cy - (p[1] - my) * s]};
}

/** The g's outline flattened into polygons (font units), `per` points per curve. */
export function glyphPolygons(per = 12): Pt[][] {
	return G_SEGMENTS.map((segs) => {
		const poly: Pt[] = [];
		for (const s of segs) {
			if (s.kind === 'L') poly.push(s.p[0]);
			else for (let i = 0; i < per; i++) poly.push(bez(s.p, i / per));
		}
		return poly;
	});
}

/** Coverage of a cols × rows pixel grid over the g's bounding box (even-odd at each cell's centre): 1 inside. */
export function rasterGlyph(cols: number, rows: number, pad = 0.04): {cells: Uint8Array; box: [number, number, number, number]} {
	const polys = glyphPolygons(10);
	const [x0, y0, x1, y1] = G_GLYPH.bbox;
	const w = x1 - x0;
	const h = y1 - y0;
	const box: [number, number, number, number] = [x0 - w * pad, y0 - h * pad, x1 + w * pad, y1 + h * pad];
	const cells = new Uint8Array(cols * rows);
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			const px = box[0] + ((c + 0.5) / cols) * (box[2] - box[0]);
			const py = box[3] - ((r + 0.5) / rows) * (box[3] - box[1]);
			let inside = false;
			for (const poly of polys)
				for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
					const [xi, yi] = poly[i];
					const [xj, yj] = poly[j];
					if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
				}
			cells[r * cols + c] = inside ? 1 : 0;
		}
	return {cells, box};
}
