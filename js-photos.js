/* Fotos (Etapa 4): validação, compressão no próprio aparelho e gravação no álbum local.
 * As fotos nunca entram em backup, sincronização ou repositório. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  const MAX_INPUT = 20 * 1024 * 1024; // arquivo original
  const TARGET = 700 * 1024;          // alvo da imagem comprimida
  const ATTEMPTS = [[1600, 0.82], [1600, 0.7], [1280, 0.7], [1024, 0.65]]; // [lado maior, qualidade]
  const THUMB = [360, 0.7];
  const ALBUM_WARN = 100 * 1024 * 1024; // aviso de álbum grande
  const FULL_RATIO = 0.9;               // bloqueia novas fotos quando o navegador passa de 90% da cota
  const OK_EXT = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'avif'];

  const ext = (name) => (String(name).split('.').pop() || '').toLowerCase();

  // Data da foto: data de modificação do arquivo (local); se inválida ou futura, hoje.
  function fileDate(file, now) {
    const n = now || new Date();
    const lm = file && Number.isFinite(file.lastModified) && file.lastModified > 0 ? new Date(file.lastModified) : null;
    const today = CA.util.todayISO(n);
    if (!lm) return today;
    const d = CA.util.todayISO(lm);
    return d > today || d < '1990-01-01' ? today : d;
  }

  function validateFile(file) {
    const name = file && file.name ? file.name : 'arquivo';
    const type = String((file && file.type) || '').toLowerCase();
    if (!file) throw new Error('Nenhum arquivo.');
    if (type.includes('svg') || ext(name) === 'svg') throw new Error('"' + name + '": imagens SVG não são aceitas. Use JPEG, PNG ou WebP.');
    if (/heic|heif/.test(type) || ['heic', 'heif'].includes(ext(name))) throw new Error('"' + name + '": o formato HEIC não é suportado pelo navegador. Escolha a versão em JPEG.');
    const ok = type.startsWith('image/') || (!type && OK_EXT.includes(ext(name)));
    if (!ok) throw new Error('"' + name + '" não é uma imagem. Use JPEG, PNG ou WebP.');
    if (file.size > MAX_INPUT) throw new Error('"' + name + '" tem mais de 20 MB. Reduza o tamanho e tente de novo.');
    if (file.size === 0) throw new Error('"' + name + '" está vazio.');
  }

  async function decode(file) {
    const fail = () => new Error('Não foi possível abrir "' + file.name + '". Use fotos JPEG, PNG ou WebP.');
    if (typeof g.createImageBitmap !== 'function') throw fail();
    try { return await g.createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { /* tenta sem opções */ }
    try { return await g.createImageBitmap(file); } catch (e) { throw fail(); }
  }

  function draw(bmp, maxSide) {
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; // PNG com transparência vira fundo branco em JPEG
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    return c;
  }

  const toBlob = (canvas, q) => new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao gerar a imagem.'))), 'image/jpeg', q));

  // -> { blob, thumb, w, h, bytes, thumbBytes, date }
  async function process(file, now) {
    validateFile(file);
    const bmp = await decode(file);
    try {
      let best = null;
      for (const [max, q] of ATTEMPTS) {
        const c = draw(bmp, max);
        const b = await toBlob(c, q);
        best = { blob: b, w: c.width, h: c.height };
        if (b.size <= TARGET) break;
      }
      const thumb = await toBlob(draw(bmp, THUMB[0]), THUMB[1]);
      return { blob: best.blob, thumb, w: best.w, h: best.h, bytes: best.blob.size, thumbBytes: thumb.size, date: fileDate(file, now) };
    } finally {
      if (bmp.close) bmp.close();
    }
  }

  async function storage() {
    let est = null, persisted = null;
    try { if (navigator.storage && navigator.storage.estimate) est = await navigator.storage.estimate(); } catch (e) { /* */ }
    try { if (navigator.storage && navigator.storage.persisted) persisted = await navigator.storage.persisted(); } catch (e) { /* */ }
    const usage = est && est.usage !== undefined ? est.usage : null, quota = est && est.quota ? est.quota : null;
    return { usage, quota, persisted, ratio: usage !== null && quota ? usage / quota : null };
  }

  async function assertSpace() {
    const s = await storage();
    if (s.ratio !== null && s.ratio > FULL_RATIO) throw new Error('O espaço do navegador está quase cheio. Exclua fotos do álbum ou faça backup e limpe dados antes de adicionar mais.');
    return s;
  }

  // Grava no álbum uma foto já processada.
  async function save(p, extra) {
    const meta = Object.assign({ id: CA.util.uid(), caption: '', date: p.date, createdAt: Date.now(), w: p.w, h: p.h, bytes: p.bytes, thumbBytes: p.thumbBytes, thumb: p.thumb }, extra || {});
    await CA.db.photos.put(meta, p.blob);
    return meta;
  }

  const fmtBytes = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

  CA.photos = { MAX_INPUT, TARGET, ALBUM_WARN, FULL_RATIO, fileDate, validateFile, process, storage, assertSpace, save, fmtBytes };
})(globalThis);
