/* Exportação em PDF (Etapa 6): álbum do casal e diário de oração.
 * O PDF é gerado pelo próprio navegador (imprimir → salvar como PDF): funciona offline e nada sai do aparelho. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const UI = () => CA.ui;
  const DB = () => CA.db;
  const DOC = () => CA.docs;

  const opt = { album: { photos: true, order: 'asc', from: '', to: '' }, prayer: { open: true, answered: true } };

  const guard = (fn) => async (ev) => { try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); } };
  const back = (href, label) => UI().h('p', { class: 'no-print' }, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const pre = { style: 'white-space:pre-wrap' };

  async function mine(type) {
    const cid = UI().state.couple.id;
    return (await DB().list(type)).filter((r) => CA.schema.mine(r, type, cid));
  }
  const personsCtx = () => UI().state.persons.map((p) => ({ id: p.id, name: p.data.name }));

  // Espera as imagens carregarem antes de imprimir (com limite de tempo).
  function imagesReady(root, ms) {
    const imgs = Array.from(root.querySelectorAll('img'));
    return Promise.race([
      Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((res) => { i.addEventListener('load', res, { once: true }); i.addEventListener('error', res, { once: true }); })))),
      new Promise((res) => setTimeout(res, ms || 20000))
    ]);
  }

  async function doPrint(root, fileTitle) {
    await imagesReady(root);
    const old = document.title;
    const restore = () => { document.title = old; window.removeEventListener('afterprint', restore); };
    document.title = fileTitle; // sugere o nome do arquivo PDF
    window.addEventListener('afterprint', restore);
    setTimeout(restore, 120000);
    window.print();
  }

  function cover(doc) {
    const h = UI().h;
    return h('section', { class: 'doc-cover' },
      h('p', { class: 'doc-kicker' }, 'Três Dobras'),
      h('h1', null, doc.title),
      h('p', { class: 'doc-names' }, doc.names),
      doc.lines.map((l) => h('p', { class: 'doc-line' }, l)),
      h('p', { class: 'doc-gen' }, doc.generated));
  }

  // ---------- tela: opções ----------
  async function viewMenu() {
    const U = UI(), h = U.h;
    const a = opt.album, p = opt.prayer;
    const err = h('div', { class: 'err', role: 'alert' });
    const order = h('select', { id: 'ex-al-order', onchange: (e) => { a.order = e.target.value; } }, h('option', { value: 'asc' }, 'Mais antigas primeiro'), h('option', { value: 'desc' }, 'Mais recentes primeiro'));
    order.value = a.order;
    return h('div', null, back('mais', 'Mais'), h('h1', null, 'Exportar em PDF'),
      h('p', { class: 'muted' }, 'Gera um documento formatado para imprimir ou salvar como PDF pelo navegador. Tudo é feito neste aparelho, sem enviar nada para fora.'),
      h('div', { class: 'card' }, h('h3', null, 'Álbum do casal'), h('p', { class: 'small muted' }, 'Lembranças em ordem, com data, categoria, texto e fotos.'),
        h('label', { class: 'opt', for: 'ex-al-photos' }, h('input', { id: 'ex-al-photos', type: 'checkbox', checked: a.photos, onchange: (e) => { a.photos = e.target.checked; } }), h('span', null, h('b', null, 'Incluir as fotos'), h('span', { class: 'muted small' }, 'As fotos ficam só neste aparelho; as que estão só no outro celular não aparecem.'))),
        h('div', { class: 'field' }, h('label', { for: 'ex-al-order' }, 'Ordem'), order),
        h('div', { class: 'row' },
          h('div', { class: 'field' }, h('label', { for: 'ex-al-from' }, 'De (opcional)'), h('input', { id: 'ex-al-from', type: 'date', value: a.from, oninput: (e) => { a.from = e.target.value; } })),
          h('div', { class: 'field' }, h('label', { for: 'ex-al-to' }, 'Até (opcional)'), h('input', { id: 'ex-al-to', type: 'date', value: a.to, oninput: (e) => { a.to = e.target.value; } }))),
        h('button', { class: 'btn block', type: 'button', id: 'ex-al-go', onclick: () => {
          const r = DOC().validateRange(a.from, a.to);
          if (!r.ok) { err.textContent = r.error; return; }
          err.textContent = ''; U.go('mais/exportar/album');
        } }, 'Ver o álbum')),
      h('div', { class: 'card' }, h('h3', null, 'Diário de oração'), h('p', { class: 'small muted' }, 'Pedidos e respostas de Deus, em ordem cronológica.'),
        h('label', { class: 'opt', for: 'ex-pr-open' }, h('input', { id: 'ex-pr-open', type: 'checkbox', checked: p.open, onchange: (e) => { p.open = e.target.checked; } }), h('span', null, h('b', null, 'Pedidos em oração'))),
        h('label', { class: 'opt', for: 'ex-pr-ans' }, h('input', { id: 'ex-pr-ans', type: 'checkbox', checked: p.answered, onchange: (e) => { p.answered = e.target.checked; } }), h('span', null, h('b', null, 'Orações respondidas'))),
        h('button', { class: 'btn block', type: 'button', id: 'ex-pr-go', onclick: () => {
          if (!p.open && !p.answered) { err.textContent = 'Escolha ao menos um tipo de pedido.'; return; }
          err.textContent = ''; U.go('mais/exportar/oracao');
        } }, 'Ver o diário')),
      err,
      h('div', { class: 'card soft' }, h('p', { class: 'small', style: 'margin:0' }, 'Cuidado: o PDF reúne conteúdo íntimo do casal. Guarde e compartilhe só com quem vocês escolherem.')));
  }

  // ---------- barra da pré-visualização ----------
  function bar(docRoot, doc, blockedMsg) {
    const U = UI(), h = U.h;
    const disabled = !doc.count || !!blockedMsg;
    return h('div', { class: 'no-print doc-bar' },
      back('mais/exportar', 'Opções'),
      blockedMsg ? h('div', { class: 'card warn' }, h('p', { class: 'small', style: 'margin:0' }, blockedMsg)) : null,
      !doc.count ? h('div', { class: 'card soft' }, h('p', { class: 'small', style: 'margin:0' }, doc.kind === 'album' ? 'Nenhuma lembrança neste período. Volte às opções e ajuste as datas.' : 'Nenhum pedido de oração para os tipos escolhidos.')) : null,
      h('button', { class: 'btn block', type: 'button', id: 'ex-print', disabled, onclick: guard(() => doPrint(docRoot, doc.fileTitle)) }, 'Imprimir ou salvar como PDF'),
      h('p', { class: 'small muted', style: 'margin:8px 0 12px' }, 'Na janela de impressão, escolha “Salvar como PDF” como destino. Se ela não abrir, use o menu ⋮ do navegador → Compartilhar → Imprimir.'));
  }

  // ---------- álbum ----------
  async function viewAlbum() {
    const U = UI(), h = U.h, a = opt.album;
    const r = DOC().validateRange(a.from, a.to);
    if (!r.ok) return h('div', null, back('mais/exportar', 'Opções'), h('h1', null, 'Período inválido'), h('p', { class: 'muted' }, r.error));
    const memories = await mine('memory');
    const doc = DOC().buildAlbumDoc({ couple: U.state.couple.data, persons: personsCtx(), memories, from: r.clean.from, to: r.clean.to, order: a.order, now: new Date() });
    const metas = new Map((await DB().photos.list()).map((m) => [m.id, m]));
    const withPhotos = a.photos && doc.photoCount > 0;
    const blocked = withPhotos && doc.photoCount > DOC().PHOTO_CAP
      ? 'Este documento tem ' + doc.photoCount + ' fotos, e o limite é ' + DOC().PHOTO_CAP + ' por PDF para não travar o aparelho. Volte às opções e escolha um período menor, ou desmarque as fotos.' : '';

    async function photosOf(it) {
      if (!withPhotos || !it.photoIds.length || blocked) return null;
      const figs = [];
      let missing = 0;
      for (const id of it.photoIds) {
        const m = metas.get(id), blob = m ? await DB().photos.blob(id) : null;
        if (!m || !blob) { missing++; continue; }
        figs.push(h('figure', null, h('img', { src: CA.memView.makeURL(blob), alt: m.caption || '', decoding: 'async' }), m.caption ? h('figcaption', null, m.caption) : null));
      }
      return h('div', null, figs.length ? h('div', { class: 'doc-photos' + (figs.length === 1 ? ' one' : '') }, figs) : null,
        missing ? h('p', { class: 'doc-note' }, missing + (missing === 1 ? ' foto só existe em outro aparelho e não foi incluída.' : ' fotos só existem em outro aparelho e não foram incluídas.')) : null);
    }

    const sections = [];
    for (const y of doc.years) {
      const items = [];
      for (const it of y.items) {
        items.push(h('article', { class: 'doc-item' },
          h('p', { class: 'doc-meta' }, it.dateText + ' · ' + it.category + (it.author ? ' · ' + it.author : '')),
          h('h3', null, it.title),
          it.text ? h('p', pre, it.text) : null,
          await photosOf(it)));
      }
      sections.push(h('section', null, h('h2', { class: 'doc-year' }, y.year), items));
    }
    const root = h('div', { class: 'doc', id: 'doc' }, cover(doc), sections);
    return h('div', null, bar(root, doc, blocked), root);
  }

  // ---------- diário de oração ----------
  async function viewPrayer() {
    const U = UI(), h = U.h;
    const doc = DOC().buildPrayerDoc({ persons: personsCtx(), prayers: await mine('prayer'), include: opt.prayer, now: new Date() });
    const sections = doc.sections.map((s) => h('section', null, h('h2', { class: 'doc-year' }, s.title + ' (' + s.items.length + ')'),
      s.items.length ? s.items.map((it) => h('article', { class: 'doc-item' },
        h('p', { class: 'doc-meta' }, it.dateText + (it.author ? ' · ' + it.author : '')),
        h('h3', null, it.title),
        it.text ? h('p', pre, it.text) : null,
        it.status === 'answered' ? h('div', { class: 'doc-answer' }, h('p', { class: 'doc-meta' }, 'Resposta de Deus' + (it.answeredText ? ' · ' + it.answeredText : '')), h('p', pre, it.answerNote || 'Sem detalhes registrados.')) : null))
        : h('p', { class: 'doc-note' }, 'Nenhum pedido nesta seção.')));
    const root = h('div', { class: 'doc', id: 'doc' }, cover(doc), sections);
    return h('div', null, bar(root, doc, ''), root);
  }

  async function route(r) {
    const h = UI().h;
    if (r === 'mais/exportar') return viewMenu();
    if (r === 'mais/exportar/album') return viewAlbum();
    if (r === 'mais/exportar/oracao') return viewPrayer();
    return h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/mais/exportar' }, 'Ir para Exportar'));
  }

  CA.exportView = { route, opt };
})(globalThis);
