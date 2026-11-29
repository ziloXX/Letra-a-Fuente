/**
 * Combina las letras que aporta cada foto (A o B) con el resto del proyecto.
 * Solo quita lo que esa misma foto había aportado (si sigue intacto), nunca toca letras
 * dibujadas o retocadas, y devuelve a su lugar las letras de la otra foto que se habían tapado.
 */

import type { GlyphBitmap } from './sheetScanner';

export type CellMap = Record<string, GlyphBitmap>;

export function mergeSlotContribution(
  cells: CellMap,
  previous: CellMap,
  next: CellMap,
  other: CellMap,
): CellMap {
  const out: CellMap = { ...cells };

  for (const [id, bm] of Object.entries(previous)) {
    if (out[id] !== bm) continue; // ya fue reemplazada, retocada o borrada
    delete out[id];
    if (other[id]) out[id] = other[id];
  }

  for (const [id, bm] of Object.entries(next)) {
    const current = out[id];
    if (!current || current.source === 'photo') out[id] = bm;
  }

  return out;
}

/**
 * Letras cuyos trazos de retoque o foto original ya no corresponden a lo guardado:
 * la celda quedó vacía después de retocar una foto, o volvió a llenarla una foto nueva.
 * Dejarlos haría que la grilla marque «Retocada» una foto recién leída y que el editor
 * abra la goma vieja encima. Una celda vacía con trazos propios (sin foto) se respeta:
 * es alguien que recién empieza a dibujar esa letra.
 */
export function staleEditIds(
  cells: CellMap,
  strokes: Record<string, unknown>,
  bases: CellMap,
): string[] {
  const out: string[] = [];
  for (const id of new Set([...Object.keys(strokes), ...Object.keys(bases)])) {
    const cell = cells[id];
    if (cell ? cell.source === 'photo' : id in bases) out.push(id);
  }
  return out;
}
