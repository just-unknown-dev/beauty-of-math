// BM04 Short: one continuous zoom from the whole Mandelbrot set into seahorse valley, ending on a mini copy of the
// set (period 156, about 484 million times smaller), framed and turned exactly like the start, so the Short loops.
// Shared by the video and the sound generator (sonify.mjs). Node loads it with type stripping,
// so it has no runtime imports: the mandelbrot.ts functions are passed in (makeZoom).
//
// The sound: a ring around the view's centre, pushed outwards where the set's escape times are slow, smoothed to its
// 12 largest spinning circles and traced 220 times a second (left = x, right = y). On an oscilloscope it draws that
// ring; its timbre changes as the zoom passes the set's spirals.
import type * as Mandel from './mandelbrot.ts';

export const DURATION_SEC = 30;
export const AUDIO_LAP_HZ = 220;

/** The mini copy the zoom ends on: nucleus (Newton-refined) and period. */
export const MINI = {c: [-0.74364593686659708, 0.13182434454981595] as [number, number], period: 156};

/** The whole set framed for the portrait Short (width = across the 1080 px frame). */
export const HOME_P: Mandel.View = {center: [-0.765, 0], width: 3.05};

export const BEAT = {
	zoomFrom: 2.4, // the zoom starts
	arrive: 24, // the copy is fully framed
	chime: 23.7,
	loopFrom: 28.4, // dissolve back to the whole set
	end: 30,
} as const;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
	const s = clamp01(v);
	return s * s * (3 - 2 * s);
};

/** The zoom's progress (0 → 1): gentle start, steady middle, soft arrival. */
export function zoomProgress(t: number): number {
	const u = clamp01((t - BEAT.zoomFrom) / (BEAT.arrive - BEAT.zoomFrom));
	// smootherstep: speed eases in and out, mostly constant in between
	return u * u * u * (u * (6 * u - 15) + 10);
}

/** How much of the start view shows through at the end (the loop dissolve). */
export function loopMix(t: number): number {
	return smooth((t - BEAT.loopFrom) / (BEAT.end - BEAT.loopFrom));
}

export type ZoomState = {view: Mandel.View; rotation: number; magnification: number};

type Kit = Pick<typeof Mandel, 'zoomView' | 'miniView' | 'miniScaleFit'>;

/**
 * Builds the zoom from the mandelbrot.ts functions. `home` frames the whole set (default: the Short's portrait framing;
 * the long form passes mandelbrot.ts's 16:9 HOME). viewAt(t) follows the Short's timing; at(k) gives the state at zoom
 * progress k (0 = the whole set, 1 = the copy framed exactly like it), for scenes with their own timing.
 */
export function makeZoom(M: Kit, home: Mandel.View = HOME_P) {
	const s = M.miniScaleFit(MINI.c, MINI.period);
	const end = M.miniView(MINI.c, s, home);
	const at = (k: number): ZoomState => {
		const view = M.zoomView(home, end.view, k);
		return {view, rotation: end.rotation * k, magnification: home.width / view.width};
	};
	return {end, scale: s, at, viewAt: (t: number): ZoomState => at(zoomProgress(t))};
}
