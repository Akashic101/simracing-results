/**
 * Hand-drawn style SVG doodles (spray strokes, stars, wings, arrows, drips).
 * All paths are original and drawn in code; the "rough" filter wobbles the edges.
 */

export const defs = `
<svg width="0" height="0" style="position:absolute">
	<defs>
		<filter id="rough" x="-20%" y="-20%" width="140%" height="140%">
			<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
			<feDisplacementMap in="SourceGraphic" in2="n" scale="9" />
		</filter>
		<filter id="spray" x="-30%" y="-30%" width="160%" height="160%">
			<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="n" />
			<feDisplacementMap in="SourceGraphic" in2="n" scale="10" result="d" />
			<feGaussianBlur in="d" stdDeviation="6" result="glow" />
			<feMerge><feMergeNode in="glow" /><feMergeNode in="d" /></feMerge>
		</filter>
	</defs>
</svg>`;

type Pos = { x: number; y: number; w: number; rotate?: number; color?: string; opacity?: number };

const wrap = (p: Pos, viewBox: string, body: string) =>
	`<svg class="doodle" viewBox="${viewBox}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;transform:rotate(${p.rotate ?? 0}deg);opacity:${p.opacity ?? 1};color:${p.color ?? 'var(--accent)'}">${body}</svg>`;

/** Small deterministic PRNG (mulberry32): the same seed always draws the same doodle. */
export function random(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Stable numeric seed from text (FNV-1a), e.g. a Steam ID plus the slide name. */
export function seedOf(text: string): number {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
	return h >>> 0;
}

/** Paths of a hand-sprayed underline in a 600×80 box, different for every seed. */
function scribblePaths(seed: number): string {
	const r = random(seed);
	const between = (lo: number, hi: number) => lo + r() * (hi - lo);
	const f = (v: number) => v.toFixed(1);
	// Main stroke: three wobbly cubic segments across the box.
	const xs = [between(4, 24), between(170, 230), between(370, 430), between(578, 596)];
	const ys = xs.map(() => between(26, 58));
	let d = `M${f(xs[0]!)} ${f(ys[0]!)}`;
	for (let i = 1; i < xs.length; i++) {
		const span = xs[i]! - xs[i - 1]!;
		d += ` C ${f(xs[i - 1]! + span * between(0.25, 0.45))} ${f(between(10, 72))}, ${f(xs[i - 1]! + span * between(0.55, 0.8))} ${f(between(10, 72))}, ${f(xs[i]!)} ${f(ys[i]!)}`;
	}
	// Optional flick upwards at the end, like a quick wrist turn.
	if (r() < 0.6)
		d += ` q ${f(between(6, 14))} ${f(between(-4, 6))} ${f(between(2, 10))} ${f(-between(18, 34))}`;
	const width = between(13, 19);
	// Thinner second pass underneath.
	const x1 = between(20, 90);
	const x2 = between(380, 560);
	const thin = `M${f(x1)} ${f(between(56, 70))} C ${f(x1 + (x2 - x1) * 0.35)} ${f(between(46, 74))}, ${f(x1 + (x2 - x1) * 0.7)} ${f(between(50, 76))}, ${f(x2)} ${f(between(54, 70))}`;
	const id = `spray-${seed}`;
	return `<defs><filter id="${id}" x="-30%" y="-60%" width="160%" height="220%">
			<feTurbulence type="fractalNoise" baseFrequency="${between(0.028, 0.045).toFixed(3)}" numOctaves="2" seed="${seed % 1000}" result="n"/>
			<feDisplacementMap in="SourceGraphic" in2="n" scale="${f(between(7, 12))}" result="d"/>
			<feGaussianBlur in="d" stdDeviation="6" result="glow"/>
			<feMerge><feMergeNode in="glow"/><feMergeNode in="d"/></feMerge>
		</filter></defs>
		<path filter="url(#${id})" d="${d}" fill="none" stroke="currentColor" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round"/>
		<path filter="url(#rough)" d="${thin}" fill="none" stroke="currentColor" stroke-width="${f(between(4, 7))}" stroke-linecap="round" opacity="${between(0.5, 0.8).toFixed(2)}"/>`;
}

/** Loose spray-paint scribble at a fixed spot, good under a heading. */
export const scribble = (p: Pos & { seed?: number }) =>
	wrap(p, '0 0 600 80', scribblePaths(p.seed ?? 1));

/**
 * Scribble that sits *behind* the text it underlines and stretches to its width.
 * Put it first inside a `position:relative; isolation:isolate` box that shrink-wraps the text.
 */
export const scribbleBehind = (seed: number, color = 'var(--accent)', height = 78, bottom = -22) =>
	`<svg class="doodle" viewBox="0 0 600 80" preserveAspectRatio="none" aria-hidden="true" style="left:-4%;width:108%;height:${height}px;bottom:${bottom}px;z-index:-1;color:${color}">${scribblePaths(seed)}</svg>`;

/** Four-point sparkle. */
export const sparkle = (p: Pos) =>
	wrap(
		p,
		'0 0 100 100',
		`<path filter="url(#rough)" d="M50 2 C 54 36, 64 46, 98 50 C 64 54, 54 64, 50 98 C 46 64, 36 54, 2 50 C 36 46, 46 36, 50 2 Z" fill="currentColor"/>`
	);

/** Spiky starburst behind a number. */
export const burst = (p: Pos) => {
	const pts: string[] = [];
	for (let i = 0; i < 28; i++) {
		const r = i % 2 === 0 ? 50 : 34 + ((i * 7) % 6);
		const a = (i / 28) * Math.PI * 2;
		pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
	}
	return wrap(
		p,
		'0 0 100 100',
		`<polygon filter="url(#rough)" points="${pts.join(' ')}" fill="currentColor"/>`
	);
};

/** Graffiti wings, drawn as three feathers per side. */
export const wings = (p: Pos) =>
	wrap(
		p,
		'0 0 400 140',
		`<g filter="url(#rough)" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
			<path d="M150 70 C 110 30, 60 20, 8 26 C 50 40, 70 52, 84 64 C 50 62, 26 70, 14 84 C 54 80, 84 84, 104 92 C 80 98, 64 110, 58 124 C 96 112, 128 100, 150 84"/>
			<path d="M250 70 C 290 30, 340 20, 392 26 C 350 40, 330 52, 316 64 C 350 62, 374 70, 386 84 C 346 80, 316 84, 296 92 C 320 98, 336 110, 342 124 C 304 112, 272 100, 250 84"/>
		</g>`
	);

/** Thick swoosh arrow. */
export const arrow = (p: Pos) =>
	wrap(
		p,
		'0 0 300 160',
		`<g filter="url(#rough)" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
			<path d="M10 140 C 70 40, 170 20, 270 40"/><path d="M226 10 L 276 40 L 232 84"/>
		</g>`
	);

/** Paint drips hanging from a line. */
export const drips = (p: Pos) =>
	wrap(
		p,
		'0 0 400 160',
		`<g filter="url(#rough)" fill="currentColor">
			<rect x="0" y="0" width="400" height="16" rx="8"/>
			<rect x="40" y="6" width="14" height="70" rx="7"/><circle cx="47" cy="80" r="10"/>
			<rect x="150" y="6" width="12" height="120" rx="6"/><circle cx="156" cy="128" r="9"/>
			<rect x="236" y="6" width="10" height="46" rx="5"/><circle cx="241" cy="56" r="8"/>
			<rect x="330" y="6" width="14" height="96" rx="7"/><circle cx="337" cy="104" r="10"/>
		</g>`
	);

/** Crown for wins and podiums. */
export const crown = (p: Pos) =>
	wrap(
		p,
		'0 0 200 140',
		`<path filter="url(#rough)" d="M14 120 L 24 30 L 66 78 L 100 14 L 134 78 L 176 30 L 186 120 Z" fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round"/>`
	);

/** Speed lines. */
export const speed = (p: Pos) =>
	wrap(
		p,
		'0 0 400 120',
		`<g filter="url(#rough)" stroke="currentColor" stroke-width="9" stroke-linecap="round">
			<path d="M10 20 H 300"/><path d="M70 60 H 390"/><path d="M30 100 H 250"/>
		</g>`
	);

/** Lightning bolt. */
export const bolt = (p: Pos) =>
	wrap(
		p,
		'0 0 100 160',
		`<path filter="url(#rough)" d="M62 4 L 14 92 L 48 92 L 34 156 L 88 60 L 52 60 Z" fill="currentColor"/>`
	);
