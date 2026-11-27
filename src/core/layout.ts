/**
 * Geometría compartida de la plantilla (todo en mm, origen arriba-izquierda).
 */

export const PAGE_W = 210.0;
export const PAGE_H = 297.0;
export const MARK = 10.0;
export const MARK_C: readonly [number, number][] = [
  [15, 15],
  [195, 15],
  [15, 282],
  [195, 282],
];

export const GRID_X0 = 20.0;
export const GRID_X1 = 190.0;
export const GRID_Y0 = 40.0;
export const GRID_Y1 = 272.0;
export const COLS = 7;
export const ROWS = 9;
export const CELL_W = (GRID_X1 - GRID_X0) / COLS;
export const CELL_H = (GRID_Y1 - GRID_Y0) / ROWS;

export const LABEL_H = 5.0;
export const CAP_Y = 9.0;
export const MID_Y = 13.8;
export const BASE_Y = 18.6;

export const SCALE_PX_PER_MM = 12.0;
export const UPM = 1000;
export const UNITS_PER_MM = 700.0 / (BASE_Y - CAP_Y);

export const CELL_INNER_PAD = {
  left: 1.3,
  right: 1.3,
  top: 1.2,
  bottom: 1.0,
} as const;

export const CELL_BM_W = Math.trunc((CELL_W - CELL_INNER_PAD.left - CELL_INNER_PAD.right) * SCALE_PX_PER_MM);
export const CELL_BM_H = Math.trunc((CELL_H - CELL_INNER_PAD.top - CELL_INNER_PAD.bottom) * SCALE_PX_PER_MM);
export const DRAWN_BASE_PX = (BASE_Y - CELL_INNER_PAD.top) * SCALE_PX_PER_MM;

export const GUIDES_RATIO = {
  cap: (CAP_Y - CELL_INNER_PAD.top) / (CELL_H - CELL_INNER_PAD.top - CELL_INNER_PAD.bottom),
  mid: (MID_Y - CELL_INNER_PAD.top) / (CELL_H - CELL_INNER_PAD.top - CELL_INNER_PAD.bottom),
  base: (BASE_Y - CELL_INNER_PAD.top) / (CELL_H - CELL_INNER_PAD.top - CELL_INNER_PAD.bottom),
} as const;

export const LOWER = Array.from('abcdefghijklmnñopqrstuvwxyz');

export const PAGES: readonly (readonly string[])[] = [
  // Hoja 1: minúsculas dos veces + vocales con tilde / diéresis + signos españoles y corazón
  [...LOWER, ...LOWER, ...Array.from('áéíóúü'), '¡', '¿', '♥'],
  // Hoja 2: mayúsculas, números y signos
  [
    ...Array.from('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'),
    ...Array.from('ÁÉÍÓÚ'),
    ...Array.from('0123456789'),
    ...Array.from(".,;:!?\"'()-"),
    ...Array.from('…*/&@+'),
  ],
];

export type GlyphBlockId = 'lower-a' | 'lower-b' | 'upper' | 'symbols';

export interface GlyphBlockMeta {
  id: GlyphBlockId;
  title: string;
  shortTitle: string;
  description: string;
}

export const GLYPH_BLOCKS: readonly GlyphBlockMeta[] = [
  {
    id: 'lower-a',
    title: '1. Minúsculas',
    shortTitle: 'Minúsculas',
    description: 'a–z, ñ y vocales con tilde (con esto ya podés probar frases completas)',
  },
  {
    id: 'lower-b',
    title: '2. Segunda versión',
    shortTitle: '2da versión',
    description: 'Escribilas otra vez para que las letras repetidas nunca salgan iguales',
  },
  {
    id: 'upper',
    title: '3. Mayúsculas',
    shortTitle: 'Mayúsculas',
    description: 'A–Z, Ñ y vocales acentuadas en mayúscula',
  },
  {
    id: 'symbols',
    title: '4. Números y signos',
    shortTitle: 'Signos',
    description: '0–9, puntuación, ¡ ¿ y ♥',
  },
];

export interface CellSpec {
  id: string;
  page: 0 | 1;
  index: number;
  char: string;
  variant: 0 | 1;
  block: GlyphBlockId;
  label: string;
}

export function cellId(page: 0 | 1, index: number): string {
  return `${page}:${index}`;
}

export function cellRect(i: number): { x: number; y: number; w: number; h: number } {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  return {
    x: GRID_X0 + c * CELL_W,
    y: GRID_Y0 + r * CELL_H,
    w: CELL_W,
    h: CELL_H,
  };
}

export function cellCropBoxPx(i: number, scale = SCALE_PX_PER_MM): {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  basePx: number;
} {
  const { x, y, w, h } = cellRect(i);
  const x0 = Math.trunc((x + CELL_INNER_PAD.left) * scale);
  const x1 = Math.trunc((x + w - CELL_INNER_PAD.right) * scale);
  const y0 = Math.trunc((y + CELL_INNER_PAD.top) * scale);
  const y1 = Math.trunc((y + h - CELL_INNER_PAD.bottom) * scale);
  const basePx = (y + BASE_Y) * scale - y0;
  return { x0, y0, x1, y1, basePx };
}

export function variantOf(page: 0 | 1, i: number): 0 | 1 {
  return page === 0 && i >= 27 && i < 54 ? 1 : 0;
}

function blockOf(page: 0 | 1, i: number): GlyphBlockId {
  if (page === 0) {
    if (i < 27 || (i >= 54 && i < 60)) return 'lower-a';
    if (i < 54) return 'lower-b';
    return 'symbols';
  }
  return i < 32 ? 'upper' : 'symbols';
}

export const ALL_CELLS: readonly CellSpec[] = PAGES.flatMap((chars, pageIdx) => {
  const page = pageIdx as 0 | 1;
  return chars.map((char, index) => {
    const variant = variantOf(page, index);
    return {
      id: cellId(page, index),
      page,
      index,
      char,
      variant,
      block: blockOf(page, index),
      label: variant === 1 ? `${char} (B)` : char,
    };
  });
});

export const CELL_BY_ID: Readonly<Record<string, CellSpec>> = Object.fromEntries(
  ALL_CELLS.map((cell) => [cell.id, cell]),
);

export const CELLS_BY_BLOCK: Readonly<Record<GlyphBlockId, readonly CellSpec[]>> = {
  'lower-a': ALL_CELLS.filter((c) => c.block === 'lower-a'),
  'lower-b': ALL_CELLS.filter((c) => c.block === 'lower-b'),
  upper: ALL_CELLS.filter((c) => c.block === 'upper'),
  symbols: ALL_CELLS.filter((c) => c.block === 'symbols'),
};

export function isLowercaseChar(ch: string): boolean {
  return /^[a-zñáéíóúü]$/.test(ch);
}

export function isDescenderChar(ch: string): boolean {
  return 'gjpqy'.includes(ch);
}

export function isAscenderChar(ch: string): boolean {
  return 'bdfhklt'.includes(ch);
}
