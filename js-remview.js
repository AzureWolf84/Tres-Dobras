/* Telas dos lembretes (Etapa 6): configuração e arquivo .ics, e o cartão de avisos da tela inicial. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const UI = () => CA.ui;
  const DB = () => CA.db;
  const R = () => CA.reminders;
  const KEY = 'reminders'; // meta do aparelho: nunca entra em backup nem em sincronização

  const guard = (fn) => async (ev) => { try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); } };
  const back = (href, label) => UI().h('p', null, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const when = (ms) => new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  async function load() { return R().normalize(await DB().meta.get(KEY)); }
  async function save(s) { await DB().meta.set(KEY, s); }

  // Endereço do aplicativo para o link dentro do evento (só quando está publicado em http/https).
  function appUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    return location.origin + location.pathname.replace(/[^/]*$/, '');
  }

  function download(text, name) {
    const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = UI().h('a', { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  // ---------- tela: Lembretes ----------
  async function viewReminders() {
    const U = UI(), h = U.h;
    const cur = await load();
    const f = JSON.parse(JSON.stringify({ devotional: cur.devotional, task: cur.task, backup: cur.backup, notices: cur.notices }));
    const err = h('div', { class: 'err', role: 'alert' });
    const kindErr = {};
    ['devotional', 'task', 'backup'].forEach((k) => { kindErr[k] = h('div', { class: 'err', role: 'alert' }); });

    const timeField = (id, kind, label) => {
      const input = h('input', { id, type: 'time', value: f[kind].time, disabled: !f[kind].on, oninput: (e) => { f[kind].time = e.target.value; } });
      return { input, el: h('div', { class: 'field' }, h('label', { for: id }, label), input) };
    };
    const onBox = (id, kind, title, desc, inputs) => h('label', { class: 'opt', for: id },
      h('input', { id, type: 'checkbox', checked: f[kind].on, onchange: (e) => { f[kind].on = e.target.checked; inputs.forEach((i) => { i.disabled = !f[kind].on; }); } }),
      h('span', null, h('b', null, title), h('span', { class: 'muted small' }, desc)));

    const dv = timeField('rm-dev-time', 'devotional', 'Horário do devocional');
    const dvBox = onBox('rm-dev-on', 'devotional', 'Devocional diário', 'Todos os dias, no horário escolhido.', [dv.input]);

    const tt = timeField('rm-task-time', 'task', 'Horário');
    const taskDay = h('select', { id: 'rm-task-day', disabled: !f.task.on, onchange: (e) => { f.task.day = Number(e.target.value); } }, R().DAY_NAMES.map((n, i) => h('option', { value: String(i) }, n.charAt(0).toUpperCase() + n.slice(1))));
    taskDay.value = String(f.task.day);
    const tkBox = onBox('rm-task-on', 'task', 'Tarefa da semana', 'Uma vez por semana, para começar a tarefa.', [tt.input, taskDay]);

    const bt = timeField('rm-bk-time', 'backup', 'Horário');
    const bkDay = h('select', { id: 'rm-bk-day', disabled: !f.backup.on, onchange: (e) => { f.backup.day = Number(e.target.value); } }, Array.from({ length: 28 }, (_, i) => h('option', { value: String(i + 1) }, 'Dia ' + (i + 1))));
    bkDay.value = String(f.backup.day);
    const bkBox = onBox('rm-bk-on', 'backup', 'Backup mensal', 'Uma vez por mês, para lembrar de gerar o backup.', [bt.input, bkDay]);

    const noticeBox = (id, key, title, desc) => h('label', { class: 'opt', for: id },
      h('input', { id, type: 'checkbox', checked: f.notices[key], onchange: (e) => { f.notices[key] = e.target.checked; } }),
      h('span', null, h('b', null, title), h('span', { class: 'muted small' }, desc)));

    async function persist(extra) {
      const v = R().validateSettings(f);
      ['devotional', 'task', 'backup'].forEach((k) => { kindErr[k].textContent = v.errors[k] || ''; });
      if (!v.ok) return null;
      const latest = await load();
      const next = Object.assign({}, v.clean, { seq: latest.seq, lastIcsAt: latest.lastIcsAt, snooze: latest.snooze }, extra || {});
      await save(next);
      return next;
    }

    return h('div', null, back('mais', 'Mais'), h('h1', null, 'Lembretes'),
      h('p', { class: 'muted' }, 'Dois jeitos de não esquecer: eventos no seu aplicativo de agenda, com alarme, e avisos discretos na tela inicial. Os horários valem só para este aparelho.'),
      h('h2', null, 'Arquivo de agenda (.ics)'),
      h('div', { class: 'card' }, dvBox, dv.el, kindErr.devotional),
      h('div', { class: 'card' }, tkBox, h('div', { class: 'field' }, h('label', { for: 'rm-task-day' }, 'Dia da semana'), taskDay), tt.el, kindErr.task),
      h('div', { class: 'card' }, bkBox, h('div', { class: 'field' }, h('label', { for: 'rm-bk-day' }, 'Dia do mês'), bkDay), bt.el, kindErr.backup),
      h('h2', null, 'Avisos na tela inicial'),
      h('p', { class: 'muted small' }, 'Aparecem de forma discreta, só quando há algo pendente, e podem ser adiados.'),
      noticeBox('rm-n-dev', 'devotional', 'Devocional de hoje pendente', 'Depois do horário do devocional (ou das 18h, se o lembrete estiver desligado).'),
      noticeBox('rm-n-task', 'task', 'Tarefa da semana pendente', 'A partir de quinta-feira, se a tarefa não foi escolhida ou a sua parte não foi concluída.'),
      noticeBox('rm-n-bk', 'backup', 'Backup atrasado', 'Mais de 30 dias desde o último backup, ou 7 dias de uso sem nenhum.'),
      err,
      h('button', { class: 'btn secondary block', type: 'button', id: 'rm-save', onclick: guard(async () => {
        err.textContent = '';
        const s = await persist();
        if (s) U.toast('Lembretes salvos.');
      }) }, 'Salvar'),
      h('button', { class: 'btn block', type: 'button', id: 'rm-ics', style: 'margin-top:10px', onclick: guard(async () => {
        err.textContent = '';
        const st = U.state, v = R().validateSettings(f);
        ['devotional', 'task', 'backup'].forEach((k) => { kindErr[k].textContent = v.errors[k] || ''; });
        if (!v.ok) return;
        if (!['devotional', 'task', 'backup'].some((k) => v.clean[k].on)) { err.textContent = 'Ative ao menos um lembrete para gerar o arquivo.'; return; }
        const latest = await load(), seq = latest.seq + 1;
        const out = R().buildICS({ settings: Object.assign({}, v.clean, { seq }), coupleId: st.couple.id, names: st.persons.map((p) => p.data.name), appUrl: appUrl(), now: new Date(), seq });
        download(out.text, 'tres-dobras-lembretes.ics');
        await persist({ seq, lastIcsAt: Date.now() });
        U.toast('Arquivo gerado com ' + out.count + (out.count === 1 ? ' lembrete.' : ' lembretes.'));
        setTimeout(() => U.render(), 800);
      }) }, 'Baixar arquivo de lembretes (.ics)'),
      cur.lastIcsAt ? h('p', { class: 'small muted', style: 'margin:8px 0 0', id: 'rm-last' }, 'Último arquivo gerado em ' + when(cur.lastIcsAt) + '.') : null,
      h('h2', null, 'Como importar no Google Agenda'),
      h('ol', { class: 'howto' }, R().SETUP_STEPS.map((t) => h('li', null, t))),
      h('details', { class: 'card' }, h('summary', null, 'O alarme não tocou?'), h('p', { class: 'small', style: 'margin:0' }, R().ALARM_HELP)));
  }

  // ---------- cartão da tela inicial ----------
  async function taskState() {
    const U = UI(), e = CA.engine, meP = U.me();
    const data = await CA.tasksView.loadData();
    const week = e.weekStart(new Date());
    const plan = data.plans.find((p) => p.data.week === week);
    if (!plan) return 'none';
    const progOf = (id) => { const r = data.progs.find((p) => p.data.week === week && p.data.personId === id); return r ? r.data : null; };
    const prog = Object.fromEntries(U.state.persons.map((p) => [p.id, progOf(p.id)]));
    if (e.isHiddenFrom(plan.data, meP.id, prog)) return 'wait'; // surpresa ainda não entregue: não há o que fazer
    return prog[meP.id] && prog[meP.id].done ? 'done' : 'pending';
  }

  async function homeCard() {
    const U = UI(), h = U.h, meP = U.me();
    if (!meP) return null;
    const s = await load(), now = new Date(), today = CA.util.todayISO(now);
    const all = await CA.spiritView.loadAll();
    const lastBackup = Date.parse((await DB().meta.get('lastBackupAt')) || '');
    const list = R().computeNotices({
      settings: s,
      devotionalRead: all.devlog.some((r) => r.data.date === today && r.data.personId === meP.id),
      taskState: await taskState(),
      lastBackupAt: Number.isFinite(lastBackup) ? lastBackup : 0,
      dataSince: U.state.couple.createdAt
    }, now);
    if (!list.length) return null;
    return h('div', { class: 'card soft', id: 'rm-home' }, h('span', { class: 'badge' }, 'Lembretes'),
      list.map((n) => h('div', { class: 'notice', 'data-kind': n.kind },
        h('p', { class: 'small', style: 'margin:8px 0 6px' }, n.text),
        h('div', { class: 'row' },
          h('a', { class: 'chip', href: n.href }, n.action),
          h('button', { class: 'chip', type: 'button', id: 'rm-snooze-' + n.kind, onclick: guard(async () => {
            const latest = await load();
            latest.snooze = Object.assign({}, latest.snooze, { [n.kind]: R().snoozeUntil(n.kind, new Date()) });
            await save(latest);
            U.render();
          }) }, n.kind === 'backup' ? 'Adiar por 7 dias' : 'Adiar até amanhã')))));
  }

  async function route(r) {
    const h = UI().h;
    if (r === 'mais/lembretes') return viewReminders();
    return h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/mais/lembretes' }, 'Ir para Lembretes'));
  }

  CA.remView = { route, homeCard, load, save, appUrl };
})(globalThis);
