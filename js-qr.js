/* Gerador de QR Code (ISO/IEC 18004) em JavaScript puro: modo byte (UTF-8), níveis de correção L e M, versões 1 a 40.
 * Sem dependências. Saída: matriz de módulos; o desenho (SVG) fica na camada de tela. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  // Tabelas da norma (índice 0 não usado): codewords de correção por bloco e número de blocos, por versão.
  const ECC_PER_BLOCK = {
    L: [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28]
  };
  const NUM_BLOCKS = {
    L: [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49]
  };
  const FORMAT_BITS = { L: 1, M: 0 };

  const rawModules = (ver) => {
    let r = (16 * ver + 128) * ver + 64;
    if (ver >= 2) { const na = Math.floor(ver / 7) + 2; r -= (25 * na - 10) * na - 55; if (ver >= 7) r -= 36; }
    return r;
  };
  const dataCodewords = (ver, ecc) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ecc][ver] * NUM_BLOCKS[ecc][ver];
  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  // Corpo de Galois GF(256), polinômio 0x11D, e divisão para o código Reed-Solomon.
  function gfMul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function rsDivisor(deg) {
    const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = gfMul(root, 0x02); }
    return r;
  }
  function rsRemainder(data, div) {
    const r = div.map(() => 0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gfMul(c, f); }); }
    return r;
  }

  function utf8(text) {
    if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(text));
    const s = unescape(encodeURIComponent(text)); return Array.from(s, (c) => c.charCodeAt(0));
  }

  function pickVersion(len, ecc) {
    for (let v = 1; v <= 40; v++) {
      const need = 4 + (v <= 9 ? 8 : 16) + 8 * len;
      if (need <= dataCodewords(v, ecc) * 8) return v;
    }
    return 0;
  }

  function buildData(bytes, ver, ecc) {
    const bits = [];
    const push = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(0x4, 4); push(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach((b) => push(b, 8));
    const cap = dataCodewords(ver, ecc) * 8;
    push(0, Math.min(4, cap - bits.length));
    push(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) push(pad, 8);
    const out = new Array(bits.length / 8).fill(0);
    bits.forEach((b, i) => { out[i >>> 3] |= b << (7 - (i & 7)); });
    return out;
  }

  function addEccAndInterleave(data, ver, ecc) {
    const nb = NUM_BLOCKS[ecc][ver], el = ECC_PER_BLOCK[ecc][ver];
    const raw = Math.floor(rawModules(ver) / 8);
    const nShort = nb - (raw % nb), shortLen = Math.floor(raw / nb);
    const blocks = [], div = rsDivisor(el);
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1)); k += dat.length;
      const ec = rsRemainder(dat, div);
      if (i < nShort) dat.push(0);
      blocks.push(dat.concat(ec));
    }
    const res = [];
    for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - el || j >= nShort) res.push(b[i]); });
    return res;
  }

  function alignPositions(ver) {
    if (ver === 1) return [];
    const na = Math.floor(ver / 7) + 2, size = ver * 4 + 17;
    const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
    const r = [6];
    for (let pos = size - 7; r.length < na; pos -= step) r.splice(1, 0, pos);
    return r;
  }

  function penalty(m, size) {
    let score = 0;
    const lines = [];
    for (let y = 0; y < size; y++) lines.push(m[y].map((v) => (v ? '1' : '0')).join(''));
    for (let x = 0; x < size; x++) { let s = ''; for (let y = 0; y < size; y++) s += m[y][x] ? '1' : '0'; lines.push(s); }
    for (const s of lines) {
      for (const run of s.match(/0{5,}|1{5,}/g) || []) score += 3 + (run.length - 5);        // N1: sequências longas
      score += 40 * ((s.match(/(?=10111010000|00001011101)/g) || []).length);                 // N3: padrão parecido com o localizador
    }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3; } // N2: blocos 2x2
    let dark = 0; m.forEach((row) => row.forEach((v) => { if (v) dark++; }));
    score += 10 * Math.max(0, Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1);                                                     // N4: equilíbrio
    return score;
  }

  function encode(text, opts) {
    const ecc = (opts && opts.ecc) || 'M';
    if (!ECC_PER_BLOCK[ecc]) throw new Error('Nível de correção não suportado: ' + ecc);
    const bytes = utf8(String(text));
    const ver = pickVersion(bytes.length, ecc);
    if (!ver) throw new Error('Texto longo demais para um QR Code.');
    const size = ver * 4 + 17;
    const mod = Array.from({ length: size }, () => new Array(size).fill(false));
    const fn = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFn = (x, y, dark) => { mod[y][x] = dark; fn[y][x] = true; };

    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4); } };
    const align = (cx, cy) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); };
    const formatBits = (mask) => {
      const d = (FORMAT_BITS[ecc] << 3) | mask; let rem = d;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((d << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) setFn(8, i, bit(bits, i));
      setFn(8, 7, bit(bits, 6)); setFn(8, 8, bit(bits, 7)); setFn(7, 8, bit(bits, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bits, i));
      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bits, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bits, i));
      setFn(8, size - 8, true);
    };
    const versionBits = () => {
      if (ver < 7) return;
      let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const bits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) { const b = bit(bits, i), a = size - 11 + (i % 3), c = Math.floor(i / 3); setFn(a, c, b); setFn(c, a, b); }
    };

    for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const ap = alignPositions(ver);
    ap.forEach((a, i) => ap.forEach((b, j) => { if (!((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0))) align(a, b); }));
    formatBits(0); versionBits();

    const all = addEccAndInterleave(buildData(bytes, ver, ecc), ver, ecc);
    let k = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x] && k < all.length * 8) { mod[y][x] = bit(all[k >>> 3], 7 - (k & 7)); k++; }
      }
    }
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
    const apply = (mk) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[mk](x, y)) mod[y][x] = !mod[y][x]; };
    let best = 0, bestScore = Infinity;
    const forced = opts && Number.isInteger(opts.mask) ? opts.mask : -1; // só para testes
    if (forced >= 0) best = forced;
    else for (let mk = 0; mk < 8; mk++) { apply(mk); formatBits(mk); const s = penalty(mod, size); if (s < bestScore) { best = mk; bestScore = s; } apply(mk); }
    apply(best); formatBits(best);
    return { version: ver, size, ecc, mask: best, modules: mod, bytes: bytes.length };
  }

  // Caminho SVG (um retângulo 1x1 por módulo escuro) com zona de silêncio de `border` módulos.
  function toPath(qr, border) {
    const b = border === undefined ? 4 : border; let d = '';
    for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.modules[y][x]) d += 'M' + (x + b) + ',' + (y + b) + 'h1v1h-1z';
    return { d, dim: qr.size + b * 2 };
  }
  const toText = (qr) => qr.modules.map((r) => r.map((v) => (v ? '1' : '0')).join('')).join('\n');

  CA.qr = { encode, toPath, toText, capacity: (ver, ecc) => (ver <= 9 ? dataCodewords(ver, ecc || 'M') - 2 : dataCodewords(ver, ecc || 'M') - 3) };
})(globalThis);
