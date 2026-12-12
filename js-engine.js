/* Regras puras das tarefas: semanas, sugestão, mecânicas, sequências e conquistas. Sem DOM, sem banco. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const DAY = 86400000;

  const TYPES = {
    comunicacao: 'Comunicação', tempo: 'Tempo de qualidade', servico: 'Serviço mútuo', financas: 'Finanças',
    emocional: 'Intimidade emocional', saude: 'Saúde e bem-estar', sonhos: 'Sonhos e planejamento',
    conjugal: 'Intimidade conjugal', familia: 'Família e filhos'
  };
  const MECHANICS = {
    together: { label: 'Juntos', desc: 'Feita a dois. Cada um confirma a sua parte ao concluir.' },
    individual: { label: 'Individual, com revelação', desc: 'Cada um responde por conta própria. As respostas só aparecem quando os dois concluírem.' },
    surprise: { label: 'Surpresa', desc: 'Um surpreende o outro. O conteúdo fica oculto na tela até a surpresa ser entregue.' }
  };
  const DAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const LIMITS = { title: 80, objective: 300, mini: 120, question: 200, note: 2000, minis: 5 };

  const pad = (n) => String(n).padStart(2, '0');
  const keyFromUTC = (ms) => { const d = new Date(ms); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  const keyToUTC = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const addDays = (key, n) => keyFromUTC(keyToUTC(key) + n * DAY);
  const localKey = (date) => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  const dayIndex = (date) => (date.getDay() + 6) % 7; // 0 = segunda
  const weekStart = (date) => addDays(localKey(date), -dayIndex(date)); // semana começa na segunda
  const weekIndex = (key) => Math.floor(keyToUTC(key) / (7 * DAY));
  const dayNumber = (date) => Math.floor(keyToUTC(localKey(date)) / DAY);
  const dm = (key) => key.slice(8, 10) + '/' + key.slice(5, 7);
  const weekLabel = (week) => 'Semana de ' + dm(week) + ' a ' + dm(addDays(week, 6));

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Dias da semana (0..6) em que cada mini-ação é sugerida, espalhadas de segunda a domingo.
  function miniSchedule(n) {
    if (n <= 0) return [];
    if (n === 1) return [0];
    return Array.from({ length: n }, (_, i) => Math.round((i * 6) / (n - 1)));
  }

  function normMinis(arr, n) {
    return Array.from({ length: n }, (_, i) => !!(arr && arr[i]));
  }

  // ---- tarefas / snapshot ----
  function snapshotOf(task, key) {
    return {
      key, title: task.title, type: task.type, mechanic: task.mechanic,
      objective: task.objective || '', steps: (task.steps || []).slice(), minis: (task.minis || []).slice(),
      verse: task.verse ? { ref: task.verse.ref, theme: task.verse.theme } : null, question: task.question || ''
    };
  }

  function customToTask(rec) {
    const d = rec.data;
    return { id: rec.id, title: d.title, type: d.type, mechanic: d.mechanic, objective: d.objective || '', steps: [], minis: d.minis || [], verse: null, question: d.question || '' };
  }

  function validateCustom(input) {
    const errors = {};
    const s = (v) => String(v === undefined || v === null ? '' : v).trim();
    const title = s(input.title);
    if (!title) errors.title = 'Dê um título à tarefa.';
    else if (title.length > LIMITS.title) errors.title = 'O título pode ter até ' + LIMITS.title + ' caracteres.';
    const type = s(input.type);
    if (!TYPES[type]) errors.type = 'Escolha um tipo.';
    const mechanic = s(input.mechanic);
    if (!MECHANICS[mechanic]) errors.mechanic = 'Escolha como a tarefa funciona.';
    const objective = s(input.objective);
    if (objective.length > LIMITS.objective) errors.objective = 'O objetivo pode ter até ' + LIMITS.objective + ' caracteres.';
    const question = s(input.question);
    if (question.length > LIMITS.question) errors.question = 'A pergunta pode ter até ' + LIMITS.question + ' caracteres.';
    const minis = (Array.isArray(input.minis) ? input.minis : []).map(s).filter(Boolean);
    if (minis.length < 1) errors.minis = 'Informe ao menos uma mini-ação.';
    else if (minis.length > LIMITS.minis) errors.minis = 'No máximo ' + LIMITS.minis + ' mini-ações.';
    else if (minis.some((m) => m.length > LIMITS.mini)) errors.minis = 'Cada mini-ação pode ter até ' + LIMITS.mini + ' caracteres.';
    return { ok: Object.keys(errors).length === 0, errors, clean: { title, type, mechanic, objective, minis, question } };
  }

  // ---- sugestão determinística ----
  function suggestTask(catalog, ctx) {
    const hist = (ctx.history || []).filter((x) => x.week < ctx.week);
    let cands = catalog.filter((t) => t.phases.includes(ctx.phase));
    if (hist.length < 3) cands = cands.filter((t) => t.type !== 'conjugal' && t.type !== 'financas'); // começo mais leve
    if (!cands.length) return null;
    const wi = weekIndex(ctx.week);
    const lastTask = new Map(), lastType = new Map();
    for (const h of hist) {
      const hw = weekIndex(h.week);
      if (!lastTask.has(h.taskKey) || lastTask.get(h.taskKey) < hw) lastTask.set(h.taskKey, hw);
      if (h.type && (!lastType.has(h.type) || lastType.get(h.type) < hw)) lastType.set(h.type, hw);
    }
    const ago = (m, k) => (m.has(k) ? wi - m.get(k) : Infinity);
    const rows = cands.map((t) => ({ t, typeAgo: ago(lastType, t.type), taskAgo: ago(lastTask, 'c:' + t.id), tie: hash((ctx.seed || '') + '|' + ctx.week + '|' + t.id) }));
    const cmp = (a, b) => (a === b ? 0 : a > b ? -1 : 1); // maior primeiro (Infinity incluído)
    // 1º tarefas inéditas, 2º tipo menos recente, 3º tarefa menos recente, 4º desempate determinístico
    const fresh = (r) => (r.taskAgo === Infinity ? 1 : 0);
    rows.sort((a, b) => cmp(fresh(a), fresh(b)) || cmp(a.typeAgo, b.typeAgo) || cmp(a.taskAgo, b.taskAgo) || a.tie - b.tie);
    return rows[0].t;
  }

  function giverDefault(week, persons) {
    const ps = persons.slice().sort((a, b) => a.order - b.order);
    return ps[weekIndex(week) % 2].id;
  }

  // ---- mecânicas ----
  const ownsMinis = (plan, personId) => plan.snapshot.mechanic !== 'surprise' || plan.giverId === personId;
  const hasNote = (p) => !!(p && String(p.note || '').trim());
  const hasProgressData = (p) => !!(p && ((p.minis || []).some(Boolean) || hasNote(p) || p.done));

  function personStatus(p) {
    if (p && p.done) return 'done';
    return hasProgressData(p) ? 'doing' : 'none';
  }

  function isHiddenFrom(plan, viewerId, prog) {
    if (plan.snapshot.mechanic !== 'surprise' || plan.giverId === viewerId) return false;
    const gp = prog[plan.giverId];
    return !(gp && gp.done);
  }

  function titleFor(plan, viewerId, prog) {
    return isHiddenFrom(plan, viewerId, prog) ? 'Surpresa da semana' : plan.snapshot.title;
  }

  function canConclude(plan, personId, mine, other) {
    const mech = plan.snapshot.mechanic;
    if (mech === 'individual' && !hasNote(mine)) return { ok: false, reason: 'Escreva a sua resposta antes de concluir.' };
    if (mech === 'surprise') {
      if (plan.giverId === personId) {
        if (!hasNote(mine)) return { ok: false, reason: 'Descreva o que você preparou antes de marcar como entregue.' };
      } else if (!(other && other.done)) {
        return { ok: false, reason: 'Aguarde a entrega da surpresa para confirmar o recebimento.' };
      }
    }
    return { ok: true, reason: '' };
  }

  function canReopen(plan, personId, other) {
    if (plan.snapshot.mechanic === 'surprise' && plan.giverId === personId && other && other.done) {
      return { ok: false, reason: 'Quem recebeu a surpresa já confirmou o recebimento.' };
    }
    return { ok: true, reason: '' };
  }

  // Regras de visibilidade das anotações (ocultação apenas visual; ver R12).
  function visibleNote(plan, viewerId, authorId, prog) {
    if (viewerId === authorId) return { visible: true, reason: '' };
    const mech = plan.snapshot.mechanic;
    const a = prog[authorId], v = prog[viewerId];
    if (mech === 'individual') {
      const ok = !!(a && a.done && v && v.done);
      return { visible: ok, reason: ok ? '' : 'A resposta do seu cônjuge aparece quando os dois concluírem.' };
    }
    if (mech === 'surprise' && plan.giverId === authorId) {
      const ok = !!(a && a.done);
      return { visible: ok, reason: ok ? '' : 'Surpresa! Os detalhes aparecem quando ela for entregue.' };
    }
    return { visible: true, reason: '' };
  }

  // Ação do dia para uma pessoa: a primeira mini-ação pendente já agendada (ou atrasada) ou um gesto curto.
  function todayAction(plan, personId, mine, date, gestos) {
    const gesto = { kind: 'gesto', text: gestos[dayNumber(date) % gestos.length] };
    if (!ownsMinis(plan, personId) || (mine && mine.done)) return gesto;
    const minis = plan.snapshot.minis, sched = miniSchedule(minis.length), checks = normMinis(mine && mine.minis, minis.length);
    const idx = dayIndex(date);
    for (let i = 0; i < minis.length; i++) {
      if (!checks[i] && sched[i] <= idx) return { kind: 'mini', index: i, text: minis[i], day: sched[i], overdue: sched[i] < idx };
    }
    return gesto;
  }

  // ---- sequências e conquistas ----
  function computeStreaks(completedWeeks, currentWeek) {
    const set = completedWeeks instanceof Set ? completedWeeks : new Set(completedWeeks);
    const sorted = Array.from(set).sort();
    let best = 0, run = 0, prev = null;
    for (const w of sorted) {
      run = prev && addDays(prev, 7) === w ? run + 1 : 1;
      if (run > best) best = run;
      prev = w;
    }
    let cursor = set.has(currentWeek) ? currentWeek : addDays(currentWeek, -7);
    let current = 0;
    while (set.has(cursor)) { current++; cursor = addDays(cursor, -7); }
    return { current, best, pending: !set.has(currentWeek) && current > 0 };
  }

  const MILESTONE_DEFS = [
    { id: 'tasks_1', kind: 'tasks', n: 1, title: 'Primeira tarefa concluída', desc: 'Concluir a primeira tarefa da semana a dois.' },
    { id: 'tasks_5', kind: 'tasks', n: 5, title: '5 tarefas concluídas', desc: 'Concluir 5 tarefas da semana.' },
    { id: 'tasks_10', kind: 'tasks', n: 10, title: '10 tarefas concluídas', desc: 'Concluir 10 tarefas da semana.' },
    { id: 'tasks_25', kind: 'tasks', n: 25, title: '25 tarefas concluídas', desc: 'Concluir 25 tarefas da semana.' },
    { id: 'tasks_50', kind: 'tasks', n: 50, title: '50 tarefas concluídas', desc: 'Concluir 50 tarefas da semana.' },
    { id: 'streak_2', kind: 'streak', n: 2, title: '2 semanas seguidas', desc: 'Concluir a tarefa em 2 semanas consecutivas.' },
    { id: 'streak_4', kind: 'streak', n: 4, title: '4 semanas seguidas', desc: 'Concluir a tarefa em 4 semanas consecutivas.' },
    { id: 'streak_8', kind: 'streak', n: 8, title: '8 semanas seguidas', desc: 'Concluir a tarefa em 8 semanas consecutivas.' },
    { id: 'streak_12', kind: 'streak', n: 12, title: '12 semanas seguidas', desc: 'Concluir a tarefa em 12 semanas consecutivas.' },
    { id: 'streak_26', kind: 'streak', n: 26, title: '26 semanas seguidas', desc: 'Meio ano de semanas consecutivas.' },
    { id: 'streak_52', kind: 'streak', n: 52, title: '52 semanas seguidas', desc: 'Um ano de semanas consecutivas.' },
    { id: 'types_9', kind: 'types', n: 9, title: 'Os 9 tipos de tarefa', desc: 'Concluir ao menos uma tarefa de cada um dos 9 tipos.' },
    { id: 'surprise_1', kind: 'surprise', n: 1, title: 'Primeira surpresa', desc: 'Concluir uma tarefa de surpresa.' },
    { id: 'custom_1', kind: 'custom', n: 1, title: 'Tarefa própria', desc: 'Concluir uma tarefa criada por vocês.' },
    { id: 'minis_25', kind: 'minis', n: 25, title: '25 mini-ações', desc: 'Marcar 25 mini-ações como feitas.' },
    { id: 'minis_100', kind: 'minis', n: 100, title: '100 mini-ações', desc: 'Marcar 100 mini-ações como feitas.' }
  ];

  // completed: [{week, type, mechanic, taskKey}]
  function milestones(ctx) {
    const comp = (ctx.completed || []).slice().sort((a, b) => (a.week < b.week ? -1 : a.week > b.week ? 1 : 0));
    const minisChecked = ctx.minisChecked || 0;
    // semana em que cada sequência foi atingida
    const streakAt = {};
    let run = 0, prev = null;
    for (const c of comp) {
      run = prev && addDays(prev, 7) === c.week ? run + 1 : (prev === c.week ? run : 1);
      prev = c.week;
      if (!(run in streakAt)) streakAt[run] = c.week;
    }
    const best = Object.keys(streakAt).reduce((m, k) => Math.max(m, +k), 0);
    const seenTypes = new Set();
    let typesWeek = null;
    for (const c of comp) { seenTypes.add(c.type); if (seenTypes.size >= 9 && !typesWeek) typesWeek = c.week; }
    return MILESTONE_DEFS.map((d) => {
      let cur = 0, week = null;
      if (d.kind === 'tasks') { cur = comp.length; if (cur >= d.n) week = comp[d.n - 1].week; }
      else if (d.kind === 'streak') { cur = best; if (cur >= d.n) week = streakAt[d.n]; }
      else if (d.kind === 'types') { cur = seenTypes.size; week = typesWeek; }
      else if (d.kind === 'surprise') { const f = comp.find((c) => c.mechanic === 'surprise'); cur = comp.filter((c) => c.mechanic === 'surprise').length; week = f ? f.week : null; }
      else if (d.kind === 'custom') { const list = comp.filter((c) => String(c.taskKey).startsWith('u:')); cur = list.length; week = list[0] ? list[0].week : null; }
      else if (d.kind === 'minis') { cur = minisChecked; }
      const achieved = cur >= d.n;
      return { id: d.id, title: d.title, desc: d.desc, achieved, week: achieved ? week : null, cur: Math.min(cur, d.n), target: d.n };
    });
  }

  CA.engine = {
    TYPES, MECHANICS, DAY_LABELS, LIMITS, MILESTONE_DEFS,
    addDays, localKey, dayIndex, dayNumber, keyToUTC, weekStart, weekIndex, weekLabel, dm, hash,
    miniSchedule, normMinis, snapshotOf, customToTask, validateCustom, suggestTask, giverDefault,
    ownsMinis, hasNote, hasProgressData, personStatus, isHiddenFrom, titleFor, canConclude, canReopen, visibleNote,
    todayAction, computeStreaks, milestones
  };
})(globalThis);
