/* Telas e persistência da vida espiritual (Etapa 3).
 * Registros (todos do casal, compartilhados): prayer, gratitude, testimony, devlog, readplan, readlog, fast, fastlog, worship, wordtalk. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const UI = () => CA.ui;
  const DB = () => CA.db;
  const E = () => CA.engine;
  const B = () => CA.bible;
  const C = () => CA.spiritContent;
  const Ut = () => CA.util;
  const LIM = { title: 80, text: 2000, note: 500, purpose: 200, how: 100, gratitude: 2000, reply: 500 };
  const TYPES = ['prayer', 'gratitude', 'gratreact', 'gratreply', 'gratread', 'testimony', 'testreact', 'testreply', 'devlog', 'readplan', 'readlog', 'fast', 'fastlog', 'worship', 'wordtalk', 'planrun', 'planlog'];
  const pf = { status: 'open' }; // filtro do diário de oração
  const PAGE = 100; // listas longas mostram os mais recentes e um botão "Mostrar mais"
  const lim = { prayer: PAGE, gratitude: PAGE };
  const moreBtn = (key, total) => (total > lim[key] ? UI().h('button', { class: 'btn secondary block', type: 'button', id: 'more-' + key, style: 'margin-top:8px', onclick: () => { lim[key] += PAGE; UI().render(); } }, 'Mostrar mais ' + Math.min(PAGE, total - lim[key]) + ' (restam ' + (total - lim[key]) + ')') : null);

  async function loadAll() {
    const cid = UI().state.couple.id;
    const lists = await Promise.all(TYPES.map((t) => DB().list(t)));
    const out = {};
    TYPES.forEach((t, i) => { out[t] = lists[i].filter((r) => CA.schema.mine(r, t, cid)); });
    return out;
  }
  const guard = (fn) => async (ev) => { try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); } };
  const back = (href, label) => UI().h('p', null, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const nameOf = (id) => { const p = UI().state.persons.find((x) => x.id === id); return p ? p.data.name : 'Alguém'; };
  const ids = () => UI().state.persons.map((p) => p.id);
  const today = () => Ut().todayISO();
  const pre = { style: 'white-space:pre-wrap;margin:0' };
  const validDate = (s) => !!Ut().parseDate(s);
  const ptDate = (s) => Ut().fmtDate(s);

  // ---------- devocional ----------
  const devotionalFor = (date) => { const L = C().DEVOTIONALS; return L[E().dayNumber(date) % L.length]; };
  const devRec = (all, date, pid) => all.devlog.find((r) => r.data.date === date && r.data.personId === pid) || null;

  function devBody(d) {
    const h = UI().h;
    return h('div', null,
      h('h1', null, d.title), B().verseEl(d.ref),
      h('h2', null, 'Reflexão'), h('p', null, d.reflection),
      h('h2', null, 'Para conversar'), h('p', null, d.question),
      h('h2', null, 'Oração sugerida'), h('p', { style: 'font-style:italic' }, d.prayer));
  }

  async function viewDevotional() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const d = devotionalFor(new Date());
    const day = today();
    const meP = U.me(), spP = U.spouse();
    const mine = devRec(all, day, meP.id), other = spP ? devRec(all, day, spP.id) : null;
    const note = h('textarea', { id: 'dv-note', rows: '3', maxlength: String(LIM.note), value: mine ? mine.data.note || '' : '', disabled: !!mine });
    return h('div', null, back('espiritual', 'Vida espiritual'), h('p', { class: 'muted small' }, 'Devocional de hoje · ' + ptDate(day)), devBody(d),
      h('div', { class: 'card' }, h('h3', null, 'Andamento de hoje'),
        h('div', { class: 'kv' }, h('span', null, meP.data.name + ' (você)'), h('b', null, mine ? 'leu' : 'ainda não leu')),
        spP ? h('div', { class: 'kv' }, h('span', null, spP.data.name), h('b', null, other ? 'leu' : 'ainda não leu')) : null),
      other && other.data.note ? h('div', { class: 'card' }, h('h3', null, spP.data.name + ' registrou:'), h('p', pre, other.data.note)) : null,
      h('div', { class: 'field' }, h('label', { for: 'dv-note' }, 'O que ficou no seu coração hoje? (opcional)'), note),
      mine
        ? h('button', { class: 'btn secondary block', type: 'button', id: 'dv-undo', onclick: guard(async () => { await DB().remove(mine.id); UI().render(); }) }, 'Desmarcar a minha leitura')
        : h('button', { class: 'btn block', type: 'button', id: 'dv-done', onclick: guard(async () => {
          await DB().put('devlog', { coupleId: U.state.couple.id, date: day, personId: meP.id, note: note.value.trim().slice(0, LIM.note) }, 'dv:' + day + ':' + meP.id);
          UI().render();
        }) }, 'Li o devocional de hoje'),
      h('button', { class: 'btn secondary block', type: 'button', id: 'dv-share', style: 'margin-top:10px', onclick: async () => {
        const msg = await compartilharDevocional(d);
        if (msg) UI().toast(msg);
      } }, 'Compartilhar este devocional'),
      h('p', { style: 'margin-top:12px' }, h('a', { href: '#/espiritual/devocional/lista' }, 'Ver todos os devocionais')));
  }

  // Texto do devocional para enviar (WhatsApp etc.). Usa o próprio texto bíblico embutido no app.
  function textoDevocional(d) {
    let verso = '';
    try { const r = CA.bible.resolve(d.ref); verso = r && r.parts ? r.parts.map((p) => p.t).join(' ') : ''; } catch (e) { verso = ''; }
    return 'Devocional: ' + d.title + ' (' + d.ref + ')\n\n' + (verso ? '“' + verso + '”\n\n' : '') + (d.question || '') + '\n\nEnviado pelo Três Dobras';
  }
  // Compartilha pelo menu do celular; sem suporte, copia o texto. Devolve a mensagem para a tela.
  async function compartilharDevocional(d) {
    const texto = textoDevocional(d);
    try {
      if (navigator.share) { await navigator.share({ title: d.title, text: texto }); return 'Devocional compartilhado.'; }
      await navigator.clipboard.writeText(texto);
      return 'Texto copiado. Cole no WhatsApp.';
    } catch (e) {
      if (e && e.name === 'AbortError') return '';
      return 'Não foi possível compartilhar. Tente de novo.';
    }
  }

  async function viewDevotionalList() {
    const h = UI().h;
    const L = C().DEVOTIONALS, bl = C().DEVOTIONAL_BLOCKS || [];
    const row = (d) => h('a', { class: 'item', href: '#/espiritual/devocional/' + d.id }, h('span', null, h('b', null, d.title), h('br'), h('span', { class: 'muted small' }, d.ref)), h('span', { 'aria-hidden': 'true' }, '›'));
    return h('div', null, back('espiritual/devocional', 'Devocional de hoje'), h('h1', null, 'Todos os devocionais'),
      h('p', { class: 'muted small' }, L.length + ' devocionais em ' + bl.length + ' trilhas. O devocional de hoje segue a ordem da lista e recomeça ao chegar ao fim; novos lotes virão em etapas futuras.'),
      bl.map((b) => h('div', null, h('h2', null, b.title + ' (' + b.from + ' a ' + b.to + ')'), h('div', { class: 'list' }, L.filter((d, i) => i + 1 >= b.from && i + 1 <= b.to).map(row)))));
  }

  async function viewDevotionalItem(id) {
    const h = UI().h;
    const d = C().DEVOTIONALS.find((x) => x.id === id);
    if (!d) return h('div', null, back('espiritual/devocional/lista', 'Todos'), h('h1', null, 'Devocional não encontrado'));
    return h('div', null, back('espiritual/devocional/lista', 'Todos os devocionais'), devBody(d));
  }

  // ---------- plano de leitura ----------
  function readState(all) {
    const plan = all.readplan[0] || null;
    if (!plan) return null;
    const round = plan.data.round;
    const set = new Set(all.readlog.filter((r) => r.data.round === round).map((r) => r.data.day + ':' + r.data.personId));
    const both = (d) => ids().every((id) => set.has(d + ':' + id));
    let cur = 91, completed = 0;
    for (let d = 1; d <= 90; d++) { if (both(d)) completed++; else if (cur === 91) cur = d; }
    return { plan, round, set, both, cur, completed };
  }

  async function viewReading() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const st = readState(all);
    const DAYS = C().READING_DAYS;
    const intro = h('p', { class: 'muted' }, 'Um capítulo por dia, em 90 dias, em blocos temáticos. Sem pressa: o plano segue o ritmo de vocês e continua de onde pararam.');
    if (!st) {
      return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Plano de leitura'), intro,
        h('div', { class: 'card' }, h('p', null, 'O plano reúne ' + C().READING_BLOCKS.length + ' blocos: de João e Salmos a Efésios, Provérbios, Tiago, 1 Pedro, Rute e 1 João.'),
          h('button', { class: 'btn block', type: 'button', id: 'rp-start', onclick: guard(async () => {
            await DB().put('readplan', { coupleId: U.state.couple.id, round: 1, startDate: today() }, 'rp:' + U.state.couple.id);
            UI().render();
          }) }, 'Começar o plano de 90 dias')));
    }
    const meP = U.me();
    const mark = (d) => (st.both(d) ? '✓ ' : st.set.has(d + ':' + meP.id) ? '• ' : '');
    const kids = [back('espiritual', 'Vida espiritual'), h('h1', null, 'Plano de leitura'), intro];
    if (st.cur <= 90) {
      const day = DAYS[st.cur - 1];
      kids.push(h('div', { class: 'card' }, h('span', { class: 'badge ok' }, 'Próxima leitura'), h('h2', { style: 'margin-top:8px' }, 'Dia ' + st.cur + ' · ' + day.ref),
        h('p', { class: 'muted small' }, C().READING_BLOCKS[day.block].title),
        h('a', { class: 'btn block', href: '#/espiritual/leitura/' + st.cur }, 'Abrir a leitura')));
    } else kids.push(h('div', { class: 'card hero' }, h('h3', null, 'Plano concluído'), h('p', { class: 'small', style: 'margin:0' }, 'Vocês leram os 90 dias juntos. Que a Palavra continue moldando o lar de vocês.')));
    kids.push(h('div', { class: 'card' }, h('div', { class: 'kv' }, h('span', null, 'Dias lidos pelos dois'), h('b', null, st.completed + ' de 90')), progress(st.completed, 90)));
    C().READING_BLOCKS.forEach((b, bi) => {
      kids.push(h('h2', null, b.title), h('div', { class: 'daygrid' }, DAYS.filter((d) => d.block === bi).map((d) =>
        h('a', { class: 'daycell' + (st.both(d.day) ? ' full' : st.set.has(d.day + ':' + meP.id) ? ' mine' : '') + (d.day === st.cur ? ' now' : ''), href: '#/espiritual/leitura/' + d.day, 'aria-label': 'Dia ' + d.day + ', ' + d.ref }, mark(d.day) + d.day)),
      h('p', { class: 'muted small', style: 'margin:4px 0 0' }, 'Dias ' + DAYS.filter((d) => d.block === bi)[0].day + ' a ' + DAYS.filter((d) => d.block === bi).slice(-1)[0].day)));
    });
    kids.push(h('p', { class: 'muted small' }, '✓ lido pelos dois · • lido só por você'));
    kids.push(h('button', { class: 'btn danger block', type: 'button', id: 'rp-restart', onclick: guard(async () => {
      if (!confirm('Recomeçar o plano do dia 1? O progresso atual deixa de contar.')) return;
      await DB().put('readplan', { coupleId: U.state.couple.id, round: st.round + 1, startDate: today() }, 'rp:' + U.state.couple.id);
      UI().render();
    }) }, 'Recomeçar o plano'));
    return h('div', null, kids);
  }

  function progress(done, total) {
    const h = UI().h;
    return h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(done) }, h('i', { style: 'width:' + (total ? Math.round((done / total) * 100) : 0) + '%' }));
  }

  async function viewReadingDay(n) {
    const U = UI(), h = U.h;
    const dayNum = Number(n);
    const DAYS = C().READING_DAYS;
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 90) return h('div', null, back('espiritual/leitura', 'Plano de leitura'), h('h1', null, 'Dia não encontrado'));
    const all = await loadAll();
    const st = readState(all);
    if (!st) return h('div', null, back('espiritual/leitura', 'Plano de leitura'), h('h1', null, 'Plano não iniciado'), h('a', { class: 'btn', href: '#/espiritual/leitura' }, 'Começar o plano'));
    const day = DAYS[dayNum - 1], blk = C().READING_BLOCKS[day.block];
    const meP = U.me(), spP = U.spouse();
    const idOf = (pid) => 'rl:' + U.state.couple.id + ':' + st.round + ':' + dayNum + ':' + pid;
    const mineDone = st.set.has(dayNum + ':' + meP.id), otherDone = spP && st.set.has(dayNum + ':' + spP.id);
    const verses = B().chapterVerses(day.ref);
    return h('div', null, back('espiritual/leitura', 'Plano de leitura'), h('p', { class: 'muted small' }, 'Dia ' + dayNum + ' de 90 · ' + blk.title),
      h('h1', null, day.ref),
      verses ? h('div', { class: 'verse-box' }, h('details', { open: true }, h('summary', null, 'Texto da sua Bíblia importada (' + B().info().name + ')'),
        verses.map((v) => h('p', { style: 'margin:6px 0' }, h('sup', null, String(v.n)), ' ', v.t))))
        : h('div', { class: 'card soft' }, h('p', { style: 'margin-top:0' }, 'Leiam este capítulo na sua Bíblia. O texto completo só aparece aqui se você importar uma Bíblia.'),
          h('p', { class: 'small', style: 'margin:0' }, h('a', { href: B().link(day.ref), target: '_blank', rel: 'noopener noreferrer' }, 'Abrir o capítulo (navegador)'), ' · ', h('a', { href: '#/espiritual/biblia' }, 'Importar minha Bíblia'))),
      h('h2', null, 'Para conversar'), h('p', null, blk.question),
      h('div', { class: 'card' }, h('h3', null, 'Andamento'),
        h('div', { class: 'kv' }, h('span', null, meP.data.name + ' (você)'), h('b', null, mineDone ? 'leu' : 'ainda não leu')),
        spP ? h('div', { class: 'kv' }, h('span', null, spP.data.name), h('b', null, otherDone ? 'leu' : 'ainda não leu')) : null),
      mineDone
        ? h('button', { class: 'btn secondary block', type: 'button', id: 'rd-undo', onclick: guard(async () => { await DB().remove(idOf(meP.id)); UI().render(); }) }, 'Desmarcar a minha leitura')
        : h('button', { class: 'btn block', type: 'button', id: 'rd-done', onclick: guard(async () => {
          await DB().put('readlog', { coupleId: U.state.couple.id, round: st.round, day: dayNum, personId: meP.id, date: today() }, idOf(meP.id));
          UI().render();
        }) }, 'Li este capítulo'),
      h('div', { class: 'row', style: 'margin-top:12px' },
        dayNum > 1 ? h('a', { class: 'btn secondary', href: '#/espiritual/leitura/' + (dayNum - 1) }, '‹ Dia anterior') : null,
        dayNum < 90 ? h('a', { class: 'btn secondary', href: '#/espiritual/leitura/' + (dayNum + 1) }, 'Próximo dia ›') : null));
  }

  // ---------- diário de oração ----------
  const byNewest = (list) => list.slice().sort((a, b) => b.createdAt - a.createdAt);

  async function viewPrayers() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const open = all.prayer.filter((p) => p.data.status === 'open'), done = all.prayer.filter((p) => p.data.status === 'answered');
    const list = byNewest(pf.status === 'open' ? open : done);
    const tab = (k, label, n) => h('button', { class: 'chip' + (pf.status === k ? ' on' : ''), type: 'button', 'aria-pressed': pf.status === k ? 'true' : 'false', onclick: () => { pf.status = k; U.render(); } }, label + ' (' + n + ')');
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Diário de oração'),
      h('p', { class: 'muted' }, 'Pedidos de vocês dois e as respostas de Deus, registrados no mesmo lugar.'),
      h('a', { class: 'btn block', href: '#/espiritual/oracao/nova', style: 'margin-bottom:12px' }, 'Novo pedido de oração'),
      h('div', { class: 'row', style: 'margin-bottom:12px' }, tab('open', 'Em oração', open.length), tab('answered', 'Respondidas', done.length)),
      list.length ? h('div', { class: 'list' }, list.slice(0, lim.prayer).map((p) => h('a', { class: 'item', href: '#/espiritual/oracao/' + p.id },
        h('span', null, h('b', null, p.data.title), h('br'), h('span', { class: 'muted small' }, nameOf(p.data.authorId) + ' · ' + ptDate(p.data.createdDate))), h('span', { 'aria-hidden': 'true' }, '›'))))
        : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, pf.status === 'open' ? 'Nenhum pedido em oração. Comecem registrando o primeiro.' : 'Nenhuma oração respondida registrada ainda.')),
      moreBtn('prayer', list.length));
  }

  async function viewPrayerForm(id) {
    const U = UI(), h = U.h;
    let rec = null;
    if (id) {
      rec = await DB().getRecord(id);
      if (!CA.schema.mine(rec, 'prayer', U.state.couple.id)) return h('div', null, back('espiritual/oracao', 'Diário'), h('h1', null, 'Pedido não encontrado'));
      if (rec.data.authorId !== U.me().id) return h('div', null, back('espiritual/oracao/' + id, 'Pedido'), h('h1', null, 'Somente quem registrou pode editar'));
    }
    const f = { title: rec ? rec.data.title : '', text: rec ? rec.data.text : '' };
    const err = h('div', { class: 'err', role: 'alert' });
    return h('div', null, back(rec ? 'espiritual/oracao/' + id : 'espiritual/oracao', rec ? 'Pedido' : 'Diário'), h('h1', null, rec ? 'Editar pedido' : 'Novo pedido de oração'),
      h('div', { class: 'field' }, h('label', { for: 'pr-ti' }, 'Pedido (resumo)'), h('input', { id: 'pr-ti', type: 'text', maxlength: String(LIM.title), value: f.title, oninput: (e) => { f.title = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'pr-tx' }, 'Detalhes (opcional)'), h('textarea', { id: 'pr-tx', rows: '5', maxlength: String(LIM.text), value: f.text, oninput: (e) => { f.text = e.target.value; } })),
      err,
      h('button', { class: 'btn block', type: 'button', id: 'pr-save', onclick: guard(async () => {
        const title = f.title.trim();
        if (!title) { err.textContent = 'Escreva o pedido.'; return; }
        const data = rec ? Object.assign({}, rec.data, { title, text: f.text.trim() })
          : { coupleId: U.state.couple.id, authorId: U.me().id, title, text: f.text.trim(), status: 'open', createdDate: today(), answeredDate: '', answerNote: '' };
        const saved = await DB().put('prayer', data, rec ? rec.id : undefined);
        pf.status = data.status;
        U.toast('Pedido salvo.');
        U.go('espiritual/oracao/' + saved.id);
      }) }, 'Salvar'));
  }

  async function viewPrayer(id) {
    const U = UI(), h = U.h;
    const rec = await DB().getRecord(id);
    if (!CA.schema.mine(rec, 'prayer', U.state.couple.id)) return h('div', null, back('espiritual/oracao', 'Diário'), h('h1', null, 'Pedido não encontrado'));
    const d = rec.data, mine = d.authorId === U.me().id;
    const ans = h('textarea', { id: 'pr-ans', rows: '3', maxlength: String(LIM.note) });
    return h('div', null, back('espiritual/oracao', 'Diário de oração'),
      h('span', { class: 'badge' + (d.status === 'answered' ? ' ok' : '') }, d.status === 'answered' ? 'Respondida' : 'Em oração'),
      h('h1', { style: 'margin-top:8px' }, d.title), h('p', { class: 'muted small' }, nameOf(d.authorId) + ' · ' + ptDate(d.createdDate)),
      d.text ? h('p', pre, d.text) : null,
      d.status === 'answered' ? h('div', { class: 'card' }, h('h3', null, 'Resposta de Deus' + (d.answeredDate ? ' · ' + ptDate(d.answeredDate) : '')), h('p', pre, d.answerNote || 'Sem detalhes registrados.')) : null,
      d.status === 'open'
        ? h('div', null, h('div', { class: 'field' }, h('label', { for: 'pr-ans' }, 'Como Deus respondeu? (opcional)'), ans),
          h('button', { class: 'btn block', type: 'button', id: 'pr-answered', onclick: guard(async () => {
            await DB().put('prayer', Object.assign({}, d, { status: 'answered', answeredDate: today(), answerNote: ans.value.trim().slice(0, LIM.note) }), rec.id);
            pf.status = 'answered'; UI().render();
          }) }, 'Marcar como respondida'))
        : h('div', null, h('a', { class: 'btn block', href: '#/espiritual/testemunhos/novo/' + rec.id, style: 'margin-bottom:10px' }, 'Registrar como testemunho'),
          h('button', { class: 'btn secondary block', type: 'button', id: 'pr-reopen', onclick: guard(async () => {
            await DB().put('prayer', Object.assign({}, d, { status: 'open', answeredDate: '', answerNote: '' }), rec.id);
            pf.status = 'open'; UI().render();
          }) }, 'Voltar para "em oração"')),
      mine ? h('div', { class: 'row', style: 'margin-top:12px' },
        h('a', { class: 'btn secondary', href: '#/espiritual/oracao/' + rec.id + '/editar' }, 'Editar'),
        h('button', { class: 'btn danger', type: 'button', id: 'pr-del', onclick: guard(async () => {
          if (!confirm('Excluir este pedido de oração?')) return;
          await DB().remove(rec.id); U.toast('Pedido excluído.'); U.go('espiritual/oracao');
        }) }, 'Excluir')) : h('p', { class: 'muted small', style: 'margin-top:12px' }, 'Somente ' + nameOf(d.authorId) + ' pode editar ou excluir este pedido.'));
  }

  // ---------- mural de gratidão ----------
  // ---------- Mural de gratidão: reações com emojis e respostas (cada uma é um registro próprio) ----------
  function reacoesDe(all, gid) { return (all.gratreact || []).filter((r) => r.data.gratId === gid && !r.deleted); }
  function respostasDe(all, gid) { return (all.gratreply || []).filter((r) => r.data.gratId === gid && !r.deleted).sort((a, b) => a.createdAt - b.createdAt); }
  // Toque no emoji: marca; toque de novo no mesmo emoji: desmarca. Cada pessoa tem uma reação por motivo.
  async function alternarReacao(all, gid, emoji) {
    const cid = UI().state.couple.id, me = UI().me().id;
    const minha = reacoesDe(all, gid).find((r) => r.data.personId === me);
    if (minha && minha.data.emoji === emoji) { await DB().remove(minha.id); return; }
    await DB().put('gratreact', { coupleId: cid, gratId: gid, personId: me, emoji: emoji }, gid + ':' + me);
  }
  async function editarResposta(rid, texto) {
    const atual = await DB().getRecord(rid);
    if (!atual || atual.data.authorId !== UI().me().id) throw new Error('Só quem escreveu pode editar esta resposta.');
    await DB().put('gratreply', Object.assign({}, atual.data, { text: texto }), rid);
  }
  async function apagarResposta(rid) {
    const atual = await DB().getRecord(rid);
    if (!atual || atual.data.authorId !== UI().me().id) throw new Error('Só quem escreveu pode apagar esta resposta.');
    await DB().remove(rid);
  }
  async function responderGratidao(gid, texto) {
    await DB().put('gratreply', { coupleId: UI().state.couple.id, gratId: gid, authorId: UI().me().id, text: texto, date: today() });
  }

  const editando = {}; // respostas em edição: fica fora da tela para sobreviver aos redesenhos
  async function viewGratitude(destaque) {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const list = byNewest(all.gratitude);
    const day = today();
    const emojis = CA.schema.REACOES;
    const input = h('textarea', { id: 'gr-tx', rows: '3', maxlength: String(LIM.gratitude), placeholder: 'Sou grato(a) por…' });
    const err = h('div', { class: 'err', role: 'alert' });
    const add = guard(async () => {
      const t = input.value.trim();
      if (!t) { err.textContent = 'Escreva o motivo de gratidão.'; return; }
      await DB().put('gratitude', { coupleId: U.state.couple.id, authorId: U.me().id, text: t, date: day });
      UI().render();
    });
    // Marca de leitura: registra, uma única vez por pessoa, que este motivo foi visto.
    const meuId = U.me().id, cidMural = U.state.couple.id;
    const jaLidas = new Set((all.gratread || []).filter((x) => !x.deleted && x.data.personId === meuId).map((x) => x.data.gratId));
    for (const r of list.slice(0, lim.gratitude)) {
      // Identificador com prefixo próprio: a reação usa 'gratidão:pessoa' e não pode ser sobrescrita por esta marca.
      if (!jaLidas.has(r.id)) await DB().put('gratread', { coupleId: cidMural, gratId: r.id, personId: meuId }, 'lida:' + r.id + ':' + meuId);
    }
    const leitoresDe = (gid) => (all.gratread || []).filter((x) => !x.deleted && x.data.gratId === gid && x.data.personId !== meuId).map((x) => nameOf(x.data.personId));
    const groups = [];
    list.slice(0, lim.gratitude).forEach((r) => { const last = groups[groups.length - 1]; if (last && last.date === r.data.date) last.items.push(r); else groups.push({ date: r.data.date, items: [r] }); });
    const cartao = (r) => {
      const meu = U.me().id, reacoes = reacoesDe(all, r.id), respostas = respostasDe(all, r.id), leitores = leitoresDe(r.id);
      const resp = h('input', { type: 'text', maxlength: String(LIM.reply), placeholder: 'Responder…', 'aria-label': 'Responder a esta gratidão' });
      return h('div', { class: 'card' + (destaque === r.id ? ' destaque' : ''), id: 'gr-' + r.id },
        h('p', { style: 'margin:0 0 6px;white-space:pre-wrap' }, r.data.text),
        h('div', { class: 'kv' }, h('span', { class: 'muted small' }, nameOf(r.data.authorId)), h('span', { class: 'muted small' }, leitores.length ? 'Lida por ' + leitores.join(', ') : 'Ainda não lida pelo outro'),
          r.data.authorId === meu ? h('button', { class: 'chip', type: 'button', 'aria-label': 'Excluir esta gratidão', onclick: guard(async () => { if (!confirm('Excluir esta gratidão?')) return; await DB().remove(r.id); UI().render(); }) }, 'Excluir') : null),
        h('div', { class: 'reacoes', role: 'group', 'aria-label': 'Reações' }, emojis.map((e) => {
          const n = reacoes.filter((x) => x.data.emoji === e).length;
          const minha = reacoes.some((x) => x.data.emoji === e && x.data.personId === meu);
          return h('button', { class: 'chip' + (minha ? ' on' : ''), type: 'button', 'aria-pressed': minha ? 'true' : 'false', 'aria-label': 'Reagir com ' + e,
            onclick: guard(async () => { await alternarReacao(all, r.id, e); UI().render(); }) }, e + (n ? ' ' + n : ''));
        })),
        respostas.length ? h('div', { class: 'respostas' }, respostas.map((x) => {
          if (editando[x.id]) {
            const campo = h('input', { type: 'text', maxlength: String(LIM.reply), value: x.data.text, 'aria-label': 'Editar resposta' });
            return h('div', { class: 'kv', style: 'margin-top:6px' }, campo,
              h('button', { class: 'chip', type: 'button', onclick: guard(async () => { const t = campo.value.trim(); if (!t) return; await editarResposta(x.id, t); delete editando[x.id]; UI().render(); }) }, 'Salvar'),
              h('button', { class: 'chip', type: 'button', onclick: () => { delete editando[x.id]; UI().render(); } }, 'Cancelar'));
          }
          const minha = x.data.authorId === meu;
          return h('div', { class: 'kv', style: 'margin-top:6px' },
            h('p', { class: 'small', style: 'margin:0' }, h('b', null, nameOf(x.data.authorId) + ': '), x.data.text),
            minha ? h('span', { class: 'kv' },
              h('button', { class: 'chip', type: 'button', 'aria-label': 'Editar minha resposta', onclick: () => { editando[x.id] = true; UI().render(); } }, 'Editar'),
              h('button', { class: 'chip', type: 'button', 'aria-label': 'Apagar minha resposta', onclick: guard(async () => { if (!confirm('Apagar esta resposta?')) return; await apagarResposta(x.id); UI().render(); }) }, 'Apagar')) : null);
        })) : null,
        h('div', { class: 'kv', style: 'margin-top:8px' }, resp,
          h('button', { class: 'chip', type: 'button', onclick: guard(async () => { const t = resp.value.trim(); if (!t) return; await responderGratidao(r.id, t); UI().render(); }) }, 'Responder')));
    };
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Mural de gratidão'),
      h('p', { class: 'muted' }, 'Um motivo de gratidão por vez. ' + list.length + ' registrado(s), ' + list.filter((r) => r.data.date === day).length + ' hoje.'),
      h('div', { class: 'field' }, h('label', { for: 'gr-tx' }, 'Hoje eu agradeço a Deus por'), input), err,
      h('button', { class: 'btn block', type: 'button', id: 'gr-add', onclick: add }, 'Registrar gratidão'),
      list.length ? null : h('div', { class: 'card soft', style: 'margin-top:12px' }, h('p', { style: 'margin:0' }, 'O mural está vazio. Que tal começar agora?')),
      groups.map((gr) => h('div', null, h('h2', null, gr.date === day ? 'Hoje' : ptDate(gr.date)), gr.items.map(cartao))),
      moreBtn('gratitude', list.length));
    // Veio de uma notificação ou de uma busca: rola até o item e destaca. Espera a tela ser inserida.
    if (destaque) {
      // A tela pode ser inserida depois de montada: tenta até o cartão aparecer (no máximo ~3 s).
      let tentativas = 0;
      const destacar = () => {
        const el = document.getElementById('gr-' + destaque);
        if (el) { el.classList.add('destaque'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        else if (tentativas++ < 30) setTimeout(destacar, 100);
      };
      setTimeout(destacar, 50);
    }
  }

  // ---------- testemunhos ----------
  async function viewTestimonies() {
    const h = UI().h;
    const all = await loadAll();
    const list = byNewest(all.testimony);
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Testemunhos'),
      h('p', { class: 'muted' }, 'O que Deus fez na vida de vocês, para lembrar nos dias difíceis.'),
      h('a', { class: 'btn block', href: '#/espiritual/testemunhos/novo', style: 'margin-bottom:12px' }, 'Novo testemunho'),
      list.length ? h('div', { class: 'list' }, list.map((r) => h('a', { class: 'item', href: '#/espiritual/testemunhos/' + r.id,
        }, h('span', null, h('b', null, r.data.title), h('br'), h('span', { class: 'muted small' }, nameOf(r.data.authorId) + (r.data.date ? ' · ' + ptDate(r.data.date) : ''))), h('span', { 'aria-hidden': 'true' }, '›'))))
        : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, 'Nenhum testemunho registrado. Orações respondidas podem virar testemunhos.')));
  }

  async function viewTestimonyForm(id, fromPrayer) {
    const U = UI(), h = U.h;
    let rec = null, pr = null;
    if (id) {
      rec = await DB().getRecord(id);
      if (!CA.schema.mine(rec, 'testimony', U.state.couple.id)) return h('div', null, back('espiritual/testemunhos', 'Testemunhos'), h('h1', null, 'Testemunho não encontrado'));
      if (rec.data.authorId !== U.me().id) return h('div', null, back('espiritual/testemunhos/' + id, 'Testemunho'), h('h1', null, 'Somente quem registrou pode editar'));
    }
    if (fromPrayer) { pr = await DB().getRecord(fromPrayer); if (!CA.schema.mine(pr, 'prayer', U.state.couple.id)) pr = null; }
    const f = rec ? { title: rec.data.title, text: rec.data.text, date: rec.data.date || '' }
      : { title: pr ? pr.data.title : '', text: pr ? (pr.data.answerNote || '') : '', date: today() };
    const err = h('div', { class: 'err', role: 'alert' });
    return h('div', null, back('espiritual/testemunhos', 'Testemunhos'), h('h1', null, rec ? 'Editar testemunho' : 'Novo testemunho'),
      pr ? h('p', { class: 'muted small' }, 'A partir do pedido: ' + pr.data.title) : null,
      h('div', { class: 'field' }, h('label', { for: 'ts-ti' }, 'Título'), h('input', { id: 'ts-ti', type: 'text', maxlength: String(LIM.title), value: f.title, oninput: (e) => { f.title = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'ts-dt' }, 'Data'), h('input', { id: 'ts-dt', type: 'date', value: f.date, oninput: (e) => { f.date = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'ts-tx' }, 'O que Deus fez'), h('textarea', { id: 'ts-tx', rows: '6', maxlength: String(LIM.text), value: f.text, oninput: (e) => { f.text = e.target.value; } })),
      err,
      h('button', { class: 'btn block', type: 'button', id: 'ts-save', onclick: guard(async () => {
        const title = f.title.trim(), text = f.text.trim();
        if (!title) { err.textContent = 'Dê um título ao testemunho.'; return; }
        if (!text) { err.textContent = 'Conte o que Deus fez.'; return; }
        if (f.date && !validDate(f.date)) { err.textContent = 'Data inválida.'; return; }
        if (f.date && Ut().daysSince(f.date) < 0) { err.textContent = 'A data não pode estar no futuro.'; return; }
        const data = rec ? Object.assign({}, rec.data, { title, text, date: f.date })
          : { coupleId: U.state.couple.id, authorId: U.me().id, title, text, date: f.date, prayerId: pr ? pr.id : '' };
        const saved = await DB().put('testimony', data, rec ? rec.id : undefined);
        U.toast('Testemunho salvo.');
        U.go('espiritual/testemunhos/' + saved.id);
      }) }, 'Salvar'));
  }

  // Reações e respostas nos testemunhos (registros próprios, sem conflito entre os celulares).
  const editandoTestResp = {};
  async function reacoesTest(id) { const cid = UI().state.couple.id; return (await DB().list('testreact')).filter((r) => !r.deleted && CA.schema.mine(r, 'testreact', cid) && r.data.testId === id); }
  async function respostasTest(id) { const cid = UI().state.couple.id; return (await DB().list('testreply')).filter((r) => !r.deleted && CA.schema.mine(r, 'testreply', cid) && r.data.testId === id).sort((a, b) => a.createdAt - b.createdAt); }
  async function alternarReacaoTest(id, emoji) {
    const cid = UI().state.couple.id, me = UI().me().id;
    const minha = (await reacoesTest(id)).find((r) => r.data.personId === me);
    if (minha && minha.data.emoji === emoji) { await DB().remove(minha.id); return; }
    await DB().put('testreact', { coupleId: cid, testId: id, personId: me, emoji: emoji }, 'tr:' + id + ':' + me);
  }
  async function responderTest(id, texto) { await DB().put('testreply', { coupleId: UI().state.couple.id, testId: id, authorId: UI().me().id, text: texto, date: today() }); }
  async function blocoInteracoesTestemunho(id) {
    const U = UI(), h = U.h, meu = U.me().id, emojis = CA.schema.REACOES;
    const reacoes = await reacoesTest(id), respostas = await respostasTest(id);
    const resp = h('input', { type: 'text', maxlength: String(LIM.reply), placeholder: 'Responder…', 'aria-label': 'Responder a este testemunho' });
    return h('div', { class: 'card', style: 'margin-top:16px' },
      h('div', { class: 'reacoes', role: 'group', 'aria-label': 'Reações' }, emojis.map((e) => {
        const n = reacoes.filter((x) => x.data.emoji === e).length;
        const minha = reacoes.some((x) => x.data.emoji === e && x.data.personId === meu);
        return h('button', { class: 'chip' + (minha ? ' on' : ''), type: 'button', 'aria-pressed': minha ? 'true' : 'false', 'aria-label': 'Reagir com ' + e,
          onclick: guard(async () => { await alternarReacaoTest(id, e); UI().render(); }) }, e + (n ? ' ' + n : ''));
      })),
      respostas.length ? h('div', { class: 'respostas' }, respostas.map((x) => {
        if (editandoTestResp[x.id]) {
          const campo = h('input', { type: 'text', maxlength: String(LIM.reply), value: x.data.text, 'aria-label': 'Editar resposta' });
          return h('div', { class: 'kv', style: 'margin-top:6px' }, campo,
            h('button', { class: 'chip', type: 'button', onclick: guard(async () => { const t = campo.value.trim(); if (!t) return; await DB().put('testreply', Object.assign({}, x.data, { text: t }), x.id); delete editandoTestResp[x.id]; UI().render(); }) }, 'Salvar'),
            h('button', { class: 'chip', type: 'button', onclick: () => { delete editandoTestResp[x.id]; UI().render(); } }, 'Cancelar'));
        }
        return h('div', { class: 'kv', style: 'margin-top:6px' },
          h('p', { class: 'small', style: 'margin:0' }, h('b', null, nameOf(x.data.authorId) + ': '), x.data.text),
          x.data.authorId === meu ? h('span', { class: 'kv' },
            h('button', { class: 'chip', type: 'button', 'aria-label': 'Editar minha resposta', onclick: () => { editandoTestResp[x.id] = true; UI().render(); } }, 'Editar'),
            h('button', { class: 'chip', type: 'button', 'aria-label': 'Apagar minha resposta', onclick: guard(async () => { if (!confirm('Apagar esta resposta?')) return; await DB().remove(x.id); UI().render(); }) }, 'Apagar')) : null);
      })) : null,
      h('div', { class: 'kv', style: 'margin-top:8px' }, resp,
        h('button', { class: 'chip', type: 'button', onclick: guard(async () => { const t = resp.value.trim(); if (!t) return; await responderTest(id, t); UI().render(); }) }, 'Responder')));
  }

  async function viewTestimony(id) {
    const U = UI(), h = U.h;
    const rec = await DB().getRecord(id);
    if (!CA.schema.mine(rec, 'testimony', U.state.couple.id)) return h('div', null, back('espiritual/testemunhos', 'Testemunhos'), h('h1', null, 'Testemunho não encontrado'));
    const d = rec.data, mine = d.authorId === U.me().id;
    return h('div', null, back('espiritual/testemunhos', 'Testemunhos'), h('h1', null, d.title),
      h('p', { class: 'muted small' }, nameOf(d.authorId) + (d.date ? ' · ' + ptDate(d.date) : '')), h('p', pre, d.text),
      mine ? h('div', { class: 'row', style: 'margin-top:12px' },
        h('a', { class: 'btn secondary', href: '#/espiritual/testemunhos/' + rec.id + '/editar' }, 'Editar'),
        h('button', { class: 'btn danger', type: 'button', id: 'ts-del', onclick: guard(async () => {
          if (!confirm('Excluir este testemunho?')) return;
          await DB().remove(rec.id); U.toast('Testemunho excluído.'); U.go('espiritual/testemunhos');
        }) }, 'Excluir')) : h('p', { class: 'muted small', style: 'margin-top:12px' }, 'Somente ' + nameOf(d.authorId) + ' pode editar ou excluir este testemunho.'),
      await blocoInteracoesTestemunho(rec.id));
  }

  // ---------- jejum e oração ----------
  const warningCard = () => UI().h('div', { class: 'card warn' }, UI().h('h3', null, 'Cuide da sua saúde'), UI().h('p', { class: 'small', style: 'margin:0' }, C().FAST_WARNING));

  async function viewFasts() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const act = byNewest(all.fast.filter((f) => f.data.status === 'active')), ended = byNewest(all.fast.filter((f) => f.data.status === 'ended'));
    const row = (f) => h('a', { class: 'item', href: '#/espiritual/jejum/' + f.id }, h('span', null, h('b', null, f.data.title), h('br'), h('span', { class: 'muted small' }, ptDate(f.data.startDate) + ' · ' + f.data.purpose)), h('span', { 'aria-hidden': 'true' }, '›'));
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Jejum e oração'),
      h('p', { class: 'muted' }, 'Jejum é voltar o coração a Deus. Aqui vocês escolhem um roteiro, definem o propósito e acompanham os dias.'),
      warningCard(),
      act.length ? h('div', null, h('h2', null, 'Em andamento'), h('div', { class: 'list' }, act.map(row))) : null,
      h('h2', null, 'Escolher um roteiro'),
      h('div', { class: 'list' }, C().FASTS.map((f) => h('a', { class: 'item', href: '#/espiritual/jejum/novo/' + f.id }, h('span', null, h('b', null, f.title), h('br'), h('span', { class: 'muted small' }, f.desc)), h('span', { 'aria-hidden': 'true' }, '›')))),
      ended.length ? h('div', null, h('h2', null, 'Encerrados'), h('div', { class: 'list' }, ended.map(row))) : null);
  }

  async function viewFastNew(fid) {
    const U = UI(), h = U.h;
    const r = C().FASTS.find((x) => x.id === fid);
    if (!r) return h('div', null, back('espiritual/jejum', 'Jejum e oração'), h('h1', null, 'Roteiro não encontrado'));
    const f = { mode: 'food', how: '', purpose: '', start: today(), ack: false };
    const err = h('div', { class: 'err', role: 'alert' });
    const howLabel = h('label', { for: 'fs-how' }, 'O que vocês vão deixar de comer (ex.: almoço)');
    const sel = h('select', { id: 'fs-mode', onchange: (e) => { f.mode = e.target.value; howLabel.textContent = f.mode === 'food' ? 'O que vocês vão deixar de comer (ex.: almoço)' : 'Do que vocês vão se abster (ex.: redes sociais, TV)'; } },
      h('option', { value: 'food' }, 'Jejum de alimento'), h('option', { value: 'alt' }, 'Jejum alternativo (sem abster-se de comida)'));
    return h('div', null, back('espiritual/jejum', 'Jejum e oração'), h('h1', null, r.title), h('p', { class: 'muted' }, r.desc),
      warningCard(),
      h('h2', null, 'Roteiro'), h('ol', { class: 'howto' }, r.days.map((d, i) => h('li', null, h('b', null, (r.days.length > 1 ? 'Dia ' + (i + 1) + ' · ' : '') + d.focus + '. '), d.action, ' ', h('span', { class: 'muted' }, '(' + d.ref + ')')))),
      h('div', { class: 'field' }, h('label', { for: 'fs-mode' }, 'Tipo de jejum'), sel),
      h('div', { class: 'field' }, howLabel, h('input', { id: 'fs-how', type: 'text', maxlength: String(LIM.how), oninput: (e) => { f.how = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'fs-pu' }, 'Propósito do jejum'), h('input', { id: 'fs-pu', type: 'text', maxlength: String(LIM.purpose), placeholder: 'Ex.: direção para uma decisão da família', oninput: (e) => { f.purpose = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'fs-dt' }, 'Início'), h('input', { id: 'fs-dt', type: 'date', value: f.start, oninput: (e) => { f.start = e.target.value; } })),
      h('label', { class: 'opt' }, h('input', { id: 'fs-ack', type: 'checkbox', onchange: (e) => { f.ack = e.target.checked; } }), h('span', null, h('b', null, 'Li o aviso de saúde'), h('span', { class: 'muted small' }, 'Entendo que ninguém deve ser pressionado e que, em caso de dúvida de saúde, devo consultar um médico.'))),
      err,
      h('button', { class: 'btn block', type: 'button', id: 'fs-start', onclick: guard(async () => {
        const how = f.how.trim(), purpose = f.purpose.trim();
        if (!f.ack) { err.textContent = 'Confirme que leu o aviso de saúde.'; return; }
        if (!purpose) { err.textContent = 'Informe o propósito do jejum.'; return; }
        if (!how) { err.textContent = 'Informe como vão jejuar.'; return; }
        if (!validDate(f.start)) { err.textContent = 'Data de início inválida.'; return; }
        const saved = await DB().put('fast', { coupleId: U.state.couple.id, roteiroId: r.id, title: r.title, mode: f.mode, how, purpose, startDate: f.start, status: 'active', days: r.days.map((d) => ({ focus: d.focus, ref: d.ref, action: d.action })) });
        U.toast('Jejum iniciado.');
        U.go('espiritual/jejum/' + saved.id);
      }) }, 'Iniciar o jejum'));
  }

  async function viewFast(id) {
    const U = UI(), h = U.h;
    const rec = await DB().getRecord(id);
    if (!CA.schema.mine(rec, 'fast', U.state.couple.id)) return h('div', null, back('espiritual/jejum', 'Jejum e oração'), h('h1', null, 'Jejum não encontrado'));
    const all = await loadAll();
    const logs = all.fastlog.filter((l) => l.data.fastId === rec.id);
    const has = (d, pid) => logs.some((l) => l.data.day === d && l.data.personId === pid);
    const d = rec.data, meP = U.me(), spP = U.spouse(), active = d.status === 'active';
    const lid = (day, pid) => 'fl:' + rec.id + ':' + day + ':' + pid;
    return h('div', null, back('espiritual/jejum', 'Jejum e oração'), h('span', { class: 'badge' + (active ? ' ok' : '') }, active ? 'Em andamento' : 'Encerrado'),
      h('h1', { style: 'margin-top:8px' }, d.title),
      h('p', { class: 'muted' }, (d.mode === 'food' ? 'Jejum de alimento: ' : 'Jejum alternativo: ') + d.how), h('p', null, h('b', null, 'Propósito: '), d.purpose),
      h('div', null, d.days.map((day, i) => {
        const date = E().addDays(d.startDate, i), mineOn = has(i + 1, meP.id);
        return h('div', { class: 'card' }, h('p', { class: 'small muted', style: 'margin:0' }, (d.days.length > 1 ? 'Dia ' + (i + 1) + ' · ' : '') + ptDate(date)),
          h('h3', null, day.focus), h('p', { class: 'small' }, day.action),
          B().verseEl(day.ref, { noLink: true }),
          h('label', { class: 'check' + (mineOn ? ' done' : '') }, h('input', { type: 'checkbox', 'data-day': String(i + 1), checked: mineOn, disabled: !active, onchange: guard(async (e) => {
            if (e.target.checked) await DB().put('fastlog', { coupleId: U.state.couple.id, fastId: rec.id, day: i + 1, personId: meP.id }, lid(i + 1, meP.id));
            else await DB().remove(lid(i + 1, meP.id));
            UI().render();
          }) }), h('span', { class: 't' }, 'Cumpri este dia (' + meP.data.name + ')')),
          spP ? h('p', { class: 'small muted', style: 'margin:0' }, spP.data.name + ': ' + (has(i + 1, spP.id) ? 'cumpriu este dia' : 'ainda não registrou')) : null);
      })),
      h('div', { class: 'row' }, active
        ? h('button', { class: 'btn secondary', type: 'button', id: 'fs-end', onclick: guard(async () => { await DB().put('fast', Object.assign({}, d, { status: 'ended' }), rec.id); UI().render(); }) }, 'Encerrar o jejum')
        : h('button', { class: 'btn secondary', type: 'button', id: 'fs-reopen', onclick: guard(async () => { await DB().put('fast', Object.assign({}, d, { status: 'active' }), rec.id); UI().render(); }) }, 'Reabrir'),
      h('button', { class: 'btn danger', type: 'button', id: 'fs-del', onclick: guard(async () => {
        if (!confirm('Excluir este jejum e os registros dos dias?')) return;
        for (const l of logs) await DB().remove(l.id);
        await DB().remove(rec.id); U.toast('Jejum excluído.'); U.go('espiritual/jejum');
      }) }, 'Excluir')));
  }

  // ---------- culto doméstico ----------
  async function viewWorshipList() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const hist = byNewest(all.worship).slice(0, 10);
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Culto doméstico'),
      h('p', { class: 'muted' }, 'Roteiros para adorar a Deus em casa, a dois ou com a família.'),
      h('div', { class: 'list' }, C().WORSHIP.map((w) => h('a', { class: 'item', href: '#/espiritual/culto/' + w.id }, h('span', null, h('b', null, w.title + ' · ' + w.minutes + ' min'), h('br'), h('span', { class: 'muted small' }, w.desc)), h('span', { 'aria-hidden': 'true' }, '›')))),
      h('h2', null, 'Cultos realizados (' + all.worship.length + ')'),
      hist.length ? hist.map((r) => { const w = C().WORSHIP.find((x) => x.id === r.data.roteiroId); return h('div', { class: 'card' }, h('div', { class: 'kv' }, h('b', null, w ? w.title : 'Culto'), h('span', { class: 'muted small' }, ptDate(r.data.date))), h('p', { class: 'small muted', style: 'margin:4px 0 0' }, 'Registrado por ' + nameOf(r.data.authorId)));
      }) : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, 'Nenhum culto registrado ainda.')));
  }

  async function viewWorship(id) {
    const U = UI(), h = U.h;
    const w = C().WORSHIP.find((x) => x.id === id);
    if (!w) return h('div', null, back('espiritual/culto', 'Culto doméstico'), h('h1', null, 'Roteiro não encontrado'));
    return h('div', null, back('espiritual/culto', 'Culto doméstico'), h('h1', null, w.title), h('p', { class: 'muted' }, w.minutes + ' minutos · ' + w.desc),
      h('ol', { class: 'howto' }, w.steps.map((s) => h('li', null, h('b', null, s.title + ' (' + s.min + ' min)'), h('br'), s.text, s.ref ? B().verseEl(s.ref, { noLink: true }) : null))),
      h('button', { class: 'btn block', type: 'button', id: 'wo-log', onclick: guard(async () => {
        await DB().put('worship', { coupleId: U.state.couple.id, roteiroId: w.id, date: today(), authorId: U.me().id });
        U.toast('Culto registrado.'); U.go('espiritual/culto');
      }) }, 'Realizamos este culto'));
  }

  // ---------- perguntas sobre a Palavra ----------
  async function viewWordList() {
    const h = UI().h;
    const all = await loadAll();
    const done = new Set(all.wordtalk.map((r) => r.data.qid));
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Perguntas sobre a Palavra'),
      h('p', { class: 'muted' }, 'Passagens com perguntas para conversar: observar, entender e aplicar. ' + done.size + ' de ' + C().QUESTIONS.length + ' conversadas.'),
      h('div', { class: 'list' }, C().QUESTIONS.map((q) => h('a', { class: 'item', href: '#/espiritual/palavra/' + q.id }, h('span', null, h('b', null, q.title), h('br'), h('span', { class: 'muted small' }, q.ref)), done.has(q.id) ? h('span', { class: 'badge ok' }, 'conversada') : h('span', { 'aria-hidden': 'true' }, '›')))));
  }

  async function viewWord(id) {
    const U = UI(), h = U.h;
    const q = C().QUESTIONS.find((x) => x.id === id);
    if (!q) return h('div', null, back('espiritual/palavra', 'Perguntas'), h('h1', null, 'Passagem não encontrada'));
    const rid = 'wt:' + U.state.couple.id + ':' + q.id;
    const rec = await DB().getRecord(rid);
    const on = !!rec && !rec.deleted && CA.schema.check('wordtalk', rec.data);
    return h('div', null, back('espiritual/palavra', 'Perguntas sobre a Palavra'), h('h1', null, q.title), B().verseEl(q.ref),
      h('h2', null, 'Perguntas'), h('ol', { class: 'howto' }, q.qs.map((t) => h('li', null, t))),
      on ? h('div', null, h('p', { class: 'muted small' }, 'Conversada em ' + ptDate(rec.data.date) + '.'), h('button', { class: 'btn secondary block', type: 'button', id: 'wd-undo', onclick: guard(async () => { await DB().remove(rid); UI().render(); }) }, 'Desmarcar'))
        : h('button', { class: 'btn block', type: 'button', id: 'wd-done', onclick: guard(async () => { await DB().put('wordtalk', { coupleId: U.state.couple.id, qid: q.id, date: today() }, rid); UI().render(); }) }, 'Conversamos sobre esta passagem'));
  }

  // ---------- Bíblia no aplicativo ----------
  async function viewBible() {
    const U = UI(), h = U.h;
    const inf = B().info();
    const result = h('div', { class: 'small', role: 'status' });
    const es = B().embeddedStats(), total = es.total;
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Bíblia no aplicativo'),
      h('div', { class: 'card' }, h('h3', null, 'Versículos embutidos'),
        h('p', { class: 'small' }, total + ' versículos da Bíblia Livre (BLIVRE 2018), texto integral, usados nas tarefas, nos devocionais e nos planos. ' + 'Copyright © Diego Santos, Mario Sérgio e Marco Teles, http://sites.google.com/site/biblialivre/ (fevereiro de 2018). ' + 'Licença Creative Commons Atribuição 4.0 Brasil, conforme a página oficial mais recente. Alguns arquivos de 2018 citam a versão 3.0 Brasil. ' + 'Citar sempre BLIVRE, os autores e a data da versão.')),
      h('div', { class: 'card' }, h('h3', null, 'Sua Bíblia importada'),
        inf ? h('p', { class: 'small' }, h('b', null, inf.name), ' · ' + inf.books + ' livro(s), ' + inf.verses.toLocaleString('pt-BR') + ' versículos. Ela tem prioridade sobre o texto embutido e permite ler capítulos completos no plano de leitura.')
          : h('p', { class: 'small muted' }, 'Nenhuma Bíblia importada. Importe um arquivo JSON da tradução que você usa: o texto fica só neste aparelho, não entra no backup e não vai para o GitHub.'),
        h('label', { class: 'btn secondary block', for: 'bb-file' }, inf ? 'Trocar o arquivo' : 'Importar arquivo (.json)'),
        h('input', { id: 'bb-file', class: 'sr', type: 'file', accept: '.json,application/json', onchange: async (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          try { const r = await B().importFile(file); result.className = 'small card'; result.textContent = 'Bíblia importada: ' + r.name + ' (' + r.books + ' livros, ' + r.verses.toLocaleString('pt-BR') + ' versículos).'; setTimeout(() => UI().render(), 900); }
          catch (x) { result.className = 'small card danger'; result.textContent = x.message; }
          e.target.value = '';
        } }), result,
        inf ? h('button', { class: 'btn danger block', type: 'button', id: 'bb-remove', style: 'margin-top:10px', onclick: guard(async () => { if (!confirm('Remover a Bíblia importada deste aparelho?')) return; await B().remove(); UI().render(); }) }, 'Remover a Bíblia importada') : null),
      h('div', { class: 'card soft' }, h('p', { class: 'small', style: 'margin:0' }, 'Formatos aceitos: lista de livros com capítulos e versículos (inclusive o formato com 66 livros na ordem canônica) e objetos por nome do livro. Os direitos de cada tradução pertencem aos seus detentores: use apenas arquivos que você tem o direito de usar.')));
  }

  // ---------- quando buscar ajuda ----------
  async function viewHelp() {
    const h = UI().h, H = C().HELP;
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Quando buscar ajuda'), h('p', null, H.intro),
      H.sections.map((s) => h('div', { class: 'card' }, h('h3', null, s.title), h('p', { class: 'small' }, s.text),
        s.contacts.length ? h('div', { class: 'list' }, s.contacts.map(([label, num]) => h('a', { class: 'item', href: 'tel:' + num, 'aria-label': 'Ligar para ' + label + ', ' + num }, h('span', { class: 'small' }, label), h('b', null, num)))) : null)),
      h('p', { class: 'muted small' }, H.outro));
  }

  // ---------- início do espiritual ----------
  async function viewHub() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const day = today(), meP = U.me(), spP = U.spouse();
    const d = devotionalFor(new Date());
    const mine = devRec(all, day, meP.id), other = spP ? devRec(all, day, spP.id) : null;
    const rs = readState(all);
    const open = all.prayer.filter((p) => p.data.status === 'open').length;
    let planSub = 'Jornadas temáticas para fazer a dois';
    try { planSub = await CA.planView.summary(); } catch (x) { /* mantém o texto padrão */ }
    const item = (href, t, dsc) => h('a', { class: 'item', href: '#/' + href }, h('span', null, h('b', null, t), h('br'), h('span', { class: 'muted small' }, dsc)), h('span', { 'aria-hidden': 'true' }, '›'));
    return h('div', null, h('h1', null, 'Vida espiritual'),
      h('div', { class: 'card hero' }, h('p', { class: 'muted' }, 'Devocional de hoje'), h('h2', { style: 'margin:0 0 4px' }, d.title), h('p', { class: 'small', style: 'margin:0 0 10px' }, d.ref + ' · ' + (mine ? 'você leu' : 'você ainda não leu') + (spP ? ' · ' + spP.data.name + (other ? ' leu' : ' ainda não leu') : '')),
        h('a', { class: 'btn', style: 'background:#fff;color:#4a418f;border-color:#fff', href: '#/espiritual/devocional' }, 'Abrir o devocional')),
      h('div', { class: 'list' },
        item('espiritual/leitura', 'Plano de leitura', rs ? (rs.cur <= 90 ? 'Dia ' + rs.cur + ' de 90 · ' + rs.completed + ' lido(s) pelos dois' : 'Concluído') : '90 dias em blocos temáticos'),
        item('espiritual/planos', 'Planos de 7, 21 e 40 dias', planSub),
        item('espiritual/oracao', 'Diário de oração', open + ' em oração · ' + all.prayer.filter((p) => p.data.status === 'answered').length + ' respondida(s)'),
        item('espiritual/gratidao', 'Mural de gratidão', all.gratitude.length + ' registro(s)'),
        item('espiritual/testemunhos', 'Testemunhos', all.testimony.length + ' registrado(s)'),
        item('espiritual/palavra', 'Perguntas sobre a Palavra', all.wordtalk.length + ' de ' + C().QUESTIONS.length + ' conversadas'),
        item('espiritual/culto', 'Culto doméstico', C().WORSHIP.length + ' roteiros · ' + all.worship.length + ' realizado(s)'),
        item('espiritual/jejum', 'Jejum e oração', all.fast.filter((f) => f.data.status === 'active').length + ' em andamento'),
        item('espiritual/biblia', 'Bíblia no aplicativo', B().info() ? 'Importada: ' + B().info().name : 'Versículos embutidos e importação'),
        item('espiritual/ajuda', 'Quando buscar ajuda', 'Telefones e orientações')));
  }

  async function route(r) {
    const h = UI().h;
    const p = r.split('/');
    const [, sec, a, b] = p;
    switch (sec) {
      case undefined: return viewHub();
      case 'devocional':
        if (!a) return viewDevotional();
        if (a === 'lista') return viewDevotionalList();
        return viewDevotionalItem(a);
      case 'leitura': return a ? viewReadingDay(a) : viewReading();
      case 'oracao':
        if (!a) return viewPrayers();
        if (a === 'nova') return viewPrayerForm(null);
        return b === 'editar' ? viewPrayerForm(a) : viewPrayer(a);
      case 'gratidao': return viewGratitude(a || null);
      case 'testemunhos':
        if (!a) return viewTestimonies();
        if (a === 'novo') return viewTestimonyForm(null, b || null);
        return b === 'editar' ? viewTestimonyForm(a, null) : viewTestimony(a);
      case 'jejum':
        if (!a) return viewFasts();
        if (a === 'novo') return viewFastNew(b);
        return viewFast(a);
      case 'culto': return a ? viewWorship(a) : viewWorshipList();
      case 'palavra': return a ? viewWord(a) : viewWordList();
      case 'planos': return CA.planView.route(r);
      case 'biblia': return viewBible();
      case 'ajuda': return viewHelp();
      default: return h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/espiritual' }, 'Ir para Vida espiritual'));
    }
  }

  async function homeCard() {
    const U = UI(), h = U.h;
    const all = await loadAll();
    const day = today(), meP = U.me(), spP = U.spouse();
    if (!meP) return null;
    const d = devotionalFor(new Date());
    const mine = devRec(all, day, meP.id), other = spP ? devRec(all, day, spP.id) : null;
    const rs = readState(all);
    return h('div', { class: 'card' }, h('span', { class: 'badge ok' }, 'Devocional de hoje'), h('h3', { style: 'margin-top:8px' }, d.title),
      h('p', { class: 'small muted', style: 'margin:0 0 8px' }, d.ref),
      h('p', { class: 'small muted', style: 'margin:0 0 10px' }, (mine ? 'Você leu' : 'Você ainda não leu') + (spP ? ' · ' + spP.data.name + (other ? ' leu' : ' ainda não leu') : '') + (rs && rs.cur <= 90 ? ' · Leitura: dia ' + rs.cur : '')),
      h('a', { class: 'btn block', href: '#/espiritual/devocional' }, mine ? 'Rever o devocional' : 'Abrir o devocional'));
  }

  CA.spiritView = { route, homeCard, loadAll };
})(globalThis);
