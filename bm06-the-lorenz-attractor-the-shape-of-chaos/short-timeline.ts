// BM06 Short: one point on the Lorenz attractor, then a second point a millionth away. They fly together, then split.
// Shared by the video and the sound generator (sonify.mjs). Node loads this file with type
// stripping, which can't follow extensionless imports, so the Lorenz math is passed in (`shortPaths(L)`) rather than
// imported here; the type-only import below is erased.
//
// The sound: every loop is a note. Each time a point's height z peaks (once per loop round an eye), it plays a note
// whose pitch is that peak's height (Lorenz's own 1963 measurement, see S13), panned to the wing it's on. The second
// point's notes are identical to the first's while they fly together (each voice at half level, so the sum sounds like
// one), then the one melody splits into two.
import type * as Lorenz from './lorenz.ts';

export const DURATION_SEC = 30;
export const FPS = 30;
/** Model time per second of video. */
export const SPEED = 1.5;
/** RK4 step (model time). SPEED / FPS / DT = 10 steps per frame. */
export const DT = 0.005;
export const STEPS_PER_FRAME = Math.round(SPEED / FPS / DT);
/** The second point appears at this time (s), a millionth away from the first in x. */
export const B_AT = 8;
export const B_OFFSET = 1e-6;

/** The story beats (s). `split` and `apart` are measured from the paths (gap > 0.5 and > 8): about 18.2 s and 21.1 s. */
export const BEAT = {rules: 0, never: 3.6, second: B_AT, together: 13, title: 24.5, fade: 28.4, end: DURATION_SEC};

/** Note pitch from a peak's height: z = 31 → 220 Hz to z = 46.4 → 880 Hz (two octaves). */
export const pitchHz = (z: number): number => 220 * 2 ** ((2 * (z - 31)) / 15.4);

export type Note = {t: number; z: number; x: number; voice: 0 | 1};

/** Index along path A at video time s (fractional). */
export const indexAt = (s: number): number => s * FPS * STEPS_PER_FRAME;

export function shortPaths(L: typeof Lorenz) {
	const A = L.trajectory(L.ON_SHAPE, DURATION_SEC * FPS * STEPS_PER_FRAME);
	const iB = Math.round(indexAt(B_AT));
	const B = L.trajectory([A[iB][0] + B_OFFSET, A[iB][1], A[iB][2]], (DURATION_SEC - B_AT) * FPS * STEPS_PER_FRAME);
	/** First video time (s) the points are more than `gap` apart. */
	const gapAt = (gap: number): number => {
		for (let j = 0; j < B.length; j++) if (L.dist(A[iB + j], B[j]) > gap) return B_AT + (j * DT) / SPEED;
		return DURATION_SEC;
	};
	const split = gapAt(0.5);
	const apart = gapAt(8);
	const notes: Note[] = [
		...L.zPeaks(A, DT).map((p) => ({t: p.t / SPEED, z: p.z, x: p.x, voice: 0 as const})),
		...L.zPeaks(B, DT).map((p) => ({t: B_AT + p.t / SPEED, z: p.z, x: p.x, voice: 1 as const})),
	].sort((a, b) => a.t - b.t);
	return {A, B, iB, split, apart, notes};
}
