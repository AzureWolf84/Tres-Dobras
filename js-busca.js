/* Três Dobras — pesquisa nos registros do casal e resumo da semana. Só leitura: não altera nada. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const DB = () => CA.db, UI = () => CA.ui;
  const TIPOS = { gratitude: 'Gratidão', gratreply: 'Resposta no mural', prayer: 'Pedido de oração', testimony: 'Testemunho', testreply: 'Resposta em testemunho', memory: 'Memória', keydate: 'Data importante', devlog: 'Devocional' };
  const DESTINO = { gratitude: 'espiritual/gratidao', gratreply: 'espiritual/gratidao', prayer: 'espiritual/oracao', testimony: 'memorias', testreply: 'memorias', memory: 'memorias/album', keydate: 'memorias/datas', devlog: 'espiritual' };
  // Sem acento e sem maiúsculas, para achar "oração" digitando "oracao".
  const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // Todo o texto de um registro, sem depender da forma exata de cada tipo.
  function textos(v, out) {
    out = out || [];
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => textos(x, out));
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => textos(x, out));
    return out;
  }
  function trecho(txt, q) {
    const i = norm(txt).indexOf(q);
    const ini = Math.max(0, i - 40);
    return (ini > 0 ? '…' : '') + txt.slice(ini, ini + 140) + (txt.length > ini + 140 ? '…' : '');
  }

  async function pesquisar(termo) {
    const q = norm(termo).trim();
    if (q.length < 2 || !UI().state.couple) return [];
    const cid = UI().state.couple.id, out = [];
    for (const t of Object.keys(TIPOS)) {
      for (const r of await DB().list(t)) {
        if (r.deleted || !CA.schema.mine(r, t, cid)) continue;
        const corpo = textos(r.data).join(' ');
        if (!norm(corpo).includes(q)) continue;
        out.push({ id: r.id, tipo: TIPOS[t], quando: r.updatedAt, trecho: trecho(corpo, q), destino: CA.notif && CA.notif.destinoDe ? CA.notif.destinoDe(t, r) : (DESTINO[t] || '') });
      }
    }
    out.sort((a, b) => b.quando - a.quando);
    return out.slice(0, 100);
  }

  // Quantidade de registros criados nos últimos 7 dias, por tipo (dos dois).
  const SEMANA = [
    ['gratitude', 'gratidão', 'gratidões'], ['prayer', 'pedido de oração', 'pedidos de oração'],
    ['devlog', 'devocional', 'devocionais'], ['testimony', 'testemunho', 'testemunhos'],
    ['memory', 'memória', 'memórias'], ['gratreply', 'resposta no mural', 'respostas no mural']
  ];
  async function resumoSemana() {
    const cid = UI().state.couple.id, desde = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const linhas = [];
    for (const [t, um, varios] of SEMANA) {
      const n = (await DB().list(t)).filter((r) => !r.deleted && CA.schema.mine(r, t, cid) && r.createdAt >= desde).length;
      if (n) linhas.push(n + ' ' + (n === 1 ? um : varios));
    }
    return linhas;
  }
  async function cartaoResumo() {
    const h = UI().h, linhas = await resumoSemana();
    return h('div', { class: 'card soft', id: 'resumo-semana' }, h('span', { class: 'tag' }, 'Esta semana'),
      h('p', { class: 'small', style: 'margin:8px 0 0' }, linhas.length
        ? 'Vocês registraram: ' + linhas.join(', ') + '.'
        : 'Nenhum registro nos últimos 7 dias. Que tal começar pelo mural de gratidão?'));
  }

  CA.busca = { pesquisar, resumoSemana, cartaoResumo, norm, trecho };
})(globalThis);
