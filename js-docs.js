/* Documentos para PDF (Etapa 6), parte pura: modelos do álbum do casal e do diário de oração.
 * Sem DOM e sem banco. O PDF em si é gerado pelo navegador (impressão), a partir destes modelos. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const U = CA.util;

  const PHOTO_CAP = 60; // limite de fotos por documento: protege a memória de celulares simples

  const nameMap = (persons) => new Map((persons || []).map((p) => [p.id, p.name]));
  const byDateThenTitle = (asc) => (a, b) => {
    const s = a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    if (s) return asc ? s : -s;
    return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
  };

  // Período opcional (datas YYYY-MM-DD). '' = sem limite.
  function validateRange(from, to, now) {
    const D = CA.dates, f = String(from || '').trim(), t = String(to || '').trim();
    if (f && !D.validDateStr(f)) return { ok: false, error: 'Data inicial inválida.', clean: { from: '', to: '' } };
    if (t && !D.validDateStr(t)) return { ok: false, error: 'Data final inválida.', clean: { from: '', to: '' } };
    if (f && t && f > t) return { ok: false, error: 'A data inicial não pode ser depois da final.', clean: { from: '', to: '' } };
    return { ok: true, error: '', clean: { from: f, to: t } };
  }

  // ctx: { couple:{startDate,weddingDate}, persons:[{id,name}], memories:[rec], from, to, order:'asc'|'desc', now }
  function buildAlbumDoc(ctx) {
    const D = CA.dates, now = ctx.now || new Date(), names = nameMap(ctx.persons);
    const asc = ctx.order !== 'desc';
    const items = (ctx.memories || [])
      .filter((m) => m && !m.deleted && m.data && D.validDateStr(m.data.date))
      .filter((m) => (!ctx.from || m.data.date >= ctx.from) && (!ctx.to || m.data.date <= ctx.to))
      .map((m) => ({
        id: m.id, date: m.data.date, dateText: U.fmtDate(m.data.date), title: String(m.data.title || '(sem título)'),
        category: D.CATS[m.data.category] || D.CATS.momento, text: String(m.data.text || ''),
        photoIds: Array.isArray(m.data.photoIds) ? m.data.photoIds.filter((x) => typeof x === 'string' && x) : [],
        author: names.get(m.data.authorId) || ''
      }))
      .sort(byDateThenTitle(asc));
    const years = [];
    items.forEach((it) => { const y = it.date.slice(0, 4), last = years[years.length - 1]; if (last && last.year === y) last.items.push(it); else years.push({ year: y, items: [it] }); });
    const dates = items.map((i) => i.date).sort();
    const c = ctx.couple || {};
    const lines = [];
    lines.push(items.length ? 'De ' + U.fmtDate(dates[0]) + ' a ' + U.fmtDate(dates[dates.length - 1]) : 'Nenhuma lembrança no período');
    if (c.startDate && D.validDateStr(c.startDate) && U.daysSince(c.startDate, now) >= 0) lines.push('Juntos desde ' + U.fmtDate(c.startDate));
    if (c.weddingDate && D.validDateStr(c.weddingDate)) lines.push((U.daysSince(c.weddingDate, now) >= 0 ? 'Casados desde ' : 'Casamento em ') + U.fmtDate(c.weddingDate));
    lines.push(U.plural(items.length, 'lembrança', 'lembranças'));
    return {
      kind: 'album', title: 'Nosso álbum', fileTitle: 'Nosso álbum - Três Dobras', names: (ctx.persons || []).map((p) => p.name).join(' & '),
      lines, generated: 'Gerado em ' + U.fmtDate(U.todayISO(now)) + ' pelo aplicativo Três Dobras',
      years, count: items.length, photoCount: items.reduce((n, i) => n + i.photoIds.length, 0)
    };
  }

  // ctx: { persons:[{id,name}], prayers:[rec], include:{open, answered}, now }
  function buildPrayerDoc(ctx) {
    const D = CA.dates, now = ctx.now || new Date(), names = nameMap(ctx.persons);
    const inc = ctx.include || { open: true, answered: true };
    const valid = (ctx.prayers || []).filter((p) => p && !p.deleted && p.data && typeof p.data.title === 'string');
    const toItem = (p) => ({
      id: p.id, date: D.validDateStr(p.data.createdDate) ? p.data.createdDate : U.todayISO(new Date(p.createdAt)), title: p.data.title, text: String(p.data.text || ''),
      author: names.get(p.data.authorId) || '', status: p.data.status === 'answered' ? 'answered' : 'open',
      answeredDate: D.validDateStr(p.data.answeredDate) ? p.data.answeredDate : '', answerNote: String(p.data.answerNote || ''), createdAt: p.createdAt
    });
    const all = valid.map(toItem).map((i) => Object.assign(i, { dateText: U.fmtDate(i.date), answeredText: i.answeredDate ? U.fmtDate(i.answeredDate) : '' }));
    // ordem cronológica: pela data da resposta nas respondidas (ou do pedido, se não houver) e pela data do pedido nas demais
    const when = (i) => (i.status === 'answered' && i.answeredDate ? i.answeredDate : i.date);
    const chrono = (a, b) => (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : a.createdAt - b.createdAt);
    const sections = [];
    if (inc.open) sections.push({ key: 'open', title: 'Em oração', items: all.filter((i) => i.status === 'open').sort(chrono) });
    if (inc.answered) sections.push({ key: 'answered', title: 'Respondidas', items: all.filter((i) => i.status === 'answered').sort(chrono) });
    const count = sections.reduce((n, s) => n + s.items.length, 0);
    return {
      kind: 'prayer', title: 'Nosso diário de oração', fileTitle: 'Diário de oração - Três Dobras', names: (ctx.persons || []).map((p) => p.name).join(' & '),
      lines: [U.plural(count, 'pedido', 'pedidos')], generated: 'Gerado em ' + U.fmtDate(U.todayISO(now)) + ' pelo aplicativo Três Dobras', sections, count
    };
  }

  CA.docs = { PHOTO_CAP, validateRange, buildAlbumDoc, buildPrayerDoc };
})(globalThis);
