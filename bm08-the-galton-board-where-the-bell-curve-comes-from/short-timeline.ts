// BM08 Short timeline (pure, Node-loadable: shared by the video's Short and sonify.mjs).
// 30 s, no narration. One ball drops slowly through 12 rows of pins, its lefts and rights spelled out; then more,
// faster and faster, and the heap in the 13 slots grows into a bell; the bell curve is drawn over it; the heap fades so
// the Short loops. Every ball that lands is a note: its slot on a pentatonic scale (slot 0 lowest, slot 12 highest),
// panned to its side, so the middle notes ring most often: you hear the bell.

export const DURATION_SEC = 30;
export const FPS = 30;
export const ROWS = 12;
export const SEED = 8;
/** Balls simulated (more than are ever dropped). */
export const N_BALLS = 600;
/** Seconds per row for every ball (they all fall at the same speed). */
export const ROW_SEC = 0.13;
/** A ball falls one row from the funnel, 12 rows of pins, then one more into its slot. */
export const TRAVEL_SEC = (ROWS + 2) * ROW_SEC;

export const BEAT = {
	first: 0.2, // the first ball drops
	stream: 3.6, // more balls
	fast: 9.5, // full speed
	curve: 20.5, // the bell curve over the heap
	title: 24.5,
	stop: 26.5, // no more balls
	fade: 28.3,
	end: 30,
};

/** Drop rate (balls per second) at time t: one slow ball, then faster and faster, then none. */
export function rateAt(t: number): number {
	if (t < BEAT.stream) return 0;
	if (t < BEAT.fast) return 0.8 + (25 - 0.8) * ((t - BEAT.stream) / (BEAT.fast - BEAT.stream)) ** 2;
	if (t < BEAT.stop) return 25;
	return 0;
}

/** Drop times of every ball (seconds): ball 0 at BEAT.first, the rest by integrating rateAt. */
export const DROP_TIMES: number[] = (() => {
	const out = [BEAT.first];
	let acc = 0;
	const dt = 1 / 600;
	for (let t = BEAT.stream; t < BEAT.stop && out.length < N_BALLS; t += dt) {
		acc += rateAt(t) * dt;
		while (acc >= 1 && out.length < N_BALLS) {
			acc -= 1;
			out.push(t);
		}
	}
	return out;
})();

/** The first ball falls slowly so its path can be read: its own seconds per row. */
export const FIRST_ROW_SEC = 0.24;

/** When ball i lands. */
export const landTime = (i: number) => DROP_TIMES[i] + (i === 0 ? (ROWS + 2) * FIRST_ROW_SEC : TRAVEL_SEC);

/** A slot's note: a major pentatonic scale from C4 (slot 0) up three octaves' worth of degrees (slot 12 = E6). */
const PENTA = [0, 2, 4, 7, 9];
export const slotHz = (k: number) => 261.63 * 2 ** ((12 * Math.floor(k / 5) + PENTA[k % 5]) / 12);
