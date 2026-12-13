// BM05 Short: the sound of the knob.
//   node --experimental-strip-types --no-warnings sonify.mjs
// Writes out/knob-notes.wav (48 kHz, 16-bit stereo).
//
// Every year of the logistic map x → r·x(1 − x) is one note, eight a second, with the knob r following the video
// (short-timeline.ts). A note's pitch is the population x over two octaves (220 Hz at 0 to 880 Hz at 1), and it sits a
// little left when x is low and a little right when it is high. So the steady state is one repeated note, period two
// a trill, four and eight short riffs, chaos a melody that never repeats, and the window of three a three-note waltz.
// Each note is a soft struck tone (fundamental plus a quickly fading 2nd and 3rd harmonic) with a light room reverb.
// Level as BM01–BM04's Shorts (tone −28 LUFS); a soft chime as the window of three opens.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const T = await import(pathToFileURL(join(ROOT, 'short-timeline.ts')).href);

const SR = 48000;
const N = Math.round(T.DURATION_SEC * SR);
const TONE_LUFS = -28;
const TAU = 2 * Math.PI;
const NOTE_LEN = 0.7; // seconds each note rings

// 1. The notes.
const dryL = new Float64Array(N);
const dryR = new Float64Array(N);
const notes = T.notes();
for (const n of notes) {
	const f = T.pitchHz(n.x);
	const p = (n.x - 0.5) * 0.9; // pan −0.45 … 0.45
	const gl = Math.sqrt(0.5 * (1 - p));
	const gr = Math.sqrt(0.5 * (1 + p));
	// equal loudness, roughly: higher notes a touch softer
	const amp = 0.5 * (440 / f) ** 0.25;
	const i0 = Math.round(n.t * SR);
	const len = Math.round(NOTE_LEN * SR);
	for (let j = 0; j < len && i0 + j < N; j++) {
		const t = j / SR;
		const att = Math.min(1, t / 0.005);
		const v = att * (Math.exp(-t / 0.2) * Math.sin(TAU * f * t) + 0.22 * Math.exp(-t / 0.09) * Math.sin(2 * TAU * f * t) + 0.07 * Math.exp(-t / 0.06) * Math.sin(3 * TAU * f * t));
		dryL[i0 + j] += amp * gl * v;
		dryR[i0 + j] += amp * gr * v;
	}
}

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
for (let i = 0; i < N; i++) {
	const env = Math.min(1, i / edge, (N - 1 - i) / (4 * edge));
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

// 4. A soft chime as the window of three opens (440, 660, 880 Hz), with the same room.
const chime = new Float64Array(N);
const c0 = Math.round(T.BEAT.three * SR);
for (let i = c0; i < Math.min(N, c0 + 4 * SR); i++) {
	const t = (i - c0) / SR;
	const att = Math.min(1, t / 0.004);
	chime[i] = att * (Math.exp(-t / 0.75) * Math.sin(TAU * 440 * t) + 0.7 * Math.exp(-t / 0.55) * Math.sin(TAU * 660 * t) + 0.4 * Math.exp(-t / 0.35) * Math.sin(TAU * 880 * t));
}
const cl = reverb(chime, [1557, 1617, 1491, 1422], [556, 441]);
const cr = reverb(chime, [1580, 1640, 1514, 1445], [579, 464]);
const CHIME_PEAK = 0.16; // about −16 dBFS
let cp = 0;
for (let i = 0; i < N; i++) cp = Math.max(cp, Math.abs(0.7 * chime[i] + 0.9 * cl[i]));
let peak = 0;
for (let i = 0; i < N; i++) {
	L[i] += (CHIME_PEAK / cp) * (0.7 * chime[i] + 0.9 * cl[i]);
	R[i] += (CHIME_PEAK / cp) * (0.7 * chime[i] + 0.9 * cr[i]);
	peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
if (peak > 0.89) throw new Error(`peak ${peak.toFixed(3)} above −1 dBFS`);

// 5. Write the WAV.
const out = join(ROOT, 'out', 'knob-notes.wav');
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
