/**
 * Alternancia entre las versiones A y B de cada minúscula y la inclinación suave por letra.
 * La vista previa y el `alternar.js` del kit web usan exactamente las mismas reglas
 * (el test de alternancia ejecuta el script del kit y compara el resultado).
 */

export const TILT_MAX_DEG = 1.45;
export const LIFT_MAX_EM = 0.032;

export function hashPos(idx: number, code: number): number {
  let x = Math.imul(idx + 1, 2654435761) ^ Math.imul(code, 374761393);
  x = Math.imul((x >>> 16) ^ x, 0x45d9f3b);
  x = ((x >>> 16) ^ x) >>> 0;
  return (x % 1000) / 1000;
}

function isLowercaseLetter(ch: string): boolean {
  return ch.toLowerCase() === ch && ch.toUpperCase() !== ch;
}

export interface PlannedChar {
  ch: string;
  kind: 'char' | 'space' | 'break';
  variant: 0 | 1;
  rotDeg: number;
  yEm: number;
}

/**
 * Recorre el texto por caracteres completos (no parte emojis ni pares sustitutos).
 * La posición usada para el sorteo es el índice del carácter dentro del texto.
 * El retorno de carro (`\r`, de textos pegados desde Windows) se ignora.
 */
export function planAlternation(text: string, organic: boolean): PlannedChar[] {
  const out: PlannedChar[] = [];
  let lastCh = '';
  let lastVar: 0 | 1 = 0;
  let pos = 0;

  for (const ch of Array.from(text)) {
    const idx = pos++;
    if (ch === '\r') continue;
    if (ch === '\n') {
      lastCh = '';
      out.push({ ch, kind: 'break', variant: 0, rotDeg: 0, yEm: 0 });
      continue;
    }
    if (ch === ' ' || ch === '\t') {
      lastCh = '';
      out.push({ ch, kind: 'space', variant: 0, rotDeg: 0, yEm: 0 });
      continue;
    }
    const code = ch.codePointAt(0) ?? 0;
    let variant: 0 | 1 = 0;
    if (isLowercaseLetter(ch)) {
      variant = ch === lastCh ? (lastVar === 0 ? 1 : 0) : hashPos(idx, code) < 0.5 ? 0 : 1;
      lastCh = ch;
      lastVar = variant;
    } else {
      lastCh = '';
    }
    const rotDeg = organic ? (hashPos(idx * 3 + 7, code) * 2 - 1) * TILT_MAX_DEG : 0;
    const yEm = organic ? (hashPos(idx * 5 + 13, code) * 2 - 1) * LIFT_MAX_EM : 0;
    out.push({ ch, kind: 'char', variant, rotDeg, yEm });
  }
  return out;
}

export type PlannedSegment =
  | { kind: 'word'; start: number; tokens: PlannedChar[] }
  | { kind: 'space'; start: number; token: PlannedChar }
  | { kind: 'break'; start: number; token: PlannedChar };

/**
 * Agrupa las letras seguidas en palabras, para que el renglón solo se corte entre palabras.
 * `start` es la posición del primer elemento dentro de `planned`.
 */
export function groupWords(planned: readonly PlannedChar[]): PlannedSegment[] {
  const out: PlannedSegment[] = [];
  let word: PlannedChar[] | null = null;
  planned.forEach((tk, idx) => {
    if (tk.kind === 'char') {
      if (!word) {
        word = [];
        out.push({ kind: 'word', start: idx, tokens: word });
      }
      word.push(tk);
      return;
    }
    word = null;
    out.push({ kind: tk.kind, start: idx, token: tk });
  });
  return out;
}

/**
 * Script autónomo del kit web. Mismas reglas que `planAlternation`.
 * `LetraPropia.plan(texto, variacion)` queda expuesto para poder comprobarlo.
 */
export const ALTERNATION_SCRIPT = `/*
 * Alterna las dos versiones de tu letra (A y B) dentro de un elemento de la página
 * y agrega una inclinación suave a cada letra. Las letras repetidas nunca salen iguales.
 */
(function () {
  var INCLINACION = ${TILT_MAX_DEG};
  var ALTURA = ${LIFT_MAX_EM};
  var cargadas = {};

  function esMinuscula(ch) {
    return ch.toLowerCase() === ch && ch.toUpperCase() !== ch;
  }

  function hashPos(idx, code) {
    var x = Math.imul(idx + 1, 2654435761) ^ Math.imul(code, 374761393);
    x = Math.imul((x >>> 16) ^ x, 0x45d9f3b);
    x = ((x >>> 16) ^ x) >>> 0;
    return (x % 1000) / 1000;
  }

  function nuevoEstado() {
    return { ultima: '', ultimaVersion: 0, pos: 0 };
  }

  function planificar(ch, estado, variacion) {
    var idx = estado.pos++;
    if (ch === '\\r') return null;
    if (ch === '\\n') {
      estado.ultima = '';
      return { ch: ch, kind: 'break', variant: 0, rotDeg: 0, yEm: 0 };
    }
    if (ch === ' ' || ch === '\\t') {
      estado.ultima = '';
      return { ch: ch, kind: 'space', variant: 0, rotDeg: 0, yEm: 0 };
    }
    var code = ch.codePointAt(0) || 0;
    var v = 0;
    if (esMinuscula(ch)) {
      v = ch === estado.ultima ? 1 - estado.ultimaVersion : (hashPos(idx, code) < 0.5 ? 0 : 1);
      estado.ultima = ch;
      estado.ultimaVersion = v;
    } else {
      estado.ultima = '';
    }
    return {
      ch: ch,
      kind: 'char',
      variant: v,
      rotDeg: variacion ? (hashPos(idx * 3 + 7, code) * 2 - 1) * INCLINACION : 0,
      yEm: variacion ? (hashPos(idx * 5 + 13, code) * 2 - 1) * ALTURA : 0,
    };
  }

  function plan(texto, variacion) {
    var estado = nuevoEstado();
    var out = [];
    Array.from(texto).forEach(function (ch) {
      var p = planificar(ch, estado, variacion !== false);
      if (p) out.push(p);
    });
    return out;
  }

  async function cargar(nombre, url) {
    if (!url || cargadas[nombre] === url) return;
    var ff = new FontFace(nombre, 'url("' + url + '")');
    await ff.load();
    document.fonts.add(ff);
    // Recién ahora queda marcada: si falló, el próximo intento vuelve a probar
    cargadas[nombre] = url;
  }

  /** Devuelve el texto original si el elemento ya se había partido antes. */
  function desarmar(el) {
    var partes = el.querySelectorAll('.lp-word, .lp');
    if (partes.length === 0) return;
    for (var i = 0; i < partes.length; i++) {
      var parte = partes[i];
      if (parte.parentNode) parte.replaceWith(document.createTextNode(parte.textContent || ''));
    }
    el.normalize();
  }

  function partir(el, variacion) {
    var estado = nuevoEstado();
    desarmar(el);

    function recorrer(nodo) {
      var hijos = Array.prototype.slice.call(nodo.childNodes);
      for (var i = 0; i < hijos.length; i++) {
        var hijo = hijos[i];
        if (hijo.nodeType === Node.ELEMENT_NODE) {
          recorrer(hijo);
          continue;
        }
        if (hijo.nodeType !== Node.TEXT_NODE) continue;
        var frag = document.createDocumentFragment();
        var palabra = null;
        var letras = Array.from(hijo.textContent || '');
        for (var j = 0; j < letras.length; j++) {
          var p = planificar(letras[j], estado, variacion);
          if (!p) continue;
          if (p.kind !== 'char') {
            // Los espacios y saltos quedan fuera de la palabra: ahí se puede cortar el renglón
            palabra = null;
            frag.append(p.ch);
            continue;
          }
          if (!palabra) {
            palabra = document.createElement('span');
            palabra.className = 'lp-word';
            frag.append(palabra);
          }
          var sp = document.createElement('span');
          sp.className = 'lp lp-' + (p.variant ? 'b' : 'a');
          if (variacion) {
            sp.style.setProperty('--lp-r', p.rotDeg.toFixed(2) + 'deg');
            sp.style.setProperty('--lp-y', p.yEm.toFixed(3) + 'em');
          }
          sp.textContent = p.ch;
          palabra.append(sp);
        }
        hijo.replaceWith(frag);
      }
    }
    recorrer(el);
  }

  function estilos() {
    if (document.getElementById('lp-estilos')) return;
    var s = document.createElement('style');
    s.id = 'lp-estilos';
    s.textContent =
      '.lp-word { display: inline-flex; flex-wrap: wrap; align-items: baseline; max-width: 100%; white-space: nowrap; }\\n' +
      '.lp { display: inline-block; white-space: pre; transform: translateY(var(--lp-y, 0)) rotate(var(--lp-r, 0)); }\\n' +
      '.lp-a { font-family: "LetraPropiaA", cursive; }\\n' +
      '.lp-b { font-family: "LetraPropiaB", "LetraPropiaA", cursive; }';
    document.head.append(s);
  }

  async function aplicar(el, opciones) {
    var o = Object.assign({ a: null, b: null, variacion: true }, opciones || {});
    estilos();
    await cargar('LetraPropiaA', o.a);
    if (o.b) await cargar('LetraPropiaB', o.b);
    partir(el, o.variacion);
  }

  window.LetraPropia = { aplicar: aplicar, plan: plan };
})();
`;
