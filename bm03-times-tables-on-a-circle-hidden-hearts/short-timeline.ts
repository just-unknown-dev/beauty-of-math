// BM03 Short: the two times table on 200 points draws a heart, then the multiplier climbs ×2 → ×6 (one more cusp each
// time) and glides home. The timeline is shared by the video and the sound generator
// (sonify.mjs), so picture and sound always use the same multiplier. No runtime imports: Node loads it
// with type stripping.
//
// The sound is the curve: left speaker = x, right speaker = y of the ×m curve, traced 220 times a second. The curve is
// two spinning circles (speed 1 and speed m), so you hear 220 Hz plus m × 220 Hz: an octave for the heart, then the
// next harmonic for each table.

export const DURATION_SEC = 30;
export const N_POINTS = 200;
/** Laps per second in the sound (the pitch of the low note). */
export const AUDIO_LAP_HZ = 220;

export const BEAT = {
	draw: 0.8, // lines start
	drawn: 8.6, // all 200 lines are in
	heart: 8.8, // the heart glows (the chime)
	climb: 13, // ×2 → ×3 → … → ×6
	top: 21.5,
	hear: 22,
	back: 26.4, // ×6 glides home to ×2
	home: 28.3,
	fadeFrom: 28.6,
	end: 30,
} as const;

/** Each step of the climb lasts (top − climb)/4 s: a glide of GLIDE_SEC, then a hold. */
export const GLIDE_SEC = 1.25;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
	const s = clamp01(v);
	return s * s * (3 - 2 * s);
};

/** The glides: [start s, end s, multiplier at the end]. */
export const GLIDES: [number, number, number][] = [
	...[0, 1, 2, 3].map((i): [number, number, number] => {
		const t0 = BEAT.climb + (i * (BEAT.top - BEAT.climb)) / 4;
		return [t0, t0 + GLIDE_SEC, 3 + i];
	}),
	[BEAT.back, BEAT.home, 2],
];

/** The multiplier at time t (fractional while gliding). */
export function multiplierAt(t: number): number {
	let m = 2;
	for (const [t0, t1, to] of GLIDES) {
		if (t < t0) break;
		const from = m;
		m = from + (to - from) * smooth((t - t0) / (t1 - t0));
		if (t < t1) return m;
		m = to;
	}
	return m;
}

/** How many lines are drawn at time t (fractional: the next one grows). */
export function linesAt(t: number): number {
	return N_POINTS * smooth((t - BEAT.draw) / (BEAT.drawn - BEAT.draw));
}

/** Brightness of the lines: full until fadeFrom, then down to the frame-0 look (points only) for a seamless loop. */
export function linesOpacity(t: number): number {
	return 1 - smooth((t - BEAT.fadeFrom) / (BEAT.end - BEAT.fadeFrom));
}

/** How close m is to a whole number (1 at whole numbers, 0 a little way off): the curve glows only when it closes. */
export function wholeness(m: number): number {
	return 1 - smooth(Math.abs(m - Math.round(m)) / 0.12);
}

/** The curve's glow: in on the heart beat, only near whole multipliers, out with the lines. */
export function curveGlow(t: number): number {
	return smooth((t - BEAT.heart) / 0.6) * wholeness(multiplierAt(t)) * linesOpacity(t);
}

/** The sound's level (0–1): it grows as the heart appears and fades with the lines. */
export function toneLevel(t: number): number {
	return smooth(linesAt(t) / N_POINTS) * linesOpacity(t);
}
