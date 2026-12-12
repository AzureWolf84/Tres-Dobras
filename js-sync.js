/* Sincronização (Etapa 5), parte pura: código do casal, arquivo de sincronização e relatório da mesclagem.
 * Sem DOM. A mesclagem em si (planRecords/applyPlan) vive em CA.db. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const U = CA.util;

  const MAX_FILE = 30 * 1024 * 1024;
  const MAX_RECORDS = 100000;
  const PHASES = ['noivado', 'recem', 'rotina', 'bodas'];
  const MODES = ['two', 'single'];
  const CODE_PREFIX = 'TD1.';
  const CLOCK_TOLERANCE = 10 * 60 * 1000; // 10 min

  // ---------- base64url e CRC-16 ----------
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function toB64u(bytes) {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
      out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)];
      if (i + 1 < bytes.length) out += B64[((b & 15) << 2) | (c >> 6)];
      if (i + 2 < bytes.length) out += B64[c & 63];
    }
    return out;
  }
  function fromB64u(str) {
    if (!/^[A-Za-z0-9_-]+$/.test(str) || str.length % 4 === 1) throw new Error('bad-b64');
    const out = [];
    let acc = 0, bits = 0;
    for (const ch of str) { acc = (acc << 6) | B64.indexOf(ch); bits += 6; if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); acc &= (1 << bits) - 1; } }
    return Uint8Array.from(out);
  }
  function crc16(bytes) {
    let crc = 0xFFFF;
    for (const b of bytes) { crc ^= b << 8; for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF; }
    return crc;
  }

  // ---------- ids ----------
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const HEX32_RE = /^[0-9a-f]{32}$/;
  function idToBytes(id) {
    const dashed = UUID_RE.test(id);
    if (!dashed && !HEX32_RE.test(id)) throw new Error('unsupported-id');
    const hex = id.replace(/-/g, '');
    return { bytes: Array.from({ length: 16 }, (_, i) => parseInt(hex.substr(i * 2, 2), 16)), dashed };
  }
  function bytesToId(b, dashed) {
    const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return dashed ? hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20) : hex;
  }

  // ---------- código do casal ----------
  const dateToInt = (s) => { if (!s) return 0; if (!U.parseDate(s)) throw new Error('bad-date'); return +s.replace(/-/g, ''); };
  const intToDate = (n) => {
    if (!n) return '';
    const s = String(n).padStart(8, '0'), d = s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6);
    const y = +s.slice(0, 4);
    if (!U.parseDate(d) || y < 1900 || y > 2100) throw new Error('bad-date');
    return d;
  };
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const rdU32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
  const utf8 = (s) => Array.from(typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s) : unescape(encodeURIComponent(s)), (c) => (typeof c === 'string' ? c.charCodeAt(0) : c));
  const unutf8 = (bytes) => (typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes)) : decodeURIComponent(escape(String.fromCharCode(...bytes))));

  // couple e persons são registros ({id, data, updatedAt}); persons em ordem (order 1, 2).
  function encodePairCode(couple, persons) {
    if (!couple || !persons || persons.length !== 2) throw new Error('Perfil do casal incompleto.');
    let ids;
    try { ids = [couple.id, persons[0].id, persons[1].id].map(idToBytes); } catch (e) { throw new Error('Os identificadores deste aparelho não são compatíveis com o código. Use o arquivo de sincronização.'); }
    const names = persons.map((p) => utf8(String(p.data.name || '')));
    names.forEach((nm) => { if (!nm.length || nm.length > 255) throw new Error('Nome inválido para o código.'); });
    const c = couple.data;
    const phase = PHASES.indexOf(c.phase), mode = MODES.indexOf(c.mode);
    if (phase < 0 || mode < 0) throw new Error('Perfil do casal incompleto.');
    const t = Math.max(couple.updatedAt, persons[0].updatedAt, persons[1].updatedAt);
    const body = [1, (ids[0].dashed ? 1 : 0) | (ids[1].dashed ? 2 : 0) | (ids[2].dashed ? 4 : 0)];
    ids.forEach((x) => body.push(...x.bytes));
    body.push(phase, mode, ...u32(dateToInt(c.startDate)), ...u32(dateToInt(c.weddingDate)), ...u32(dateToInt(persons[0].data.birthDate)), ...u32(dateToInt(persons[1].data.birthDate)));
    const hi = Math.floor(t / 4294967296), lo = t % 4294967296; // carimbo de tempo em 6 bytes (t < 2^48)
    body.push((hi >>> 8) & 255, hi & 255, ...u32(lo >>> 0));
    body.push(names[0].length, ...names[0], names[1].length, ...names[1]);
    const crc = crc16(body);
    body.push(crc >> 8, crc & 255);
    return CODE_PREFIX + toB64u(body);
  }

  // Extrai e valida o código a partir de um texto colado (aceita texto em volta e quebras de linha dentro do código).
  function decodePairCode(text) {
    const tokens = String(text || '').split(/\s+/).filter(Boolean);
    const at = tokens.findIndex((t) => t.includes(CODE_PREFIX));
    if (at < 0) throw new Error('Não encontrei um código do casal neste texto. Ele começa com "TD1.".');
    let cand = tokens[at].slice(tokens[at].indexOf(CODE_PREFIX) + CODE_PREFIX.length);
    let lastErr = null;
    for (let extra = 0; extra < 8; extra++) {
      if (extra > 0) { const nx = tokens[at + extra]; if (nx === undefined || !/^[A-Za-z0-9_-]+$/.test(nx)) break; cand += nx; }
      try { return parseCodeBody(cand); } catch (e) { lastErr = e; if (e.fatal) throw e; }
    }
    throw lastErr || new Error('Código inválido.');
  }

  function parseCodeBody(cand) {
    const bad = (m, fatal) => { const e = new Error(m); e.fatal = !!fatal; return e; };
    let b;
    try { b = fromB64u(cand.replace(/[^A-Za-z0-9_-].*$/, '')); } catch (e) { throw bad('O código tem caracteres inválidos ou está incompleto.'); }
    if (b.length < 78) throw bad('O código está incompleto. Copie-o inteiro, sem cortar o final.');
    const crc = (b[b.length - 2] << 8) | b[b.length - 1];
    if (crc16(b.subarray(0, b.length - 2)) !== crc) throw bad('O código está incompleto ou foi copiado com erro (verificação falhou). Copie-o de novo.');
    if (b[0] !== 1) throw bad('Este código foi gerado por uma versão mais nova do aplicativo.', true);
    const flags = b[1];
    const coupleId = bytesToId(b.subarray(2, 18), !!(flags & 1)), p1 = bytesToId(b.subarray(18, 34), !!(flags & 2)), p2 = bytesToId(b.subarray(34, 50), !!(flags & 4));
    const phase = PHASES[b[50]], mode = MODES[b[51]];
    if (!phase || !mode) throw bad('Código inválido.', true);
    let startDate, weddingDate, birth1, birth2;
    try { startDate = intToDate(rdU32(b, 52)); weddingDate = intToDate(rdU32(b, 56)); birth1 = intToDate(rdU32(b, 60)); birth2 = intToDate(rdU32(b, 64)); } catch (e) { throw bad('Código inválido.', true); }
    const t = ((b[68] << 8) | b[69]) * 4294967296 + rdU32(b, 70);
    let i = 74; const names = [];
    try {
      for (let k = 0; k < 2; k++) { const len = b[i++]; if (!len || i + len > b.length - 2) throw new Error('x'); names.push(unutf8(Array.from(b.subarray(i, i + len)))); i += len; }
    } catch (e) { throw bad('Código inválido.', true); }
    if (i !== b.length - 2 || names.some((nm) => !nm.trim() || nm.length > 40)) throw bad('Código inválido.', true);
    if (new Set([coupleId, p1, p2]).size !== 3) throw bad('Código inválido.', true);
    return { coupleId, personIds: [p1, p2], names, phase, mode, startDate, weddingDate, birthDates: [birth1, birth2], t };
  }

  // Registros que o aparelho novo cria ao entrar com o código. updatedAt = 0: qualquer versão real, de qualquer
  // aparelho, vence na primeira troca, então os dois ficam idênticos sem ruído no relatório.
  function pairRecords(info) {
    const base = { createdAt: info.t, updatedAt: 0, deleted: false, by: 'pair' };
    return [
      Object.assign({ id: info.coupleId, type: 'couple', data: { phase: info.phase, mode: info.mode, startDate: info.startDate, weddingDate: info.weddingDate } }, base),
      Object.assign({ id: info.personIds[0], type: 'person', data: { name: info.names[0], order: 1, coupleId: info.coupleId, birthDate: info.birthDates[0] } }, base),
      Object.assign({ id: info.personIds[1], type: 'person', data: { name: info.names[1], order: 2, coupleId: info.coupleId, birthDate: info.birthDates[1] } }, base)
    ];
  }

  // ---------- arquivo de sincronização ----------
  function buildSyncFile(o) {
    return {
      app: CA.BACKUP_ID, schema: 1, kind: 'sync', appVersion: o.version || CA.VERSION, coupleId: o.coupleId,
      exportedAt: new Date(o.now || Date.now()).toISOString(),
      from: { deviceId: o.deviceId, personId: o.personId || '', name: o.personName || '' },
      records: o.records
    };
  }
  const serialize = (obj) => JSON.stringify(obj);
  const pad2 = (n) => String(n).padStart(2, '0');
  const fileName = (d) => 'tres-dobras-sync-' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';

  // Valida um arquivo de sincronização ou de backup. -> { kind, coupleId, from, exportedAt }
  function validateSyncFile(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Arquivo inválido: não é um arquivo de sincronização.');
    if (obj.app !== CA.BACKUP_ID) throw new Error('Arquivo inválido: este arquivo não pertence ao aplicativo.');
    if (obj.schema === 2) throw new Error('Este arquivo é cifrado: abra-o pelo código do casal (TD2) ou pelo aparelho já pareado.');
    if (obj.schema !== 1) throw new Error('Versão do arquivo não suportada (schema ' + obj.schema + '). Atualize o aplicativo nos dois aparelhos.');
    if (!Array.isArray(obj.records)) throw new Error('Arquivo inválido: lista de registros ausente.');
    if (obj.records.length > MAX_RECORDS) throw new Error('Arquivo grande demais para ser um arquivo de sincronização.');
    const kind = obj.kind === 'sync' ? 'sync' : 'backup';
    let coupleId = typeof obj.coupleId === 'string' ? obj.coupleId : '';
    if (!coupleId) { const c = obj.records.find((r) => r && r.type === 'couple' && r.deleted === false && r.data); coupleId = c ? c.id : ''; }
    if (kind === 'sync' && !coupleId) throw new Error('Arquivo inválido: casal não identificado.');
    const from = obj.from && typeof obj.from === 'object' ? { deviceId: String(obj.from.deviceId || ''), personId: String(obj.from.personId || ''), name: String(obj.from.name || '').slice(0, 40) } : null;
    return { kind, coupleId, from, exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : '' };
  }

  // Relógio: avisa quando o arquivo parece vir do "futuro" (relógio adiantado no aparelho de origem).
  function skewCheck(info, now) {
    const t = Date.parse(info.exportedAt);
    return Number.isFinite(t) && t > now + CLOCK_TOLERANCE;
  }

  // ---------- relatório da mesclagem ----------
  const LABELS = {
    perfil: ['ajuste do perfil', 'ajustes do perfil'], weekplan: ['tarefa da semana', 'tarefas da semana'], progress: ['registro de tarefa', 'registros de tarefa'],
    customtask: ['tarefa própria', 'tarefas próprias'], devlog: ['leitura de devocional', 'leituras de devocional'], readplan: ['plano de leitura', 'planos de leitura'],
    readlog: ['leitura do plano', 'leituras do plano'], prayer: ['pedido de oração', 'pedidos de oração'], gratitude: ['gratidão', 'gratidões'],
    testimony: ['testemunho', 'testemunhos'], fast: ['jejum', 'jejuns'], fastlog: ['dia de jejum', 'dias de jejum'], worship: ['culto doméstico', 'cultos domésticos'],
    wordtalk: ['passagem conversada', 'passagens conversadas'], planrun: ['plano iniciado', 'planos iniciados'], planlog: ['dia de plano', 'dias de plano'], memory: ['lembrança', 'lembranças'], keydate: ['data importante', 'datas importantes']
  };
  const HIGHLIGHT = new Set(['memory', 'prayer', 'testimony', 'gratitude', 'keydate', 'customtask', 'fast']);
  const groupOf = (type) => (type === 'couple' || type === 'person' ? 'perfil' : type);
  const labelOf = (grp, n) => { const l = LABELS[grp] || ['registro', 'registros']; return U.plural(n, l[0], l[1]); };
  const snippet = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
  function titleOf(rec) {
    const d = rec && rec.data;
    if (!d) return '';
    if (rec.type === 'gratitude') return snippet(d.text, 50);
    return snippet(d.title || (d.snapshot && d.snapshot.title) || '', 50);
  }

  // Conteúdo igual, ignorando campos vazios (um perfil sem aniversário e um com aniversário '' são o mesmo).
  const normData = (o) => JSON.stringify(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => v !== '' && v !== null && v !== undefined).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  const sameContent = (a, b) => normData(a) === normData(b);

  // plan: resultado de CA.db.planRecords. ctx: { deviceId, lastExportAt, now }
  function describePlan(plan, ctx) {
    const by = { add: {}, update: {}, delete: {} };
    const overwritten = [];
    let future = 0, silent = 0;
    const highlights = [];
    for (const it of plan.items) {
      const grp = groupOf(it.rec.type);
      if (it.rec.updatedAt > ctx.now + CLOCK_TOLERANCE) future++;
      // a versão provisória criada pelo código do casal sendo trocada pela real, com o mesmo conteúdo, não é novidade
      if (it.action === 'update' && it.cur && it.cur.by === 'pair' && sameContent(it.cur.data, it.rec.data)) { silent++; continue; }
      if (it.action === 'add' || it.action === 'update' || it.action === 'delete') {
        by[it.action][grp] = (by[it.action][grp] || 0) + 1;
        if (it.action !== 'add' && it.cur && !it.cur.deleted && it.cur.by === ctx.deviceId && it.cur.updatedAt > (ctx.lastExportAt || 0)) overwritten.push(it.cur);
        if (it.action !== 'delete' && HIGHLIGHT.has(it.rec.type) && !it.rec.deleted && highlights.length < 8) {
          const ti = titleOf(it.rec);
          const lb = labelOf(groupOf(it.rec.type), 1).replace(/^1 /, '');
          if (ti) highlights.push((it.action === 'add' ? 'Novo item' : 'Item atualizado') + ' — ' + lb.charAt(0).toUpperCase() + lb.slice(1) + ': “' + ti + '”');
        }
      }
    }
    const fmt = (m) => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => labelOf(k, n)).join(', ');
    const groups = [];
    if (Object.keys(by.add).length) groups.push({ title: 'Novos', text: fmt(by.add) });
    if (Object.keys(by.update).length) groups.push({ title: 'Atualizados', text: fmt(by.update) });
    if (Object.keys(by.delete).length) groups.push({ title: 'Excluídos', text: fmt(by.delete) });
    const c = plan.counts, sum = (m) => Object.values(m).reduce((a, b) => a + b, 0);
    return {
      counts: c, groups, highlights,
      changed: sum(by.add) + sum(by.update) + sum(by.delete),
      unchanged: c.same + c.keep + silent,
      overwritten: overwritten.length,
      overwrittenTitles: overwritten.map(titleOf).filter(Boolean).slice(0, 5),
      futureStamped: future
    };
  }

  // Alterações feitas neste aparelho que ainda não foram enviadas.
  function pendingCount(records, deviceId, lastExportAt) {
    return records.filter((r) => r.by === deviceId && r.updatedAt > (lastExportAt || 0)).length;
  }


  // ---------- Código v2 (TD2.): só o segredo e os identificadores; nomes, fase e datas NÃO vão no código ----------
  // Os dados do casal viajam dentro do arquivo de sincronização, cifrado com uma chave derivada deste segredo.
  const CODE_PREFIX_V2 = 'TD2.';
  const SECRET_BYTES = 16;

  function randomSecret() {
    const b = new Uint8Array(SECRET_BYTES);
    (g.crypto || globalThis.crypto).getRandomValues(b);
    return b;
  }

  function encodePairCodeV2(coupleId, personIds, secret) {
    if (!secret || secret.length !== SECRET_BYTES) throw new Error('Segredo do casal inválido.');
    const ids = [coupleId, personIds[0], personIds[1]].map(idToBytes);
    const body = [2, (ids[0].dashed ? 1 : 0) | (ids[1].dashed ? 2 : 0) | (ids[2].dashed ? 4 : 0)];
    ids.forEach((x) => body.push(...x.bytes));
    body.push(...secret);
    const crc = crc16(body);
    body.push(crc >> 8, crc & 255);
    return CODE_PREFIX_V2 + toB64u(body);
  }

  function decodePairCodeV2(text) {
    const tokens = String(text || '').split(/\s+/).filter(Boolean);
    const at = tokens.findIndex((t) => t.includes(CODE_PREFIX_V2));
    if (at < 0) throw new Error('Não encontrei um código do casal neste texto. Ele começa com "TD2.".');
    let cand = tokens[at].slice(tokens[at].indexOf(CODE_PREFIX_V2) + CODE_PREFIX_V2.length);
    for (let extra = 0; extra < 8; extra++) {
      if (extra > 0) { const nx = tokens[at + extra]; if (nx === undefined || !/^[A-Za-z0-9_-]+$/.test(nx)) break; cand += nx; }
      try { return parseCodeBodyV2(cand); } catch (e) { if (e.fatal) throw e; }
    }
    throw new Error('O código está incompleto ou foi copiado com erro. Copie-o inteiro, sem cortar o final.');
  }

  function parseCodeBodyV2(cand) {
    const bad = (m) => { const e = new Error(m); e.fatal = false; return e; };
    let b;
    try { b = fromB64u(cand.replace(/[^A-Za-z0-9_-].*$/, '')); } catch (e) { throw bad('Código com caracteres inválidos.'); }
    if (b.length !== 1 + 1 + 16 * 3 + SECRET_BYTES + 2) throw bad('O código está incompleto. Copie-o inteiro.');
    const crc = (b[b.length - 2] << 8) | b[b.length - 1];
    if (crc16(b.subarray(0, b.length - 2)) !== crc) throw bad('O código foi copiado com erro (verificação falhou). Copie-o de novo.');
    if (b[0] !== 2) throw bad('Código de outra versão do aplicativo.');
    const flags = b[1];
    const coupleId = bytesToId(b.subarray(2, 18), !!(flags & 1));
    const p1 = bytesToId(b.subarray(18, 34), !!(flags & 2));
    const p2 = bytesToId(b.subarray(34, 50), !!(flags & 4));
    const secret = new Uint8Array(b.subarray(50, 50 + SECRET_BYTES));
    if (new Set([coupleId, p1, p2]).size !== 3) throw bad('Código inválido.');
    return { coupleId, personIds: [p1, p2], secret };
  }

  // ---------- Arquivo de sincronização cifrado (schema 2) ----------
  // Chave AES-GCM 256 derivada do segredo por HKDF-SHA256 (rótulo próprio). O cabeçalho entra na autenticação,
  // então trocar o casal ou a versão do arquivo é detectado.
  async function deriveSyncKey(secret) {
    const subtle = (g.crypto || globalThis.crypto).subtle;
    const base = await subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
    return subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: new TextEncoder().encode('tres-dobras:sync:v2') },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  const aadOf = (coupleId) => new TextEncoder().encode('tres-dobras|sync|2|' + coupleId);

  async function sealSyncFile(payload, secret) {
    const key = await deriveSyncKey(secret);
    const iv = new Uint8Array(12);
    (g.crypto || globalThis.crypto).getRandomValues(iv);
    const ct = await (g.crypto || globalThis.crypto).subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: aadOf(payload.coupleId) }, key, new TextEncoder().encode(JSON.stringify(payload)));
    return { app: CA.BACKUP_ID, schema: 2, kind: 'sync', coupleId: payload.coupleId, iv: toB64u(iv), ct: toB64u(new Uint8Array(ct)) };
  }

  // Abre o arquivo com o segredo do casal. Segredo errado, arquivo alterado ou de outro casal: recusado.
  async function openSyncFile(sealed, secret) {
    if (!sealed || sealed.schema !== 2 || typeof sealed.iv !== 'string' || typeof sealed.ct !== 'string') throw new Error('Arquivo inválido: não é um arquivo de sincronização cifrado.');
    const key = await deriveSyncKey(secret);
    let plain;
    try {
      plain = await (g.crypto || globalThis.crypto).subtle.decrypt({ name: 'AES-GCM', iv: fromB64u(sealed.iv), additionalData: aadOf(sealed.coupleId) }, key, fromB64u(sealed.ct));
    } catch (e) { throw new Error('Não consegui abrir o arquivo: ele é de outro casal ou foi alterado.'); }
    return JSON.parse(new TextDecoder().decode(plain));
  }

  CA.sync = {
    MAX_FILE, CODE_PREFIX, PHASES, MODES, toB64u, fromB64u, crc16,
    encodePairCode, decodePairCode, pairRecords,
    buildSyncFile, serialize, fileName, validateSyncFile, skewCheck, describePlan, pendingCount, titleOf, labelOf,
    randomSecret, encodePairCodeV2, decodePairCodeV2, sealSyncFile, openSyncFile, CODE_PREFIX_V2
  };
})(globalThis);
