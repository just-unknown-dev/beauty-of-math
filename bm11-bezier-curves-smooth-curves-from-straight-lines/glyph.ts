// The letter g from Noto Serif Regular (version 2.015), as stored in the font: three contours of points, each
// [x, y, on] in font units (1,000 per em, y up, baseline 0); on = 1 for a point on the outline, 0 for a
// control point off it (TrueType quadratic curves; two off points in a row imply an on point halfway).
// Noto Serif: Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic).
// This outline data is licensed under the SIL Open Font License 1.1 (see OFL.txt in this folder).
// Extracted with fontTools for BM11 (Bézier curves); 85 points: 29 on, 56 off; 56 quadratic curves, 2 lines.

export type GlyphPoint = [number, number, 0 | 1];

export const G_GLYPH: {name: string; font: string; bbox: [number, number, number, number]; advance: number; contours: GlyphPoint[][]} = {
	name: 'g',
	font: 'Noto Serif Regular',
	bbox: [23, -240, 526, 567],
	advance: 538,
	contours: [
		[[231, -240, 1], [127, -240, 0], [23, -163, 0], [23, -94, 1], [23, -35, 0], [99, 25, 0], [148, 34, 1], [128, 43, 0], [93, 84, 0], [93, 116, 1], [93, 146, 0], [124, 190, 0], [158, 210, 1], [115, 228, 0], [68, 311, 0], [68, 361, 1], [68, 447, 0], [162, 546, 0], [256, 546, 1], [292, 546, 0], [356, 526, 0], [370, 513, 1], [384, 529, 0], [434, 567, 0], [467, 567, 1], [497, 567, 0], [526, 536, 0], [526, 515, 1], [526, 494, 0], [501, 463, 0], [473, 463, 1], [473, 474, 0], [460, 497, 0], [440, 497, 1], [417, 497, 0], [397, 485, 1], [414, 464, 0], [436, 407, 0], [436, 364, 1], [436, 290, 0], [347, 192, 0], [256, 192, 1], [244, 192, 0], [213, 195, 0], [203, 197, 1], [184, 187, 0], [156, 157, 0], [156, 134, 1], [156, 116, 0], [179, 96, 0], [218, 96, 1], [331, 96, 1], [420, 96, 0], [496, 12, 0], [496, -53, 1], [496, -139, 0], [367, -240, 0]],
		[[253, 240, 1], [302, 240, 0], [342, 300, 0], [342, 365, 1], [342, 433, 0], [301, 497, 0], [252, 497, 1], [204, 497, 0], [162, 431, 0], [162, 364, 1], [162, 300, 0], [205, 240, 0]],
		[[233, -191, 1], [305, -191, 0], [383, -160, 0], [414, -105, 0], [414, -70, 1], [414, -24, 0], [362, 7, 0], [312, 7, 1], [214, 7, 1], [186, 7, 0], [136, -8, 0], [104, -48, 0], [104, -88, 1], [104, -117, 0], [126, -164, 0], [182, -191, 0]],
	],
};
