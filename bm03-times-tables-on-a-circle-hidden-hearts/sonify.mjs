// BM03 Short: the sound of the times-table curves.
//   node --experimental-strip-types --no-warnings sonify.mjs
// Writes out/times-hearts.wav (48 kHz, 16-bit stereo).
//
// Left = x, right = y of the ×m curve (the lines' envelope), traced AUDIO_LAP_HZ (220) times a second, using exactly the
// multiplier the video shows (short-timeline.ts). The curve is two spinning circles, speed 1 (size m/(m+1)) and speed m
// (size 1/(m+1)), so you hear 220 Hz plus m × 220 Hz: an octave for the heart, then the next harmonic for each table.
// On an oscilloscope in XY mode the sound draws the curve upright, as in the video: every glide's phase is nudged
// (by less than 1 Hz) so the curve lands upright when the multiplier is whole again.
// Same level as BM01/BM02's approved Shorts (the tone about −28 LUFS), a soft chime when the heart appears, fades at
// the ends.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const T = await import(pathToFileURL(join(ROOT, 'short-timeline.ts')).href);
const K = await import(pathToFileURL(join(ROOT, 'times-tables.ts')).href);

const SR = 48000;
const N = Math.round(T.DURATION_SEC * SR);
const TONE_LUFS = -28; // the heart's tone (BM01 v3's mix measured −27.3 LUFS; BM02's tone −28)
const TAU = 2 * Math.PI;
const F0 = T.AUDIO_LAP_HZ;
const PSI = K.PSI;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const smooth = (v) => {
	const s = Math.max(0, Math.min(1, v));
	return s * s * (3 - 2 * s);
};

// 1. Phases. A = the speed-1 circle (exact), B = the speed-m circle (accumulated, so a glide changes pitch smoothly).
const B = new Float64Array(N);
let b = 0;
for (let i = 0; i < N; i++) {
	B[i] = b;
	b += (TAU * F0 * T.multiplierAt(i / SR)) / SR;
}
const A = (i) => (TAU * F0 * i) / SR;
// After each glide, B must equal m·A again (mod 2π) or the curve comes out turned; spread the fix over the glide.
const fixes = [];
for (const [t0, t1, to] of T.GLIDES) {
	const i1 = Math.min(N - 1, Math.round(t1 * SR));
	const before = fixes.reduce((s, f) => s + f.amount, 0);
	const residual = wrap(B[i1] + before - to * A(i1));
	fixes.push({t0, t1, amount: -residual});
}
const fixAt = (t) => fixes.reduce((s, f) => s + f.amount * smooth((t - f.t0) / (f.t1 - f.t0)), 0);

// 2. The curve, sample by sample: e^(iψ)·(m e^(iA) + e^(iB))/(m + 1), held at the heart's loudness for every m.
const L = new Float64Array(N);
const R = new Float64Array(N);
const rms = (m) => Math.sqrt((m * m + 1) / ((m + 1) * (m + 1)));
const edge = 0.02 * SR;
let maxFix = 0;
for (let i = 0; i < N; i++) {
	const t = i / SR;
	const m = T.multiplierAt(t);
	const a = A(i);
	const bb = B[i] + fixAt(t);
	const g = (rms(2) / rms(m)) * T.toneLevel(t) * Math.min(1, i / edge, (N - 1 - i) / edge);
	const x = (m * Math.cos(a) + Math.cos(bb)) / (m + 1);
	const y = (m * Math.sin(a) + Math.sin(bb)) / (m + 1);
	L[i] = g * (x * Math.cos(PSI) - y * Math.sin(PSI));
	R[i] = g * (x * Math.sin(PSI) + y * Math.cos(PSI));
}
for (const f of fixes) maxFix = Math.max(maxFix, Math.abs(f.amount) / (f.t1 - f.t0) / TAU);

// 3. Loudness (BS.1770, gated) of the steady heart, then scale the tone to TONE_LUFS.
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
const h0 = Math.round((T.BEAT.heart + 0.5) * SR), h1 = Math.round(T.BEAT.climb * SR);
const heartLoud = lufs(L.subarray(h0, h1), R.subarray(h0, h1));
const gain = 10 ** ((TONE_LUFS - heartLoud) / 20);
for (let i = 0; i < N; i++) {
	L[i] *= gain;
	R[i] *= gain;
}

// 4. A soft chime when the heart appears (440, 660, 880 Hz), with a light reverb.
const chime = new Float64Array(N);
const c0 = Math.round(T.BEAT.heart * SR);
for (let i = c0; i < Math.min(N, c0 + 4 * SR); i++) {
	const t = (i - c0) / SR;
	const att = Math.min(1, t / 0.004);
	chime[i] = att * (Math.exp(-t / 0.75) * Math.sin(TAU * 440 * t) + 0.7 * Math.exp(-t / 0.55) * Math.sin(TAU * 660 * t) + 0.4 * Math.exp(-t / 0.35) * Math.sin(TAU * 880 * t));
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
const wl = reverb(chime, [1557, 1617, 1491, 1422], [556, 441]);
const wr = reverb(chime, [1580, 1640, 1514, 1445], [579, 464]);
const CHIME_PEAK = 0.2; // about −14 dBFS
let cp = 0;
for (let i = 0; i < N; i++) cp = Math.max(cp, Math.abs(0.7 * chime[i] + 0.9 * wl[i]));
let peak = 0;
for (let i = 0; i < N; i++) {
	L[i] += (CHIME_PEAK / cp) * (0.7 * chime[i] + 0.9 * wl[i]);
	R[i] += (CHIME_PEAK / cp) * (0.7 * chime[i] + 0.9 * wr[i]);
	peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
if (peak > 0.89) throw new Error(`peak ${peak.toFixed(3)} above −1 dBFS`);

// 5. Write the WAV.
const out = join(ROOT, 'out', 'times-hearts.wav');
mkdirSync(dirname(out), {recursive: true});
const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
	data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), i * 4);
	data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), i * 4 + 2);
}
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24);
h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
writeFileSync(out, Buffer.concat([h, data]));
const s6 = [Math.round(21 * SR), Math.round(26 * SR)];
console.log(`Wrote ${out}`);
console.log(`whole mix ${lufs(L, R).toFixed(1)} LUFS · heart ${TONE_LUFS} LUFS · ×6 ${lufs(L.subarray(...s6), R.subarray(...s6)).toFixed(1)} LUFS · peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS · largest phase nudge ${maxFix.toFixed(2)} Hz`);
