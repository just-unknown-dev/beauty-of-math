// BM04 · The Mandelbrot set: prints the numbers the video shows or says, scene by scene, computed with mandelbrot.ts
// (and short-timeline.ts for the zoom into seahorse valley). No full pictures are drawn, so it runs in under a second.
// Run it from this folder:
//   node --experimental-strip-types --no-warnings numbers.ts
import * as M from './mandelbrot.ts';
import {MINI, makeZoom} from './short-timeline.ts';

type Pt = M.Pt;
const size = ([x, y]: Pt): number => Math.hypot(x, y);
const complex = ([x, y]: Pt, d = 6): string => `${x.toFixed(d)} ${y < 0 ? '-' : '+'} ${Math.abs(y).toFixed(d)}i`;
const thousands = (v: number): string => Math.round(v).toLocaleString('en-US');
const heading = (title: string) => console.log(title);
const show = (label: string, value: string | number) => console.log(`  ${label}: ${value}`);

/** Steps until the orbit of c gets more than 2 away from 0 (the escape test the video counts with in S13). */
function stepsToEscape([cx, cy]: Pt): number {
	let x = 0;
	let y = 0;
	let n = 0;
	while (x * x + y * y <= 4) {
		const nx = x * x - y * y + cx;
		y = 2 * x * y + cy;
		x = nx;
		n++;
	}
	return n;
}

// S04: one orbit that stays, one that runs off.
heading('S04 · the rule');
const stay = M.orbit([-0.12, 0.6], 1000);
show('c = -0.12 + 0.6i', `stays (furthest point in 1,000 steps: ${Math.max(...stay.map(size)).toFixed(2)} away)`);
const run = M.orbit([0.4, 0.3], 20);
show('c = 0.4 + 0.3i', `escapes (first more than 2 away at step ${run.findIndex((z) => size(z) > 2)})`);

// S05: the escaping orbit's distances from 0 as it crosses the circle of radius 2, and why the test is "more than 2".
heading('S05 · the escape line');
show('|z14| → |z15| → |z16| → |z17|', [14, 15, 16, 17].map((i) => size(run[i]).toPrecision(3)).join(' → '));
show('c = -2', `orbit ${M.orbit([-2, 0], 4).map(([x]) => x).join(', ')} (stays at 2 forever)`);

// S07: the heart's edge, c = e^(it)/2 - e^(2it)/4, at its sharp point and at the neck.
heading('S07 · the heart, again');
show('edge at t = 0 (the sharp point)', complex(M.cardioidEdge(0), 2));
show('edge at t = 1/2 (the neck)', complex(M.cardioidEdge(0.5), 2));

// S08: the period each bulb's orbits settle into (the nuclei found by Newton's method).
heading('S08 · bulbs and their periods');
const n3 = M.nucleus([-0.1226, 0.7449], 3);
const n5 = M.nucleus([-0.5043, 0.5628], 5);
show('left disc, c = -1', `period ${M.cyclePeriod([-1, 0])}`);
show(`top bulb, c = ${complex(n3)}`, `period ${M.cyclePeriod(n3)}`);
show(`bulb between them, c = ${complex(n5)}`, `period ${M.cyclePeriod(n5)} (2 + 3)`);

// S09: the long-form zoom (16:9) ends on the period-156 copy; the readout, and the set at that scale.
heading('S09 · into seahorse valley');
const zoom = makeZoom(M, M.HOME);
const end = zoom.at(1);
const p = 10 ** (Math.floor(Math.log10(end.magnification)) - 2);
show('readout at the end', `×${thousands(Math.round(end.magnification / p) * p)}`);
show('view width at the end', end.view.width.toExponential(2));
// The whole set is 2.471 units across (from -2 to about 0.471); a laptop screen is about 30 cm wide.
const setKm = (2.471 / end.view.width) * 0.3 / 1000;
const earths = (setKm / 12742).toFixed(1); // Earth: 12,742 km across
show('whole set on a 30 cm screen', `${thousands(Math.round(setKm / 100) * 100)} km = ${earths} Earths`);

// S10: the copy itself: its centre's orbit returns to 0 every 156 steps; its size and turn, measured from its own
// period-312 bulb (miniScaleFit), checked against the standard estimate (miniScale) and its own period-468 bulb.
heading('S10 · a copy of everything');
const c156 = M.nucleus(MINI.c, MINI.period);
const dists = M.orbit(c156, MINI.period).map(size);
const near = dists.slice(1, -1).reduce((best, d, i) => (d < dists[best] ? i + 1 : best), 1);
show('nucleus (period 156)', complex(c156, 17));
show('|z156|, back at 0', dists[MINI.period].toExponential(0));
show('closest earlier return', `|z${near}| = ${dists[near].toFixed(4)}`);
const s = zoom.scale;
const smaller = (scale: number) => `${(1 / scale / 1e6).toFixed(0)} million times smaller`;
show('size', `${size(s).toExponential(3)} of the whole set = ${smaller(size(s))}`);
show('turned', `${((Math.atan2(s[1], s[0]) * 180) / Math.PI).toFixed(1)}°`);
show('standard size estimate', smaller(size(M.miniScale(c156, MINI.period))));
// The whole set's period-3 nucleus n3, carried into the copy (c + s·n3), lands next to the copy's period-468 bulb.
const guess: Pt = [c156[0] + s[0] * n3[0] - s[1] * n3[1], c156[1] + s[0] * n3[1] + s[1] * n3[0]];
const n468 = M.nucleus(guess, 3 * MINI.period, 100);
show('from its period-468 bulb', smaller(size([n468[0] - c156[0], n468[1] - c156[1]]) / size(n3)));

// S13: c = -3/4 + εi escapes after about π/ε steps; at the sharp point, c = 1/4 + ε, after about π/√ε.
heading('S13 · hidden π');
for (const [eps, text] of [[1e-1, '0.1'], [1e-2, '0.01'], [1e-4, '0.0001'], [1e-6, '0.000001']] as const) {
	const n = stepsToEscape([-0.75, eps]);
	show(`c = -3/4 + ${text}i`, `${thousands(n)} steps (× ε = ${(n * eps).toFixed(text.length - 2)})`);
}
const cusp = stepsToEscape([0.25 + 1e-8, 0]);
show('c = 1/4 + 0.00000001', `${thousands(cusp)} steps (× √ε = ${(cusp * 1e-4).toFixed(4)})`);

// S15: the teaser: the logistic map's knob r sits on the set's spine at c = r/2 - r²/4.
heading('S15 · next: the logistic map');
show('r = 3', `c = ${3 / 2 - 9 / 4}`);
