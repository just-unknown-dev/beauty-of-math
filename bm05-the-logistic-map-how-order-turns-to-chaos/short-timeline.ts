// BM05 Short: one knob, turned from order to chaos. The knob r of x → r·x(1 − x) is held at one value (steady), two
// (r = 3.2), four (3.5), eight (3.56), then glides through chaos, stops in the window of three (3.835), climbs to the
// top (4), and rewinds to the start, so the Short loops.
// Shared by the video and the sound generator (sonify.mjs). Node loads it with type stripping,
// so it has no runtime imports (the one-line rule is repeated here).
//
// The sound: every year of the rule is one note, eight a second. Its pitch is the population x, over two octaves
// (220 Hz at x = 0 to 880 Hz at x = 1), so a steady state is one repeated note, period two a trill, period three a
// three-note waltz, and chaos a melody that never repeats.

export const DURATION_SEC = 30;
/** Years (notes) per second. */
export const NOTE_RATE = 8;
/** The first year's population. */
export const X0 = 0.2;
/** The diagram's knob range, left to right. */
export const R_MIN = 2.8;
export const R_MAX = 4;

/** [time s, r]: holds and glides. Between keys r eases (smoothstep). It rises the whole way to 27.6 s, then rewinds. */
export const KEYS: [number, number][] = [
	[0, 2.9],
	[2.6, 2.9],
	[3.4, 3.2],
	[6.6, 3.2],
	[7.4, 3.5],
	[10.6, 3.5],
	[11.4, 3.56],
	[14.6, 3.56],
	[16.2, 3.72],
	[19.3, 3.8],
	[20, 3.835],
	[24, 3.835],
	[25.2, 3.97],
	[27.6, 4],
	[30, 2.9],
];

export const BEAT = {
	two: 3.4,
	four: 7.4,
	eight: 11.4,
	chaos: 14.6,
	three: 20,
	chaosAgain: 24,
	top: 27.6,
	end: 30,
} as const;

const smooth = (v: number) => {
	const s = Math.max(0, Math.min(1, v));
	return s * s * (3 - 2 * s);
};

/** The knob at time t. */
export function rAt(t: number): number {
	if (t <= KEYS[0][0]) return KEYS[0][1];
	for (let i = 1; i < KEYS.length; i++) {
		const [t1, r1] = KEYS[i];
		if (t <= t1) {
			const [t0, r0] = KEYS[i - 1];
			return r0 + (r1 - r0) * smooth((t - t0) / (t1 - t0));
		}
	}
	return KEYS[KEYS.length - 1][1];
}

export type Note = {t: number; r: number; x: number};

/** Every year of the Short: note k at k / NOTE_RATE seconds, x_k = r·x_(k−1)·(1 − x_(k−1)) with the knob at that time. */
export function notes(): Note[] {
	const out: Note[] = [];
	let x = X0;
	const n = DURATION_SEC * NOTE_RATE;
	for (let k = 0; k < n; k++) {
		const t = k / NOTE_RATE;
		const r = rAt(t);
		if (k > 0) x = r * x * (1 - x);
		out.push({t, r, x});
	}
	return out;
}

/** A note's pitch: two octaves, 220 Hz (x = 0) to 880 Hz (x = 1). */
export const pitchHz = (x: number): number => 220 * 4 ** x;
