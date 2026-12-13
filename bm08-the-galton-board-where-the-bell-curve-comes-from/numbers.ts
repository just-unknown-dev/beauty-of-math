// BM08 · The Galton Board: the numbers the video shows or says, scene by scene, computed with galton.ts.
// Run from this folder: node --experimental-strip-types --no-warnings numbers.ts
// The simulated balls use the video's seeds, so the heaps match the ones on screen.
import {
	binsAfter,
	boardCurve,
	convolve,
	diceDist,
	normalPdf,
	offBy,
	pascalRow,
	pathLetters,
	pmf,
	pmfRow,
	simulateBalls,
	withinSpreads,
} from './galton.ts';

const ROWS = 12; // the running example: a board of 12 rows of pins and 13 slots
const head = (s: string) => console.log(s);
const line = (label: string, value: string) => console.log(`  ${label}: ${value}`);
const int = (n: number) => n.toLocaleString('en-US');
/** A percent as the video writes it: one decimal from 1% up, two significant figures below. */
const pct = (v: number) => (v >= 0.01 ? (v * 100).toFixed(1) : (v * 100).toPrecision(2)) + '%';

// S04: one ball's trip is twelve lefts and rights; its slot is just the number of rights.
head('S04 · one ball');
const one = simulateBalls(12, ROWS, 5);
line('its twelve bounces', pathLetters(one, 1).join(' '));
line('rights', `${one.slot[1]} → slot ${one.slot[1]}`);

// S05: Pascal's triangle counts the trips that end in each slot.
head('S05 · counting paths');
const row = pascalRow(ROWS);
line(`row ${ROWS} of Pascal's triangle`, row.join(' '));
line('trips in all', `2¹² = ${int(row.reduce((a, b) => a + b, 0))}`);
line('the middle slot vs an edge', `${row[ROWS / 2] / row[0]} times as likely`);

// S06: each slot's chance (count ÷ 4,096), then one growing run of simulated balls against that prediction.
// "Off by" = the share of balls that would have to move to another slot to match the prediction exactly.
head('S06 · the heap (seeded run)');
const chance = pmfRow(ROWS);
const edge = `${pct(chance[0])} (1 in ${int(1 / chance[0])})`;
line('chance of the middle slot', `${pct(chance[ROWS / 2])}; of each edge ${edge}`);
const run = simulateBalls(100000, ROWS, 134);
let before = 0;
for (const n of [1000, 10000, 100000]) {
	const heap = binsAfter(run, n);
	const off = offBy(heap, ROWS);
	const middle = `, middle slot ${heap[6]} (expected ${(n * chance[6]).toFixed(1)})`;
	const extra = before ? ` (÷${(before / off).toFixed(1)})` : middle;
	line(`${int(n)} balls`, `off by ${pct(off)}${extra}`);
	before = off;
}

// S07: the heap's spread grows only as √rows; compared with the board it gets narrower.
head('S07 · more rows (spread, in slots)');
const spread = (n: number) => boardCurve(n).sd;
line('spread', [4, 12, 50, 200].map((n) => `${n} rows ${spread(n).toFixed(1)}`).join(', '));
line('×4 rows (50 → 200)', `×${(spread(200) / spread(50)).toFixed(0)} wide`);
const share = (n: number) => `${((spread(n) / n) * 100).toPrecision(2)}%`;
line('share of the board', [12, 50, 200].map((n) => `${n} rows ${share(n)}`).join(' → '));

// S08: the normal curve's share within one and two spreads, and how closely it matches a 200-row board.
head('S08 · the bell curve');
const within = (w: number) => `${Math.round(withinSpreads(ROWS, w).curve * 100)}%`;
line('within one spread of the middle, within two', `${within(1)}, ${within(2)}`);
const big = pmfRow(200);
const {mu, sd} = boardCurve(200);
const gap = Math.max(...big.map((q, k) => Math.abs(q - normalPdf(k, mu, sd)))) / Math.max(...big);
line('200 rows, largest gap between board and curve', `${(gap * 100).toPrecision(2)}% of the peak`);

// S09: a tilted board, each pin sending a ball right 60% of the time.
head('S09 · tilt the board (right 60%)');
const tilted = pmfRow(ROWS, 0.6);
const mostLikely = tilted.indexOf(Math.max(...tilted));
const middle = `${boardCurve(ROWS).mu} → ${ROWS} × 0.6 = ${boardCurve(ROWS, 0.6).mu.toFixed(1)}`;
line('middle', `${middle}; most likely slot ${mostLikely}`);

// S10: sums of dice, exact: flat, a triangle, curved, a bell. The most likely total(s) and their chance.
head('S10 · adding up (dice)');
const top = (d: number) => {
	const ways = diceDist(d);
	const most = Math.max(...ways);
	const sums = ways.flatMap((w, i) => (w === most ? [i + d] : []));
	const shape = sums.length === 6 ? 'flat' : sums.join(' and ');
	return `${d} ${d === 1 ? 'die' : 'dice'} ${shape} (${pct(most / 6 ** d)})`;
};
line('most likely', [1, 2, 3, 10].map(top).join(', '));

// S12: Galton's two-stage board: 6 rows into a middle row of slots, then 6 more rows from each slot.
head("S12 · Galton's puzzle (6 rows, then 6 more)");
const twoStage = convolve(pascalRow(6), pascalRow(6));
const same = twoStage.length === row.length && twoStage.every((c, k) => c === row[k]);
line('paths to each slot', `${twoStage.join(' ')}, ${same ? 'exactly' : 'not'} row 12`);
line('spread', `halfway ${spread(6).toFixed(2)} → at the bottom ${spread(12).toFixed(2)} slots`);

// S13: bounces that aren't independent: each repeats the ball's own last bounce with chance 0.8.
// Exact, by keeping track of (rights so far, last bounce); the first bounce is fair.
head('S13 · where it breaks');
let walk = [[0.5, 0], [0, 0.5]]; // walk[k][last]: chance of k rights so far, last bounce left (0) or right (1)
for (let r = 1; r < ROWS; r++) {
	const next = Array.from({length: r + 2}, () => [0, 0]);
	walk.forEach(([left, right], k) => {
		next[k][0] += left * 0.8;
		next[k + 1][1] += left * 0.2;
		next[k + 1][1] += right * 0.8;
		next[k][0] += right * 0.2;
	});
	walk = next;
}
const edgeNow = (walk[0][0] + walk[0][1]) * 100;
line('each edge slot', `${edgeNow.toFixed(1)}% instead of ${(pmf(ROWS, 0) * 100).toFixed(3)}%`);
