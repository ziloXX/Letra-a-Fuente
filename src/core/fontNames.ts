/**
 * Nombres de la fuente: el nombre visible conserva acentos y espacios (para menús y la interfaz),
 * mientras que el nombre interno y los nombres de archivo usan solo ASCII seguro.
 */

const MAX_NAME_LENGTH = 63;

// Caracteres de control, de formato invisible y separadores de línea/párrafo.
const INVISIBLE_CHARS = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;

// Letras que la descomposición NFD no separa en letra base + acento.
const ASCII_EXPANSIONS: Readonly<Record<string, string>> = {
  ß: 'ss',
  ẞ: 'SS',
  æ: 'ae',
  Æ: 'AE',
  œ: 'oe',
  Œ: 'OE',
  ø: 'o',
  Ø: 'O',
  ł: 'l',
  Ł: 'L',
  đ: 'd',
  Đ: 'D',
  ð: 'd',
  Ð: 'D',
  þ: 'th',
  Þ: 'Th',
  ı: 'i',
};

export function cleanDisplayName(raw: string): string {
  const cleaned = raw.normalize('NFC').replace(INVISIBLE_CHARS, '').replace(/\s+/g, ' ').trim();
  return Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('').trim();
}

export function toAsciiSlug(raw: string): string {
  const expanded = Array.from(raw)
    .map((ch) => ASCII_EXPANSIONS[ch] ?? ch)
    .join('');
  return expanded
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_-]/g, '')
    .slice(0, MAX_NAME_LENGTH);
}

export interface FontNameParts {
  /** Nombre con acentos tal como lo escribió la persona (menú de fuentes, títulos). */
  display: string;
  /** Nombre interno ASCII (máx. 63 caracteres) para el sistema y los archivos. */
  slug: string;
}

export function fontNameParts(raw: string, fallback: string): FontNameParts {
  const display = cleanDisplayName(raw) || cleanDisplayName(fallback) || 'Font';
  const slug = toAsciiSlug(display) || toAsciiSlug(fallback) || 'Font';
  return { display, slug };
}

/** Nombre de archivo en minúsculas a partir del nombre de la fuente. */
export function fileSlug(raw: string, fallback: string): string {
  return fontNameParts(raw, fallback).slug.toLowerCase();
}

/**
 * Texto entre comillas para una hoja de estilos: escapa barras y comillas, y no deja
 * cerrar una etiqueta <style> si se pega dentro de una página.
 */
export function cssString(text: string): string {
  const escaped = text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/</g, '\\3c ')
    .replace(/>/g, '\\3e ');
  return `"${escaped}"`;
}

/** Nombres de los tres archivos de fuente que se descargan. */
export function webKitFontFileNames(slug: string): { smart: string; a: string; b: string } {
  return { smart: `${slug}.otf`, a: `${slug}-a.otf`, b: `${slug}-b.otf` };
}
