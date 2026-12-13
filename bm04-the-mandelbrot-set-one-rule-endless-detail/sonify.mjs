// BM04 Short: the sound of the zoom.
//   node --experimental-strip-types --no-warnings sonify.mjs
// Writes out/zoom-ring.wav (48 kHz, 16-bit stereo).
//
// At every moment of the video's zoom (short-timeline.ts), a ring of 256 points around the view's centre (radius 0.3 of
// the view's width, turned with the view) gets the set's escape time at each point. The ring is pushed outwards where
// escape is slow (near the set) and furthest where a point is inside. That closed curve is smoothed to its 12 largest
// spinning circles (BM02's Fourier series) and traced 220 times a second: left speaker = x, right = y. On an
// oscilloscope in XY mode the sound draws the ring; as the zoom passes spirals and filaments its shape, and so its
// timbre, changes. The loop dissolve blends back to the start's ring. Level as BM01–BM03's Shorts (tone −28 LUFS),
// a soft chime when the copy of the set arrives.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const M = await import(pathToFileURL(join(ROOT, 'mandelbrot.ts')).href);
const T = await import(pathToFileURL(join(ROOT, 'short-timeline.ts')).href);

const SR = 48000;
const N = Math.round(T.DURATION_SEC * SR);
const TONE_LUFS = -28;
const TAU = 2 * Math.PI;
const F0 = T.AUDIO_LAP_HZ;
const K = 256; // ring points
const H = 12; // harmonics kept on each side
const UPS = 60; // ring updates per second
const ZOOM = T.makeZoom(M);

/** The ring's smoothed shape at time t: Fourier coefficients c_k, k = −H…H (index k + H). */
function ringCoeffs(state) {
	const {view, rotation} = state;
	const R = 0.3 * view.width;
	const maxIter = M.itersFor(view.width);
	const vals = new Float64Array(K);
	let lo = Infinity;
	let hi = -Infinity;
	for (let k = 0; k < K; k++) {
		const a = (TAU * k) / K + rotation;
		const e = M.escape(view.center[0] + R * Math.cos(a), view.center[1] + R * Math.sin(a), maxIter);
		const v = e < 0 ? Math.log(maxIter + 2) : Math.log(e + 1);
		vals[k] = v;
		lo = Math.min(lo, v);
		hi = Math.max(hi, v);
	}
	const span = Math.max(hi - lo, 0.4);
	const coeffs = new Float64Array(2 * (2 * H + 1));
	for (let j = -H; j <= H; j++) {
		let re = 0;
		let im = 0;
		for (let k = 0; k < K; k++) {
			const th = (TAU * k) / K;
			const r = 1 + 0.55 * ((vals[k] - lo) / span - 0.5);
			// the curve point r·e^(iθ), times e^(−ijθ)
			const ang = th - j * th;
			re += r * Math.cos(ang);
			im += r * Math.sin(ang);
		}
		coeffs[2 * (j + H)] = re / K;
		coeffs[2 * (j + H) + 1] = im / K;
	}
	return coeffs;
}

// 1. Ring shapes along the zoom (and the start's ring for the loop dissolve).
const updates = Math.ceil(T.DURATION_SEC * UPS) + 1;
const shapes = [];
const homeShape = ringCoeffs({view: T.HOME_P, rotation: 0});
for (let u = 0; u < updates; u++) shapes.push(ringCoeffs(ZOOM.viewAt(u / UPS)));
// Smooth the shape over time (a quarter-second, forwards then backwards so it doesn't lag the picture): the timbre
// glides instead of warbling when the zoom races through fine filaments.
{
	const a = 1 - Math.exp(-1 / (UPS * 0.25));
	for (let u = 1; u < updates; u++) for (let o = 0; o < shapes[u].length; o++) shapes[u][o] = shapes[u - 1][o] + a * (shapes[u][o] - shapes[u - 1][o]);
	for (let u = updates - 2; u >= 0; u--) for (let o = 0; o < shapes[u].length; o++) shapes[u][o] = shapes[u + 1][o] + a * (shapes[u][o] - shapes[u + 1][o]);
}

// 2. The tone: trace the blended ring F0 times a second.
const L = new Float64Array(N);
const R = new Float64Array(N);
const edge = 0.02 * SR;
for (let i = 0; i < N; i++) {
	const t = i / SR;
	const u = Math.min(updates - 2, Math.floor(t * UPS));
	const f = t * UPS - u;
	const back = T.loopMix(t);
	const ph = TAU * F0 * t;
	let x = 0;
	let y = 0;
	for (let j = -H; j <= H; j++) {
		const o = 2 * (j + H);
		const cr = (1 - back) * (shapes[u][o] * (1 - f) + shapes[u + 1][o] * f) + back * homeShape[o];
		const ci = (1 - back) * (shapes[u][o + 1] * (1 - f) + shapes[u + 1][o + 1] * f) + back * homeShape[o + 1];
		const c = Math.cos(j * ph);
		const s = Math.sin(j * ph);
		x += cr * c - ci * s;
		y += cr * s + ci * c;
	}
	const env = Math.min(1, i / edge, (N - 1 - i) / edge);
	L[i] = env * x;
	R[i] = env * y;
}

// 3. Loudness (BS.1770, gated) of the whole tone, then scale it to TONE_LUFS.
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
const toneLoud = lufs(L, R);
const gain = 10 ** ((TONE_LUFS - toneLoud) / 20);
for (let i = 0; i < N; i++) {
	L[i] *= gain;
	R[i] *= gain;
}

// 4. A soft chime when the copy of the set arrives (440, 660, 880 Hz), with a light reverb.
const chime = new Float64Array(N);
const c0 = Math.round(T.BEAT.chime * SR);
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
const out = join(ROOT, 'out', 'zoom-ring.wav');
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
console.log(`whole mix ${lufs(L, R).toFixed(1)} LUFS · tone ${TONE_LUFS} LUFS · peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS · magnification at the end ×${(T.HOME_P.width / ZOOM.end.view.width).toExponential(3)}`);
