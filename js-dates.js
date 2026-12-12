/* Regras puras de Memórias (Etapa 4): datas importantes, contagem regressiva, linha do tempo e validações.
 * Sem DOM e sem banco. Todas as datas são "YYYY-MM-DD" no calendário local. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const U = CA.util;

  const CATS = { momento: 'Momento especial', viagem: 'Viagem', conquista: 'Conquista', familia: 'Família', fe: 'Fé e igreja', outro: 'Outro' };
  const LIMITS = { title: 80, kdTitle: 60, text: 2000, caption: 200, photosPerMemory: 6, minYear: 1900, maxYear: 2100 };

  const pad = (n) => String(n).padStart(2, '0');
  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const validYear = (ds) => { const y = +ds.slice(0, 4); return y >= LIMITS.minYear && y <= LIMITS.maxYear; };
  const validDateStr = (ds) => !!U.parseDate(ds) && validYear(ds);
  const untilDays = (ds, now) => 0 - U.daysSince(ds, now); // dias até a data (0 - 0 evita o -0)

  // 29/02 cai em 28/02 nos anos não bissextos.
  function occurrenceInYear(ds, year) {
    const m = +ds.slice(5, 7);
    let d = +ds.slice(8, 10);
    if (m === 2 && d === 29 && !isLeap(year)) d = 28;
    return year + '-' + pad(m) + '-' + pad(d);
  }

  // Próxima ocorrência anual (hoje conta). age = anos completos na ocorrência.
  function nextOccurrence(ds, now) {
    if (!validDateStr(ds)) return null;
    const n = now || new Date();
    const today = U.todayISO(n);
    const oy = +ds.slice(0, 4);
    const start = Math.max(n.getFullYear(), oy);
    for (let y = start; y <= start + 1; y++) {
      const occ = occurrenceInYear(ds, y);
      if (occ >= today) return { date: occ, days: untilDays(occ, n), age: y - oy };
    }
    return null;
  }

  function countdownText(days) {
    if (days === 0) return 'É hoje!';
    if (days === 1) return 'Amanhã';
    if (days > 1) return 'Faltam ' + U.plural(days, 'dia', 'dias') + (days > 60 ? ' (cerca de ' + U.plural(Math.round(days / 30.44), 'mês', 'meses') + ')' : '');
    if (days === -1) return 'Foi ontem';
    return 'Foi há ' + U.plural(-days, 'dia', 'dias');
  }

  // "há 2 anos e 3 meses", "há 12 dias", "hoje", "ontem"
  function agoText(ds, now) {
    const e = U.elapsed(ds, now);
    if (!e) return '';
    if (e.totalDays === 0) return 'hoje';
    if (e.totalDays === 1) return 'ontem';
    if (e.years > 0) return 'há ' + U.plural(e.years, 'ano', 'anos') + (e.months ? ' e ' + U.plural(e.months, 'mês', 'meses') : '');
    if (e.months > 0) return 'há ' + U.plural(e.months, 'mês', 'meses') + (e.days ? ' e ' + U.plural(e.days, 'dia', 'dias') : '');
    return 'há ' + U.plural(e.totalDays, 'dia', 'dias');
  }

  // ctx: { couple:{startDate,weddingDate}, persons:[{id,name,birthDate}], customs:[{id,data:{title,date,repeat}}] }
  // -> { upcoming:[...], past:[...] }; item: { id, fixed, title, detail, date, days, repeat, editHref, customId }
  function buildImportantDates(ctx, now) {
    const n = now || new Date();
    const up = [], past = [];
    const c = ctx.couple || {};
    const yearly = (o, ds) => { const occ = nextOccurrence(ds, n); return occ ? Object.assign({ repeat: true }, o, { date: occ.date, days: occ.days, age: occ.age }) : null; };
    const anos = (a) => U.plural(a, 'ano', 'anos');

    if (c.startDate && validDateStr(c.startDate) && U.daysSince(c.startDate, n) >= 0) {
      const it = yearly({ id: 'fixed:start', fixed: true, title: 'Aniversário de namoro', editHref: '#/mais/perfil' }, c.startDate);
      if (it) { it.detail = it.age === 0 ? 'O namoro de vocês começou hoje' : 'Completam ' + anos(it.age) + ' de namoro'; up.push(it); }
    }
    if (c.weddingDate && validDateStr(c.weddingDate)) {
      const ds = U.daysSince(c.weddingDate, n);
      if (ds <= 0) {
        up.push({ id: 'fixed:wedding', fixed: true, repeat: false, title: 'Casamento', detail: ds === 0 ? 'Hoje é o grande dia!' : 'Contagem regressiva para o casamento', date: c.weddingDate, days: 0 - ds, editHref: '#/mais/perfil' });
      } else {
        const it = yearly({ id: 'fixed:wedding', fixed: true, title: 'Aniversário de casamento', editHref: '#/mais/perfil' }, c.weddingDate);
        if (it) { it.detail = 'Completam ' + anos(it.age) + ' de casados'; up.push(it); }
      }
    }
    for (const p of ctx.persons || []) {
      if (!p.birthDate || !validDateStr(p.birthDate) || U.daysSince(p.birthDate, n) < 0) continue;
      const it = yearly({ id: 'fixed:birth:' + p.id, fixed: true, title: 'Aniversário de ' + p.name, editHref: '#/mais/perfil' }, p.birthDate);
      if (it) { it.detail = it.age === 0 ? 'Nasceu hoje' : (it.days === 0 ? 'Completa ' : 'Vai completar ') + anos(it.age); up.push(it); }
    }
    for (const r of ctx.customs || []) {
      const d = r.data || {};
      if (!validDateStr(d.date)) continue;
      const base = { id: 'custom:' + r.id, customId: r.id, fixed: false, title: d.title, repeat: !!d.repeat };
      if (d.repeat) {
        const it = yearly(base, d.date);
        if (it) { it.detail = it.age > 0 ? 'Completa ' + anos(it.age) : ''; up.push(it); }
      } else {
        const days = untilDays(d.date, n);
        const it = Object.assign(base, { date: d.date, days, detail: '' });
        (days >= 0 ? up : past).push(it);
      }
    }
    const byTitle = (a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0);
    up.sort((a, b) => a.days - b.days || byTitle(a, b));
    past.sort((a, b) => b.days - a.days || byTitle(a, b));
    return { upcoming: up, past };
  }

  // ctx: { couple, memories:[rec], testimonies:[rec], includeTestimonies, category, order:'desc'|'asc' }
  function buildTimeline(ctx, now) {
    const n = now || new Date();
    const out = [];
    const c = ctx.couple || {};
    const cat = ctx.category || '';
    if (!cat) {
      if (c.startDate && validDateStr(c.startDate) && U.daysSince(c.startDate, n) >= 0) out.push({ key: 'fixed:start', kind: 'fixed', rank: 0, date: c.startDate, title: 'Início do namoro', text: '', category: '', photoIds: [], href: '', editHref: '#/mais/perfil' });
      if (c.weddingDate && validDateStr(c.weddingDate) && U.daysSince(c.weddingDate, n) >= 0) out.push({ key: 'fixed:wedding', kind: 'fixed', rank: 0, date: c.weddingDate, title: 'Casamento', text: '', category: '', photoIds: [], href: '', editHref: '#/mais/perfil' });
      if (ctx.includeTestimonies) {
        for (const t of ctx.testimonies || []) {
          const d = t.data || {};
          const date = d.date && validDateStr(d.date) ? d.date : U.todayISO(new Date(t.createdAt));
          out.push({ key: 'testimony:' + t.id, kind: 'testimony', rank: 2, id: t.id, date, title: d.title, text: d.text || '', category: '', photoIds: [], href: '#/espiritual/testemunhos/' + t.id });
        }
      }
    }
    for (const m of ctx.memories || []) {
      const d = m.data || {};
      if (!validDateStr(d.date)) continue;
      if (cat && d.category !== cat) continue;
      out.push({ key: 'memory:' + m.id, kind: 'memory', rank: 1, id: m.id, date: d.date, title: d.title, text: d.text || '', category: d.category || 'momento', photoIds: d.photoIds || [], href: '#/memorias/lembranca/' + m.id });
    }
    const asc = ctx.order === 'asc';
    out.sort((a, b) => {
      const s = a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      if (s) return asc ? s : -s;
      const r = a.rank - b.rank;
      if (r) return asc ? r : -r;
      return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
    });
    return out;
  }

  const str = (v) => String(v === undefined || v === null ? '' : v).trim();

  function validateMemory(input, now) {
    const errors = {};
    const title = str(input.title), date = str(input.date), text = str(input.text), category = str(input.category) || 'momento';
    if (!title) errors.title = 'Dê um título à lembrança.';
    else if (title.length > LIMITS.title) errors.title = 'O título pode ter até ' + LIMITS.title + ' caracteres.';
    if (!date) errors.date = 'Informe a data.';
    else if (!validDateStr(date)) errors.date = 'Data inválida.';
    else if (U.daysSince(date, now) < 0) errors.date = 'A data não pode estar no futuro. Datas futuras ficam em Datas importantes.';
    if (text.length > LIMITS.text) errors.text = 'O texto pode ter até ' + LIMITS.text + ' caracteres.';
    if (!CATS[category]) errors.category = 'Escolha uma categoria.';
    const ids = (Array.isArray(input.photoIds) ? input.photoIds : []).filter((x) => typeof x === 'string' && x);
    const photoIds = Array.from(new Set(ids));
    if (photoIds.length > LIMITS.photosPerMemory) errors.photos = 'No máximo ' + LIMITS.photosPerMemory + ' fotos por lembrança.';
    return { ok: Object.keys(errors).length === 0, errors, clean: { title, date, text, category, photoIds } };
  }

  function validateKeydate(input) {
    const errors = {};
    const title = str(input.title), date = str(input.date);
    if (!title) errors.title = 'Dê um nome à data.';
    else if (title.length > LIMITS.kdTitle) errors.title = 'O nome pode ter até ' + LIMITS.kdTitle + ' caracteres.';
    if (!date) errors.date = 'Informe a data.';
    else if (!validDateStr(date)) errors.date = 'Data inválida.';
    return { ok: Object.keys(errors).length === 0, errors, clean: { title, date, repeat: !!input.repeat } };
  }

  // '' é permitido (aniversário opcional)
  function validateBirthDate(ds, now) {
    if (!ds) return '';
    if (!validDateStr(ds)) return 'Data de aniversário inválida.';
    if (U.daysSince(ds, now) < 0) return 'O aniversário não pode estar no futuro.';
    return '';
  }

  CA.dates = {
    CATS, LIMITS, isLeap, validDateStr, occurrenceInYear, nextOccurrence, countdownText, agoText,
    buildImportantDates, buildTimeline, validateMemory, validateKeydate, validateBirthDate
  };
})(globalThis);
