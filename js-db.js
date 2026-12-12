(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  const DB_NAME = 'tres-dobras';
  // v2 (Etapa 4): novas áreas 'photos' (metadados + miniatura) e 'photoblobs' (imagem), só deste aparelho.
  const DB_VERSION = 2;
  // Tipos que nunca entram em backup/sincronização (R5: fotos só locais).
  const LOCAL_ONLY_TYPES = ['photo'];

  let idb = null;
  let volatile = false; // true => sem IndexedDB: dados só em memória
  const mem = { records: new Map(), meta: new Map(), photos: new Map(), photoblobs: new Map() };

  const wrap = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const done = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });

  let initP = null;
  let motivoVolatil = null; // o erro real que fez o app cair para o modo sem armazenamento (para diagnóstico)
  function openDb() {
    return new Promise((res, rej) => {
      let timer = null;
      const r = g.indexedDB.open(DB_NAME, DB_VERSION);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('records')) {
          d.createObjectStore('records', { keyPath: 'id' }).createIndex('type', 'type');
        }
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('photoblobs')) d.createObjectStore('photoblobs', { keyPath: 'id' });
      };
      r.onsuccess = () => { clearTimeout(timer); res(r.result); };
      r.onerror = () => { clearTimeout(timer); rej(r.error); };
      // Outra aba/janela do app (versão antiga) ainda segura o banco: espera ela fechar; só desiste depois de um tempo.
      r.onblocked = () => {
        timer = setTimeout(() => {
          const e = new Error('O banco de dados está em uso por outra janela do aplicativo. Feche as outras abas ou janelas do Três Dobras e abra de novo.');
          e.blocked = true;
          rej(e);
        }, 8000);
      };
    });
  }

  function init() {
    if (idb || volatile) return Promise.resolve();
    if (!initP) {
      initP = (async () => {
        try {
          if (!g.indexedDB) throw new Error('IndexedDB indisponível');
          idb = await openDb();
          // Uma versão mais nova do app quer atualizar o esquema: solta o banco e recarrega (os dados já estão gravados).
          idb.onversionchange = () => { try { idb.close(); } catch (e) { /* */ } idb = null; if (g.location && g.location.reload) g.location.reload(); };
        } catch (e) {
          if (e && e.blocked) { initP = null; throw e; }
          volatile = true;
          motivoVolatil = { nome: (e && e.name) || 'Erro', mensagem: String((e && e.message) || '').slice(0, 160) };
        }
      })();
    }
    return initP;
  }

  // Diagnóstico do armazenamento: 'local' (salva no aparelho) ou 'memoria' (some ao fechar), com o motivo técnico.
  function armazenamento() {
    return { modo: volatile ? 'memoria' : (idb ? 'local' : 'indefinido'), motivo: motivoVolatil };
  }
  // Tenta abrir o banco de novo (depois de o usuário ajustar o navegador).
  async function tentarDeNovo() {
    initP = null; volatile = false; motivoVolatil = null; idb = null;
    await init();
    return armazenamento();
  }
  // Pede ao navegador para não apagar os dados quando faltar espaço (não garante, mas ajuda muito).
  async function pedirPersistencia() {
    try { if (g.navigator && g.navigator.storage && g.navigator.storage.persist) return await g.navigator.storage.persist(); } catch (e) { /* sem suporte */ }
    return false;
  }

  // ---- meta (dados do aparelho: nunca sincronizados) ----
  const meta = {
    async get(key) {
      await init();
      if (volatile) return mem.meta.has(key) ? mem.meta.get(key) : undefined;
      const row = await wrap(idb.transaction('meta').objectStore('meta').get(key));
      return row ? row.value : undefined;
    },
    async set(key, value) {
      await init();
      if (volatile) { mem.meta.set(key, value); return; }
      const tx = idb.transaction('meta', 'readwrite');
      tx.objectStore('meta').put({ key, value });
      await done(tx);
    }
  };

  async function deviceId() {
    let id = await meta.get('deviceId');
    if (!id) { id = CA.util.uid(); await meta.set('deviceId', id); }
    return id;
  }

  // ---- registros ----
  async function getRecord(id) {
    await init();
    if (volatile) return mem.records.get(id) || null;
    return (await wrap(idb.transaction('records').objectStore('records').get(id))) || null;
  }

  // Cache de leitura: uma tela faz dezenas de consultas por tipo, e cada uma lia o banco inteiro (com milhares de registros isso
  // levava segundos em celular simples). Agora o banco é lido uma vez e reaproveitado até a próxima gravação, neste ou em outro
  // contexto do aplicativo (aba ou janela instalada): o aviso entre contextos vai por BroadcastChannel e ao voltar para a tela.
  let cache = null, gen = 0, bc = null;
  function invalidate(broadcast) {
    gen++; cache = null;
    if (broadcast && bc) { try { bc.postMessage('inv'); } catch (e) { /* sem aviso entre contextos */ } }
  }
  try {
    if (typeof BroadcastChannel === 'function') {
      bc = new BroadcastChannel('tres-dobras-db');
      bc.onmessage = () => invalidate(false);
      if (typeof bc.unref === 'function') bc.unref(); // Node (testes): não segurar o processo
    }
  } catch (e) { bc = null; }
  if (g.document && g.document.addEventListener) g.document.addEventListener('visibilitychange', () => { if (g.document.visibilityState === 'visible') invalidate(false); });

  async function loadCache() {
    await init();
    if (cache) return cache;
    const g0 = gen;
    const all = volatile ? Array.from(mem.records.values()) : await wrap(idb.transaction('records').objectStore('records').getAll());
    const byType = new Map();
    for (const r of all) { let a = byType.get(r.type); if (!a) { a = []; byType.set(r.type, a); } a.push(r); }
    const sorted = new Set();
    const c = { all, byType, sorted };
    if (g0 === gen) cache = c; // se algo foi gravado durante a leitura, não guardar
    return c;
  }

  async function putRaw(rec) {
    await init();
    invalidate(false);
    if (volatile) { mem.records.set(rec.id, rec); invalidate(true); return; }
    const tx = idb.transaction('records', 'readwrite');
    tx.objectStore('records').put(rec);
    await done(tx);
    invalidate(true);
  }

  async function allRecords() { return (await loadCache()).all; }

  async function list(type, opts) {
    const includeDeleted = !!(opts && opts.includeDeleted);
    const c = await loadCache();
    let arr = c.byType.get(type) || [];
    if (!c.sorted.has(type)) { arr.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1)); c.sorted.add(type); }
    return includeDeleted ? arr.slice() : arr.filter((r) => !r.deleted);
  }

  async function put(type, data, id) {
    const by = await deviceId();
    const prev = id ? await getRecord(id) : null;
    const now = Date.now();
    const rec = {
      id: id || CA.util.uid(),
      type,
      data,
      createdAt: prev ? prev.createdAt : now,
      // sempre estritamente maior que a versão anterior, mesmo com relógio atrasado
      updatedAt: prev ? Math.max(now, prev.updatedAt + 1) : now,
      deleted: false,
      by
    };
    await putRaw(rec);
    return rec;
  }

  async function remove(id) {
    const prev = await getRecord(id);
    if (!prev) return null;
    const by = await deviceId();
    const rec = Object.assign({}, prev, { deleted: true, updatedAt: Math.max(Date.now(), prev.updatedAt + 1), by });
    await putRaw(rec);
    return rec;
  }

  function validRecord(r) {
    return r && typeof r === 'object' &&
      typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 100 &&
      typeof r.type === 'string' && r.type.length > 0 && r.type.length <= 50 &&
      Number.isFinite(r.updatedAt) && Number.isFinite(r.createdAt) &&
      typeof r.by === 'string' && typeof r.deleted === 'boolean' &&
      !LOCAL_ONLY_TYPES.includes(r.type) &&
      (r.deleted || !CA.schema || CA.schema.check(r.type, r.data)); // exclusões não precisam de dados; o resto precisa ter a forma do tipo
  }

  // Mesclagem "a edição mais recente vence"; empate decidido pelo ID do aparelho (determinístico).
  function incomingWins(inc, cur) {
    if (inc.updatedAt !== cur.updatedAt) return inc.updatedAt > cur.updatedAt;
    return inc.by > cur.by;
  }

  const WRITE_ACTIONS = new Set(['add', 'addTomb', 'update', 'delete', 'quiet']);
  const normalize = (r) => ({ id: r.id, type: r.type, data: r.data === undefined ? null : r.data, createdAt: r.createdAt, updatedAt: r.updatedAt, deleted: r.deleted, by: r.by });

  // Decide o que acontece com um registro recebido, sem gravar nada.
  //  add/addTomb: não existia aqui (tombstone de algo desconhecido é guardado em silêncio);
  //  update/delete/quiet: a versão recebida é mais recente; same/keep: a daqui é igual/mais recente.
  function classify(inc, cur) {
    if (!cur) return inc.deleted ? 'addTomb' : 'add';
    if (incomingWins(inc, cur)) return inc.deleted ? (cur.deleted ? 'quiet' : 'delete') : 'update';
    return inc.updatedAt === cur.updatedAt && inc.by === cur.by ? 'same' : 'keep';
  }

  // Calcula a mesclagem completa (lê o banco uma vez; duplicatas no arquivo são tratadas em sequência).
  async function planRecords(incoming) {
    const map = new Map((await allRecords()).map((r) => [r.id, r]));
    const counts = { add: 0, addTomb: 0, update: 0, delete: 0, quiet: 0, same: 0, keep: 0, invalid: 0 };
    const items = [];
    for (const r of incoming) {
      if (!validRecord(r)) { counts.invalid++; continue; }
      const rec = normalize(r), cur = map.get(rec.id) || null, action = classify(rec, cur);
      counts[action]++;
      if (WRITE_ACTIONS.has(action)) map.set(rec.id, rec);
      items.push({ rec, cur, action });
    }
    return { items, counts };
  }

  // Grava o plano em uma única transação: ou entra tudo, ou nada.
  async function applyPlan(plan) {
    const recs = plan.items.filter((i) => WRITE_ACTIONS.has(i.action)).map((i) => i.rec);
    await init();
    invalidate(false);
    if (volatile) { recs.forEach((r) => mem.records.set(r.id, r)); invalidate(true); return; }
    if (!recs.length) return;
    const tx = idb.transaction('records', 'readwrite');
    const st = tx.objectStore('records');
    recs.forEach((r) => st.put(r));
    await done(tx);
    invalidate(true);
  }

  async function applyRecords(incoming) {
    const plan = await planRecords(incoming);
    await applyPlan(plan);
    const c = plan.counts;
    return { added: c.add + c.addTomb, updated: c.update + c.delete + c.quiet, kept: c.same + c.keep, invalid: c.invalid };
  }

  async function exportBackup() {
    const records = (await allRecords()).filter((r) => !LOCAL_ONLY_TYPES.includes(r.type));
    return {
      app: CA.BACKUP_ID,
      schema: 1,
      appVersion: CA.VERSION,
      exportedAt: new Date().toISOString(),
      records
    };
  }

  function validateBackup(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('Arquivo inválido: não é um backup.');
    if (obj.app !== CA.BACKUP_ID) throw new Error('Arquivo inválido: este backup não pertence ao aplicativo.');
    if (obj.schema !== 1) throw new Error('Versão de backup não suportada (schema ' + obj.schema + ').');
    if (!Array.isArray(obj.records)) throw new Error('Arquivo inválido: lista de registros ausente.');
    return obj;
  }

  async function importBackup(obj) {
    validateBackup(obj);
    return applyRecords(obj.records);
  }

  // ---- fotos (só deste aparelho: ficam fora do backup e da sincronização) ----
  // 'photos' guarda metadados e miniatura; 'photoblobs' guarda a imagem comprimida. Listar não carrega as imagens grandes.
  const photos = {
    async put(metaRec, blob) {
      await init();
      if (volatile) { mem.photos.set(metaRec.id, metaRec); mem.photoblobs.set(metaRec.id, { id: metaRec.id, blob }); return; }
      const tx = idb.transaction(['photos', 'photoblobs'], 'readwrite');
      tx.objectStore('photos').put(metaRec);
      tx.objectStore('photoblobs').put({ id: metaRec.id, blob });
      await done(tx);
    },
    async update(id, patch) {
      const cur = await photos.get(id);
      if (!cur) return null;
      const next = Object.assign({}, cur, patch, { id });
      if (volatile) { mem.photos.set(id, next); return next; }
      const tx = idb.transaction('photos', 'readwrite');
      tx.objectStore('photos').put(next);
      await done(tx);
      return next;
    },
    async get(id) {
      await init();
      if (volatile) return mem.photos.get(id) || null;
      return (await wrap(idb.transaction('photos').objectStore('photos').get(id))) || null;
    },
    async blob(id) {
      await init();
      if (volatile) { const r = mem.photoblobs.get(id); return r ? r.blob : null; }
      const r = await wrap(idb.transaction('photoblobs').objectStore('photoblobs').get(id));
      return r ? r.blob : null;
    },
    async list() {
      await init();
      const all = volatile ? Array.from(mem.photos.values()) : await wrap(idb.transaction('photos').objectStore('photos').getAll());
      return all.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
    },
    async remove(id) {
      await init();
      if (volatile) { mem.photos.delete(id); mem.photoblobs.delete(id); return; }
      const tx = idb.transaction(['photos', 'photoblobs'], 'readwrite');
      tx.objectStore('photos').delete(id);
      tx.objectStore('photoblobs').delete(id);
      await done(tx);
    },
    async stats() {
      const all = await photos.list();
      return { count: all.length, bytes: all.reduce((n, p) => n + (p.bytes || 0) + (p.thumbBytes || 0), 0) };
    }
  };

  // Apaga tudo deste aparelho (inclui fotos e dados do aparelho).
  async function wipe() {
    await init();
    invalidate(true);
    mem.records.clear(); mem.meta.clear(); mem.photos.clear(); mem.photoblobs.clear();
    if (volatile) return;
    const tx = idb.transaction(['records', 'meta', 'photos', 'photoblobs'], 'readwrite');
    tx.objectStore('records').clear();
    tx.objectStore('meta').clear();
    tx.objectStore('photos').clear();
    tx.objectStore('photoblobs').clear();
    await done(tx);
    invalidate(true);
  }

  CA.db = {
    init, meta, photos, deviceId, invalidate, getRecord, list, put, remove, applyRecords, planRecords, applyPlan,
    exportBackup, importBackup, validateBackup, wipe,
    get volatile() { return volatile; },
    armazenamento, tentarDeNovo, pedirPersistencia,
    LOCAL_ONLY_TYPES
  };
})(globalThis);
