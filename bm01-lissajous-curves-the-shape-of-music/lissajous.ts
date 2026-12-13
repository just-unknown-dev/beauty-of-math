// BM01 Short: the 3:2 Lissajous figure (approved as the style test "v3").
// Shared by the video and the sound generator (sonify.mjs), so the picture and the
// sound come from the same numbers. Keep it free of runtime imports: Node loads it with type stripping.
//
// The sound is the curve. Left speaker = x, right speaker = y, so on an oscilloscope in XY mode the audio draws
// this exact figure. At real speed it repeats 150 times a second; the video shows it slowed down.

export const FPS = 30;
export const DURATION_SEC = 30;

export const BASE_HZ = 150;
export const X_HZ = 3 * BASE_HZ; // 450 Hz, left speaker, moves the pen sideways
export const Y_HZ = 2 * BASE_HZ; // 300 Hz, right speaker, moves the pen up and down
// δ = 0 gives the classic closed 3:2 figure. Avoid δ = 45° (+ any multiple of 90°): there the curve doubles back
// on itself and collapses into an open ribbon.
export const DELTA0 = 0;

/** Beat times in seconds. */
export const BEAT = {
	closed: 8, // the pen finishes its first loop
	detuneFrom: 11,
	detuneTo: 21, // back in tune
	fastFrom: 21, // the pen speeds up toward "real speed"
	fastRamp: 3,
	outro: 26,
	fadeFrom: 28.6,
	end: 30,
} as const;

/** Full phase turns the left note gains while it's out of tune. */
export const DETUNE_TURNS = 2;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** How far the left note is out of tune, in Hz: 0 → 0.4 → 0 over the detune window (a sin² bump). */
export function detuneHz(t: number): number {
	const w = BEAT.detuneTo - BEAT.detuneFrom;
	const u = (t - BEAT.detuneFrom) / w;
	if (u <= 0 || u >= 1) return 0;
	return (DETUNE_TURNS / w) * (1 - Math.cos(2 * Math.PI * u));
}

/** Phase the left note has gained from the detune, in turns (the integral of detuneHz). */
export function detuneTurns(t: number): number {
	const u = clamp01((t - BEAT.detuneFrom) / (BEAT.detuneTo - BEAT.detuneFrom));
	return DETUNE_TURNS * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
}

/** δ in x = sin(3t + δ), radians. */
export function delta(t: number): number {
	return DELTA0 + 2 * Math.PI * detuneTurns(t);
}

/** Pen speed in the video, loops per second: one loop per 8 s, then a smooth ramp up to about 2 loops/s.
 * FAST is tuned so the pen draws exactly 18 loops in 30 s and ends where it started (penLoops(30) = 18). */
const SLOW = 1 / BEAT.closed;
const FAST = 2.025;

/** Loops the video's pen has drawn by time t (the integral of the pen speed). */
export function penLoops(t: number): number {
	const s = (t - BEAT.fastFrom) / BEAT.fastRamp;
	// The ramp is a smoothstep, 3s² − 2s³; its integral is s³ − s⁴/2.
	const ramp = s <= 0 ? 0 : s <= 1 ? s ** 3 - s ** 4 / 2 : 0.5 + (s - 1);
	return SLOW * t + (FAST - SLOW) * BEAT.fastRamp * ramp;
}

/** Pen speed at time t, loops per second. */
export function penSpeed(t: number): number {
	const s = clamp01((t - BEAT.fastFrom) / BEAT.fastRamp);
	return SLOW + (FAST - SLOW) * (3 * s * s - 2 * s * s * s);
}

/** The curve: x = sin(3τ + δ), y = sin(2τ), both in −1…1, y pointing up. */
export function point(tau: number, ph: number): [number, number] {
	return [Math.sin(3 * tau + ph), Math.sin(2 * tau)];
}
