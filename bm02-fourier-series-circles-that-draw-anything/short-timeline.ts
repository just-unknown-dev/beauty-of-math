// BM02 Short: spinning circles draw π. The timeline is shared by the video and the sound generator
// (sonify.mjs), so picture and sound always use the same number of circles. No runtime imports: Node
// loads it with type stripping.
//
// The sound is the drawing: left speaker = x, right speaker = y of the pen, the whole π traced 220 times a second.
// With one circle it's a pure tone; every circle added is a harmonic (k × 220 Hz), so the tone fills out as π appears.

export const DURATION_SEC = 30;
/** One lap of the drawing in the video. */
export const LAP_SEC = 4;
/** Laps per second in the sound (the pitch of the tone). */
export const AUDIO_LAP_HZ = 220;

export const BEAT = {
	second: 4, // the second circle fades in
	more: 8, // circles start doubling
	pi: 16, // ~64 circles: π is readable
	crisp: 17.2, // the chime
	full: 21, // 400 circles
	hear: 22,
	outro: 26,
	fadeFrom: 28.6,
	end: 30,
} as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
	const s = clamp01(v);
	return s * s * (3 - 2 * s);
};

/** How many circles are spinning at time t (fractional: the next one fades in). */
export function circlesAt(t: number): number {
	if (t < BEAT.second) return 1;
	if (t < BEAT.second + 1) return 1 + smooth(t - BEAT.second);
	if (t < BEAT.more) return 2;
	if (t < BEAT.pi) return 2 * 32 ** ((t - BEAT.more) / (BEAT.pi - BEAT.more)); // 2 → 64
	if (t < BEAT.full) return 64 * (400 / 64) ** ((t - BEAT.pi) / (BEAT.full - BEAT.pi)); // 64 → 400
	return 400;
}

/** Brightness of the drawing: up over the first 0.2 s, back down to the frame-0 look at the end (seamless loop). */
export function brightness(t: number): number {
	return Math.min(smooth(t / 0.2), 1 - smooth((t - BEAT.fadeFrom) / (BEAT.end - BEAT.fadeFrom)));
}
