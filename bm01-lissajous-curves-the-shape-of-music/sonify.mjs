// Beauty of Math: make a Short's sound from its curve.
//   node --experimental-strip-types --no-warnings sonify.mjs
// Writes out/lissajous-3-2.wav (48 kHz, 16-bit stereo) for BM01's Short.
//
// Left channel = x = sin(2π·450·t + δ(t)), right channel = y = sin(2π·300·t): the Lissajous figure itself, so an
// oscilloscope in XY mode fed this file draws the video's curve. δ(t) comes from the same module the video uses.
// The only added sound is a soft chime (built from the same notes' octaves) with a light reverb.
//
// Level history (2026-10-25): full level was too loud, 50% "irritating"; the owner chose the steady notes at 25%
// ("v3"). A gentler take with swells and crossfeed was tried and not chosen.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const M = await import(pathToFileURL(join(ROOT, 'lissajous.ts')).href);

const SR = 48000;
const N = Math.round(M.DURATION_SEC * SR);
const TARGET_LUFS = -16;
// The two notes (the curve's own sound) are lowered to this share of their amplitude after the mix is leveled, so the
// chime keeps its level. 0.25 = a quarter (−12 dB).
const NOTE_LEVEL = 0.25;

const L = new Float64Array(N);
const R = new Float64Array(N);

// 1. The two notes. A 20 ms fade at each end avoids clicks; δ returns to 0 (mod 2π) by the end, so the loop is seamless.
const edge = 0.02 * SR;
for (let i = 0; i < N; i++) {
	const t = i / SR;
	const env = Math.min(1, i / edge, (N - 1 - i) / edge);
	L[i] = env * Math.sin(2 * Math.PI * M.X_HZ * t + M.delta(t));
	R[i] = env * Math.sin(2 * Math.PI * M.Y_HZ * t);
}

// 2. Chimes: octaves of the two notes (600/900/1200/1800 Hz), struck when the curve closes and when it's back in tune.
const chime = new Float64Array(N);
const partials = [
	[2 * M.Y_HZ, 1.0, 2.8],
	[2 * M.X_HZ, 0.8, 2.2],
	[4 * M.Y_HZ, 0.45, 1.5],
	[4 * M.X_HZ, 0.25, 1.0],
];
for (const [at, gain] of [[M.BEAT.closed, 1], [M.BEAT.detuneTo, 0.6]]) {
	const a = Math.round(at * SR);
	for (let i = a; i < Math.min(N, a + 4 * SR); i++) {
		const t = (i - a) / SR;
		const attack = Math.min(1, t / 0.004);
		let v = 0;
		for (const [hz, amp, decay] of partials) v += amp * Math.exp(-t / (decay / 3)) * Math.sin(2 * Math.PI * hz * t);
		chime[i] += gain * attack * v;
	}
}

// Light stereo reverb on the chime only (Schroeder: 4 combs + 2 allpasses per side, different lengths per side).
function reverb(input, combs, allpasses) {
	const out = new Float64Array(input.length);
	for (const [len, fb] of combs) {
		const buf = new Float64Array(len);
		let k = 0;
		let lp = 0;
		for (let i = 0; i < input.length; i++) {
			const y = buf[k];
			lp = 0.7 * y + 0.3 * lp; // damping
			buf[k] = input[i] + fb * lp;
			out[i] += y / combs.length;
			k = (k + 1) % len;
		}
	}
	for (const len of allpasses) {
		const buf = new Float64Array(len);
		let k = 0;
		for (let i = 0; i < out.length; i++) {
			const b = buf[k];
			const x = out[i];
			buf[k] = x + 0.5 * b;
			out[i] = b - 0.5 * x;
			k = (k + 1) % len;
		}
	}
	return out;
}
const wetL = reverb(chime, [[1557, 0.84], [1617, 0.84], [1491, 0.84], [1422, 0.84]], [556, 441]);
const wetR = reverb(chime, [[1580, 0.84], [1640, 0.84], [1514, 0.84], [1445, 0.84]], [579, 464]);
const CHIME = 0.55; // relative to a note at full level
const cL = new Float64Array(N);
const cR = new Float64Array(N);
for (let i = 0; i < N; i++) {
	cL[i] = CHIME * (0.7 * chime[i] + 0.9 * wetL[i]);
	cR[i] = CHIME * (0.7 * chime[i] + 0.9 * wetR[i]);
}

// 3. Loudness (ITU-R BS.1770 K-weighting, gated).
function kWeight(x) {
	const stages = [
		[[1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]],
		[[1, -2, 1], [1, -1.99004745483398, 0.99007225036621]],
	];
	let y = x;
	for (const [b, a] of stages) {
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
function integratedLufs(l, r) {
	const kl = kWeight(l);
	const kr = kWeight(r);
	const block = Math.round(0.4 * SR);
	const hop = Math.round(0.1 * SR);
	const z = [];
	for (let s = 0; s + block <= l.length; s += hop) {
		let e = 0;
		for (let i = s; i < s + block; i++) e += kl[i] * kl[i] + kr[i] * kr[i];
		z.push(e / block);
	}
	const lufs = (e) => -0.691 + 10 * Math.log10(e);
	const abs = z.filter((e) => lufs(e) > -70);
	const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	const rel = lufs(mean(abs)) - 10;
	return lufs(mean(abs.filter((e) => lufs(e) > rel)));
}
// Level the full mix (notes at full level) to the target, so the chime's level is fixed, then lower the notes.
const before = integratedLufs(L.map((v, i) => v + cL[i]), R.map((v, i) => v + cR[i]));
const gain = 10 ** ((TARGET_LUFS - before) / 20);
let peak = 0;
for (let i = 0; i < N; i++) {
	L[i] = gain * (NOTE_LEVEL * L[i] + cL[i]);
	R[i] = gain * (NOTE_LEVEL * R[i] + cR[i]);
	peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const after = integratedLufs(L, R);
if (peak > 0.89) throw new Error(`Peak ${peak.toFixed(3)} is above −1 dBFS; lower TARGET_LUFS or the chime.`);

// 4. Write a 16-bit PCM WAV.
const out = join(ROOT, 'out', 'lissajous-3-2.wav');
mkdirSync(dirname(out), {recursive: true});
const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
	data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i])) * 32767), i * 4);
	data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i])) * 32767), i * 4 + 2);
}
const head = Buffer.alloc(44);
head.write('RIFF', 0);
head.writeUInt32LE(36 + data.length, 4);
head.write('WAVE', 8);
head.write('fmt ', 12);
head.writeUInt32LE(16, 16);
head.writeUInt16LE(1, 20); // PCM
head.writeUInt16LE(2, 22); // stereo
head.writeUInt32LE(SR, 24);
head.writeUInt32LE(SR * 4, 28);
head.writeUInt16LE(4, 32);
head.writeUInt16LE(16, 34);
head.write('data', 36);
head.writeUInt32LE(data.length, 40);
writeFileSync(out, Buffer.concat([head, data]));

console.log(`Wrote ${out}`);
console.log(`${M.DURATION_SEC} s · ${SR} Hz stereo · notes at ${NOTE_LEVEL * 100}% · ${after.toFixed(1)} LUFS integrated · peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS`);
