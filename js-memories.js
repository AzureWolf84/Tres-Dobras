/* Telas de Memórias (Etapa 4): linha do tempo, datas importantes e álbum local.
 * Registros sincronizáveis: memory, keydate. Fotos: só neste aparelho (CA.db.photos). */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const UI = () => CA.ui;
  const DB = () => CA.db;
  const D = () => CA.dates;
  const P = () => CA.photos;
  const Ut = () => CA.util;
  const tl = { category: '', order: 'desc', testimonies: true }; // filtros da linha do tempo
  let albumNote = ''; // mensagem de erro do último envio de fotos, mostrada depois que o álbum é redesenhado

  // ---------- URLs de imagem (liberadas quando a tela que as usa sai do ar) ----------
  let pending = [], committed = [];
  function makeURL(blob) { const u = URL.createObjectURL(blob); pending.push(u); return u; }
  function commit() {
    committed.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) { /* */ } });
    committed = pending; pending = [];
  }

  // ---------- util ----------
  const guard = (fn) => async (ev) => { try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); } };
  const back = (href, label) => UI().h('p', null, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const nameOf = (id) => { const p = UI().state.persons.find((x) => x.id === id); return p ? p.data.name : 'Alguém'; };
  const ptDate = (s) => Ut().fmtDate(s);
  const today = () => Ut().todayISO();
  const pre = { style: 'white-space:pre-wrap;margin:0' };
  const snippet = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

  async function loadData() {
    const cid = UI().state.couple.id;
    const ok = (t) => (r) => CA.schema.mine(r, t, cid);
    const [memories, customs, testimonies] = await Promise.all([DB().list('memory'), DB().list('keydate'), DB().list('testimony')]);
    return { memories: memories.filter(ok('memory')), customs: customs.filter(ok('keydate')), testimonies: testimonies.filter(ok('testimony')) };
  }
  const personsCtx = () => UI().state.persons.map((p) => ({ id: p.id, name: p.data.name, birthDate: p.data.birthDate || '' }));
  const metaMap = async () => new Map((await DB().photos.list()).map((m) => [m.id, m]));

  function subnav(active) {
    const h = UI().h;
    const items = [['memorias', 'Linha do tempo', 'tl'], ['memorias/datas', 'Datas', 'dt'], ['memorias/album', 'Álbum', 'al']];
    return h('nav', { class: 'subnav', 'aria-label': 'Seções de Memórias' },
      items.map(([href, label, k]) => h('a', { class: 'chip' + (active === k ? ' on' : ''), href: '#/' + href, 'aria-current': active === k ? 'page' : null }, label)));
  }

  function thumbImg(meta, alt) {
    return UI().h('img', { class: 'thumb', src: makeURL(meta.thumb), alt: alt || '', decoding: 'async' });
  }

  async function deletePhoto(id) {
    if (CA.syncView && CA.syncView.registrarFotoApagada) await CA.syncView.registrarFotoApagada(id);
    await DB().photos.remove(id);
    const all = await DB().list('memory');
    for (const m of all) {
      if (m.data && Array.isArray(m.data.photoIds) && m.data.photoIds.includes(id)) {
        await DB().put('memory', Object.assign({}, m.data, { photoIds: m.data.photoIds.filter((x) => x !== id) }), m.id);
      }
    }
  }

  // ---------- linha do tempo ----------
  function entryCard(e, metas) {
    const U = UI(), h = U.h;
    const ago = D().agoText(e.date);
    const avail = e.photoIds.filter((id) => metas.has(id));
    const missing = e.photoIds.length - avail.length;
    const top = [
      h('p', { class: 'small muted', style: 'margin:0' }, ptDate(e.date) + (ago ? ' · ' + ago : '')),
      h('h3', { style: 'margin:2px 0 6px' }, e.title),
      h('div', { class: 'tags', style: 'margin:0 0 6px' },
        e.kind === 'fixed' ? h('span', { class: 'badge' }, 'Data do casal') : null,
        e.kind === 'testimony' ? h('span', { class: 'badge' }, 'Testemunho') : null,
        e.kind === 'memory' ? h('span', { class: 'badge' }, D().CATS[e.category] || 'Momento especial') : null),
      e.text ? h('p', { class: 'small', style: 'margin:0 0 6px' }, snippet(e.text, 160)) : null,
      avail.length ? h('div', { class: 'thumbs' }, avail.slice(0, 3).map((id) => thumbImg(metas.get(id), '')), e.photoIds.length > 3 ? h('span', { class: 'small muted' }, '+' + (e.photoIds.length - 3)) : null) : null,
      missing > 0 && !avail.length ? h('p', { class: 'small muted', style: 'margin:0' }, missing + (missing === 1 ? ' foto só em outro aparelho' : ' fotos só em outro aparelho')) : null
    ];
    if (e.kind === 'fixed') {
      return h('div', { class: 'card entry' }, top, h('p', { style: 'margin:8px 0 0' }, h('a', { class: 'chip', href: e.editHref }, 'Alterar no perfil')));
    }
    return h('a', { class: 'card entry', href: e.href }, top);
  }

  async function viewTimeline() {
    const U = UI(), h = U.h;
    const data = await loadData();
    const metas = await metaMap();
    const entries = D().buildTimeline({ couple: U.state.couple.data, memories: data.memories, testimonies: data.testimonies, includeTestimonies: tl.testimonies, category: tl.category, order: tl.order });
    const sel = (id, label, opts, val, on) => {
      const s = h('select', { id, onchange: on }, opts.map(([v, t]) => h('option', { value: v }, t)));
      s.value = val;
      return h('div', { class: 'field' }, h('label', { for: id }, label), s);
    };
    const groups = [];
    entries.forEach((e) => { const y = e.date.slice(0, 4); const last = groups[groups.length - 1]; if (last && last.year === y) last.items.push(e); else groups.push({ year: y, items: [e] }); });
    return h('div', null, h('h1', null, 'Memórias'), subnav('tl'),
      h('p', { class: 'muted' }, 'A história de vocês em ordem: datas do casal, lembranças e testemunhos.'),
      h('a', { class: 'btn block', href: '#/memorias/nova', style: 'margin-bottom:12px' }, 'Nova lembrança'),
      sel('tl-cat', 'Categoria', [['', 'Todas']].concat(Object.entries(D().CATS)), tl.category, (ev) => { tl.category = ev.target.value; U.render(); }),
      sel('tl-ord', 'Ordem', [['desc', 'Mais recentes primeiro'], ['asc', 'Mais antigas primeiro']], tl.order, (ev) => { tl.order = ev.target.value; U.render(); }),
      h('label', { class: 'opt', for: 'tl-ts' }, h('input', { id: 'tl-ts', type: 'checkbox', checked: tl.testimonies, disabled: !!tl.category, onchange: (ev) => { tl.testimonies = ev.target.checked; U.render(); } }),
        h('span', null, h('b', null, 'Incluir testemunhos'), h('span', { class: 'muted small' }, 'Mostra na linha do tempo os testemunhos registrados em Vida espiritual.'))),
      entries.length ? null : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, tl.category ? 'Nenhuma lembrança nesta categoria.' : 'A linha do tempo está vazia. Registrem a primeira lembrança.')),
      groups.map((gr) => h('div', null, h('h2', null, gr.year), gr.items.map((e) => entryCard(e, metas)))));
  }

  // ---------- lembrança: ver ----------
  async function viewMemory(id) {
    const U = UI(), h = U.h;
    const rec = await DB().getRecord(id);
    if (!CA.schema.mine(rec, 'memory', U.state.couple.id)) return h('div', null, back('memorias', 'Memórias'), h('h1', null, 'Lembrança não encontrada'));
    const d = rec.data;
    const metas = await metaMap();
    const ago = D().agoText(d.date);
    const ids = d.photoIds || [];
    return h('div', null, back('memorias', 'Memórias'),
      h('p', { class: 'small muted', style: 'margin:0' }, ptDate(d.date) + (ago ? ' · ' + ago : '')),
      h('h1', null, d.title),
      h('div', { class: 'tags' }, h('span', { class: 'badge' }, D().CATS[d.category] || 'Momento especial'), h('span', { class: 'badge' }, 'Registrada por ' + nameOf(d.authorId))),
      d.text ? h('p', pre, d.text) : null,
      ids.length ? h('div', null, h('h2', null, 'Fotos'), h('div', { class: 'photo-grid' }, ids.map((pid) => {
        const m = metas.get(pid);
        return m
          ? h('a', { class: 'photo-cell', href: '#/memorias/album/foto/' + pid, 'aria-label': 'Abrir foto de ' + ptDate(m.date) }, thumbImg(m, m.caption || ''))
          : h('div', { class: 'photo-cell missing' }, h('span', { class: 'small muted' }, 'Foto só em outro aparelho'));
      }))) : null,
      h('div', { class: 'row', style: 'margin-top:14px' },
        h('a', { class: 'btn secondary', href: '#/memorias/lembranca/' + rec.id + '/editar' }, 'Editar'),
        h('button', { class: 'btn danger', type: 'button', id: 'mm-del', onclick: guard(async () => {
          if (!confirm('Excluir esta lembrança? As fotos continuam no álbum.')) return;
          await DB().remove(rec.id); U.toast('Lembrança excluída.'); U.go('memorias');
        }) }, 'Excluir')));
  }

  // ---------- lembrança: criar/editar ----------
  async function viewMemoryForm(id) {
    const U = UI(), h = U.h, Dt = D();
    let rec = null;
    if (id) {
      rec = await DB().getRecord(id);
      if (!CA.schema.mine(rec, 'memory', U.state.couple.id)) return h('div', null, back('memorias', 'Memórias'), h('h1', null, 'Lembrança não encontrada'));
    }
    const metas = await metaMap();
    const f = rec ? { title: rec.data.title, date: rec.data.date, text: rec.data.text || '', category: rec.data.category || 'momento' } : { title: '', date: today(), text: '', category: 'momento' };
    const kept = rec ? (rec.data.photoIds || []).slice() : [];
    const added = []; // { p, url }
    let busy = false;
    const err = h('div', { class: 'err', role: 'alert' });
    const photoErr = h('div', { class: 'err', role: 'alert' });
    const status = h('p', { class: 'small muted', role: 'status', style: 'margin:0' });
    const box = h('div', { class: 'thumbs wrap' });
    const count = h('span', { class: 'small muted' });
    const total = () => kept.length + added.length;

    function drawThumbs() {
      box.replaceChildren(
        ...kept.map((pid) => {
          const m = metas.get(pid);
          return h('div', { class: 'thumb-item' }, m ? thumbImg(m, '') : h('span', { class: 'thumb missing small muted' }, 'Foto de outro aparelho'),
            h('button', { class: 'chip', type: 'button', 'aria-label': 'Remover esta foto da lembrança', onclick: () => { kept.splice(kept.indexOf(pid), 1); drawThumbs(); } }, 'Remover'));
        }),
        ...added.map((a) => h('div', { class: 'thumb-item' }, h('img', { class: 'thumb', src: a.url, alt: '' }),
          h('button', { class: 'chip', type: 'button', 'aria-label': 'Remover esta foto da lembrança', onclick: () => { added.splice(added.indexOf(a), 1); drawThumbs(); } }, 'Remover'))));
      count.textContent = total() + ' de ' + Dt.LIMITS.photosPerMemory + ' fotos';
    }
    drawThumbs();

    const catSel = h('select', { id: 'mf-cat', onchange: (e) => { f.category = e.target.value; } }, Object.entries(Dt.CATS).map(([k, v]) => h('option', { value: k }, v)));
    catSel.value = f.category;

    const fileIn = h('input', { id: 'mf-file', class: 'sr', type: 'file', accept: 'image/*', multiple: true, onchange: async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      busy = true; photoErr.textContent = ''; const errs = [];
      try {
        await P().assertSpace();
        for (let i = 0; i < files.length; i++) {
          status.textContent = 'Processando foto ' + (i + 1) + ' de ' + files.length + '…';
          if (total() >= Dt.LIMITS.photosPerMemory) { errs.push('Limite de ' + Dt.LIMITS.photosPerMemory + ' fotos por lembrança.'); break; }
          try { const p = await P().process(files[i]); added.push({ p, url: makeURL(p.thumb) }); drawThumbs(); } catch (x) { errs.push(x.message); }
        }
      } catch (x) { errs.push(x.message); }
      status.textContent = '';
      photoErr.textContent = errs.join(' ');
      busy = false;
    } });

    return h('div', null, back(rec ? 'memorias/lembranca/' + id : 'memorias', rec ? 'Lembrança' : 'Memórias'), h('h1', null, rec ? 'Editar lembrança' : 'Nova lembrança'),
      h('div', { class: 'field' }, h('label', { for: 'mf-ti' }, 'Título'), h('input', { id: 'mf-ti', type: 'text', maxlength: String(Dt.LIMITS.title), value: f.title, oninput: (e) => { f.title = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'mf-dt' }, 'Data'), h('input', { id: 'mf-dt', type: 'date', value: f.date, oninput: (e) => { f.date = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'mf-cat' }, 'Categoria'), catSel),
      h('div', { class: 'field' }, h('label', { for: 'mf-tx' }, 'O que aconteceu (opcional)'), h('textarea', { id: 'mf-tx', rows: '6', maxlength: String(Dt.LIMITS.text), value: f.text, oninput: (e) => { f.text = e.target.value; } })),
      h('h2', null, 'Fotos'), count,
      h('p', { class: 'small muted', style: 'margin:4px 0 8px' }, 'As fotos são reduzidas e ficam só neste aparelho: não entram no backup nem vão para o outro celular.'),
      box,
      h('label', { class: 'btn secondary block', for: 'mf-file', style: 'margin:10px 0' }, 'Adicionar fotos'), fileIn, status, photoErr,
      err,
      h('button', { class: 'btn block', type: 'button', id: 'mf-save', onclick: guard(async () => {
        if (busy) { err.textContent = 'Aguarde o processamento das fotos.'; return; }
        const r = Dt.validateMemory({ title: f.title, date: f.date, text: f.text, category: f.category, photoIds: kept.concat(added.map((_, i) => 'novo-' + i)) });
        if (!r.ok) { err.textContent = Object.values(r.errors).join(' '); return; }
        err.textContent = '';
        const newIds = [];
        for (const a of added) newIds.push((await P().save(a.p)).id);
        const c = r.clean;
        const data = rec ? Object.assign({}, rec.data, { title: c.title, date: c.date, text: c.text, category: c.category, photoIds: kept.concat(newIds) })
          : { coupleId: U.state.couple.id, authorId: U.me().id, title: c.title, date: c.date, text: c.text, category: c.category, photoIds: kept.concat(newIds) };
        const saved = await DB().put('memory', data, rec ? rec.id : undefined);
        U.toast('Lembrança salva.');
        U.go('memorias/lembranca/' + saved.id);
      }) }, 'Salvar'));
  }

  // ---------- datas importantes ----------
  function dateRow(it) {
    const h = UI().h;
    const soon = it.days >= 0 && it.days <= 7;
    return h('div', { class: 'card' + (it.days === 0 ? ' today' : '') },
      h('div', { class: 'kv' }, h('b', null, it.title), h('span', { class: 'badge' + (soon ? ' ok' : '') }, D().countdownText(it.days))),
      h('p', { class: 'small muted', style: 'margin:4px 0 0' }, ptDate(it.date) + (it.repeat ? ' · todo ano' : '') + (it.detail ? ' · ' + it.detail : '')),
      h('p', { style: 'margin:8px 0 0' }, it.fixed
        ? h('a', { class: 'chip', href: it.editHref }, 'Alterar no perfil')
        : h('a', { class: 'chip', href: '#/memorias/datas/' + it.customId }, 'Editar')));
  }

  async function viewDates() {
    const U = UI(), h = U.h;
    const data = await loadData();
    const { upcoming, past } = D().buildImportantDates({ couple: U.state.couple.data, persons: personsCtx(), customs: data.customs });
    const noBirth = U.state.persons.filter((p) => !p.data.birthDate);
    return h('div', null, h('h1', null, 'Memórias'), subnav('dt'),
      h('p', { class: 'muted' }, 'Contagem regressiva para o que importa: aniversários, casamento e datas que vocês criarem.'),
      h('a', { class: 'btn block', href: '#/memorias/datas/nova', style: 'margin-bottom:12px' }, 'Nova data'),
      noBirth.length ? h('div', { class: 'card soft' }, h('p', { class: 'small', style: 'margin:0' }, 'Informe o aniversário de ' + noBirth.map((p) => p.data.name).join(' e ') + ' no perfil para aparecer aqui. ', h('a', { href: '#/mais/perfil' }, 'Abrir o perfil'))) : null,
      upcoming.length ? upcoming.map(dateRow) : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, 'Nenhuma data cadastrada. Informe as datas no perfil ou crie uma nova data.')),
      past.length ? h('details', null, h('summary', null, 'Já passaram (' + past.length + ')'), past.map(dateRow)) : null);
  }

  async function viewDateForm(id) {
    const U = UI(), h = U.h, Dt = D();
    let rec = null;
    if (id) {
      rec = await DB().getRecord(id);
      if (!CA.schema.mine(rec, 'keydate', U.state.couple.id)) return h('div', null, back('memorias/datas', 'Datas'), h('h1', null, 'Data não encontrada'));
    }
    const f = rec ? { title: rec.data.title, date: rec.data.date, repeat: !!rec.data.repeat } : { title: '', date: '', repeat: true };
    const err = h('div', { class: 'err', role: 'alert' });
    return h('div', null, back('memorias/datas', 'Datas'), h('h1', null, rec ? 'Editar data' : 'Nova data'),
      h('div', { class: 'field' }, h('label', { for: 'kd-ti' }, 'Nome da data'), h('input', { id: 'kd-ti', type: 'text', maxlength: String(Dt.LIMITS.kdTitle), placeholder: 'Ex.: Batismo, viagem, aniversário da igreja', value: f.title, oninput: (e) => { f.title = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'kd-dt' }, 'Data'), h('input', { id: 'kd-dt', type: 'date', value: f.date, oninput: (e) => { f.date = e.target.value; } })),
      h('label', { class: 'opt', for: 'kd-rp' }, h('input', { id: 'kd-rp', type: 'checkbox', checked: f.repeat, onchange: (e) => { f.repeat = e.target.checked; } }),
        h('span', null, h('b', null, 'Repetir todo ano'), h('span', { class: 'muted small' }, 'Para aniversários e datas comemorativas. Desmarque para um evento único, como uma viagem.'))),
      err,
      h('button', { class: 'btn block', type: 'button', id: 'kd-save', onclick: guard(async () => {
        const r = Dt.validateKeydate(f);
        if (!r.ok) { err.textContent = Object.values(r.errors).join(' '); return; }
        await DB().put('keydate', Object.assign({ coupleId: U.state.couple.id }, r.clean), rec ? rec.id : undefined);
        U.toast('Data salva.');
        U.go('memorias/datas');
      }) }, 'Salvar'),
      rec ? h('button', { class: 'btn danger block', type: 'button', id: 'kd-del', style: 'margin-top:10px', onclick: guard(async () => {
        if (!confirm('Excluir a data "' + rec.data.title + '"?')) return;
        await DB().remove(rec.id); U.toast('Data excluída.'); U.go('memorias/datas');
      }) }, 'Excluir') : null);
  }

  // ---------- álbum ----------
  async function viewAlbum() {
    const U = UI(), h = U.h;
    const list = await DB().photos.list();
    const st = await DB().photos.stats();
    const sto = await P().storage();
    const status = h('p', { class: 'small muted', role: 'status', style: 'margin:8px 0 0' });
    const errBox = h('div', { class: 'err', role: 'alert' }, albumNote);
    albumNote = '';
    const fileIn = h('input', { id: 'al-file', class: 'sr', type: 'file', accept: 'image/*', multiple: true, onchange: async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      if (!files.length) return;
      errBox.textContent = '';
      const errs = []; let ok = 0;
      try {
        await P().assertSpace();
        for (let i = 0; i < files.length; i++) {
          status.textContent = 'Processando foto ' + (i + 1) + ' de ' + files.length + '…';
          try { await P().save(await P().process(files[i])); ok++; } catch (x) { errs.push(x.message); }
        }
      } catch (x) { errs.push(x.message); }
      status.textContent = '';
      if (ok) U.toast(ok === 1 ? '1 foto adicionada.' : ok + ' fotos adicionadas.');
      albumNote = errs.join(' ');
      if (ok) U.render(); // redesenha o álbum; a mensagem de erro aparece na nova tela
      else errBox.textContent = albumNote;
    } });
    const warnBig = st.bytes > P().ALBUM_WARN, warnFull = sto.ratio !== null && sto.ratio > 0.7;
    return h('div', null, h('h1', null, 'Memórias'), subnav('al'),
      h('div', { class: 'card' },
        h('div', { class: 'kv' }, h('span', null, 'Fotos no álbum'), h('b', null, String(st.count))),
        h('div', { class: 'kv' }, h('span', null, 'Espaço do álbum'), h('b', null, P().fmtBytes(st.bytes))),
        sto.usage !== null ? h('div', { class: 'kv' }, h('span', null, 'Espaço usado no aparelho'), h('b', null, P().fmtBytes(sto.usage) + (sto.quota ? ' de ' + P().fmtBytes(sto.quota) : ''))) : null),
      h('div', { class: 'card soft' }, h('p', { class: 'small', style: 'margin:0' }, 'As fotos ficam só neste aparelho, reduzidas para economizar espaço. Elas não entram no backup nem vão para o outro celular. Para guardar uma cópia, abra a foto e use “Salvar no aparelho”.')),
      warnBig ? h('div', { class: 'card warn' }, h('p', { class: 'small', style: 'margin:0' }, 'O álbum já passa de ' + P().fmtBytes(P().ALBUM_WARN) + '. Considere excluir fotos repetidas.')) : null,
      warnFull ? h('div', { class: 'card warn' }, h('p', { class: 'small', style: 'margin:0' }, 'O espaço do navegador está acima de 70%. Novas fotos serão bloqueadas acima de 90%.')) : null,
      sto.persisted === false ? h('div', { class: 'card warn' }, h('p', { class: 'small' }, 'Os dados deste aparelho ainda não estão protegidos contra limpeza automática. Se o Chrome apagar o armazenamento, as fotos se perdem e não há backup delas.'),
        h('button', { class: 'btn secondary block', type: 'button', id: 'al-protect', onclick: guard(async () => {
          let ok = false;
          try { ok = !!(navigator.storage && navigator.storage.persist && (await navigator.storage.persist())); } catch (x) { ok = false; }
          U.toast(ok ? 'Armazenamento protegido pelo navegador.' : 'O navegador não concedeu a proteção. Salve cópias das fotos importantes.');
          U.render();
        }) }, 'Proteger dados')) : null,
      h('label', { class: 'btn block', for: 'al-file' }, 'Adicionar fotos'), fileIn, status, errBox,
      list.length ? h('div', { class: 'photo-grid', style: 'margin-top:14px' }, list.map((m) =>
        h('a', { class: 'photo-cell', href: '#/memorias/album/foto/' + m.id, 'aria-label': (m.caption ? m.caption + ', ' : 'Foto de ') + ptDate(m.date) }, thumbImg(m, m.caption || ''))))
        : h('div', { class: 'card soft', style: 'margin-top:14px' }, h('p', { style: 'margin:0' }, 'O álbum está vazio. Adicione as primeiras fotos de vocês.')));
  }

  async function viewPhoto(id) {
    const U = UI(), h = U.h, Dt = D();
    const meta = await DB().photos.get(id);
    if (!meta) return h('div', null, back('memorias/album', 'Álbum'), h('h1', null, 'Foto não encontrada'), h('p', { class: 'muted' }, 'Ela pode ter sido excluída, ou estar apenas no outro aparelho.'));
    const blob = await DB().photos.blob(id);
    if (!blob) return h('div', null, back('memorias/album', 'Álbum'), h('h1', null, 'Foto indisponível'));
    const list = await DB().photos.list();
    const idx = list.findIndex((m) => m.id === id);
    const newer = idx > 0 ? list[idx - 1] : null, older = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    const url = makeURL(blob);
    const f = { caption: meta.caption || '', date: meta.date };
    const err = h('div', { class: 'err', role: 'alert' });
    return h('div', null, back('memorias/album', 'Álbum'),
      h('img', { class: 'viewer-img', src: url, alt: f.caption || 'Foto de ' + ptDate(meta.date) }),
      h('p', { class: 'small muted' }, meta.w + ' × ' + meta.h + ' · ' + P().fmtBytes(meta.bytes) + ' · ' + (idx + 1) + ' de ' + list.length),
      h('div', { class: 'row' },
        newer ? h('a', { class: 'btn secondary', href: '#/memorias/album/foto/' + newer.id }, '‹ Mais recente') : null,
        older ? h('a', { class: 'btn secondary', href: '#/memorias/album/foto/' + older.id }, 'Mais antiga ›') : null),
      h('div', { class: 'field', style: 'margin-top:14px' }, h('label', { for: 'ph-cap' }, 'Legenda (opcional)'), h('textarea', { id: 'ph-cap', rows: '2', maxlength: String(Dt.LIMITS.caption), value: f.caption, oninput: (e) => { f.caption = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'ph-dt' }, 'Data da foto'), h('input', { id: 'ph-dt', type: 'date', value: f.date, oninput: (e) => { f.date = e.target.value; } })),
      err,
      h('button', { class: 'btn block', type: 'button', id: 'ph-save', onclick: guard(async () => {
        if (!Dt.validDateStr(f.date)) { err.textContent = 'Data inválida.'; return; }
        if (Ut().daysSince(f.date) < 0) { err.textContent = 'A data da foto não pode estar no futuro.'; return; }
        await DB().photos.update(id, { caption: f.caption.trim().slice(0, Dt.LIMITS.caption), date: f.date });
        U.toast('Foto atualizada.');
        U.render();
      }) }, 'Salvar legenda e data'),
      h('a', { class: 'btn secondary block', href: url, download: 'foto-' + meta.date + '.jpg', style: 'margin-top:10px' }, 'Salvar no aparelho'),
      h('button', { class: 'btn danger block', type: 'button', id: 'ph-del', style: 'margin-top:10px', onclick: guard(async () => {
        if (!confirm('Excluir esta foto do álbum? Ela também sai das lembranças em que aparece. Esta ação não pode ser desfeita.')) return;
        await deletePhoto(id);
        U.toast('Foto excluída.');
        U.go('memorias/album');
      }) }, 'Excluir foto'));
  }

  // ---------- roteamento e cartão do início ----------
  async function route(r) {
    const h = UI().h;
    const [, sec, a, b] = r.split('/');
    switch (sec) {
      case undefined: return viewTimeline();
      case 'nova': return viewMemoryForm(null);
      case 'lembranca': return b === 'editar' ? viewMemoryForm(a) : viewMemory(a);
      case 'datas': return a ? (a === 'nova' ? viewDateForm(null) : viewDateForm(a)) : viewDates();
      case 'album': return a === 'foto' ? viewPhoto(b) : viewAlbum();
      default: return h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/memorias' }, 'Ir para Memórias'));
    }
  }

  async function homeCard() {
    const U = UI(), h = U.h;
    const data = await loadData();
    const { upcoming } = D().buildImportantDates({ couple: U.state.couple.data, persons: personsCtx(), customs: data.customs });
    if (!upcoming.length) {
      return h('div', { class: 'card soft' }, h('span', { class: 'badge' }, 'Datas importantes'), h('p', { class: 'small', style: 'margin:8px 0 10px' }, 'Cadastrem as datas que importam para vocês e acompanhem a contagem regressiva.'), h('a', { class: 'btn secondary block', href: '#/memorias/datas' }, 'Abrir datas'));
    }
    const it = upcoming[0];
    return h('div', { class: 'card' + (it.days === 0 ? ' hero' : '') },
      h('span', { class: 'badge' + (it.days <= 7 ? ' ok' : '') }, it.days === 0 ? 'Hoje' : 'Próxima data importante'),
      h('h3', { style: 'margin-top:8px' }, it.title),
      h('p', { class: 'small' + (it.days === 0 ? '' : ' muted'), style: 'margin:0 0 10px' }, D().countdownText(it.days) + ' · ' + ptDate(it.date) + (it.detail ? ' · ' + it.detail : '')),
      h('a', { class: 'btn block' + (it.days === 0 ? '' : ' secondary'), href: '#/memorias/datas', style: it.days === 0 ? 'background:#fff;color:#4a418f;border-color:#fff' : null }, 'Ver todas as datas'));
  }

  CA.memView = { route, homeCard, commit, loadData, makeURL };
})(globalThis);
