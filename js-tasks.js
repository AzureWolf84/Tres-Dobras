/* Telas e persistência das tarefas (Etapa 2). Registros: weekplan, progress, customtask. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const E = () => CA.engine;
  const DB = () => CA.db;
  const UI = () => CA.ui;
  const lib = { type: '', phase: '', mech: '' };

  // ---------- dados ----------
  async function loadData() {
    const cid = CA.state.couple.id;
    const ok = (t) => (r) => CA.schema.mine(r, t, cid);
    const [plans, progs, customs] = await Promise.all([DB().list('weekplan'), DB().list('progress'), DB().list('customtask')]);
    return { plans: plans.filter(ok('weekplan')), progs: progs.filter(ok('progress')), customs: customs.filter(ok('customtask')) };
  }
  const planOf = (data, week) => data.plans.find((p) => p.data.week === week) || null;
  const progOf = (data, week, personId) => { const r = data.progs.find((p) => p.data.week === week && p.data.personId === personId); return r ? r.data : null; };
  const hasProgress = (data, week) => data.progs.some((p) => p.data.week === week && E().hasProgressData(p.data));
  const progMap = (data, week, ids) => Object.fromEntries(ids.map((id) => [id, progOf(data, week, id)]));

  function completedList(data, ids) {
    const out = [];
    for (const pl of data.plans) {
      const w = pl.data.week;
      if (ids.length >= 2 && ids.every((id) => { const p = progOf(data, w, id); return p && p.done; })) {
        out.push({ week: w, type: pl.data.snapshot.type, mechanic: pl.data.snapshot.mechanic, taskKey: pl.data.taskKey });
      }
    }
    return out;
  }

  function computeStats(data, ids, week) {
    const completed = completedList(data, ids);
    const minisChecked = data.progs.reduce((n, p) => n + (p.data.minis || []).filter(Boolean).length, 0);
    return {
      completed,
      minisChecked,
      streak: E().computeStreaks(new Set(completed.map((c) => c.week)), week),
      milestones: E().milestones({ completed, minisChecked })
    };
  }

  async function saveProgress(plan, personId, patch) {
    const id = 'pg:' + plan.data.week + ':' + personId;
    const prev = await DB().getRecord(id);
    const base = prev && !prev.deleted && CA.schema.check('progress', prev.data) ? prev.data : { coupleId: plan.data.coupleId, week: plan.data.week, personId, minis: [], note: '', done: false, doneAt: '' };
    const next = Object.assign({}, base, patch);
    next.minis = E().normMinis(next.minis, plan.data.snapshot.minis.length);
    next.note = String(next.note || '').slice(0, E().LIMITS.note);
    await DB().put('progress', next, id);
    return next;
  }

  function resolveTask(taskKey, data) {
    if (taskKey.startsWith('c:')) return CA.catalog.TASKS.find((t) => 'c:' + t.id === taskKey) || null;
    if (taskKey.startsWith('u:')) { const r = data.customs.find((c) => 'u:' + c.id === taskKey); return r ? E().customToTask(r) : null; }
    return null;
  }

  async function startPlan(taskKey) {
    const U = UI(), e = E();
    const week = e.weekStart(new Date());
    const data = await loadData();
    const existing = planOf(data, week);
    if (existing && existing.data.taskKey === taskKey) { U.go('tarefas/semana'); return true; }
    if (existing && hasProgress(data, week)) {
      U.toast('Esta semana já tem progresso na tarefa atual. Conclua-a ou escolha outra na próxima semana.');
      return false;
    }
    const task = resolveTask(taskKey, data);
    if (!task) { U.toast('Tarefa não encontrada.'); return false; }
    const giverId = task.mechanic === 'surprise' ? e.giverDefault(week, U.state.persons.map((p) => ({ id: p.id, order: p.data.order }))) : null;
    await DB().put('weekplan', { coupleId: U.state.couple.id, week, taskKey, snapshot: e.snapshotOf(task, taskKey), chosenBy: U.me().id, giverId }, 'wk:' + week + ':' + U.state.couple.id);
    U.toast('Tarefa da semana definida.');
    U.go('tarefas/semana');
    return true;
  }

  function guard(fn) {
    return async function (ev) {
      try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); }
    };
  }

  // ---------- pedaços de interface ----------
  function tags(task, hideType) {
    const h = UI().h;
    return h('div', { class: 'tags' },
      hideType ? null : h('span', { class: 'badge' }, E().TYPES[task.type]),
      h('span', { class: 'badge' }, E().MECHANICS[task.mechanic].label));
  }
  const back = (href, label) => UI().h('p', null, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const nameOf = (id) => { const p = UI().state.persons.find((x) => x.id === id); return p ? p.data.name : ''; };
  const statusText = (p) => ({ done: 'concluiu', doing: 'em andamento', none: 'ainda não começou' }[E().personStatus(p)]);

  function verseBlock(task) {
    if (!task.verse) return null;
    const h = UI().h;
    return h('div', null, h('p', { class: 'muted small' }, task.verse.theme), CA.bible.verseEl(task.verse.ref));
  }

  function progressBar(done, total) {
    const h = UI().h;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(done) }, h('i', { style: 'width:' + pct + '%' }));
  }

  // ---------- Início das tarefas ----------
  async function viewHome() {
    const U = UI(), h = U.h, e = E();
    const week = e.weekStart(new Date());
    const data = await loadData();
    const ids = U.state.persons.map((p) => p.id);
    const meP = U.me();
    const plan = planOf(data, week);
    const st = computeStats(data, ids, week);
    const kids = [h('h1', null, 'Tarefas'), h('p', { class: 'muted' }, e.weekLabel(week))];

    if (plan) {
      const prog = progMap(data, week, ids);
      const hidden = e.isHiddenFrom(plan.data, meP.id, prog);
      const mine = prog[meP.id], sp = U.spouse();
      kids.push(h('div', { class: 'card' },
        h('span', { class: 'badge ok' }, 'Tarefa da semana'),
        h('h2', { style: 'margin-top:8px' }, e.titleFor(plan.data, meP.id, prog)),
        tags(plan.data.snapshot, hidden),
        hidden ? h('p', { class: 'muted small' }, nameOf(plan.data.giverId) + ' está preparando uma surpresa para você.') : h('p', { class: 'small' }, plan.data.snapshot.objective),
        h('p', { class: 'small muted' }, 'Você: ' + statusText(mine) + ' · ' + (sp ? sp.data.name + ': ' + statusText(prog[sp.id]) : '')),
        h('a', { class: 'btn block', href: '#/tarefas/semana' }, 'Abrir a tarefa')));
    } else {
      const history = data.plans.map((p) => ({ week: p.data.week, taskKey: p.data.taskKey, type: p.data.snapshot.type }));
      const sug = e.suggestTask(CA.catalog.TASKS, { phase: U.state.couple.data.phase, week, history, seed: U.state.couple.id });
      if (sug) {
        kids.push(h('div', { class: 'card' },
          h('span', { class: 'badge' }, 'Sugestão da semana'),
          h('h2', { style: 'margin-top:8px' }, sug.title), tags(sug),
          h('p', { class: 'small' }, sug.objective),
          h('div', { class: 'row' },
            h('button', { class: 'btn', type: 'button', onclick: guard(() => startPlan('c:' + sug.id)) }, 'Começar esta'),
            h('a', { class: 'btn secondary', href: '#/tarefas/biblioteca' }, 'Escolher outra'))));
      } else {
        kids.push(h('div', { class: 'card' }, h('p', null, 'Nenhuma tarefa do catálogo para esta fase. Escolha na biblioteca ou crie uma tarefa própria.'), h('a', { class: 'btn', href: '#/tarefas/biblioteca' }, 'Abrir biblioteca')));
      }
    }

    const s = st.streak;
    kids.push(h('div', { class: 'card' }, h('div', { class: 'stats' },
      h('div', null, h('b', null, String(s.current)), h('span', { class: 'small muted' }, s.current === 1 ? 'semana seguida' : 'semanas seguidas')),
      h('div', null, h('b', null, String(s.best)), h('span', { class: 'small muted' }, 'melhor sequência')),
      h('div', null, h('b', null, String(st.completed.length)), h('span', { class: 'small muted' }, 'tarefas concluídas'))),
      s.pending ? h('p', { class: 'small muted', style: 'margin:10px 0 0' }, 'A sequência continua se vocês concluírem a tarefa desta semana.') : null));

    const item = (href, t, d) => h('a', { class: 'item', href: '#/' + href }, h('span', null, h('b', null, t), h('br'), h('span', { class: 'muted small' }, d)), h('span', { 'aria-hidden': 'true' }, '›'));
    const got = st.milestones.filter((m) => m.achieved).length;
    kids.push(h('div', { class: 'list' },
      item('tarefas/biblioteca', 'Biblioteca de tarefas', CA.catalog.TASKS.length + ' tarefas por tipo e fase'),
      item('tarefas/nossas', 'Tarefas nossas', data.customs.length ? data.customs.length + ' criada(s) por vocês' : 'Criem tarefas do jeito de vocês'),
      item('tarefas/historico', 'Histórico', data.plans.length + ' semana(s) registrada(s)'),
      item('tarefas/conquistas', 'Conquistas', got + ' de ' + st.milestones.length)));
    return h('div', null, kids);
  }

  // ---------- Tarefa da semana ----------
  async function viewWeek() {
    const U = UI(), h = U.h, e = E();
    const week = e.weekStart(new Date());
    const data = await loadData();
    const plan = planOf(data, week);
    const bk = back('tarefas', 'Tarefas');
    if (!plan) return h('div', null, bk, h('h1', null, 'Tarefa da semana'), h('p', { class: 'muted' }, 'Vocês ainda não escolheram a tarefa desta semana.'), h('a', { class: 'btn', href: '#/tarefas' }, 'Ver sugestão'));
    const meP = U.me(), spP = U.spouse();
    if (!meP || !spP) return h('div', null, bk, h('p', null, 'Perfil do casal incompleto. Revise em Mais → Perfil do casal.'));

    const pd = plan.data, snap = pd.snapshot, mech = snap.mechanic;
    const ids = [meP.id, spP.id];
    const prog = progMap(data, week, ids);
    const mine = prog[meP.id] || { minis: [], note: '', done: false };
    const other = prog[spP.id];

    if (e.isHiddenFrom(pd, meP.id, prog)) {
      return h('div', null, bk, h('p', { class: 'muted small' }, e.weekLabel(week)), h('h1', null, 'Surpresa da semana'),
        h('div', { class: 'card soft' }, h('p', null, nameOf(pd.giverId) + ' está preparando algo para você nesta semana.'),
          h('p', { class: 'muted small' }, 'Quando a surpresa for entregue, os detalhes aparecem aqui e você poderá confirmar o recebimento.')));
    }

    const isGiver = mech === 'surprise' && pd.giverId === meP.id;
    const owns = e.ownsMinis(pd, meP.id);
    const mineSaved = { minis: e.normMinis(mine.minis, snap.minis.length), note: mine.note || '' };
    const noteRef = { el: null };
    const err = h('div', { class: 'err', role: 'alert' });
    const kids = [bk, h('p', { class: 'muted small' }, e.weekLabel(week)), h('h1', null, snap.title), tags(snap)];
    if (snap.objective) kids.push(h('p', null, snap.objective));
    kids.push(h('p', { class: 'muted small' }, e.MECHANICS[mech].desc));

    if (mech === 'surprise') {
      kids.push(h('div', { class: 'card soft' }, isGiver ? h('p', null, h('b', null, 'Você surpreende ' + spP.data.name + ' nesta semana.')) : h('p', null, h('b', null, nameOf(pd.giverId) + ' preparou uma surpresa para você.'))));
      if (!hasProgress(data, week)) {
        const sel = h('select', { id: 'giver', onchange: guard(async (ev) => {
          await DB().put('weekplan', Object.assign({}, pd, { giverId: ev.target.value }), plan.id);
          U.render();
        }) }, U.state.persons.map((p) => h('option', { value: p.id }, p.data.name)));
        sel.value = pd.giverId;
        kids.push(h('div', { class: 'field' }, h('label', { for: 'giver' }, 'Quem surpreende esta semana'), sel));
      }
    }

    if (snap.steps.length) kids.push(h('h2', null, 'Como fazer'), h('ol', { class: 'howto' }, snap.steps.map((s) => h('li', null, s))));

    // mini-ações
    if (owns) {
      const sched = e.miniSchedule(snap.minis.length);
      const todayIdx = e.dayIndex(new Date());
      const count = h('span', { class: 'muted small' });
      const refresh = () => { count.textContent = mineSaved.minis.filter(Boolean).length + ' de ' + snap.minis.length + ' feitas'; };
      refresh();
      kids.push(h('h2', null, 'Mini-ações da semana'), count, h('div', { style: 'margin-top:8px' }, snap.minis.map((m, i) => {
        const input = h('input', { type: 'checkbox', checked: mineSaved.minis[i], disabled: mine.done, onchange: guard(async (ev) => {
          mineSaved.minis[i] = ev.target.checked;
          ev.target.closest('label').classList.toggle('done', ev.target.checked);
          const patch = { minis: mineSaved.minis.slice() };
          if (noteRef.el) patch.note = noteRef.el.value;
          await saveProgress(plan, meP.id, patch);
          refresh();
        }) });
        return h('label', { class: 'check' + (mineSaved.minis[i] ? ' done' : '') }, input,
          h('span', { class: 't' }, h('b', null, e.DAY_LABELS[sched[i]] + (sched[i] < todayIdx && !mineSaved.minis[i] ? ' (atrasada)' : '') + ' · '), m));
      })));
    } else {
      kids.push(h('div', { class: 'card soft' }, h('p', { class: 'small' }, 'Sua parte: receber a surpresa e contar a sua reação.')));
    }

    // anotação
    const noteLabel = { individual: 'Sua resposta (fica oculta até os dois concluírem)', together: 'Anotações (visíveis para os dois)', surprise: isGiver ? 'Descreva a surpresa (fica oculta até você marcar como entregue)' : 'Como foi receber (visível para quem surpreendeu)' }[mech];
    const ta = h('textarea', { id: 'note', rows: '5', maxlength: String(e.LIMITS.note), value: mineSaved.note, disabled: mine.done, onchange: guard(async (ev) => { mineSaved.note = ev.target.value; await saveProgress(plan, meP.id, { note: ev.target.value, minis: mineSaved.minis }); }) });
    noteRef.el = ta;
    kids.push(h('h2', null, 'Registro'), h('div', { class: 'field' }, h('label', { for: 'note' }, noteLabel), ta));

    // anotação do cônjuge
    const vn = e.visibleNote(pd, meP.id, spP.id, prog);
    if (vn.visible) {
      if (e.hasNote(other)) kids.push(h('div', { class: 'card' }, h('h3', null, spP.data.name + ' registrou:'), h('p', { style: 'white-space:pre-wrap;margin:0' }, other.note)));
    } else {
      kids.push(h('div', { class: 'card soft' }, h('p', { class: 'small muted', style: 'margin:0' }, vn.reason)));
    }

    if (snap.verse) kids.push(h('h2', null, 'Palavra'), verseBlock(snap));
    if (snap.question) kids.push(h('h2', null, 'Para conversar'), h('p', null, snap.question));

    // andamento do casal
    kids.push(h('div', { class: 'card' }, h('h3', null, 'Andamento'),
      h('div', { class: 'kv' }, h('span', null, meP.data.name + ' (você)'), h('b', null, statusText(mine))),
      h('div', { class: 'kv' }, h('span', null, spP.data.name), h('b', null, statusText(other)))));

    // concluir / reabrir
    const complete = ids.every((id) => prog[id] && prog[id].done);
    if (complete) kids.push(h('div', { class: 'card hero' }, h('h3', null, 'Tarefa da semana concluída'), h('p', { class: 'small', style: 'margin:0' }, 'Vocês dois concluíram. Que Deus abençoe o que construíram nesta semana.')));
    const doneLabel = { together: 'Concluí a minha parte', individual: 'Concluir e guardar minha resposta', surprise: isGiver ? 'Entreguei a surpresa' : 'Recebi a surpresa' }[mech];
    kids.push(err);
    if (!mine.done) {
      kids.push(h('button', { class: 'btn block', type: 'button', id: 'conclude', onclick: guard(async () => {
        const saved = await saveProgress(plan, meP.id, { note: ta.value, minis: mineSaved.minis });
        const otherRec = await DB().getRecord('pg:' + week + ':' + spP.id);
        const chk = e.canConclude(pd, meP.id, saved, CA.schema.mine(otherRec, 'progress', plan.data.coupleId) ? otherRec.data : null);
        if (!chk.ok) { err.textContent = chk.reason; return; }
        await saveProgress(plan, meP.id, { done: true, doneAt: new Date().toISOString() });
        await announce();
        U.render();
      }) }, doneLabel));
    } else {
      kids.push(h('button', { class: 'btn secondary block', type: 'button', id: 'reopen', onclick: guard(async () => {
        const otherRec = await DB().getRecord('pg:' + week + ':' + spP.id);
        const chk = e.canReopen(pd, meP.id, CA.schema.mine(otherRec, 'progress', plan.data.coupleId) ? otherRec.data : null);
        if (!chk.ok) { err.textContent = chk.reason; return; }
        await saveProgress(plan, meP.id, { done: false, doneAt: '' });
        U.render();
      }) }, 'Reabrir a minha parte'));
    }
    if (!hasProgress(data, week)) kids.push(h('p', { style: 'margin-top:12px' }, h('a', { href: '#/tarefas/biblioteca' }, 'Trocar a tarefa desta semana')));
    return h('div', null, kids.filter((k) => k !== undefined));
  }

  // Avisa conquistas novas (estado "visto" fica só neste aparelho).
  async function announce() {
    const U = UI();
    const week = E().weekStart(new Date());
    const data = await loadData();
    const st = computeStats(data, U.state.persons.map((p) => p.id), week);
    const got = st.milestones.filter((m) => m.achieved);
    const seen = (await DB().meta.get('milestonesSeen')) || [];
    const fresh = got.filter((m) => !seen.includes(m.id));
    if (fresh.length) {
      await DB().meta.set('milestonesSeen', got.map((m) => m.id));
      U.toast(fresh.length === 1 ? 'Nova conquista: ' + fresh[0].title : fresh.length + ' novas conquistas. Veja em Tarefas → Conquistas.');
    }
  }

  // ---------- Biblioteca ----------
  async function viewLibrary() {
    const U = UI(), h = U.h, e = E();
    const PH = CA.app.PHASES;
    const cur = U.state.couple.data.phase;
    const phase = lib.phase || cur;
    const list = CA.catalog.TASKS.filter((t) => (phase === 'all' || t.phases.includes(phase)) && (!lib.type || t.type === lib.type) && (!lib.mech || t.mechanic === lib.mech));
    const sel = (id, label, opts, val, on) => {
      const s = h('select', { id, onchange: on }, opts.map(([v, t]) => h('option', { value: v }, t)));
      s.value = val;
      return h('div', { class: 'field' }, h('label', { for: id }, label), s);
    };
    return h('div', null, back('tarefas', 'Tarefas'), h('h1', null, 'Biblioteca'),
      sel('f-ph', 'Fase', [['all', 'Todas as fases']].concat(Object.entries(PH).map(([k, p]) => [k, p.label + (k === cur ? ' (a de vocês)' : '')])), phase, (ev) => { lib.phase = ev.target.value; U.render(); }),
      sel('f-ty', 'Tipo', [['', 'Todos os tipos']].concat(Object.entries(e.TYPES)), lib.type, (ev) => { lib.type = ev.target.value; U.render(); }),
      sel('f-me', 'Como funciona', [['', 'Todas']].concat(Object.entries(e.MECHANICS).map(([k, m]) => [k, m.label])), lib.mech, (ev) => { lib.mech = ev.target.value; U.render(); }),
      h('p', { class: 'muted small' }, list.length + ' tarefa(s)'),
      h('div', { class: 'list' }, list.map((t) => h('a', { class: 'item', href: '#/tarefas/biblioteca/' + t.id },
        h('span', null, h('b', null, t.title), h('br'), h('span', { class: 'muted small' }, e.TYPES[t.type] + ' · ' + e.MECHANICS[t.mechanic].label)), h('span', { 'aria-hidden': 'true' }, '›')))),
      list.length ? null : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, 'Nenhuma tarefa com esses filtros.')));
  }

  async function viewCatalogTask(id) {
    const U = UI(), h = U.h, e = E();
    const t = CA.catalog.TASKS.find((x) => x.id === id);
    if (!t) return h('div', null, back('tarefas/biblioteca', 'Biblioteca'), h('h1', null, 'Tarefa não encontrada'));
    const week = e.weekStart(new Date());
    const data = await loadData();
    const existing = planOf(data, week);
    const same = existing && existing.data.taskKey === 'c:' + t.id;
    const blocked = existing && !same && hasProgress(data, week);
    return h('div', null, back('tarefas/biblioteca', 'Biblioteca'), h('h1', null, t.title), tags(t),
      h('p', null, t.objective), h('p', { class: 'muted small' }, e.MECHANICS[t.mechanic].desc),
      h('h2', null, 'Como fazer'), h('ol', { class: 'howto' }, t.steps.map((s) => h('li', null, s))),
      h('h2', null, 'Mini-ações'), h('ul', null, t.minis.map((m) => h('li', null, m))),
      h('h2', null, 'Palavra'), verseBlock(t), h('h2', null, 'Para conversar'), h('p', null, t.question),
      same ? h('a', { class: 'btn block', href: '#/tarefas/semana' }, 'É a tarefa desta semana. Abrir')
        : blocked ? h('div', { class: 'card warn' }, h('p', { class: 'small', style: 'margin:0' }, 'A tarefa desta semana já tem progresso. Conclua-a ou escolha esta na próxima semana.'))
        : h('button', { class: 'btn block', type: 'button', id: 'choose', onclick: guard(() => startPlan('c:' + t.id)) }, existing ? 'Trocar a tarefa da semana por esta' : 'Escolher para esta semana'));
  }

  // ---------- Tarefas nossas ----------
  async function viewCustomList() {
    const U = UI(), h = U.h, e = E();
    const data = await loadData();
    const week = e.weekStart(new Date());
    const existing = planOf(data, week);
    const blocked = existing && hasProgress(data, week);
    return h('div', null, back('tarefas', 'Tarefas'), h('h1', null, 'Tarefas nossas'),
      h('p', { class: 'muted' }, 'Tarefas criadas por vocês entram no rodízio de escolha e contam para as conquistas.'),
      h('a', { class: 'btn block', href: '#/tarefas/nossas/nova', style: 'margin-bottom:12px' }, 'Criar tarefa'),
      data.customs.length ? null : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, 'Vocês ainda não criaram nenhuma tarefa.')),
      data.customs.map((c) => {
        const k = 'u:' + c.id, same = existing && existing.data.taskKey === k;
        return h('div', { class: 'card' }, h('h3', null, c.data.title), tags(c.data), c.data.objective ? h('p', { class: 'small' }, c.data.objective) : null,
          h('p', { class: 'small muted' }, c.data.minis.length + ' mini-ação(ões)'),
          h('div', { class: 'row' },
            same ? h('a', { class: 'btn secondary', href: '#/tarefas/semana' }, 'Desta semana')
              : h('button', { class: 'btn secondary', type: 'button', disabled: !!blocked, onclick: guard(() => startPlan(k)) }, 'Usar nesta semana'),
            h('a', { class: 'btn secondary', href: '#/tarefas/nossas/' + c.id }, 'Editar'),
            h('button', { class: 'btn danger', type: 'button', onclick: guard(async () => {
              if (!confirm('Excluir a tarefa "' + c.data.title + '"? Semanas já registradas não mudam.')) return;
              await DB().remove(c.id);
              U.toast('Tarefa excluída.');
              U.render();
            }) }, 'Excluir')));
      }));
  }

  async function viewCustomForm(id) {
    const U = UI(), h = U.h, e = E();
    const data = await loadData();
    let rec = null;
    if (id) { rec = data.customs.find((c) => c.id === id) || null; if (!rec) return h('div', null, back('tarefas/nossas', 'Tarefas nossas'), h('h1', null, 'Tarefa não encontrada')); }
    const f = rec ? { title: rec.data.title, type: rec.data.type, mechanic: rec.data.mechanic, objective: rec.data.objective || '', question: rec.data.question || '', minis: rec.data.minis.slice() }
      : { title: '', type: 'comunicacao', mechanic: 'together', objective: '', question: '', minis: [] };
    while (f.minis.length < e.LIMITS.minis) f.minis.push('');
    const err = h('div', { class: 'err', role: 'alert' });
    const typeSel = h('select', { id: 'c-ty', onchange: (ev) => { f.type = ev.target.value; } }, Object.entries(e.TYPES).map(([k, v]) => h('option', { value: k }, v)));
    typeSel.value = f.type;
    return h('div', null, back('tarefas/nossas', 'Tarefas nossas'), h('h1', null, rec ? 'Editar tarefa' : 'Nova tarefa'),
      h('div', { class: 'field' }, h('label', { for: 'c-ti' }, 'Título'), h('input', { id: 'c-ti', type: 'text', maxlength: String(e.LIMITS.title), value: f.title, oninput: (ev) => { f.title = ev.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'c-ty' }, 'Tipo'), typeSel),
      h('h2', null, 'Como funciona'),
      Object.entries(e.MECHANICS).map(([k, m]) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'mech', value: k, checked: f.mechanic === k, onchange: () => { f.mechanic = k; } }), h('span', null, h('b', null, m.label), h('span', { class: 'muted small' }, m.desc)))),
      h('div', { class: 'field' }, h('label', { for: 'c-ob' }, 'Objetivo (opcional)'), h('textarea', { id: 'c-ob', rows: '3', maxlength: String(e.LIMITS.objective), value: f.objective, oninput: (ev) => { f.objective = ev.target.value; } })),
      h('h2', null, 'Mini-ações (de 1 a ' + e.LIMITS.minis + ')'),
      f.minis.map((m, i) => h('div', { class: 'field' }, h('label', { class: 'sr', for: 'c-mi' + i }, 'Mini-ação ' + (i + 1)), h('input', { id: 'c-mi' + i, type: 'text', maxlength: String(e.LIMITS.mini), placeholder: 'Mini-ação ' + (i + 1), value: m, oninput: (ev) => { f.minis[i] = ev.target.value; } }))),
      h('div', { class: 'field' }, h('label', { for: 'c-qu' }, 'Pergunta para conversar (opcional)'), h('input', { id: 'c-qu', type: 'text', maxlength: String(e.LIMITS.question), value: f.question, oninput: (ev) => { f.question = ev.target.value; } })),
      err,
      h('button', { class: 'btn block', type: 'button', id: 'c-save', onclick: guard(async () => {
        const r = e.validateCustom(f);
        if (!r.ok) { err.textContent = Object.values(r.errors).join(' '); return; }
        await DB().put('customtask', Object.assign({ coupleId: U.state.couple.id }, r.clean), rec ? rec.id : undefined);
        U.toast('Tarefa salva.');
        U.go('tarefas/nossas');
      }) }, 'Salvar'));
  }

  // ---------- Histórico e conquistas ----------
  async function viewHistory() {
    const U = UI(), h = U.h, e = E();
    const data = await loadData();
    const ids = U.state.persons.map((p) => p.id);
    const week = e.weekStart(new Date());
    const plans = data.plans.slice().sort((a, b) => (a.data.week < b.data.week ? 1 : -1));
    return h('div', null, back('tarefas', 'Tarefas'), h('h1', null, 'Histórico'),
      plans.length ? null : h('div', { class: 'card soft' }, h('p', { style: 'margin:0' }, 'Nenhuma semana registrada ainda.')),
      plans.map((p) => {
        const w = p.data.week;
        const done = ids.filter((id) => { const x = progOf(data, w, id); return x && x.done; });
        const status = done.length === ids.length ? 'Concluída pelos dois' : w === week ? 'Em andamento' : done.length ? 'Só ' + nameOf(done[0]) + ' concluiu' : 'Não concluída';
        return h('div', { class: 'card' }, h('p', { class: 'small muted', style: 'margin:0' }, e.weekLabel(w)), h('h3', null, p.data.snapshot.title),
          tags(p.data.snapshot), h('span', { class: 'badge' + (done.length === ids.length ? ' ok' : '') }, status));
      }));
  }

  async function viewAchievements() {
    const U = UI(), h = U.h, e = E();
    const data = await loadData();
    const st = computeStats(data, U.state.persons.map((p) => p.id), e.weekStart(new Date()));
    return h('div', null, back('tarefas', 'Tarefas'), h('h1', null, 'Conquistas'),
      h('p', { class: 'muted' }, 'Marcos discretos do caminho de vocês. Sem pontos nem comparações.'),
      h('div', { class: 'card' }, h('div', { class: 'stats' },
        h('div', null, h('b', null, String(st.streak.current)), h('span', { class: 'small muted' }, 'sequência atual')),
        h('div', null, h('b', null, String(st.streak.best)), h('span', { class: 'small muted' }, 'melhor sequência')),
        h('div', null, h('b', null, String(st.completed.length)), h('span', { class: 'small muted' }, 'tarefas')))),
      st.milestones.map((m) => h('div', { class: 'card' + (m.achieved ? '' : ' soft') },
        h('div', { class: 'kv' }, h('b', null, m.title), h('span', { class: 'badge' + (m.achieved ? ' ok' : '') }, m.achieved ? 'conquistada' : m.cur + ' de ' + m.target)),
        h('p', { class: 'small muted', style: 'margin:4px 0 0' }, m.desc + (m.achieved && m.week ? ' · ' + e.weekLabel(m.week) : '')))));
  }

  // ---------- Roteamento e cartão do início ----------
  async function route(r) {
    const h = UI().h;
    if (r === 'tarefas') return viewHome();
    if (r === 'tarefas/semana') return viewWeek();
    if (r === 'tarefas/biblioteca') return viewLibrary();
    if (r.startsWith('tarefas/biblioteca/')) return viewCatalogTask(r.slice('tarefas/biblioteca/'.length));
    if (r === 'tarefas/nossas') return viewCustomList();
    if (r === 'tarefas/nossas/nova') return viewCustomForm(null);
    if (r.startsWith('tarefas/nossas/')) return viewCustomForm(r.slice('tarefas/nossas/'.length));
    if (r === 'tarefas/historico') return viewHistory();
    if (r === 'tarefas/conquistas') return viewAchievements();
    return h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/tarefas' }, 'Ir para Tarefas'));
  }

  async function homeCard() {
    const U = UI(), h = U.h, e = E();
    const now = new Date(), week = e.weekStart(now);
    const data = await loadData();
    const ids = U.state.persons.map((p) => p.id);
    const meP = U.me();
    if (!meP) return null;
    const plan = planOf(data, week);
    const st = computeStats(data, ids, week);
    const streakLine = st.streak.current ? h('p', { class: 'small muted', style: 'margin:8px 0 0' }, st.streak.current + (st.streak.current === 1 ? ' semana seguida' : ' semanas seguidas') + (st.streak.pending ? ' (continua se concluírem esta semana)' : '')) : null;
    if (!plan) {
      return h('div', { class: 'card' }, h('span', { class: 'badge' }, 'Tarefa da semana'), h('h3', { style: 'margin-top:8px' }, 'Escolham a tarefa desta semana'),
        h('p', { class: 'muted small' }, 'Uma sugestão está esperando por vocês.'), h('a', { class: 'btn block', href: '#/tarefas' }, 'Ver sugestão'), streakLine);
    }
    const prog = progMap(data, week, ids);
    const hidden = e.isHiddenFrom(plan.data, meP.id, prog);
    const mine = prog[meP.id];
    const total = plan.data.snapshot.minis.length;
    const owns = e.ownsMinis(plan.data, meP.id);
    const doneCount = e.normMinis(mine && mine.minis, total).filter(Boolean).length;
    const act = hidden ? null : e.todayAction(plan.data, meP.id, mine, now, CA.catalog.GESTOS);
    return h('div', { class: 'card' }, h('span', { class: 'badge ok' }, 'Tarefa da semana'),
      h('h3', { style: 'margin-top:8px' }, e.titleFor(plan.data, meP.id, prog)),
      hidden ? h('p', { class: 'muted small' }, nameOf(plan.data.giverId) + ' está preparando uma surpresa para você.')
        : h('div', null, owns ? progressBar(doneCount, total) : null,
          owns ? h('p', { class: 'small muted', style: 'margin:6px 0 10px' }, doneCount + ' de ' + total + ' mini-ações feitas') : null,
          act ? h('div', { class: 'card soft', style: 'margin:0 0 12px' }, h('span', { class: 'small muted' }, act.kind === 'mini' ? (act.overdue ? 'Mini-ação atrasada' : 'Mini-ação de hoje') : 'Gesto de hoje'), h('p', { style: 'margin:4px 0 0' }, act.text)) : null),
      h('a', { class: 'btn block', href: '#/tarefas/semana' }, 'Abrir a tarefa'), streakLine);
  }

  CA.tasksView = { route, homeCard, startPlan, loadData, computeStats };
})(globalThis);
