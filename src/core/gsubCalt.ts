/**
 * Codificador binario puro de tabla OpenType GSUB (v1.0) para Contextual Alternates (`calt`)
 * e inyector de tablas SFNT con recálculo exacto de checksums y head.checkSumAdjustment.
 */

import { AppError } from './errors';

function writeAsciiTag(view: DataView, offset: number, tag: string): void {
  for (let i = 0; i < 4; i++) {
    view.setUint8(offset + i, tag.charCodeAt(i) & 0xff);
  }
}

function readAsciiTag(view: DataView, offset: number): string {
  return String.fromCharCode(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );
}

/**
 * Construye una tabla GSUB v1.0 con feature `calt` (DFLT y latn) que alterna pares
 * [baseGid, altGid] cuando un glifo base sigue inmediatamente a otro glifo base:
 *   Lookup 0: SingleSubst Format 2 (baseGids -> altGids)
 *   Lookup 1: ChainedSequenceContext Format 3 (backtrack=[baseGids], input=[baseGids] -> Lookup 0)
 */
export function buildCaltGsubTable(pairs: Array<[number, number]>): Uint8Array | null {
  const dedupMap = new Map<number, number>();
  for (const [baseGid, altGid] of pairs) {
    if (baseGid > 0 && altGid > 0) dedupMap.set(baseGid, altGid);
  }
  const sorted = Array.from(dedupMap.entries()).sort((a, b) => a[0] - b[0]);
  const n = sorted.length;
  if (n === 0) return null;

  const baseGids = sorted.map(([b]) => b);
  const altGids = sorted.map(([, a]) => a);

  const lookup0Len = 18 + 4 * n;
  const totalLen = 104 + 6 * n;

  const buf = new ArrayBuffer(totalLen);
  const view = new DataView(buf);

  // 1. GSUB Header (0..10)
  view.setUint16(0, 1); // majorVersion
  view.setUint16(2, 0); // minorVersion
  view.setUint16(4, 10); // scriptListOffset
  view.setUint16(6, 36); // featureListOffset
  view.setUint16(8, 50); // lookupListOffset

  // 2. ScriptList (10..36)
  view.setUint16(10, 2); // scriptCount
  writeAsciiTag(view, 12, 'DFLT');
  view.setUint16(16, 14); // offset desde ScriptList(10) -> 24
  writeAsciiTag(view, 18, 'latn');
  view.setUint16(22, 14); // offset desde ScriptList(10) -> 24

  // Script table (24..28)
  view.setUint16(24, 4); // defaultLangSysOffset desde Script(24) -> 28
  view.setUint16(26, 0); // langSysCount

  // LangSys table (28..36)
  view.setUint16(28, 0); // lookupOrderOffset (NULL)
  view.setUint16(30, 0xffff); // requiredFeatureIndex (none)
  view.setUint16(32, 1); // featureIndexCount
  view.setUint16(34, 0); // featureIndices[0] = Feature 0

  // 3. FeatureList (36..50)
  view.setUint16(36, 1); // featureCount
  writeAsciiTag(view, 38, 'calt');
  view.setUint16(42, 8); // featureOffset desde FeatureList(36) -> 44

  // Feature table (44..50)
  view.setUint16(44, 0); // featureParamsOffset (NULL)
  view.setUint16(46, 1); // lookupIndexCount
  view.setUint16(48, 1); // lookupListIndices[0] = Lookup 1

  // 4. LookupList (50..)
  const lookupListStart = 50;
  const lookup0Start = lookupListStart + 6;
  const lookup1Start = lookup0Start + lookup0Len;

  view.setUint16(lookupListStart, 2); // lookupCount
  view.setUint16(lookupListStart + 2, lookup0Start - lookupListStart); // 6
  view.setUint16(lookupListStart + 4, lookup1Start - lookupListStart); // 6 + lookup0Len

  // Lookup 0: SingleSubst Format 2
  view.setUint16(lookup0Start, 1); // lookupType = 1
  view.setUint16(lookup0Start + 2, 0); // lookupFlag = 0
  view.setUint16(lookup0Start + 4, 1); // subTableCount = 1
  view.setUint16(lookup0Start + 6, 8); // subtableOffset -> lookup0Start + 8

  const singleStart = lookup0Start + 8;
  const singleCovRel = 6 + 2 * n;
  view.setUint16(singleStart, 2); // substFormat = 2
  view.setUint16(singleStart + 2, singleCovRel); // coverageOffset
  view.setUint16(singleStart + 4, n); // glyphCount
  for (let i = 0; i < n; i++) {
    view.setUint16(singleStart + 6 + i * 2, altGids[i]);
  }

  const singleCovStart = singleStart + singleCovRel;
  view.setUint16(singleCovStart, 1); // coverageFormat = 1
  view.setUint16(singleCovStart + 2, n);
  for (let i = 0; i < n; i++) {
    view.setUint16(singleCovStart + 4 + i * 2, baseGids[i]);
  }

  // Lookup 1: ChainedSequenceContext Format 3
  view.setUint16(lookup1Start, 6); // lookupType = 6
  view.setUint16(lookup1Start + 2, 0); // lookupFlag = 0
  view.setUint16(lookup1Start + 4, 1); // subTableCount = 1
  view.setUint16(lookup1Start + 6, 8); // subtableOffset -> lookup1Start + 8

  const chainStart = lookup1Start + 8;
  const chainCovRel = 18;
  view.setUint16(chainStart, 3); // substFormat = 3
  view.setUint16(chainStart + 2, 1); // backtrackGlyphCount = 1
  view.setUint16(chainStart + 4, chainCovRel); // backtrackCoverageOffsets[0]
  view.setUint16(chainStart + 6, 1); // inputGlyphCount = 1
  view.setUint16(chainStart + 8, chainCovRel); // inputCoverageOffsets[0]
  view.setUint16(chainStart + 10, 0); // lookaheadGlyphCount = 0
  view.setUint16(chainStart + 12, 1); // seqLookupCount = 1
  view.setUint16(chainStart + 14, 0); // sequenceIndex = 0
  view.setUint16(chainStart + 16, 0); // lookupListIndex = 0 (Lookup 0)

  const chainCovStart = chainStart + chainCovRel;
  view.setUint16(chainCovStart, 1); // coverageFormat = 1
  view.setUint16(chainCovStart + 2, n);
  for (let i = 0; i < n; i++) {
    view.setUint16(chainCovStart + 4 + i * 2, baseGids[i]);
  }

  return new Uint8Array(buf);
}

function calcTableChecksum(bytes: Uint8Array): number {
  const paddedLen = (bytes.length + 3) & ~3;
  let sum = 0;
  for (let i = 0; i < paddedLen; i += 4) {
    const b0 = i < bytes.length ? bytes[i] : 0;
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const b3 = i + 3 < bytes.length ? bytes[i + 3] : 0;
    const word = ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
    sum = (sum + word) >>> 0;
  }
  return sum;
}

/**
 * Inserta o reemplaza una tabla SFNT en un buffer OpenType/TrueType y recalcula
 * directorio, alineación de 4 bytes, checksums y `head.checkSumAdjustment`.
 */
export function injectSfntTable(
  otfBuffer: ArrayBuffer,
  tag: string,
  tableBytes: Uint8Array,
): ArrayBuffer {
  if (tag.length !== 4) {
    throw new AppError('font_build');
  }
  const srcView = new DataView(otfBuffer);
  const srcBytes = new Uint8Array(otfBuffer);
  const sfntVersion = srcView.getUint32(0);
  const numTables = srcView.getUint16(4);

  const tables = new Map<string, Uint8Array>();
  for (let i = 0; i < numTables; i++) {
    const recOff = 12 + i * 16;
    const recTag = readAsciiTag(srcView, recOff);
    const offset = srcView.getUint32(recOff + 8);
    const length = srcView.getUint32(recOff + 12);
    const slice = new Uint8Array(srcBytes.slice(offset, offset + length));
    if (recTag === 'head' && slice.length >= 12) {
      slice[8] = 0;
      slice[9] = 0;
      slice[10] = 0;
      slice[11] = 0;
    }
    tables.set(recTag, slice);
  }

  const cleanNew = new Uint8Array(tableBytes);
  if (tag === 'head' && cleanNew.length >= 12) {
    cleanNew[8] = 0;
    cleanNew[9] = 0;
    cleanNew[10] = 0;
    cleanNew[11] = 0;
  }
  tables.set(tag, cleanNew);

  const sortedEntries = Array.from(tables.entries()).sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0,
  );
  const newNumTables = sortedEntries.length;
  const maxPow2 = 1 << Math.floor(Math.log2(newNumTables));
  const searchRange = maxPow2 * 16;
  const entrySelector = Math.floor(Math.log2(newNumTables));
  const rangeShift = newNumTables * 16 - searchRange;

  const headerSize = 12 + newNumTables * 16;
  let totalSize = headerSize;
  for (const [, data] of sortedEntries) {
    totalSize += (data.length + 3) & ~3;
  }

  const outBuf = new ArrayBuffer(totalSize);
  const outView = new DataView(outBuf);
  const outBytes = new Uint8Array(outBuf);

  outView.setUint32(0, sfntVersion);
  outView.setUint16(4, newNumTables);
  outView.setUint16(6, searchRange);
  outView.setUint16(8, entrySelector);
  outView.setUint16(10, rangeShift);

  let writeOffset = headerSize;
  let headOffset = -1;

  for (let i = 0; i < sortedEntries.length; i++) {
    const [t, data] = sortedEntries[i];
    const recOff = 12 + i * 16;
    const checksum = calcTableChecksum(data);
    writeAsciiTag(outView, recOff, t);
    outView.setUint32(recOff + 4, checksum);
    outView.setUint32(recOff + 8, writeOffset);
    outView.setUint32(recOff + 12, data.length);

    outBytes.set(data, writeOffset);
    if (t === 'head') headOffset = writeOffset;
    writeOffset += (data.length + 3) & ~3;
  }

  if (headOffset >= 0) {
    const fullSum = calcTableChecksum(outBytes);
    const checkSumAdjustment = (0xb1b0afba - fullSum) >>> 0;
    outView.setUint32(headOffset + 8, checkSumAdjustment);
  }

  return outBuf;
}
