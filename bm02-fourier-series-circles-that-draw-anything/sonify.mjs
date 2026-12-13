// BM02 Short: the sound of the circles drawing π.
//   node --experimental-strip-types --no-warnings sonify.mjs
// Writes out/pi-circles.wav (48 kHz, 16-bit stereo).
//
// Left = x, right = y of the pen, the whole drawing traced AUDIO_LAP_HZ (220) times a second, using exactly the circles
// the video shows at that moment (short-timeline.ts). One circle is a pure tone; each circle added contributes a harmonic
// at |k| × 220 Hz, so the tone fills out as π appears. Same level as BM01's approved Short ("v3": the tone about
// −27 LUFS), a soft chime when π turns crisp, short fades at the ends.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const F = await import(pathToFileURL(join(ROOT, 'fourier.ts')).href);
const T = await import(pathToFileURL(join(ROOT, 'short-timeline.ts')).href);

const SR = 48000;
const N = Math.round(T.DURATION_SEC * SR);
const TONE_LUFS = -28; // the tone's loudness once all circles play (BM01 v3's mix measured −27.3 LUFS)
const {terms} = F.PI_FOURIER;
const TAU = 2 * Math.PI;

// 1. The pen, sample by sample (centre removed so the tone sits on zero).
const L = new Float64Array(N);
const R = new Float64Array(N);
const edge = 0.02 * SR;
const fadeOut = (T.BEAT.end - T.BEAT.fadeFrom) * SR;
for (let i = 0; i < N; i++) {
	const t = i / SR;
	const count = T.circlesAt(t);
	const whole = Math.floor(count);
	const frac = count - whole;
	const lap = (T.AUDIO_LAP_HZ * t) % 1;
	let x = 0;
	let y = 0;
	for (let j = 0; j < Math.min(whole + 1, terms.length); j++) {
		const w = j < whole ? 1 : frac;
		if (w <= 0) continue;
		const {k, amp, phase} = terms[j];
		const a = TAU * k * lap + phase;
		x += w * amp * Math.cos(a);
		y += w * amp * Math.sin(a);
	}
	const env = Math.min(1, i / edge, (N - 1 - i) / Math.max(edge, fadeOut * 0.25));
	L[i] = env * x;
	R[i] = env * y;
}

// 2. Loudness (BS.1770, gated) of the full-circle section, then scale the tone to TONE_LUFS.
function kWeight(x) {
	const st = [
		[[1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]],
		[[1, -2, 1], [1, -1.99004745483398, 0.99007225036621]],
	];
	let y = x;
	for (const [b, a] of st) {
		const o = new Float64Array(y.length);
		let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
		for (let i = 0; i < y.length; i++) {
			const v = b[0] * y[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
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
const a = Math.round(T.BEAT.full * SR), b = Math.round(T.BEAT.fadeFrom * SR);
const fullLoud = lufs(L.subarray(a, b), R.subarray(a, b));
const gain = 10 ** ((TONE_LUFS - fullLoud) / 20);
for (let i = 0; i < N; i++) {
	L[i] *= gain;
	R[i] *= gain;
}

// 3. A soft chime when π turns crisp: the octaves of the tone (440, 660, 880 Hz), with a light reverb.
const chime = new Float64Array(N);
const c0 = Math.round(T.BEAT.crisp * SR);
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

// 4. Write the WAV.
const out = join(ROOT, 'out', 'pi-circles.wav');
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
const tonePart = lufs(L.subarray(Math.round(1 * SR), Math.round(3.5 * SR)), R.subarray(Math.round(1 * SR), Math.round(3.5 * SR)));
console.log(`Wrote ${out}`);
console.log(`whole mix ${lufs(L, R).toFixed(1)} LUFS · one circle ${tonePart.toFixed(1)} LUFS · all circles ${TONE_LUFS} LUFS · peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
