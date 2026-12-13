// BM07 Short timeline (pure, Node-loadable: shared by the video's Short and sonify.mjs).
// 30 s, no narration. Seeds appear one at a time, each turned 137.5° from the last, and grow into a sunflower. Then the
// knob turns: ½, ⅓, ¼ and ⅖ of a turn make 2, 3, 4 and 5 spokes; 137.0° and 138.2° (close to 8/21 and 5/13) make bent
// spokes with gaps; back at the golden angle the head is whole and its 34 and 55 spirals light up.
// Every seed is a note: note k plays seed k's direction (k·α around the circle) as a pitch over one octave, 7 notes a
// second, so a fraction of a turn plays a short repeating loop (⅓ turn: three notes) and the golden angle never repeats.

export const DURATION_SEC = 30;
export const FPS = 30;
export const SEEDS = 1000;
export const GOLDEN = 360 / (((1 + Math.sqrt(5)) / 2) ** 2);

/** Notes: 7 a second from T0; note k (1, 2, 3, …) is seed k. */
export const NOTE_RATE = 7;
export const T0 = 0.3;
export const noteTime = (k: number) => T0 + (k - 1) / NOTE_RATE;

export const BEAT = {
	grow: 3.3, // the first 21 seeds come in with their notes; then the head fills to 1,000
	full: 8.6,
	half: 9.4, // ½ turn
	third: 11.4, // ⅓
	quarter: 13.4, // ¼
	fifth: 15.4, // ⅖
	near: 17.6, // 137.0°
	near2: 19.6, // 138.2° (not 138.0°: that is exactly 23/60 of a turn, 60 straight spokes further out)
	golden: 21.6, // back to 137.5°
	spirals: 22.6,
	title: 24.6,
	fade: 28.4,
	end: 30,
};

/** The knob: [time, angle] keys, eased between (0.6 s moves). */
export const KEYS: [number, number][] = [
	[0, GOLDEN],
	[BEAT.half - 0.6, GOLDEN],
	[BEAT.half, 180],
	[BEAT.third - 0.6, 180],
	[BEAT.third, 120],
	[BEAT.quarter - 0.6, 120],
	[BEAT.quarter, 90],
	[BEAT.fifth - 0.6, 90],
	[BEAT.fifth, 144],
	[BEAT.near - 0.7, 144],
	[BEAT.near, 137.0],
	[BEAT.near2 - 0.6, 137.0],
	[BEAT.near2, 138.2],
	[BEAT.golden - 0.7, 138.2],
	[BEAT.golden, GOLDEN],
	[DURATION_SEC, GOLDEN],
];

const smooth = (v: number) => {
	const s = Math.max(0, Math.min(1, v));
	return s * s * (3 - 2 * s);
};

/** The turn between seeds at time t (degrees). */
export function angleAt(t: number): number {
	for (let i = 1; i < KEYS.length; i++) {
		const [t1, a1] = KEYS[i];
		if (t <= t1) {
			const [t0, a0] = KEYS[i - 1];
			return a0 + (a1 - a0) * smooth((t - t0) / Math.max(1e-6, t1 - t0));
		}
	}
	return KEYS[KEYS.length - 1][1];
}

/** Seeds shown at time t: one per note for the first 21, then filling to 1,000 by BEAT.full; emptying during the fade. */
export function countAt(t: number): number {
	const first = Math.max(0, Math.min(21, (t - T0) * NOTE_RATE + 1));
	if (t <= BEAT.grow) return first;
	const u = smooth((t - BEAT.grow) / (BEAT.full - BEAT.grow));
	const c = 21 + (SEEDS - 21) * u * u;
	const out = smooth((t - BEAT.fade) / (BEAT.end - BEAT.fade - 0.15));
	return c * (1 - out);
}

/** A seed's direction as a share of a turn (0–1). */
export const direction = (k: number, alpha: number) => (((k * alpha) / 360) % 1 + 1) % 1;
/** The pitch for a direction: one octave from 330 Hz (direction 0, to the right) round to 660 Hz. */
export const pitchHz = (d: number) => 330 * 2 ** d;

/** Every note: seed k, its time, the angle then, its direction and pitch. */
export function notes(): {k: number; t: number; alpha: number; d: number; hz: number}[] {
	const out = [];
	for (let k = 1; ; k++) {
		const t = noteTime(k);
		if (t > BEAT.fade + 0.4) break;
		const alpha = angleAt(t);
		const d = direction(k, alpha);
		out.push({k, t, alpha, d, hz: pitchHz(d)});
	}
	return out;
}

/** The fraction label for the current angle, if it's one of the shown fractions. */
export const FRACTIONS: {deg: number; label: string; spokes: number}[] = [
	{deg: 180, label: '1/2 turn', spokes: 2},
	{deg: 120, label: '1/3 turn', spokes: 3},
	{deg: 90, label: '1/4 turn', spokes: 4},
	{deg: 144, label: '2/5 turn', spokes: 5},
];
