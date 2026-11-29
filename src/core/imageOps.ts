/**
 * Primitivas rápidas de visión por computadora sobre typed arrays (sin dependencias DOM).
 */

import { AppError } from './errors';

export type Point = [number, number];

export interface ComponentStat {
  label: number;
  x: number;
  y: number;
  width: number;
  height: number;
  area: number;
  sumX: number;
  sumY: number;
}

export interface ConnectedComponentsResult {
  count: number;
  labels: Int32Array;
  stats: ComponentStat[]; // índice 0 es dummy/fondo; componentes reales en 1..count
}

export function rgbaToGray(rgba: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < out.length; i++, j += 4) {
    out[i] = Math.round(0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]);
  }
  return out;
}

function buildGaussianKernel(sigma: number): Float32Array {
  if (sigma <= 0) return new Float32Array([1]);
  const radius = Math.max(1, Math.ceil(sigma * 2.6));
  const size = radius * 2 + 1;
  const kernel = new Float32Array(size);
  const twoSigmaSq = 2 * sigma * sigma;
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const val = Math.exp(-(i * i) / twoSigmaSq);
    kernel[i + radius] = val;
    sum += val;
  }
  for (let i = 0; i < size; i++) kernel[i] /= sum;
  return kernel;
}

export function gaussianBlurFloat(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  if (sigma <= 0.05) return new Float32Array(src);
  const kernel = buildGaussianKernel(sigma);
  const radius = (kernel.length - 1) >> 1;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);

  // Horizontal
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k;
        acc += src[row + sx] * kernel[k + radius];
      }
      tmp[row + x] = acc;
    }
  }

  // Vertical
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const sy = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k;
        acc += tmp[sy * w + x] * kernel[k + radius];
      }
      out[y * w + x] = acc;
    }
  }

  return out;
}

export function gaussianBlurGray(src: Uint8Array, w: number, h: number, sigma: number): Uint8Array {
  const f = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) f[i] = src[i];
  const blurred = gaussianBlurFloat(f, w, h, sigma);
  const out = new Uint8Array(src.length);
  for (let i = 0; i < out.length; i++) {
    const v = Math.round(blurred[i]);
    out[i] = v < 0 ? 0 : v > 255 ? 255 : v;
  }
  return out;
}

export function otsuThreshold(gray: Uint8Array): number {
  const hist = new Int32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;

  const total = gray.length;
  let sumAll = 0;
  for (let i = 0; i < 256; i++) sumAll += i * hist[i];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let threshold = 127;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      threshold = t;
    }
  }
  return threshold;
}

/**
 * Componentes conexas 8-vecinos mediante Union-Find de dos pasadas.
 */
export function connectedComponents(mask: Uint8Array, w: number, h: number): ConnectedComponentsResult {
  const n = w * h;
  const labels = new Int32Array(n);
  const parent = [0];
  let nextLabel = 1;

  const find = (x: number): number => {
    let root = x;
    while (parent[root] !== root) root = parent[root];
    let curr = x;
    while (curr !== root) {
      const nxt = parent[curr];
      parent[curr] = root;
      curr = nxt;
    }
    return root;
  };

  const unite = (a: number, b: number): number => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return ra;
    if (ra < rb) {
      parent[rb] = ra;
      return ra;
    }
    parent[ra] = rb;
    return rb;
  };

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      if (!mask[idx]) continue;

      let best = 0;
      if (x > 0 && labels[idx - 1]) best = labels[idx - 1];
      if (y > 0) {
        const up = idx - w;
        if (x > 0 && labels[up - 1]) best = best ? unite(best, labels[up - 1]) : labels[up - 1];
        if (labels[up]) best = best ? unite(best, labels[up]) : labels[up];
        if (x + 1 < w && labels[up + 1]) best = best ? unite(best, labels[up + 1]) : labels[up + 1];
      }

      if (!best) {
        best = nextLabel++;
        parent.push(best);
      }
      labels[idx] = best;
    }
  }

  const remap = new Int32Array(nextLabel);
  let count = 0;
  for (let i = 1; i < nextLabel; i++) {
    const r = find(i);
    if (r === i) {
      remap[i] = ++count;
    }
  }
  for (let i = 1; i < nextLabel; i++) {
    remap[i] = remap[find(i)];
  }

  const stats: ComponentStat[] = Array.from({ length: count + 1 }, (_, label) => ({
    label,
    x: w,
    y: h,
    width: 0,
    height: 0,
    area: 0,
    sumX: 0,
    sumY: 0,
  }));
  const maxX = new Int32Array(count + 1);
  const maxY = new Int32Array(count + 1);

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const idx = row + x;
      const raw = labels[idx];
      if (!raw) continue;
      const lbl = remap[raw];
      labels[idx] = lbl;
      const st = stats[lbl];
      st.area++;
      st.sumX += x;
      st.sumY += y;
      if (x < st.x) st.x = x;
      if (y < st.y) st.y = y;
      if (x > maxX[lbl]) maxX[lbl] = x;
      if (y > maxY[lbl]) maxY[lbl] = y;
    }
  }

  for (let k = 1; k <= count; k++) {
    const st = stats[k];
    st.width = maxX[k] - st.x + 1;
    st.height = maxY[k] - st.y + 1;
  }

  return { count, labels, stats };
}

export function convexHull(points: Point[]): Point[] {
  if (points.length <= 2) return points.slice();
  const sorted = points.slice().sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));

  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

  const lower: Point[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: Point[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export function polygonArea(pts: Point[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) * 0.5;
}

export function convexHullArea(points: Point[]): number {
  return polygonArea(convexHull(points));
}

/**
 * Resuelve la homografía 3x3 H tal que [u, v, 1]^T ~ H * [x, y, 1]^T.
 */
export function solveHomography(src: Point[], dst: Point[]): Float64Array {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(A[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(A[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (pivotRow !== col) {
      [A[col], A[pivotRow]] = [A[pivotRow], A[col]];
      [b[col], b[pivotRow]] = [b[pivotRow], b[col]];
    }
    const diag = A[col][col];
    if (Math.abs(diag) < 1e-12) {
      // Puntos de perspectiva colineales: la foto no se puede enderezar
      throw new AppError('scan_failed');
    }
    for (let r = col + 1; r < n; r++) {
      const factor = A[r][col] / diag;
      if (factor === 0) continue;
      for (let c = col; c < n; c++) A[r][c] -= factor * A[col][c];
      b[r] -= factor * b[col];
    }
  }

  const h = new Float64Array(9);
  h[8] = 1;
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) sum -= A[r][c] * h[c];
    h[r] = sum / A[r][r];
  }
  return h;
}

export function warpPerspectiveGray(
  src: Uint8Array,
  sw: number,
  sh: number,
  srcCorners: Point[],
  dstCorners: Point[],
  dw: number,
  dh: number,
  borderValue = 255,
): Uint8Array {
  const Hinv = solveHomography(dstCorners, srcCorners);
  const out = new Uint8Array(dw * dh);
  const h0 = Hinv[0], h1 = Hinv[1], h2 = Hinv[2];
  const h3 = Hinv[3], h4 = Hinv[4], h5 = Hinv[5];
  const h6 = Hinv[6], h7 = Hinv[7], h8 = Hinv[8];

  for (let dy = 0; dy < dh; dy++) {
    const rowOff = dy * dw;
    const ny = h1 * dy + h2;
    const my = h4 * dy + h5;
    const wy = h7 * dy + h8;
    for (let dx = 0; dx < dw; dx++) {
      const w = h6 * dx + wy;
      const sx = (h0 * dx + ny) / w;
      const sy = (h3 * dx + my) / w;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      if (x0 < 0 || y0 < 0 || x0 + 1 >= sw || y0 + 1 >= sh) {
        if (x0 >= 0 && y0 >= 0 && x0 < sw && y0 < sh) {
          out[rowOff + dx] = src[y0 * sw + x0];
        } else {
          out[rowOff + dx] = borderValue;
        }
        continue;
      }
      const fx = sx - x0;
      const fy = sy - y0;
      const idx = y0 * sw + x0;
      const v00 = src[idx];
      const v10 = src[idx + 1];
      const v01 = src[idx + sw];
      const v11 = src[idx + sw + 1];
      const top = v00 + (v10 - v00) * fx;
      const bot = v01 + (v11 - v01) * fx;
      out[rowOff + dx] = Math.round(top + (bot - top) * fy);
    }
  }
  return out;
}

export function warpPerspectiveRgba(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  srcCorners: Point[],
  dstCorners: Point[],
  dw: number,
  dh: number,
): Uint8ClampedArray {
  const Hinv = solveHomography(dstCorners, srcCorners);
  const out = new Uint8ClampedArray(dw * dh * 4);
  const h0 = Hinv[0], h1 = Hinv[1], h2 = Hinv[2];
  const h3 = Hinv[3], h4 = Hinv[4], h5 = Hinv[5];
  const h6 = Hinv[6], h7 = Hinv[7], h8 = Hinv[8];

  for (let dy = 0; dy < dh; dy++) {
    const ny = h1 * dy + h2;
    const my = h4 * dy + h5;
    const wy = h7 * dy + h8;
    for (let dx = 0; dx < dw; dx++) {
      const dstIdx = (dy * dw + dx) * 4;
      const w = h6 * dx + wy;
      const sx = (h0 * dx + ny) / w;
      const sy = (h3 * dx + my) / w;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      if (x0 < 0 || y0 < 0 || x0 + 1 >= sw || y0 + 1 >= sh) {
        out[dstIdx] = 255;
        out[dstIdx + 1] = 255;
        out[dstIdx + 2] = 255;
        out[dstIdx + 3] = 255;
        continue;
      }
      const fx = sx - x0;
      const fy = sy - y0;
      const i00 = (y0 * sw + x0) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + sw * 4;
      const i11 = i01 + 4;
      for (let c = 0; c < 3; c++) {
        const top = src[i00 + c] + (src[i10 + c] - src[i00 + c]) * fx;
        const bot = src[i01 + c] + (src[i11 + c] - src[i01 + c]) * fx;
        out[dstIdx + c] = Math.round(top + (bot - top) * fy);
      }
      out[dstIdx + 3] = 255;
    }
  }
  return out;
}

function slidingExtremum1D(
  src: Float32Array,
  len: number,
  stride: number,
  offset: number,
  radius: number,
  isMax: boolean,
  dst: Float32Array,
): void {
  const dq = new Int32Array(len);
  let head = 0;
  let tail = 0;
  const win = radius * 2 + 1;

  for (let i = 0; i < len + radius; i++) {
    if (i < len) {
      const val = src[offset + i * stride];
      while (tail > head) {
        const backVal = src[offset + dq[tail - 1] * stride];
        if (isMax ? backVal <= val : backVal >= val) tail--;
        else break;
      }
      dq[tail++] = i;
    }
    const outIdx = i - radius;
    if (outIdx >= 0) {
      if (dq[head] <= i - win) head++;
      dst[offset + outIdx * stride] = src[offset + dq[head] * stride];
    }
  }
}

function morphExtremum2D(src: Float32Array, w: number, h: number, radius: number, isMax: boolean): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    slidingExtremum1D(src, w, 1, y * w, radius, isMax, tmp);
  }
  for (let x = 0; x < w; x++) {
    slidingExtremum1D(tmp, h, w, x, radius, isMax, out);
  }
  return out;
}

/**
 * Estima el fondo de iluminación del papel mediante cierre morfológico + blur gaussiano
 * sobre una grilla submuestreada O(N).
 */
export function morphCloseFast(
  gray: Uint8Array,
  w: number,
  h: number,
  downsample = 4,
  radius = 5,
): Float32Array {
  const dw = Math.max(8, Math.ceil(w / downsample));
  const dh = Math.max(8, Math.ceil(h / downsample));
  const small = new Float32Array(dw * dh);

  for (let dy = 0; dy < dh; dy++) {
    const sy0 = dy * downsample;
    const sy1 = Math.min(h, sy0 + downsample);
    for (let dx = 0; dx < dw; dx++) {
      const sx0 = dx * downsample;
      const sx1 = Math.min(w, sx0 + downsample);
      let sum = 0;
      let cnt = 0;
      for (let sy = sy0; sy < sy1; sy++) {
        const row = sy * w;
        for (let sx = sx0; sx < sx1; sx++) {
          sum += gray[row + sx];
          cnt++;
        }
      }
      small[dy * dw + dx] = sum / Math.max(1, cnt);
    }
  }

  const dilated = morphExtremum2D(small, dw, dh, radius, true);
  const closed = morphExtremum2D(dilated, dw, dh, radius, false);
  const smoothed = gaussianBlurFloat(closed, dw, dh, 25 / downsample);

  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = (y + 0.5) / downsample - 0.5;
    const y0 = Math.max(0, Math.min(dh - 1, Math.floor(fy)));
    const y1 = Math.min(dh - 1, y0 + 1);
    const wy = Math.max(0, Math.min(1, fy - y0));
    const rowOut = y * w;
    for (let x = 0; x < w; x++) {
      const fx = (x + 0.5) / downsample - 0.5;
      const x0 = Math.max(0, Math.min(dw - 1, Math.floor(fx)));
      const x1 = Math.min(dw - 1, x0 + 1);
      const wx = Math.max(0, Math.min(1, fx - x0));
      const v00 = smoothed[y0 * dw + x0];
      const v10 = smoothed[y0 * dw + x1];
      const v01 = smoothed[y1 * dw + x0];
      const v11 = smoothed[y1 * dw + x1];
      const top = v00 + (v10 - v00) * wx;
      const bot = v01 + (v11 - v01) * wx;
      out[rowOut + x] = top + (bot - top) * wy;
    }
  }
  return out;
}

/**
 * Dilata (delta > 0) o erosiona (delta < 0) una máscara binaria (0/1) con vecindad 3x3.
 */
export function morphAdjustMask(mask: Uint8Array, w: number, h: number, delta: number): Uint8Array {
  let curr = new Uint8Array(mask);
  const steps = Math.min(4, Math.abs(Math.round(delta)));
  if (steps === 0) return curr;

  const isDilate = delta > 0;
  for (let s = 0; s < steps; s++) {
    const next = new Uint8Array(curr.length);
    for (let y = 0; y < h; y++) {
      const yMin = Math.max(0, y - 1);
      const yMax = Math.min(h - 1, y + 1);
      for (let x = 0; x < w; x++) {
        const xMin = Math.max(0, x - 1);
        const xMax = Math.min(w - 1, x + 1);
        let val = isDilate ? 0 : 1;
        outer: for (let ny = yMin; ny <= yMax; ny++) {
          const row = ny * w;
          for (let nx = xMin; nx <= xMax; nx++) {
            const p = curr[row + nx];
            if (isDilate && p) {
              val = 1;
              break outer;
            }
            if (!isDilate && !p) {
              val = 0;
              break outer;
            }
          }
        }
        next[y * w + x] = val;
      }
    }
    curr = next;
  }
  return curr;
}
