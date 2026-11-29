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

export type TemplateLocale = 'en' | 'es' | 'pt' | 'fr' | 'de';

export const LOWER = Array.from('abcdefghijklmnñopqrstuvwxyz');

const RAW_TEMPLATE_PAGES: Record<TemplateLocale, readonly [readonly string[], readonly string[]]> = {
  en: [
    [...Array.from('abcdefghijklmnopqrstuvwxyz'), ...Array.from('abcdefghijklmnopqrstuvwxyz'), '♥'],
    [
      ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      ...Array.from('0123456789'),
      ...Array.from(".,;:!?\"'()-"),
      ...Array.from('…*/&@+$%#_'),
    ],
  ],
  es: [
    [...LOWER, ...LOWER, ...Array.from('áéíóúü'), '¡', '¿', '♥'],
    [
      ...Array.from('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'),
      ...Array.from('ÁÉÍÓÚ'),
      ...Array.from('0123456789'),
      ...Array.from(".,;:!?\"'()-"),
      ...Array.from('…*/&@+'),
    ],
  ],
  pt: [
    [
      ...Array.from('abcdefghijklmnopqrstuvwxyz'),
      ...Array.from('abcdefghijklmnopqrstuvwxyz'),
      ...Array.from('áàâãçéêíóôõ'),
    ],
    [
      'ú',
      ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      ...Array.from('ÁÀÂÃÇÉÊÍÓÔÕÚ'),
      ...Array.from('0123456789'),
      ...Array.from(".,;:!?\"'()-"),
      ...Array.from('&@♥'),
    ],
  ],
  fr: [
    [
      ...Array.from('abcdefghijklmnopqrstuvwxyz'),
      ...Array.from('abcdefghijklmnopqrstuvwxyz'),
      ...Array.from('àâçéèêëîïôù'),
    ],
    [
      ...Array.from('ûüœ'),
      ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      ...Array.from('ÀÂÇÉÈÊÔŒ'),
      ...Array.from('0123456789'),
      ...Array.from(".,;:!?\"'()-"),
      ...Array.from('«»&@♥'),
    ],
  ],
  de: [
    [
      ...Array.from('abcdefghijklmnopqrstuvwxyz'),
      ...Array.from('abcdefghijklmnopqrstuvwxyz'),
      ...Array.from('äöüß♥'),
    ],
    [
      ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
      ...Array.from('ÄÖÜ'),
      ...Array.from('0123456789'),
      ...Array.from(".,;:!?\"'()-"),
      ...Array.from('…*/&@+€%'),
    ],
  ],
};

export const PAGES: readonly (readonly string[])[] = RAW_TEMPLATE_PAGES.es;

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
  legacyId: string;
  page: 0 | 1;
  index: number;
  char: string;
  variant: 0 | 1;
  block: GlyphBlockId;
  label: string;
}

export interface TemplateLayout {
  locale: TemplateLocale;
  pages: readonly [readonly string[], readonly string[]];
  allCells: readonly CellSpec[];
  cellById: Readonly<Record<string, CellSpec>>;
  cellByLegacyId: Readonly<Record<string, CellSpec>>;
  cellsByBlock: Readonly<Record<GlyphBlockId, readonly CellSpec[]>>;
}

export function glyphKey(char: string, variant: 0 | 1): string {
  return `v${variant}:${char}`;
}

export function parseGlyphKey(key: string): { char: string; variant: 0 | 1 } | null {
  if (key.startsWith('v0:')) return { variant: 0, char: key.slice(3) };
  if (key.startsWith('v1:')) return { variant: 1, char: key.slice(3) };
  return null;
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

export function isLowercaseChar(ch: string): boolean {
  return /^[a-zñáéíóúüàâãçèêëîïôùûœß]$/.test(ch);
}

export function isUppercaseChar(ch: string): boolean {
  return /^[A-ZÑÁÉÍÓÚÀÂÃÇÈÊÍÔÕÚŒÄÖÜ]$/.test(ch);
}

export function isDescenderChar(ch: string): boolean {
  return 'gjpqy'.includes(ch);
}

export function isAscenderChar(ch: string): boolean {
  return 'bdfhkltß'.includes(ch);
}

function buildTemplateLayout(
  locale: TemplateLocale,
  pages: readonly [readonly string[], readonly string[]],
): TemplateLayout {
  const seenLower = new Set<string>();
  const allCells: CellSpec[] = [];

  for (const page of [0, 1] as const) {
    const chars = pages[page];
    for (let index = 0; index < chars.length; index++) {
      const char = chars[index];
      let variant: 0 | 1 = 0;
      let block: GlyphBlockId;

      if (isLowercaseChar(char)) {
        if (seenLower.has(char)) {
          variant = 1;
          block = 'lower-b';
        } else {
          seenLower.add(char);
          block = 'lower-a';
        }
      } else if (isUppercaseChar(char)) {
        block = 'upper';
      } else {
        block = 'symbols';
      }

      allCells.push({
        id: glyphKey(char, variant),
        legacyId: cellId(page, index),
        page,
        index,
        char,
        variant,
        block,
        label: variant === 1 ? `${char} (B)` : char,
      });
    }
  }

  return {
    locale,
    pages,
    allCells,
    cellById: Object.fromEntries(allCells.map((cell) => [cell.id, cell])),
    cellByLegacyId: Object.fromEntries(allCells.map((cell) => [cell.legacyId, cell])),
    cellsByBlock: {
      'lower-a': allCells.filter((c) => c.block === 'lower-a'),
      'lower-b': allCells.filter((c) => c.block === 'lower-b'),
      upper: allCells.filter((c) => c.block === 'upper'),
      symbols: allCells.filter((c) => c.block === 'symbols'),
    },
  };
}

export const TEMPLATE_LAYOUTS: Record<TemplateLocale, TemplateLayout> = {
  en: buildTemplateLayout('en', RAW_TEMPLATE_PAGES.en),
  es: buildTemplateLayout('es', RAW_TEMPLATE_PAGES.es),
  pt: buildTemplateLayout('pt', RAW_TEMPLATE_PAGES.pt),
  fr: buildTemplateLayout('fr', RAW_TEMPLATE_PAGES.fr),
  de: buildTemplateLayout('de', RAW_TEMPLATE_PAGES.de),
};

export function getTemplateLayout(locale: TemplateLocale): TemplateLayout {
  return TEMPLATE_LAYOUTS[locale] ?? TEMPLATE_LAYOUTS.en;
}

export function migrateLegacyCellKey(key: string): string {
  if (key.startsWith('v0:') || key.startsWith('v1:')) return key;
  const legacy = TEMPLATE_LAYOUTS.es.cellByLegacyId[key];
  return legacy ? legacy.id : key;
}

export function migrateLegacyMap<T>(record: Record<string, T>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [key, val] of Object.entries(record)) {
    const nextKey = migrateLegacyCellKey(key);
    if (!(nextKey in out) || key === nextKey) {
      out[nextKey] = val;
    }
  }
  return out;
}

export const ALL_CELLS: readonly CellSpec[] = TEMPLATE_LAYOUTS.es.allCells;
export const CELL_BY_ID: Readonly<Record<string, CellSpec>> = TEMPLATE_LAYOUTS.es.cellById;
export const CELLS_BY_BLOCK: Readonly<Record<GlyphBlockId, readonly CellSpec[]>> =
  TEMPLATE_LAYOUTS.es.cellsByBlock;
