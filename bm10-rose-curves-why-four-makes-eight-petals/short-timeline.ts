// BM10 Short timeline (pure, Node-loadable: shared by the video's Short and sonify.mjs).
// 30 s, no narration. r = cos(kθ): k = 3 draws 3 petals, then the second half turn draws them again → k = 4 draws
// 8 (the backward petals land in the gaps) → k = 5 → 5, k = 6 → 12 → k = 7/4, 14 petals over 4 turns → k = √2, which
// never closes. Every petal tip is a note pitched by the direction it points (so k = 3's second half turn replays
// the same three notes, and k = 4's backward petals add new ones), panned by how far right or left it is.

// Self-contained (Node loads this file directly, without the kit): the same maths as rose.ts.

export const DURATION_SEC = 30;
export const FPS = 30;

export type Seg = {
	/** The number k, and how to show it (p/q, or 'sqrt2'). */
	k: number;
	p: number;
	q: number;
	sqrt2?: boolean;
	/** θ range (radians) drawn over [start, drawEnd]; the picture holds until `end`. */
	theta0: number;
	theta1: number;
	start: number;
	drawEnd: number;
	end: number;
	/** 'linear' or 'accel' (slow start, faster and faster). */
	ease: 'linear' | 'accel';
	/** Distinct petals the whole curve has (0 = never closes). */
	petals: number;
	/** Turns it takes to close (0 = never). */
	turns: number;
};

const PI = Math.PI;
const half = (k: number) => PI / (2 * k);

export const SEGS: Seg[] = [
	{k: 3, p: 3, q: 1, theta0: -half(3), theta1: -half(3) + 2 * PI, start: 1.0, drawEnd: 6.6, end: 7.2, ease: 'linear', petals: 3, turns: 0.5},
	{k: 4, p: 4, q: 1, theta0: -half(4), theta1: -half(4) + 2 * PI, start: 7.4, drawEnd: 13.0, end: 13.6, ease: 'linear', petals: 8, turns: 1},
	{k: 5, p: 5, q: 1, theta0: -half(5), theta1: -half(5) + PI, start: 13.8, drawEnd: 15.8, end: 16.3, ease: 'linear', petals: 5, turns: 0.5},
	{k: 6, p: 6, q: 1, theta0: -half(6), theta1: -half(6) + 2 * PI, start: 16.4, drawEnd: 19.0, end: 19.6, ease: 'linear', petals: 12, turns: 1},
	{k: 7 / 4, p: 7, q: 4, theta0: -half(7 / 4), theta1: -half(7 / 4) + 8 * PI, start: 19.9, drawEnd: 23.5, end: 24.0, ease: 'linear', petals: 14, turns: 4},
	{k: Math.SQRT2, p: 0, q: 0, sqrt2: true, theta0: 0, theta1: 20 * 2 * PI, start: 24.2, drawEnd: 28.3, end: 30, ease: 'accel', petals: 0, turns: 0},
];

export const BEAT = {
	k3Half: 1.0 + (6.6 - 1.0) / 2, // k = 3's first half turn done: 3 petals
	fade: 28.3,
	end: 30,
} as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** The θ reached in a segment at time t. */
export function segTheta(s: Seg, t: number): number {
	const u = clamp01((t - s.start) / (s.drawEnd - s.start));
	const w = s.ease === 'accel' ? u * u : u;
	return s.theta0 + (s.theta1 - s.theta0) * w;
}

/** The time a segment reaches angle θ. */
export function segTimeOf(s: Seg, theta: number): number {
	const w = clamp01((theta - s.theta0) / (s.theta1 - s.theta0));
	const u = s.ease === 'accel' ? Math.sqrt(w) : w;
	return s.start + u * (s.drawEnd - s.start);
}

/** The segment on screen at time t (the first before it starts, the last after it ends). */
export function segAt(t: number): Seg {
	for (const s of SEGS) if (t < s.end) return s;
	return SEGS[SEGS.length - 1];
}

/** Petal tips reached between θ0 and θ1: θ, sign, direction (0…2π). */
export function tipsBetween(k: number, theta0: number, theta1: number): {theta: number; sign: 1 | -1; dir: number}[] {
	const out: {theta: number; sign: 1 | -1; dir: number}[] = [];
	for (let m = Math.ceil((theta0 * k) / PI - 1e-9); (m * PI) / k <= theta1 + 1e-9; m++) {
		const theta = (m * PI) / k;
		const sign: 1 | -1 = ((m % 2) + 2) % 2 === 0 ? 1 : -1;
		let dir = sign > 0 ? theta : theta + PI;
		dir = ((dir % (2 * PI)) + 2 * PI) % (2 * PI);
		out.push({theta, sign, dir});
	}
	return out;
}

/** Distinct petals completed by θ (a petal is complete once θ passes its tip by 90°/k). */
export function petalsDone(s: Seg, theta: number): number {
	const dirs: number[] = [];
	for (const tip of tipsBetween(s.k, s.theta0, theta - half(s.k) + 1e-9)) {
		if (!dirs.some((d) => Math.min(Math.abs(d - tip.dir), 2 * PI - Math.abs(d - tip.dir)) < 1e-6)) dirs.push(tip.dir);
	}
	return dirs.length;
}

// ── Sound ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A G major scale from G3 (degree 0 = 196 Hz), two octaves (14 degrees). */
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const degreeHz = (d: number) => 196 * 2 ** ((12 * Math.floor(d / 7) + MAJOR[((d % 7) + 7) % 7]) / 12);
/**
 * A tip's note: its direction round the circle → one of 14 scale degrees (0° = the lowest). 14 keeps every whole-k
 * rose up to 8 petals (and 7/4's 14) on distinct notes, and 3 petals aren't octaves of each other.
 */
export const dirDegree = (dir: number) => Math.round((dir / (2 * PI)) * 14) % 14;

export type Note = {t: number; hz: number; pan: number; amp: number};

/** Every note of the Short, in time order: one per petal tip as the pen reaches it. */
export const NOTES: Note[] = (() => {
	const out: Note[] = [];
	for (const s of SEGS) {
		const tips = tipsBetween(s.k, s.theta0, s.theta1);
		tips.forEach((tip, i) => {
			const t = segTimeOf(s, tip.theta);
			const fast = s.sqrt2 ? 0.55 - 0.25 * (i / tips.length) : 1;
			out.push({t, hz: degreeHz(dirDegree(tip.dir)), pan: 0.6 * Math.cos(tip.dir), amp: (tip.sign > 0 ? 0.8 : 0.66) * fast});
		});
	}
	return out.filter((n) => n.t < BEAT.fade + 0.4).sort((a, b) => a.t - b.t);
})();

/** Soft chords: k = 4's eighth petal (G4 + D5 + G5), and the end (low G). */
export const CHORDS: {t: number; hz: number[]; amp: number}[] = [
	{t: SEGS[1].drawEnd, hz: [392, 587.33, 783.99], amp: 0.7},
	{t: BEAT.fade, hz: [98, 196], amp: 0.6},
];
