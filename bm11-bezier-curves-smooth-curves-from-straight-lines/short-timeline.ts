// BM11 Short timeline (pure, Node-loadable: shared by the video's Short and sonify.mjs).
// 30 s, no narration. One slide along a line → three points: the line between two sliders, drawn at 16 values of t
// (string art), makes a parabola, then the construction traces it → four points: 20 strings make the cubic, then the
// full construction traces it → the Noto Serif g: its 85 points, then all 58 pieces of its outline draw at once.
// Every string is a note pitched by its length (shorter → higher, as on a real string), and every curve of the g a
// note pitched the same way by the distance between its ends.

// Self-contained (Node loads this file directly, without the kit): the same maths as bezier.ts. The g's points
// are passed in (from glyph.ts, which has no imports).

export const DURATION_SEC = 30;
export const FPS = 30;
export const W = 1080;
export const CX = W / 2;

export type Pt = [number, number];
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export function levels(pts: Pt[], t: number): Pt[][] {
	const L: Pt[][] = [pts];
	while (L[L.length - 1].length > 1) {
		const p = L[L.length - 1];
		const next: Pt[] = [];
		for (let i = 0; i + 1 < p.length; i++) next.push(lerp(p[i], p[i + 1], t));
		L.push(next);
	}
	return L;
}
const len = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ── Geometry (Short pixels, y down) ─────────────────────────────────────────────────────────────────────────────

/** Stage 1: one line. */
export const LINE: Pt[] = [
	[200, 1150],
	[880, 760],
];
/** Stage 2: three points, an upside-down V. */
export const QUAD: Pt[] = [
	[160, 1290],
	[540, 520],
	[920, 1290],
];
/** Stage 3: four points: the long form's running example (unit box (0.05, 0.15) (0.25, 0.95) (0.85, 0.85) (0.95, 0.1),
 *  y up) placed in the box x 100…980, y 520…1330. */
const RUN: Pt[] = [
	[0.05, 0.15],
	[0.25, 0.95],
	[0.85, 0.85],
	[0.95, 0.1],
];
const BOX = {x: 100, y: 520, w: 880, h: 810};
export const CUBIC: Pt[] = RUN.map(([x, y]) => [BOX.x + x * BOX.w, BOX.y + (1 - y) * BOX.h]);
/** Stage 4: the g, its bounding box centred here, this tall. */
export const GLYPH_AT = {cx: CX, cy: 930, height: 800};

// ── Timing (seconds) ────────────────────────────────────────────────────────────────────────────────────────────

export const STAGE = {
	slide: {start: 0, legAt: 0.25, from: 0.9, to: 2.5, end: 3.1},
	quad: {start: 3.2, legAt: 3.35, stringsFrom: 4.15, step: 0.34, count: 16, traceFrom: 9.85, traceTo: 11.0, end: 11.5},
	cubic: {start: 11.6, legAt: 11.75, stringsFrom: 12.6, step: 0.3, count: 20, traceFrom: 18.75, traceTo: 20.6, end: 21.1},
	glyph: {start: 21.2, pointsFrom: 21.35, pointsTo: 22.05, drawFrom: 22.3, drawTo: 26.9, end: 30},
	fade: 28.4,
	end: 30,
} as const;

export type StageName = 'slide' | 'quad' | 'cubic' | 'glyph';
export function stageAt(t: number): StageName {
	if (t < STAGE.slide.end + 0.05) return 'slide';
	if (t < STAGE.quad.end + 0.05) return 'quad';
	if (t < STAGE.cubic.end + 0.05) return 'cubic';
	return 'glyph';
}

/** String i (0-based) of a string-art stage: its t (i + 1)/(count + 1), the time it's plucked, its two ends. */
export function stringOf(pts: Pt[], stage: {stringsFrom: number; step: number; count: number}, i: number): {t: number; at: number; a: Pt; b: Pt} {
	const t = (i + 1) / (stage.count + 1);
	const L = levels(pts, t);
	const seg = L[L.length - 2];
	return {t, at: stage.stringsFrom + i * stage.step, a: seg[0], b: seg[1]};
}

// ── The g ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type GlyphPoint = [number, number, 0 | 1];
export type GSeg = {kind: 'Q' | 'L'; p: Pt[]};

/** A TrueType contour → its pieces (as bezier.ts's glyphSegments). */
export function contourSegs(contour: GlyphPoint[]): GSeg[] {
	const n = contour.length;
	const start = contour.findIndex((q) => q[2] === 1);
	const at = (i: number) => contour[(start + i) % n];
	const segs: GSeg[] = [];
	let cur: Pt = [at(0)[0], at(0)[1]];
	let i = 1;
	while (i <= n) {
		const q = at(i);
		if (q[2] === 1) {
			segs.push({kind: 'L', p: [cur, [q[0], q[1]]]});
			cur = [q[0], q[1]];
			i++;
		} else {
			const nx = at(i + 1);
			const e: Pt = nx[2] === 1 ? [nx[0], nx[1]] : [(q[0] + nx[0]) / 2, (q[1] + nx[1]) / 2];
			segs.push({kind: 'Q', p: [cur, [q[0], q[1]], e]});
			cur = e;
			i += nx[2] === 1 ? 2 : 1;
		}
	}
	return segs;
}

/** When piece j of a contour with n pieces finishes drawing (all contours draw at once, each over the same span). */
export const glyphPieceDone = (j: number, n: number) => STAGE.glyph.drawFrom + ((j + 1) / n) * (STAGE.glyph.drawTo - STAGE.glyph.drawFrom);

// ── Sound ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** D major pentatonic from D3 (146.83 Hz) up three octaves. */
const PENTA = [0, 2, 4, 7, 9];
const SCALE: number[] = [];
for (let o = 0; o < 3; o++) for (const s of PENTA) SCALE.push(146.83 * 2 ** ((12 * o + s) / 12));
SCALE.push(146.83 * 8);
const snap = (hz: number) => SCALE.reduce((best, f) => (Math.abs(Math.log(f / hz)) < Math.abs(Math.log(best / hz)) ? f : best), SCALE[0]);

/** A string's note: like a real string, frequency ∝ 1/length (a string `ref` px long plays D3), snapped to the
 *  scale. `gamma` < 1 compresses the range (used for the g's small curves). */
export const lengthHz = (length: number, ref: number, gamma = 1) => snap(146.83 * (ref / Math.max(1, length)) ** gamma);

export type Note = {t: number; hz: number; pan: number; amp: number; ring: number};

const panOf = (x: number) => Math.max(-0.7, Math.min(0.7, (x - CX) / (W / 2)));

/** Every note of the Short in time order. `gContours` = the g's stored points (G_GLYPH.contours). */
export function buildNotes(gContours: GlyphPoint[][]): Note[] {
	const out: Note[] = [];
	const REF = 760;
	// stage 1: the line is plucked as it appears, and again as the slider lands
	out.push({t: STAGE.slide.legAt, hz: lengthHz(len(LINE[0], LINE[1]), REF), pan: 0, amp: 0.8, ring: 0.6});
	out.push({t: STAGE.slide.to, hz: lengthHz(len(LINE[0], LINE[1]) / 2, REF), pan: panOf(LINE[1][0]), amp: 0.55, ring: 0.4});
	// stage 2: two legs, then 16 strings
	QUAD.slice(1).forEach((p, i) => out.push({t: STAGE.quad.legAt + i * 0.07, hz: lengthHz(len(QUAD[i], p), REF), pan: panOf((QUAD[i][0] + p[0]) / 2), amp: 0.7, ring: 0.5}));
	for (let i = 0; i < STAGE.quad.count; i++) {
		const s = stringOf(QUAD, STAGE.quad, i);
		out.push({t: s.at, hz: lengthHz(len(s.a, s.b), REF), pan: panOf((s.a[0] + s.b[0]) / 2), amp: 0.75, ring: 0.42});
	}
	// stage 3: three legs, then 20 strings
	CUBIC.slice(1).forEach((p, i) => out.push({t: STAGE.cubic.legAt + i * 0.07, hz: lengthHz(len(CUBIC[i], p), REF), pan: panOf((CUBIC[i][0] + p[0]) / 2), amp: 0.65, ring: 0.5}));
	for (let i = 0; i < STAGE.cubic.count; i++) {
		const s = stringOf(CUBIC, STAGE.cubic, i);
		out.push({t: s.at, hz: lengthHz(len(s.a, s.b), REF), pan: panOf((s.a[0] + s.b[0]) / 2), amp: 0.75, ring: 0.38});
	}
	// stage 4: every piece of the g as it completes, pitched by the distance between its ends (font units)
	gContours.forEach((c, ci) => {
		const segs = contourSegs(c);
		segs.forEach((s, j) => {
			const d = len(s.p[0], s.p[s.p.length - 1]);
			const midX = (s.p[0][0] + s.p[s.p.length - 1][0]) / 2;
			out.push({t: glyphPieceDone(j, segs.length), hz: lengthHz(d, 320, 0.55), pan: 0.5 * ((midX - 275) / 275), amp: ci === 0 ? 0.42 : 0.3, ring: 0.18});
		});
	});
	return out.filter((n) => n.t < STAGE.fade + 0.4).sort((a, b) => a.t - b.t);
}

/** Soft chords: the parabola and the cubic finished (D major), the g finished, and a low D at the end. */
export const CHORDS: {t: number; hz: number[]; amp: number}[] = [
	{t: STAGE.quad.traceTo, hz: [293.66, 440, 587.33], amp: 0.55},
	{t: STAGE.cubic.traceTo, hz: [293.66, 369.99, 440, 587.33], amp: 0.6},
	{t: STAGE.glyph.drawTo + 0.05, hz: [146.83, 293.66, 440, 739.99], amp: 0.6},
	{t: STAGE.fade, hz: [73.42, 146.83], amp: 0.5},
];
