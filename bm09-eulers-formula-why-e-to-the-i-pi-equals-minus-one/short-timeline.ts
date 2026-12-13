// BM09 Short timeline (pure, Node-loadable: shared by the video's Short and sonify.mjs).
// 30 s, no narration. "e^(iπ) = −1?" → a point turns once round the unit circle (e^(iθ)), its shadows cos θ and sin θ
// on the axes → the same half turn built from n small steps, (1 + iπ/n)^n for n = 1, 2, 3, 4, 6, 10, 25, 100, each
// path curling closer to −1 → e^(iπ) = −1, then + 1 = 0. Every turn of 30° in the first part is a note pitched by the
// point's height (you hear the sine); every step in the second part is a note pitched by the point's angle (each run
// climbs further, ending closer to the −1 note), panned by how far right or left the point is.

// Self-contained (Node loads this file directly, without the kit): the same math as euler.ts.
type Cx = readonly [number, number];
const MINUS_ONE: Cx = [-1, 0];
const arg = (a: Cx) => Math.atan2(a[1], a[0]);
const dist = (a: Cx, b: Cx) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const expi = (th: number): Cx => [Math.cos(th), Math.sin(th)];
/** (1 + iθ/n)^k for k = 0…n, as euler.ts's stepPath. */
function stepPath(theta: number, n: number): Cx[] {
	const out: Cx[] = [[1, 0]];
	let z: Cx = [1, 0];
	for (let k = 0; k < n; k++) {
		z = [z[0] - z[1] * (theta / n), z[1] + z[0] * (theta / n)];
		out.push(z);
	}
	return out;
}

export const DURATION_SEC = 30;
export const FPS = 30;

export const BEAT = {
	ask: 0, // e^(iπ) = −1 ?
	turn: 2.6, // the point starts its full turn
	turnEnd: 9.2,
	zoom: 9.4, // the plane steps back to fit the step paths
	steps: 10.4, // the first step path
	land: 22.8, // the half circle, e^(iπ) = −1
	identity: 24.6, // + 1 = 0
	end1: 26.6, // last caption
	fade: 28.3,
	end: 30,
} as const;

/** θ during the full turn (linear, so the 30° notes are evenly spaced). */
export function turnTheta(t: number): number {
	const u = (t - BEAT.turn) / (BEAT.turnEnd - BEAT.turn);
	return 2 * Math.PI * Math.max(0, Math.min(1, u));
}

/** The step counts shown, in order. */
export const STEP_NS = [1, 2, 3, 4, 6, 10, 25, 100] as const;
const DRAW_SEC: Record<number, number> = {1: 0.7, 2: 0.8, 3: 0.85, 4: 0.9, 6: 1.0, 10: 1.1, 25: 1.3, 100: 1.7};
const HOLD_SEC = 0.42;

export type StepRun = {n: number; start: number; drawEnd: number; end: number; pts: Cx[]; land: Cx; off: number};
/** Each n's path: when it starts drawing, when it's fully drawn, when the next one starts. */
export const STEP_RUNS: StepRun[] = (() => {
	const out: StepRun[] = [];
	let t = BEAT.steps;
	for (const n of STEP_NS) {
		const pts = stepPath(Math.PI, n);
		const land = pts[pts.length - 1];
		const drawEnd = t + DRAW_SEC[n];
		out.push({n, start: t, drawEnd, end: drawEnd + HOLD_SEC, pts, land, off: dist(land, MINUS_ONE)});
		t = drawEnd + HOLD_SEC;
	}
	return out;
})();

/** The run on screen at time t (the last one stays). */
export function runAt(t: number): StepRun | null {
	if (t < BEAT.steps) return null;
	for (const r of STEP_RUNS) if (t < r.end) return r;
	return STEP_RUNS[STEP_RUNS.length - 1];
}

// ── Sound ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A major pentatonic scale from A3 (degree 0 = 220 Hz). */
const PENTA = [0, 2, 4, 7, 9];
export const degreeHz = (d: number) => 220 * 2 ** ((12 * Math.floor(d / 5) + PENTA[((d % 5) + 5) % 5]) / 12);

export type Note = {t: number; hz: number; pan: number; amp: number};

/** Every note of the Short, in time order. */
export const NOTES: Note[] = (() => {
	const out: Note[] = [];
	// The turn: a note every 30°, pitch from the height (sin θ: degrees 0…8 around the middle), pan from cos θ.
	for (let k = 0; k <= 12; k++) {
		const th = (k * Math.PI) / 6;
		const t = BEAT.turn + (k / 12) * (BEAT.turnEnd - BEAT.turn);
		const [re, im] = expi(th);
		out.push({t, hz: degreeHz(Math.round(4 + 4 * im)), pan: 0.6 * re, amp: k === 0 || k === 12 ? 0.9 : 0.7});
	}
	// The steps: a note per step, pitch from the point's angle (0 … π → degrees 0 … 10), pan from its real part.
	for (const r of STEP_RUNS) {
		const per = r.n >= 25 ? 0.32 : r.n >= 10 ? 0.5 : 0.75;
		for (let k = 1; k <= r.n; k++) {
			const z = r.pts[k];
			const a = Math.max(0, arg(z));
			const t = r.start + (k / r.n) * (r.drawEnd - r.start);
			out.push({t, hz: degreeHz(Math.round((a / Math.PI) * 10)), pan: Math.max(-1, Math.min(1, z[0] / 2.4)) * 0.7, amp: k === r.n ? 0.95 : per});
		}
	}
	return out.sort((p, q) => p.t - q.t);
})();

/** The landing chord (−1: A4 + E5 + A5) and the identity's low A. */
export const CHORDS: {t: number; hz: number[]; amp: number}[] = [
	{t: BEAT.land, hz: [440, 659.26, 880], amp: 0.8},
	{t: BEAT.identity, hz: [110, 220], amp: 0.7},
];
