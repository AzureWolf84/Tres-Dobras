(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  function uid() {
    if (g.crypto && g.crypto.randomUUID) return g.crypto.randomUUID();
    const b = new Uint8Array(16);
    (g.crypto || { getRandomValues(a) { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); } }).getRandomValues(b);
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }

  // 'YYYY-MM-DD' válido (calendário real) ou null.
  function parseDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return dt;
  }

  // Diferença em dias de calendário (data local de hoje menos a data informada).
  function daysSince(s, now) {
    const dt = parseDate(s);
    if (!dt) return null;
    const n = now || new Date();
    const today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((today - dt.getTime()) / 86400000);
  }

  function fmtDate(s) {
    const dt = parseDate(s);
    if (!dt) return '';
    return String(dt.getUTCDate()).padStart(2, '0') + '/' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '/' + dt.getUTCFullYear();
  }

  function greeting(now) {
    const h = (now || new Date()).getHours();
    if (h < 5) return 'Boa madrugada';
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  }

  function todayISO(now) {
    const n = now || new Date();
    return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  }

  // Tempo decorrido entre uma data (YYYY-MM-DD) e hoje em anos/meses/dias de calendário.
  // Retorna null se a data for inválida ou futura.
  function elapsed(s, now) {
    const f = parseDate(s);
    if (!f) return null;
    const n = now || new Date();
    const total = daysSince(s, n);
    if (total < 0) return null;
    let y = n.getFullYear() - f.getUTCFullYear();
    let m = n.getMonth() - f.getUTCMonth();
    let d = n.getDate() - f.getUTCDate();
    if (d < 0) { m--; d += new Date(Date.UTC(n.getFullYear(), n.getMonth(), 0)).getUTCDate(); }
    if (m < 0) { y--; m += 12; }
    return { years: y, months: m, days: d, totalDays: total };
  }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  CA.util = { uid, parseDate, daysSince, fmtDate, greeting, todayISO, elapsed, plural };
})(globalThis);
