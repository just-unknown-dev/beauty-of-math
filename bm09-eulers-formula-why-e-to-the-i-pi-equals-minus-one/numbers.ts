// BM09 · Euler's Formula: the numbers the video shows or says, scene by scene, computed with euler.ts.
// Run from this folder: node --experimental-strip-types --no-warnings numbers.ts
// Complex numbers print as the video writes them, with true minus signs ("−1.47 + 3.14i").
import {
	I,
	I_TO_I,
	MINUS_ONE,
	ONE,
	abs,
	add,
	arg,
	cexp,
	compound,
	cpow,
	deg,
	dist,
	expi,
	fmtCx,
	fmtNum,
	iToIValue,
	mul,
	rootsOfUnity,
	seriesPartials,
	seriesTerms,
	stepPath,
	type Cx,
} from './euler.ts';

const PI = Math.PI;
const head = (s: string) => console.log(s);
const line = (label: string, value: string) => console.log(`  ${label}: ${value}`);
const E = cexp(ONE)[0]; // e¹ = 2.71828…
/** "length 3.61, angle 33.7°" */
const polarText = (z: Cx, d: number) => `length ${fmtNum(abs(z), 2)}, angle ${deg(arg(z)).toFixed(d)}°`;

// S01: the three numbers, and the claim.
head('S01 · cold open');
line('e, π, e^(iπ)', `${E.toFixed(5)}…, ${PI.toFixed(5)}…, ${fmtCx(cexp([0, PI]), 2, true)}`);

// S03: a quarter turn, twice, is a half turn (a flip).
head('S03 · a quarter turn');
line('i × i', fmtCx(mul(I, I), 2, true));

// S04: multiplying multiplies the lengths and adds the angles.
head('S04 · multiplying turns');
line('3 + 2i', polarText([3, 2], 1));
line('1 + i', polarText([1, 1], 0));
line('(1 + i)², (1 + i)³, (1 + i)⁴', [2, 3, 4].map((k) => fmtCx(cpow([1, 1], k), 2, true)).join(', '));

// S05: a dollar at 100% a year, paid n times: (1 + 1/n)^n, which never runs past e.
head('S05 · what e means');
line('once, twice, monthly, daily', [1, 2, 12, 365].map((n) => `$${compound(n).toFixed(2)}`).join(', '));
const perSecond = compound(365 * 24 * 60 * 60);
line('every second', `$${perSecond.toFixed(6)} (e = ${E.toFixed(5)}…; e² = ${fmtNum(E * E, 2)})`);

// S06: speed equals size, pushed a quarter turn sideways: round the unit circle at speed 1, angle in radians.
head('S06 · growing sideways');
const turns = `2π = ${fmtNum(2 * PI, 2)}, π = ${fmtNum(PI, 2)}`;
line('1 radian, the whole way round, halfway', `${fmtNum(deg(1), 1)}°, ${turns}`);

// S07: (1 + iπ/n)^n: n small steps from 1, landing closer and closer to −1.
head('S07 · small steps: (1 + iπ/n)^n');
for (const n of [1, 2, 10, 100, 1000]) {
	const land = stepPath(PI, n)[n];
	const off = dist(land, MINUS_ONE);
	const offText = fmtNum(off, off >= 0.1 ? 2 : off >= 0.01 ? 3 : 4);
	line(`n = ${n.toLocaleString('en-US')}`, `lands at ${fmtCx(land, n >= 100 ? 3 : 2, true)}, ${offText} from −1`);
}
const step: Cx = [1, PI / 100];
line('one step for n = 100', `turned ${fmtNum(deg(arg(step)), 1)}°, length ${fmtNum(abs(step), 4)}`);

// S08: the shadows: across = cos θ, up = sin θ.
head('S08 · shadows');
const half = expi(PI);
const shadows = `cos π = ${fmtNum(half[0], 0)}, sin π = ${fmtNum(half[1], 0)}`;
line('at θ = π', `${shadows}, so e^(iπ) = ${fmtCx(half, 0)} = ${fmtCx(half, 0, true)}`);

// S09: the series e^x = 1 + x + x²/2 + x³/6 + … with x = iπ: each term a quarter turn from the last.
head('S09 · adding it up');
const terms = seriesTerms(PI, 40);
line('term lengths', `${terms.slice(0, 9).map((t, k) => (k === 0 ? '1' : abs(t).toFixed(2))).join(', ')}, …`);
const sums = seriesPartials(PI, 12);
line('after 8 terms, after 12', `${fmtCx(sums[8], 2)}, ${fmtCx(sums[12], 4)}`);
const across = terms.filter((_, k) => k % 2 === 0).reduce((s, t) => s + t[0], 0);
const upDown = terms.filter((_, k) => k % 2 === 1).reduce((s, t) => s + t[1], 0);
line('across terms add to, up and down to', `${fmtNum(across, 0)} = cos π, ${fmtNum(upDown, 0)} = sin π`);

// S10: the famous form, and a full turn.
head('S10 · five numbers');
line('e^(iπ) + 1, e^(2πi)', `${fmtCx(add(cexp([0, PI]), ONE), 2, true)}, ${fmtCx(cexp([0, 2 * PI]), 2, true)}`);

// S12: z⁵ = 1 (five answers round the circle), and i^i = e^(−π/2).
head('S12 · formulas for free');
const roots = rootsOfUnity(5);
line('z⁵ = 1', `1, ${roots.slice(1, 3).map((z) => fmtCx(z, 3).replace(' + ', ' ± ')).join(', ')}`);
const others = `${iToIValue(-1).toFixed(1)}, ${iToIValue(1).toFixed(6)}`;
line('i^i = e^(−π/2)', `${fmtNum(I_TO_I, 3)} (${I_TO_I.toFixed(4)}); round once more, either way: ${others}`);

// S14: the code from the description, as written there: start at 1 and take n steps, each × (1 + iπ/n).
head('S14 · try it yourself');
const lastX = (n: number) => {
	let x = 1;
	let y = 0;
	for (let k = 0; k !== n; k++) {
		const nx = x - (y * PI) / n;
		y = y + (x * PI) / n;
		x = nx;
	}
	return x;
};
line('the last dot', `n = 100 → ${fmtNum(lastX(100), 2)}, n = 1,000 → ${fmtNum(lastX(1000), 3)}`);
