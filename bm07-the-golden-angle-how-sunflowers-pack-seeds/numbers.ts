// BM07 · The Golden Angle: the numbers the video shows or says, scene by scene, computed with golden-angle.ts.
// Run from this folder: node --experimental-strip-types --no-warnings numbers.ts (takes a few seconds: the S09 scan
// measures 1,001 sunflower heads).
import {
	BUD_SLOWING,
	BUD_STEPS,
	FIB,
	GOLDEN_DEG,
	GOLDEN_FRACTIONS,
	HEX,
	PHI,
	budSim,
	contFrac,
	convergents,
	evenness,
	nearestDist,
	nearestGaps,
} from './golden-angle.ts';

const N = 1000; // the running example: a head of 1,000 seeds
const head = (s: string) => console.log(s);
const line = (label: string, value: string) => console.log(`  ${label}: ${value}`);
const chain = (cf: number[]) => `[${cf[0]}; ${cf.slice(1).join(', ')}, …]`;
/** The fraction p/q of a turn that an angle is (the last convergent of its continued fraction). */
const fractionOfTurn = (deg: number) => convergents(contFrac(deg / 360, 8)).at(-1)!;
/** How far apart (in seed numbers) each seed and its nearest neighbour are, over seeds lo…hi, most common first. */
const gaps = (alpha: number, lo: number, hi: number) => nearestGaps(N, alpha, lo, hi, 1).map(([gap]) => gap);

// S01: the turn between seeds.
head('S01 · the turn between seeds');
line('golden angle', `${GOLDEN_DEG.toFixed(1)}° (${GOLDEN_DEG.toFixed(5)}°)`);

// S05: a simple fraction p/q of a turn lands the seeds on q straight spokes.
head('S05 · turn the knob');
const spokes = [180, 120, 90, 144].map((deg) => {
	const [p, q] = fractionOfTurn(deg);
	return `${deg}° = ${p}/${q} turn → ${q}`;
});
line('straight spokes', spokes.join(', '));

// S06: angles close to a fraction almost repeat (nearest neighbours a fixed number apart, across the whole head).
head('S06 · close to a fraction');
for (const alpha of [137.0, 138.2]) {
	const q = gaps(alpha, 20, N)[0];
	const turns = ((q * alpha) / 360).toFixed(2);
	line(`${alpha.toFixed(1)}°`, `nearest neighbours ${q} apart; ${q} × ${alpha.toFixed(1)}° = ${turns} turns`);
}
const near = GOLDEN_FRACTIONS.slice(1, 5).map((f) => `${f.p}/${f.q} = ${Number(f.deg.toFixed(1))}°`);
line('the golden angle looks like', near.join(', '));

// S07: continued fractions. A big number in the chain means a fraction fits well; φ's chain is all ones.
head('S07 · continued fractions');
const piCf = contFrac(Math.PI, 5);
const [, c22, , c355] = convergents(piCf);
line('π', chain(piCf));
line('22/7, 355/113, π', [c22[0] / c22[1], c355[0] / c355[1], Math.PI].map((v) => v.toFixed(7)).join(', '));
line(`φ = ${PHI.toFixed(7)}`, chain(contFrac(PHI, 8)));
const big = 360 - GOLDEN_DEG;
line('the turn split', `${big.toFixed(1)}° ÷ ${GOLDEN_DEG.toFixed(1)}° = ${(big / GOLDEN_DEG).toFixed(3)}`);

// S08: the spiral families, from the rim inward: the two most common nearest-neighbour gaps in each band of seeds.
head('S08 · counting spirals (1,000 seeds)');
const bands: [string, number, number][] = [
	['rim', 540, 1000],
	['further in', 210, 530],
	['then', 80, 200],
	['near the center', 12, 30],
];
const pair = (lo: number, hi: number) => gaps(GOLDEN_DEG, lo, hi).slice(0, 2).sort((a, b) => a - b).join(' and ');
line('spirals', bands.map(([where, lo, hi]) => `${where} ${pair(lo, hi)}`).join('; '));
line('Fibonacci', FIB.slice(0, 11).join(' '));
const ratios = FIB.slice(2, 9).map((f, k) => String(Number((f / FIB[k + 1]).toFixed(3))));
line('ratios', `${ratios.join(', ')} … → φ = ${PHI.toFixed(3)}`);
const {dist, other} = nearestDist(N, GOLDEN_DEG);
line("seed 412's nearest neighbour", `${other[411]} (${other[411] - 412} apart)`);

// S09: each seed's nearest neighbour as a share of the honeycomb spacing; the readout is the closest pair anywhere.
head('S09 · room for every seed (closest pair, share of the honeycomb spacing)');
line(`${GOLDEN_DEG.toFixed(1)}°`, `${(dist[0] / HEX).toFixed(2)} (seeds 1 and ${other[0]})`);
for (const alpha of [137.3, 137.7]) line(`${alpha}°`, evenness(N, alpha, 1).worst.toFixed(2));
let peak = 0;
let peakAt = 0;
for (let i = 0; i <= 1000; i++) {
	const a = 135 + i * 0.005;
	const w = evenness(N, a, 1).worst;
	if (w > peak) [peak, peakAt] = [w, a];
}
line('the curve from 135° to 140° (every 0.005°) peaks at', `${peakAt.toFixed(2)}°`);

// S10: buds on a ring that push each other apart, with Douady & Couder's slowing drift (480 buds).
head('S10 · how a plant finds it');
const starts: [string, number[]][] = [['one bud', [0]], ['two at 180°', [0, 180]], ['three at 120°', [0, 120, 240]]];
const runs = starts.map(([name, start]) => [name, budSim(BUD_SLOWING, BUD_STEPS, start).div] as const);
line('first buds (fast drift)', `${runs[0][1][0].toFixed(0)}° apart`);
const settled = runs.map(([name, div]) => `${name} → ${div.at(-1)!.toFixed(1)}°`);
line('the angle between buds settles', `${settled.join(', ')} (${runs[0][1].at(-1)!.toFixed(2)}°)`);

// S11: the angle the Bravais brothers worked out in 1837, in degrees, minutes and seconds.
head('S11 · a long history');
const min = (GOLDEN_DEG % 1) * 60;
line('Bravais, 1837', `${Math.floor(GOLDEN_DEG)}° ${Math.floor(min)}′ ${Math.round((min % 1) * 60)}″`);

// S12: a golden spiral widens ×φ every quarter turn.
head('S12 · not everything is golden');
line('golden spiral', `×${(PHI ** 4).toFixed(2)} per turn`);

// S14: the angle in the code from the description.
head('S14 · draw it yourself');
line('the angle', `${GOLDEN_DEG.toFixed(3)}°`);
