/* Camada bíblica: referências, versículos embutidos (BLIVRE 2018) e importação de Bíblia do próprio usuário.
 * A Bíblia importada fica só no aparelho (meta 'bible'), nunca entra em backup ou sincronização, e tem prioridade. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  // [nome canônico, abreviações/aliases]
  const BOOKS = [
    ['Gênesis', ['gn', 'gen']], ['Êxodo', ['ex']], ['Levítico', ['lv']], ['Números', ['nm', 'num']], ['Deuteronômio', ['dt']],
    ['Josué', ['js']], ['Juízes', ['jz']], ['Rute', ['rt']], ['1 Samuel', ['1sm']], ['2 Samuel', ['2sm']],
    ['1 Reis', ['1rs']], ['2 Reis', ['2rs']], ['1 Crônicas', ['1cr']], ['2 Crônicas', ['2cr']], ['Esdras', ['ed']],
    ['Neemias', ['ne']], ['Ester', ['et']], ['Jó', ['job']], ['Salmos', ['sl', 'salmo', 'sal']], ['Provérbios', ['pv', 'prov']],
    ['Eclesiastes', ['ec']], ['Cantares', ['ct', 'cantares de salomao', 'canticos', 'canticodoscanticos']], ['Isaías', ['is']], ['Jeremias', ['jr']], ['Lamentações', ['lm', 'lamentacoes de jeremias']],
    ['Ezequiel', ['ez']], ['Daniel', ['dn']], ['Oseias', ['os']], ['Joel', ['jl']], ['Amós', ['am']],
    ['Obadias', ['ob']], ['Jonas', ['jn']], ['Miqueias', ['mq']], ['Naum', ['na']], ['Habacuque', ['hc']],
    ['Sofonias', ['sf']], ['Ageu', ['ag']], ['Zacarias', ['zc']], ['Malaquias', ['ml']],
    ['Mateus', ['mt']], ['Marcos', ['mc']], ['Lucas', ['lc']], ['João', ['jo']], ['Atos', ['at', 'atos dos apostolos']],
    ['Romanos', ['rm']], ['1 Coríntios', ['1co']], ['2 Coríntios', ['2co']], ['Gálatas', ['gl']], ['Efésios', ['ef']],
    ['Filipenses', ['fp']], ['Colossenses', ['cl']], ['1 Tessalonicenses', ['1ts']], ['2 Tessalonicenses', ['2ts']], ['1 Timóteo', ['1tm', '1tn']],
    ['2 Timóteo', ['2tm']], ['Tito', ['tt']], ['Filemom', ['fm', 'filemon']], ['Hebreus', ['hb']], ['Tiago', ['tg']],
    ['1 Pedro', ['1pe']], ['2 Pedro', ['2pe']], ['1 João', ['1jo']], ['2 João', ['2jo']], ['3 João', ['3jo']],
    ['Judas', ['jd']], ['Apocalipse', ['ap']]
  ];

  const strip = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.\s]+/g, '');
  const BOOK_INDEX = new Map();
  BOOKS.forEach(([name, aliases], i) => {
    BOOK_INDEX.set(strip(name), i);
    aliases.forEach((a) => { const k = strip(a); if (!BOOK_INDEX.has(k)) BOOK_INDEX.set(k, i); });
  });

  // "Jó" (com acento) é o livro de Jó; "jo" sem acento é a abreviação usual de João. Sem acento e com mais letras, "job" = Jó.
  const IDX_JO = BOOKS.findIndex((b) => b[0] === 'Jó');
  const IDX_JOAO = BOOKS.findIndex((b) => b[0] === 'João');
  BOOK_INDEX.set('jo', IDX_JOAO);
  function bookIndex(name) {
    const raw = String(name).trim().toLowerCase();
    if (raw === 'jó') return IDX_JO;
    const k = strip(name);
    return BOOK_INDEX.has(k) ? BOOK_INDEX.get(k) : -1;
  }
  const bookName = (name) => { const i = bookIndex(name); return i < 0 ? null : BOOKS[i][0]; };

  // "1 Coríntios 7:3-5" -> { book, chapter, v1, v2 } (v1/v2 nulos = capítulo inteiro)
  function parseRef(str) {
    const m = /^\s*((?:[1-3]\s*)?[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.]*?)\s+(\d{1,3})(?:\s*:\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?\s*$/.exec(String(str || ''));
    if (!m) return null;
    const book = bookName(m[1]);
    if (!book) return null;
    const chapter = +m[2];
    const v1 = m[3] ? +m[3] : null;
    const v2 = m[4] ? +m[4] : v1;
    if (chapter < 1 || (v1 !== null && (v1 < 1 || v2 < v1))) return null;
    return { book, chapter, v1, v2 };
  }
  const refKey = (p) => p.book + ' ' + p.chapter + (p.v1 ? ':' + p.v1 + (p.v2 !== p.v1 ? '-' + p.v2 : '') : '');

  // ---------- versículos embutidos (BLIVRE 2018, texto integral) ----------
  const VERSES = CA.verses || {};

  // ---------- Bíblia importada (memória) ----------
  let imported = null; // { name, books: { 'João': [ ['v1','v2',...], ... ] }, verses, books }

  async function load() {
    try { imported = (await CA.db.meta.get('bible')) || null; } catch (e) { imported = null; }
    if (imported && (!imported.books || typeof imported.books !== 'object')) imported = null;
    return imported;
  }
  const info = () => (imported ? { name: imported.name, books: imported.bookCount, verses: imported.verseCount } : null);
  async function save(b) { await CA.db.meta.set('bible', b); imported = b; }
  async function remove() { await CA.db.meta.set('bible', null); imported = null; }

  function chapterToVerses(ch) {
    // aceita: ['texto', ...] | [{verse, text}] | {verses:[...]} | { '1': 'texto', ... }
    if (ch && !Array.isArray(ch) && typeof ch === 'object' && Array.isArray(ch.verses)) ch = ch.verses;
    const out = [];
    if (Array.isArray(ch)) {
      ch.forEach((v, i) => {
        if (typeof v === 'string') out[i] = v;
        else if (v && typeof v === 'object') {
          const n = Number(v.verse !== undefined ? v.verse : v.number !== undefined ? v.number : i + 1);
          const t = v.text !== undefined ? v.text : v.verseText;
          if (Number.isInteger(n) && n >= 1 && typeof t === 'string') out[n - 1] = t;
        }
      });
    } else if (ch && typeof ch === 'object') {
      for (const [k, v] of Object.entries(ch)) {
        const n = Number(k);
        if (Number.isInteger(n) && n >= 1 && typeof v === 'string') out[n - 1] = v;
      }
    } else return null;
    for (let i = 0; i < out.length; i++) if (out[i] === undefined) out[i] = null;
    return out.some((x) => typeof x === 'string' && x.trim()) ? out : null;
  }

  function chaptersToList(chs) {
    let list = [];
    if (Array.isArray(chs)) list = chs.map(chapterToVerses);
    else if (chs && typeof chs === 'object') {
      for (const [k, v] of Object.entries(chs)) {
        const n = Number(k);
        if (Number.isInteger(n) && n >= 1) list[n - 1] = chapterToVerses(v);
      }
    } else return null;
    for (let i = 0; i < list.length; i++) if (list[i] === undefined) list[i] = null;
    return list.some(Boolean) ? list : null;
  }

  // Converte formatos comuns de JSON de Bíblia para { name, books } ou lança erro em português.
  function parseBible(obj, name) {
    const books = {};
    const add = (bk, chs) => {
      if (!bk || books[bk]) return;
      const list = chaptersToList(chs);
      if (list) books[bk] = list;
    };
    let top = obj;
    if (top && !Array.isArray(top) && typeof top === 'object') {
      if (Array.isArray(top.books)) top = top.books;
      else if (Array.isArray(top.bible)) top = top.bible;
    }
    if (Array.isArray(top)) {
      // formato lista de livros; com 66 itens a ordem canônica é usada como fallback seguro
      top.forEach((b, i) => {
        if (!b || typeof b !== 'object') return;
        const chs = b.chapters !== undefined ? b.chapters : b.chapter;
        let bk = null;
        for (const key of [b.name, b.abbrev, b.abbr, b.book, b.title]) { if (!bk && typeof key === 'string') bk = bookName(key); }
        if (!bk && top.length === 66) bk = BOOKS[i][0];
        add(bk, chs);
      });
    } else if (top && typeof top === 'object') {
      for (const [k, v] of Object.entries(top)) {
        const bk = bookName(k);
        if (bk) add(bk, v);
      }
    }
    const names = Object.keys(books);
    if (!names.length) throw new Error('Formato não reconhecido. Use um JSON de Bíblia com livros, capítulos e versículos.');
    let verseCount = 0;
    names.forEach((n) => books[n].forEach((c) => { if (c) c.forEach((v) => { if (typeof v === 'string' && v.trim()) verseCount++; }); }));
    if (verseCount < 20) throw new Error('O arquivo tem poucos versículos para ser uma Bíblia.');
    return { name: String(name || 'Minha Bíblia').slice(0, 60), books, bookCount: names.length, verseCount, importedAt: new Date().toISOString() };
  }

  async function importFile(file) {
    if (file.size > 25 * 1024 * 1024) throw new Error('Arquivo muito grande para ser uma Bíblia em JSON.');
    let obj;
    try { obj = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch (e) { throw new Error('Arquivo inválido: não é JSON.'); }
    const b = parseBible(obj, file.name.replace(/\.[^.]+$/, ''));
    await save(b);
    return info();
  }

  // ---------- consulta ----------
  function fromImported(p) {
    if (!imported) return null;
    const chs = imported.books[p.book];
    const ch = chs && chs[p.chapter - 1];
    if (!ch) return null;
    const a = p.v1 || 1, z = p.v1 ? p.v2 : ch.length;
    const parts = [];
    for (let n = a; n <= z; n++) { const t = ch[n - 1]; if (typeof t !== 'string' || !t.trim()) return null; parts.push({ n, t: t.trim() }); }
    return parts.length ? parts : null;
  }
  function fromEmbedded(p) {
    if (!p.v1) return null;
    const parts = [];
    for (let n = p.v1; n <= p.v2; n++) { const t = VERSES[p.book + ' ' + p.chapter + ':' + n]; if (!t) return null; parts.push({ n, t }); }
    return parts;
  }

  // -> { parts, source: 'import'|'embedded', label } ou null
  function resolve(ref) {
    const p = parseRef(ref);
    if (!p) return null;
    const a = fromImported(p);
    if (a) return { parts: a, source: 'import', label: 'Sua Bíblia importada (' + imported.name + ')' };
    const b = fromEmbedded(p);
    if (b) {
      const ok = !!CA.versesAllChecked; // texto integral copiado do arquivo oficial da Bíblia Livre
      return { parts: b, source: 'embedded', checked: ok, label: 'BLIVRE 2018 · texto embutido, copiado do arquivo oficial da Bíblia Livre' };
    }
    return null;
  }

  function chapterVerses(ref) {
    const p = parseRef(ref);
    if (!p || !imported) return null;
    const ch = imported.books[p.book] && imported.books[p.book][p.chapter - 1];
    return ch ? ch.map((t, i) => ({ n: i + 1, t })).filter((x) => typeof x.t === 'string' && x.t.trim()) : null;
  }

  const link = (ref) => {
    const p = parseRef(ref);
    const q = p ? p.book + ' ' + p.chapter + (p.v1 ? ':' + p.v1 + (p.v2 !== p.v1 ? '-' + p.v2 : '') : '') : String(ref);
    return 'https://sites.google.com/site/biblialivre/'; // site da Bíblia Livre (q: referência usada no rótulo)
  };

  // Elemento DOM com o versículo, a origem do texto e o link para o capítulo completo.
  function verseEl(ref, opts) {
    const h = CA.ui.h;
    const r = resolve(ref);
    const kids = [];
    if (r) {
      const multi = r.parts.length > 1;
      kids.push(h('p', { class: 'verse-text' }, multi ? r.parts.map((x) => [h('sup', null, String(x.n)), ' ', x.t, ' ']) : r.parts[0].t));
      kids.push(h('p', { class: 'verse-ref' }, '— ' + ref));
      kids.push(h('p', { class: 'src small muted' }, r.label));
    } else {
      kids.push(h('p', { class: 'verse-ref' }, ref));
      kids.push(h('p', { class: 'src small muted' }, 'O texto não está embutido. Leia no link abaixo ou importe a sua Bíblia em Vida espiritual → Bíblia no aplicativo.'));
    }
    if (!(opts && opts.noLink)) kids.push(h('p', { class: 'small', style: 'margin:0' }, h('a', { href: link(ref), target: '_blank', rel: 'noopener noreferrer' }, 'Ler o capítulo completo (abre no navegador)')));
    return h('div', { class: 'verse-box' }, kids);
  }

  const embeddedStats = () => { const all = Object.keys(VERSES); return { total: all.length, checked: CA.versesAllChecked ? all.length : 0 }; };

  CA.bible = { embeddedStats, BOOKS, parseRef, refKey, bookName, bookIndex, VERSES, load, info, remove, parseBible, importFile, resolve, chapterVerses, link, verseEl, strip };
})(globalThis);
