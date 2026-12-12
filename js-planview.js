/* Telas dos planos de 7, 21 e 40 dias (Etapa 7). Registros do casal: planrun (plano iniciado) e planlog (dia lido por pessoa). */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const UI = () => CA.ui;
  const DB = () => CA.db;
  const P = () => CA.plans;
  const B = () => CA.bible;
  const Ut = () => CA.util;

  const guard = (fn) => async (ev) => { try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); } };
  const back = (href, label) => UI().h('p', null, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const ids = () => UI().state.persons.map((p) => p.id);
  const today = () => Ut().todayISO();
  const runId = (planId) => 'pr:' + UI().state.couple.id + ':' + planId;
  const logId = (planId, round, day, pid) => 'pl:' + UI().state.couple.id + ':' + planId + ':' + round + ':' + day + ':' + pid;

  async function load() {
    const cid = UI().state.couple.id;
    const [runs, logs] = await Promise.all([DB().list('planrun'), DB().list('planlog')]);
    return { runs: runs.filter((r) => CA.schema.mine(r, 'planrun', cid)), logs: logs.filter((r) => CA.schema.mine(r, 'planlog', cid)) };
  }
  const stateOf = (plan, data) => P().progress(plan, data.runs.find((r) => r.data.planId === plan.id) || null, data.logs, ids());

  function bar(done, total) {
    const h = UI().h;
    return h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(done) }, h('i', { style: 'width:' + (total ? Math.round((done / total) * 100) : 0) + '%' }));
  }

  const statusText = (st, plan) => (!st.started ? 'Não iniciado' : st.done ? 'Concluído' : 'Dia ' + st.cur + ' de ' + plan.days + ' · ' + st.completed + ' concluído(s) pelos dois');

  async function viewList() {
    const U = UI(), h = U.h;
    const data = await load();
    return h('div', null, back('espiritual', 'Vida espiritual'), h('h1', null, 'Planos de 7, 21 e 40 dias'),
      h('p', { class: 'muted' }, 'Jornadas curtas e temáticas para fazer a dois: um capítulo para ler, um versículo, um texto breve e uma pergunta para conversar.'),
      P().LIST.map((plan) => {
        const st = stateOf(plan, data);
        return h('a', { class: 'card entry', href: '#/espiritual/planos/' + plan.id, id: 'plan-' + plan.id },
          h('div', { class: 'kv' }, h('h3', { style: 'margin:0' }, plan.title), h('span', { class: 'badge' + (st.done ? ' ok' : '') }, plan.days + ' dias')),
          h('p', { class: 'small muted', style: 'margin:6px 0' }, plan.desc),
          st.started ? bar(st.completed, plan.days) : null,
          h('p', { class: 'small', style: 'margin:6px 0 0' }, statusText(st, plan)));
      }));
  }

  async function viewPlan(planId) {
    const U = UI(), h = U.h;
    const plan = P().byId(planId);
    if (!plan) return h('div', null, back('espiritual/planos', 'Planos'), h('h1', null, 'Plano não encontrado'));
    const data = await load(), st = stateOf(plan, data), meP = U.me();
    const kids = [back('espiritual/planos', 'Planos'), h('h1', null, plan.title), h('p', { class: 'muted' }, plan.desc)];
    if (!st.started) {
      kids.push(h('div', { class: 'card' }, h('p', null, 'São ' + plan.days + ' dias. Não há pressa: o plano segue o ritmo de vocês e continua de onde pararam.'),
        h('button', { class: 'btn block', type: 'button', id: 'pl-start', onclick: guard(async () => {
          await DB().put('planrun', { coupleId: U.state.couple.id, planId: plan.id, round: 1, startDate: today() }, runId(plan.id));
          UI().render();
        }) }, 'Começar o plano de ' + plan.days + ' dias')));
      const first = plan.items.slice(0, 3);
      kids.push(h('h2', null, 'Os primeiros dias'), h('div', { class: 'list' }, first.map((it) => h('div', { class: 'item' }, h('span', null, h('b', null, 'Dia ' + it.day + ' · ' + it.title), h('br'), h('span', { class: 'muted small' }, it.ref))))));
      return h('div', null, kids);
    }
    if (st.done) kids.push(h('div', { class: 'card hero' }, h('h3', null, 'Plano concluído'), h('p', { class: 'small', style: 'margin:0' }, 'Vocês completaram os ' + plan.days + ' dias juntos. Que o que aprenderam continue na rotina da casa.')));
    else {
      const it = plan.items[st.cur - 1];
      kids.push(h('div', { class: 'card' }, h('span', { class: 'badge ok' }, 'Próximo dia'), h('h2', { style: 'margin-top:8px' }, 'Dia ' + it.day + ' · ' + it.title),
        h('p', { class: 'muted small' }, 'Leitura: ' + it.read + ' · Versículo: ' + it.ref),
        h('a', { class: 'btn block', href: '#/espiritual/planos/' + plan.id + '/' + it.day, id: 'pl-next' }, 'Abrir o dia ' + it.day)));
    }
    kids.push(h('div', { class: 'card' }, h('div', { class: 'kv' }, h('span', null, 'Dias concluídos pelos dois'), h('b', { id: 'pl-count' }, st.completed + ' de ' + plan.days)), bar(st.completed, plan.days)));
    const cell = (d) => h('a', { class: 'daycell' + (st.both(d) ? ' full' : st.set.has(d + ':' + meP.id) ? ' mine' : '') + (d === st.cur ? ' now' : ''), href: '#/espiritual/planos/' + plan.id + '/' + d, 'aria-label': 'Dia ' + d + ', ' + plan.items[d - 1].title }, (st.both(d) ? '✓ ' : st.set.has(d + ':' + meP.id) ? '• ' : '') + d);
    if (plan.blocks) plan.blocks.forEach((b) => kids.push(h('h2', null, b.title), h('div', { class: 'daygrid' }, plan.items.filter((x) => x.day >= b.from && x.day <= b.to).map((x) => cell(x.day)))));
    else kids.push(h('div', { class: 'daygrid', style: 'margin-top:12px' }, plan.items.map((x) => cell(x.day))));
    kids.push(h('p', { class: 'muted small' }, '✓ lido pelos dois · • lido só por você'));
    kids.push(h('button', { class: 'btn danger block', type: 'button', id: 'pl-restart', onclick: guard(async () => {
      if (!confirm('Recomeçar este plano do dia 1? O progresso atual deixa de contar.')) return;
      await DB().put('planrun', { coupleId: U.state.couple.id, planId: plan.id, round: st.round + 1, startDate: today() }, runId(plan.id));
      UI().render();
    }) }, 'Recomeçar o plano'));
    return h('div', null, kids);
  }

  async function viewDay(planId, n) {
    const U = UI(), h = U.h;
    const plan = P().byId(planId), day = Number(n);
    if (!plan || !Number.isInteger(day) || day < 1 || day > plan.days) return h('div', null, back('espiritual/planos', 'Planos'), h('h1', null, 'Dia não encontrado'));
    const data = await load(), st = stateOf(plan, data);
    if (!st.started) return h('div', null, back('espiritual/planos/' + plan.id, plan.title), h('h1', null, 'Plano não iniciado'), h('a', { class: 'btn', href: '#/espiritual/planos/' + plan.id }, 'Começar o plano'));
    const it = plan.items[day - 1], blk = P().blockOf(plan, day), meP = U.me(), spP = U.spouse();
    const mineDone = st.set.has(day + ':' + meP.id), otherDone = !!spP && st.set.has(day + ':' + spP.id);
    const chapter = B().chapterVerses(it.read);
    return h('div', null, back('espiritual/planos/' + plan.id, plan.title),
      h('p', { class: 'muted small' }, 'Dia ' + day + ' de ' + plan.days + (blk ? ' · ' + blk.title : '')),
      h('h1', null, it.title),
      h('h2', null, 'Leia'),
      chapter ? h('div', { class: 'verse-box' }, h('details', null, h('summary', null, it.read + ' (da sua Bíblia importada)'), chapter.map((v) => h('p', { style: 'margin:6px 0' }, h('sup', null, String(v.n)), ' ', v.t))))
        : h('p', null, h('b', null, it.read), ' · ', h('a', { href: B().link(it.read), target: '_blank', rel: 'noopener noreferrer' }, 'abrir o capítulo (navegador)')),
      h('h2', null, 'Versículo do dia'), B().verseEl(it.ref, { noLink: true }),
      h('h2', null, 'Para refletir'), h('p', null, it.text),
      h('h2', null, 'Para conversar'), h('p', null, it.question),
      h('div', { class: 'card' }, h('h3', null, 'Andamento'),
        h('div', { class: 'kv' }, h('span', null, meP.data.name + ' (você)'), h('b', null, mineDone ? 'concluiu' : 'ainda não concluiu')),
        spP ? h('div', { class: 'kv' }, h('span', null, spP.data.name), h('b', null, otherDone ? 'concluiu' : 'ainda não concluiu')) : null),
      mineDone
        ? h('button', { class: 'btn secondary block', type: 'button', id: 'pd-undo', onclick: guard(async () => { await DB().remove(logId(plan.id, st.round, day, meP.id)); UI().render(); }) }, 'Desmarcar a minha leitura')
        : h('button', { class: 'btn block', type: 'button', id: 'pd-done', onclick: guard(async () => {
          await DB().put('planlog', { coupleId: U.state.couple.id, planId: plan.id, round: st.round, day, personId: meP.id, date: today() }, logId(plan.id, st.round, day, meP.id));
          UI().render();
        }) }, 'Concluí este dia'),
      h('div', { class: 'row', style: 'margin-top:12px' },
        day > 1 ? h('a', { class: 'btn secondary', href: '#/espiritual/planos/' + plan.id + '/' + (day - 1) }, '‹ Dia anterior') : null,
        day < plan.days ? h('a', { class: 'btn secondary', href: '#/espiritual/planos/' + plan.id + '/' + (day + 1) }, 'Próximo dia ›') : null));
  }

  async function summary() {
    const data = await load();
    const states = P().LIST.map((p) => ({ plan: p, st: stateOf(p, data) }));
    const running = states.filter((x) => x.st.started && !x.st.done).length, done = states.filter((x) => x.st.done).length;
    return running ? running + ' em andamento' : done ? done + ' concluído(s)' : 'Jornadas temáticas para fazer a dois';
  }

  async function route(r) {
    const h = UI().h;
    const [, , a, b] = r.split('/');
    if (!a) return viewList();
    return b ? viewDay(a, b) : viewPlan(a);
  }

  CA.planView = { route, summary };
})(globalThis);
