// BM05 · The logistic map: prints the numbers the video shows or says, scene by scene, computed with logistic.ts.
// Run it from this folder:
//   node --experimental-strip-types --no-warnings numbers.ts
import * as L from './logistic.ts';

const heading = (title: string) => console.log(title);
const show = (label: string, value: string | number) => console.log(`  ${label}: ${value}`);
const list = (xs: number[], d = 3) => xs.map((x) => x.toFixed(d)).join(', ');
const ratios = (xs: number[]) => xs.slice(1).map((x, i) => xs[i] / x);
const gaps = (rs: number[]) => rs.slice(1).map((r, i) => r - rs[i]);

// S12 needs one thing logistic.ts doesn't have: where the period doubles for another one-hump rule (the sine map).
type Rule = (r: number, x: number) => number;

/** x after p years from x, and the slope of those p years together. */
function years(f: Rule, df: Rule, r: number, x: number, p: number): [number, number] {
	let slope = 1;
	for (let i = 0; i < p; i++) {
		slope *= df(r, x);
		x = f(r, x);
	}
	return [x, slope];
}

/** The r where a cycle of p values stops holding (its slope reaches −1): Newton's method on (r, x). */
function doublingAt(f: Rule, df: Rule, p: number, r: number, x: number): number {
	const g = (rr: number, xx: number) => {
		const [xp, slope] = years(f, df, rr, xx, p);
		return [xp - xx, slope + 1];
	};
	const h = 1e-7;
	for (let k = 0; k < 80; k++) {
		const [g0, g1] = g(r, x);
		const [gr0, gr1] = g(r + h, x);
		const [gx0, gx1] = g(r, x + h);
		const [a, b, c, d] = [(gr0 - g0) / h, (gx0 - g0) / h, (gr1 - g1) / h, (gx1 - g1) / h];
		const det = a * d - b * c;
		if (!det) break;
		const dr = (g0 * d - g1 * b) / det;
		const dx = (a * g1 - c * g0) / det;
		r -= dr;
		x -= dx;
		if (Math.abs(dr) < 1e-15 && Math.abs(dx) < 1e-15) break;
	}
	return r;
}

/** The first n doublings (1 → 2, 2 → 4, …), each guessed from the last two gaps and refined by doublingAt. */
function cascade(f: Rule, df: Rule, first: number, secondGap: number, n: number): number[] {
	const rs: number[] = [];
	for (let k = 0; k < n; k++) {
		const next = () => rs[k - 1] + (rs[k - 1] - rs[k - 2]) / L.FEIGENBAUM;
		const guess = k === 0 ? first : k === 1 ? rs[0] + secondGap : next();
		const warmR = k === 0 ? guess - 0.01 : rs[k - 1] + 0.8 * (guess - rs[k - 1]);
		let x = 0.3;
		for (let i = 0; i < 40000; i++) x = f(warmR, x);
		rs.push(doublingAt(f, df, 2 ** k, guess, x));
	}
	return rs;
}

// S04: r = 2.8 from a fifth: the first years, closing in on the steady state 1 − 1/r.
heading('S04 · watching it settle');
show('r = 2.8, x = 0.2, then', `${list(L.orbit(2.8, 0.2, 4).slice(1))}, …`);
show('steady state 1 - 1/r', L.fixedPoint(2.8).toFixed(3));

// S05: the slope of the hump where it crosses the diagonal is 2 − r.
heading('S05 · why it settles');
show('slope at r = 2.8', `${L.slopeAt(2.8, L.fixedPoint(2.8)).toFixed(1)} (each gap × 0.8, flipped)`);
show('slope at r = 3', L.slopeAt(3, L.fixedPoint(3)).toFixed(1));

// S06: past 3, a boom and a bust.
heading('S06 · two values');
show(`r = 3.2 (period ${L.periodOf(3.2)})`, list(L.twoCycle(3.2)));

// S07: the cycle doubles again and again, faster and faster, until about 3.5699.
heading('S07 · doubling, and doubling');
show(`r = 3.5 (period ${L.periodOf(3.5)})`, list(L.cycle(3.5, 4)));
show('r = 3.56', `period ${L.periodOf(3.56)}`);
show('doublings at r', `${list(L.R_DOUBLINGS.slice(0, 5), 4)}, …`);
show('they pile up at', L.R_INF.toFixed(4));

// S09: at r = 4, two starts a ten-millionth apart.
heading('S09 · chaos');
const a = L.orbit(4, 0.2, 22);
const b = L.orbit(4, 0.2000001, 22);
const diff = a.map((x, i) => Math.abs(x - b[i]));
show('difference in years 18, 20, 22', list([diff[18], diff[20], diff[22]]));
show('first year more than 0.1 apart', diff.findIndex((d) => d > 0.1));
const lyap = L.lyapunov(4);
show('Lyapunov exponent', `${lyap.toFixed(4)} (ln 2 = ${Math.LN2.toFixed(4)})`);
show('average stretch per year', `× ${Math.exp(lyap).toFixed(3)}`);

// S10: at r = 4, x = sin²(πθ) and one year doubles the angle θ (a fraction of a turn).
heading('S10 · chaos is doubling');
let worst = 0;
for (let k = 0; k < 1000; k++) {
	const theta = (k + 0.5) / 1000;
	worst = Math.max(worst, Math.abs(L.step(4, L.xOfAngle(theta)) - L.xOfAngle(2 * theta)));
}
show('4x(1 - x) against sin²(2θ), 1,000 angles', `largest difference ${worst.toExponential(0)}`);
show('20 binary digits', `1 part in ${(2 ** 20).toLocaleString('en-US')}`);

// S11: the window of three opens at 1 + √8.
heading('S11 · windows of order');
show('window opens at 1 + √8', L.R_THREE.toFixed(4));
show(`r = 3.835 (period ${L.periodOf(3.835)})`, list(L.cycle(3.835, 3).sort((u, v) => u - v)));

// S12: the gaps between doublings, and each gap over the next; the sine map x → (r/4)·sin(πx) gets the same ratio.
heading("S12 · Feigenbaum's number");
const logGaps = gaps(L.R_DOUBLINGS.slice(0, 6));
show('gaps', logGaps.slice(0, 4).map((g, k) => g.toPrecision(k === 0 ? 3 : 2)).join(', '));
show('gap ratios', `${list(ratios(logGaps).slice(0, 4))} → δ = ${L.FEIGENBAUM.toFixed(4)}`);
const sine: Rule = (r, x) => (r / 4) * Math.sin(Math.PI * x);
const sineSlope: Rule = (r, x) => (r / 4) * Math.PI * Math.cos(Math.PI * x);
show('sine map gap ratios', list(ratios(gaps(cascade(sine, sineSlope, 2.88, 0.45, 6))).slice(0, 4)));
show("the forks' height ratio α", L.FEIGENBAUM_ALPHA.toFixed(3));

// S13: c = r/2 − r²/4 puts the knob on the Mandelbrot set's spine; the bulbs' widths shrink by ratios → 4.669.
heading('S13 · inside the Mandelbrot set');
const knobs: [string, number][] = [['1', 1], ['3', 3], ['1 + √6', 1 + Math.sqrt(6)], ['3.5441', L.R_DOUBLINGS[2]],
	['1 + √8', L.R_THREE], ['4', 4]];
show('r → c', knobs.map(([text, r]) => `${text} → ${+L.cOf(r).toFixed(3)}`).join(', '));
const edges = [0.25, ...L.R_DOUBLINGS.slice(0, 6).map(L.cOf)];
const widthRatios = ratios(gaps(edges).map(Math.abs)).slice(0, 5);
show('heart and bulb widths shrink by', `${list(widthRatios, 2)} → ${L.FEIGENBAUM.toFixed(3)}`);
