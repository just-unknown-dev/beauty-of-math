// BM11 Short: the sound of string art.
//   node --experimental-strip-types --no-warnings sonify.mjs
// Writes out/string-notes.wav (48 kHz, 16-bit stereo).
//
// The notes come from the Short's own timeline (short-timeline.ts): every straight line is plucked like a string as it
// appears, pitched by its length the way a real string is (frequency ∝ 1/length, snapped to D major pentatonic), and
// panned by where it sits. So the parabola's 16 strings rise to the shortest one in the middle and fall again, and the
// cubic's 20 do the same, off centre. Then every piece of the Noto Serif g plays as it finishes drawing, pitched the
// same way by the distance between its ends. Plucks are Karplus–Strong strings (as in the series' sound effects), soft chords when
// each curve is traced and when the g completes, a light room reverb. Level as BM01–BM10's Shorts (tone −28 LUFS).
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const T = await import(pathToFileURL(join(ROOT, 'short-timeline.ts')).href);
const G = await import(pathToFileURL(join(ROOT, 'glyph.ts')).href);

const SR = 48000;
const N = Math.round(T.DURATION_SEC * SR);
const TONE_LUFS = -28;
const TAU = 2 * Math.PI;

function mulberry32(seed) {
	let s = seed | 0;
	return () => {
		s = (s + 0x6d2b79f5) | 0;
		let a = Math.imul(s ^ (s >>> 15), 1 | s);
		a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
		return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
	};
}

/** Karplus–Strong plucked string (fractional delay, soft lowpassed excitation), as in the series' sound effects. */
function pluck(hz, sec, {seed = 1, decay = 0.996, bright = 0.5} = {}) {
	const rnd = mulberry32(seed);
	const y = new Float64Array(Math.round(sec * SR));
	const D = SR / hz + 0.5; // the two-tap average reads half a sample newer, so add it back
	const M = Math.ceil(D) + 2;
	const line = new Float64Array(M);
	let lp = 0;
	for (let i = 0; i < M; i++) {
		lp += bright * (rnd() * 2 - 1 - lp);
		line[i] = lp;
	}
	let w = 0;
	for (let i = 0; i < y.length; i++) {
		const rpos = (w - D + M * 4) % M;
		const i0 = Math.floor(rpos), fr = rpos - i0;
		const a = line[i0 % M], b = line[(i0 + 1) % M], c = line[(i0 + 2) % M];
		const s0 = a + fr * (b - a), s1 = b + fr * (c - b);
		const v = decay * 0.5 * (s0 + s1);
		line[w] = v;
		y[i] = v;
		w = (w + 1) % M;
	}
	const fade = Math.round(0.06 * SR);
	for (let i = 0; i < Math.min(fade, y.length); i++) y[y.length - 1 - i] *= i / fade;
	return y;
}

// 1. The notes: every string a pluck. The ring time sets how long it sustains (decay per sample from it).
const dryL = new Float64Array(N);
const dryR = new Float64Array(N);
let seed = 7;
function place(t0, f, pan, amp, ring) {
	const gl = Math.sqrt(0.5 * (1 - pan));
	const gr = Math.sqrt(0.5 * (1 + pan));
	const a = amp * (440 / f) ** 0.25; // higher notes a touch softer
	// per-period loss so the string falls ~60 dB in about 3·ring seconds
	const periods = 3 * ring * f;
	const decay = Math.min(0.9995, 10 ** (-3 / Math.max(1, periods)) / 1);
	const y = pluck(f, ring * 3.4, {seed: seed++, decay, bright: 0.42});
	const i0 = Math.round(t0 * SR);
	for (let j = 0; j < y.length && i0 + j < N; j++) {
		dryL[i0 + j] += a * gl * y[j];
		dryR[i0 + j] += a * gr * y[j];
	}
}
const notes = T.buildNotes(G.G_GLYPH.contours);
for (const n of notes) place(n.t, n.hz, n.pan, n.amp, n.ring);
// soft struck chords (fundamental + fading 2nd/3rd harmonics), as BM10's notes
function strike(t0, f, amp, ring) {
	const a = amp * (440 / f) ** 0.3;
	const i0 = Math.round(t0 * SR);
	const n = Math.round(ring * 3.5 * SR);
	for (let j = 0; j < n && i0 + j < N; j++) {
		const t = j / SR;
		const att = Math.min(1, t / 0.006);
		const v = att * (Math.exp(-t / ring) * Math.sin(TAU * f * t) + 0.2 * Math.exp(-t / (ring * 0.35)) * Math.sin(2 * TAU * f * t) + 0.06 * Math.exp(-t / (ring * 0.2)) * Math.sin(3 * TAU * f * t));
		dryL[i0 + j] += a * Math.SQRT1_2 * v;
		dryR[i0 + j] += a * Math.SQRT1_2 * v;
	}
}
for (const c of T.CHORDS) for (const f of c.hz) strike(c.t, f, (0.32 * c.amp) / Math.sqrt(c.hz.length), 0.9);

function reverb(input, combs, allpasses) {
	const out = new Float64Array(input.length);
	for (const len of combs) {
		const d = new Float64Array(len);
		let k = 0, lp = 0;
		for (let i = 0; i < input.length; i++) {
			const y = d[k];
			lp = 0.7 * y + 0.3 * lp;
			d[k] = input[i] + 0.84 * lp;
			out[i] += y / combs.length;
			k = (k + 1) % len;
		}
	}
	for (const len of allpasses) {
		const d = new Float64Array(len);
		let k = 0;
		for (let i = 0; i < out.length; i++) {
			const bb = d[k], x = out[i];
			d[k] = x + 0.5 * bb;
			out[i] = bb - 0.5 * x;
			k = (k + 1) % len;
		}
	}
	return out;
}

// 2. A light room around the notes; a short fade at both ends so the loop doesn't click.
const wetL = reverb(dryL, [1557, 1617, 1491, 1422], [556, 441]);
const wetR = reverb(dryR, [1580, 1640, 1514, 1445], [579, 464]);
const L = new Float64Array(N);
const R = new Float64Array(N);
const edge = Math.round(0.05 * SR);
const tailFade = Math.round((T.DURATION_SEC - T.STAGE.fade) * SR);
for (let i = 0; i < N; i++) {
	const env = Math.min(1, i / edge, (N - 1 - i) / tailFade);
	L[i] = env * (dryL[i] + 0.35 * wetL[i]);
	R[i] = env * (dryR[i] + 0.35 * wetR[i]);
}

// 3. Loudness (BS.1770, gated) of the notes, then scale them to TONE_LUFS.
function kWeight(x) {
	const st = [
		[[1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]],
		[[1, -2, 1], [1, -1.99004745483398, 0.99007225036621]],
	];
	let y = x;
	for (const [bq, aq] of st) {
		const o = new Float64Array(y.length);
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
		for (let i = 0; i < y.length; i++) {
			const v = bq[0] * y[i] + bq[1] * x1 + bq[2] * x2 - aq[1] * y1 - aq[2] * y2;
			x2 = x1; x1 = y[i]; y2 = y1; y1 = v;
			o[i] = v;
		}
		y = o;
	}
	return y;
}
function lufs(l, r) {
	const kl = kWeight(l), kr = kWeight(r);
	const block = Math.round(0.4 * SR), hop = Math.round(0.1 * SR);
	const z = [];
	for (let s = 0; s + block <= l.length; s += hop) {
		let e = 0;
		for (let i = s; i < s + block; i++) e += kl[i] * kl[i] + kr[i] * kr[i];
		z.push(e / block);
	}
	const lu = (e) => -0.691 + 10 * Math.log10(e);
	const abs = z.filter((e) => lu(e) > -70);
	const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	const rel = lu(mean(abs)) - 10;
	return lu(mean(abs.filter((e) => lu(e) > rel)));
}
const gain = 10 ** ((TONE_LUFS - lufs(L, R)) / 20);
for (let i = 0; i < N; i++) {
	L[i] *= gain;
	R[i] *= gain;
}

let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
if (peak > 0.89) throw new Error(`peak ${peak.toFixed(3)} above −1 dBFS`);

// 5. Write the WAV.
const out = join(ROOT, 'out', 'string-notes.wav');
mkdirSync(dirname(out), {recursive: true});
const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
	data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), i * 4);
	data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), i * 4 + 2);
}
const hd = Buffer.alloc(44);
hd.write('RIFF', 0); hd.writeUInt32LE(36 + data.length, 4); hd.write('WAVE', 8); hd.write('fmt ', 12);
hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(2, 22); hd.writeUInt32LE(SR, 24);
hd.writeUInt32LE(SR * 4, 28); hd.writeUInt16LE(4, 32); hd.writeUInt16LE(16, 34); hd.write('data', 36); hd.writeUInt32LE(data.length, 40);
writeFileSync(out, Buffer.concat([hd, data]));
console.log(`Wrote ${out}`);
console.log(`${notes.length} notes · whole mix ${lufs(L, R).toFixed(1)} LUFS · notes ${TONE_LUFS} LUFS · peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
