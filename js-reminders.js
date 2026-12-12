/* Lembretes (Etapa 6), parte pura: configuração, arquivo de agenda (.ics, RFC 5545) e avisos da tela inicial.
 * Sem DOM e sem banco. As configurações são do aparelho (cada um tem os seus horários). */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const U = CA.util;

  const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const DAY_NAMES = ['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado', 'domingo'];
  const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const KINDS = ['devotional', 'task', 'backup'];
  const KIND_LABEL = { devotional: 'Devocional diário', task: 'Tarefa da semana', backup: 'Backup mensal' };
  const BACKUP_DAYS = 30;        // aviso de backup só depois de mais de 30 dias
  const NEVER_BACKUP_GRACE = 7;  // quem nunca fez backup é avisado depois de 7 dias de uso
  const DEV_FALLBACK = '18:00';  // horário do aviso do devocional quando o lembrete .ics está desligado
  const TASK_FROM_DAY = 3;       // aviso da tarefa da semana a partir de quinta-feira (0 = segunda)
  const SNOOZE_DAYS = { devotional: 1, task: 1, backup: 7 };

  const DEFAULTS = () => ({
    devotional: { on: true, time: '07:00' },
    task: { on: true, day: 0, time: '09:00' },
    backup: { on: true, day: 1, time: '10:00' },
    notices: { devotional: true, task: true, backup: true },
    seq: 0, lastIcsAt: 0, snooze: {}
  });

  // Aceita qualquer coisa vinda do armazenamento e devolve uma configuração válida (campos inválidos voltam ao padrão).
  function normalize(raw) {
    const d = DEFAULTS(), r = raw && typeof raw === 'object' ? raw : {};
    const bool = (v, def) => (typeof v === 'boolean' ? v : def);
    const time = (v, def) => (typeof v === 'string' && TIME_RE.test(v) ? v : def);
    const int = (v, lo, hi, def) => (Number.isInteger(v) && v >= lo && v <= hi ? v : def);
    const o = r.devotional || {}, t = r.task || {}, b = r.backup || {}, n = r.notices || {}, sn = r.snooze || {};
    const snooze = {};
    KINDS.forEach((k) => { if (typeof sn[k] === 'string' && U.parseDate(sn[k])) snooze[k] = sn[k]; });
    return {
      devotional: { on: bool(o.on, d.devotional.on), time: time(o.time, d.devotional.time) },
      task: { on: bool(t.on, d.task.on), day: int(t.day, 0, 6, d.task.day), time: time(t.time, d.task.time) },
      backup: { on: bool(b.on, d.backup.on), day: int(b.day, 1, 28, d.backup.day), time: time(b.time, d.backup.time) },
      notices: { devotional: bool(n.devotional, true), task: bool(n.task, true), backup: bool(n.backup, true) },
      seq: int(r.seq, 0, 1000000, 0),
      lastIcsAt: Number.isFinite(r.lastIcsAt) && r.lastIcsAt > 0 ? r.lastIcsAt : 0,
      snooze
    };
  }

  // Validação do formulário. Horário inválido só é erro quando o lembrete está ligado.
  function validateSettings(input) {
    const d = DEFAULTS(), errors = {}, src = input || {};
    const clean = normalize(src);
    const msgT = 'Informe o horário no formato HH:MM (de 00:00 a 23:59).';
    for (const k of KINDS) {
      const s = src[k] || {};
      if (s.on === true && !(typeof s.time === 'string' && TIME_RE.test(s.time))) errors[k] = msgT;
      if (k === 'task' && s.on === true && !(Number.isInteger(Number(s.day)) && Number(s.day) >= 0 && Number(s.day) <= 6)) errors[k] = 'Escolha o dia da semana.';
      if (k === 'backup' && s.on === true && !(Number.isInteger(Number(s.day)) && Number(s.day) >= 1 && Number(s.day) <= 28)) errors[k] = 'Escolha um dia do mês de 1 a 28.';
    }
    // números vindos de campos de formulário chegam como texto
    if (src.task && Number.isInteger(Number(src.task.day)) && !errors.task) clean.task.day = Number(src.task.day);
    if (src.backup && Number.isInteger(Number(src.backup.day)) && !errors.backup) clean.backup.day = Number(src.backup.day);
    const clamp = (v, lo, hi, def) => (Number.isInteger(v) && v >= lo && v <= hi ? v : def);
    clean.task.day = clamp(clean.task.day, 0, 6, d.task.day);
    clean.backup.day = clamp(clean.backup.day, 1, 28, d.backup.day);
    return { ok: Object.keys(errors).length === 0, errors, clean };
  }

  // ---------- datas ----------
  const pad = (n) => String(n).padStart(2, '0');
  const at = (date, hhmm) => { const [h, m] = hhmm.split(':').map(Number); return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m, 0, 0); };
  const fmtLocal = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  const fmtUTC = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  // Primeira ocorrência (estritamente depois de `now`) de cada tipo, no calendário local.
  function nextStart(kind, cfg, now) {
    const n = now || new Date();
    if (kind === 'devotional') {
      let s = at(n, cfg.time);
      if (s <= n) s = at(new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), cfg.time);
      return s;
    }
    if (kind === 'task') {
      for (let i = 0; i < 8; i++) {
        const d = new Date(n.getFullYear(), n.getMonth(), n.getDate() + i);
        if ((d.getDay() + 6) % 7 !== cfg.day) continue;
        const s = at(d, cfg.time);
        if (s > n) return s;
      }
    }
    let s = at(new Date(n.getFullYear(), n.getMonth(), cfg.day), cfg.time);
    if (s <= n) s = at(new Date(n.getFullYear(), n.getMonth() + 1, cfg.day), cfg.time);
    return s;
  }

  // ---------- texto do iCalendar ----------
  const utf8Len = (ch) => { const cp = ch.codePointAt(0); return cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4; };
  const CRLF = '\r\n';
  function escText(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');
  }
  // Linhas de no máximo 75 octetos; as de continuação começam com um espaço (que conta). Nunca corta um caractere no meio.
  function foldLine(line) {
    const out = [];
    let cur = '', bytes = 0;
    for (const ch of line) {
      const n = utf8Len(ch);
      if (bytes + n > 75) { out.push(cur); cur = ' ' + ch; bytes = 1 + n; } else { cur += ch; bytes += n; }
    }
    out.push(cur);
    return out.join(CRLF);
  }

  const EVENTS = {
    devotional: {
      uid: 'devocional', summary: 'Devocional a dois', duration: 'PT15M', path: '#/espiritual/devocional',
      rrule: () => 'FREQ=DAILY',
      desc: (names) => 'Hora do devocional de ' + names + '. Abram o Três Dobras, leiam o texto do dia e conversem sobre a pergunta.'
    },
    task: {
      uid: 'tarefa', summary: 'Tarefa da semana a dois', duration: 'PT30M', path: '#/tarefas/semana',
      rrule: (cfg) => 'FREQ=WEEKLY;BYDAY=' + BYDAY[cfg.day],
      desc: (names) => 'Comecem a tarefa da semana de ' + names + ': abram a tarefa no Três Dobras e combinem quando fazer as mini-ações.'
    },
    backup: {
      uid: 'backup', summary: 'Backup do Três Dobras', duration: 'PT10M', path: '#/mais/backup',
      rrule: (cfg) => 'FREQ=MONTHLY;BYMONTHDAY=' + cfg.day,
      desc: () => 'Gere o backup mensal em Mais → Backup e restauração e guarde o arquivo fora do celular.'
    }
  };

  // -> { text, count, events:[{kind, start}] }. Lança erro em português se nada estiver ligado ou os dados forem inválidos.
  function buildICS(o) {
    const s = normalize(o.settings);
    const now = o.now || new Date();
    const on = KINDS.filter((k) => s[k].on);
    if (!on.length) throw new Error('Ative ao menos um lembrete para gerar o arquivo.');
    if (!o.coupleId || typeof o.coupleId !== 'string') throw new Error('Perfil do casal incompleto.');
    const names = (o.names || []).filter(Boolean).join(' e ') || 'vocês';
    const base = o.appUrl && /^https?:\/\//.test(o.appUrl) ? o.appUrl : '';
    const seq = Number.isInteger(o.seq) && o.seq >= 0 ? o.seq : s.seq;
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tres Dobras//Lembretes//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + escText('Três Dobras')];
    const events = [];
    for (const k of on) {
      const ev = EVENTS[k], start = nextStart(k, s[k], now);
      events.push({ kind: k, start });
      const url = base ? base + ev.path : '';
      const desc = ev.desc(names) + (url ? ' Abrir: ' + url : '');
      L.push('BEGIN:VEVENT',
        'UID:' + ev.uid + '-' + o.coupleId + '@tres-dobras',
        'DTSTAMP:' + fmtUTC(now),
        'SEQUENCE:' + seq,
        'SUMMARY:' + escText(ev.summary),
        'DESCRIPTION:' + escText(desc),
        'DTSTART:' + fmtLocal(start),
        'DURATION:' + ev.duration,
        'RRULE:' + ev.rrule(s[k]),
        'TRANSP:TRANSPARENT');
      if (url) L.push('URL:' + url);
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escText(ev.summary), 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return { text: L.map(foldLine).join(CRLF) + CRLF, count: on.length, events };
  }

  // ---------- avisos da tela inicial ----------
  const addDaysISO = (iso, n) => { const d = U.parseDate(iso); return new Date(d.getTime() + n * 86400000).toISOString().slice(0, 10); };
  const snoozeUntil = (kind, now) => addDaysISO(U.todayISO(now || new Date()), SNOOZE_DAYS[kind] || 1);
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

  // ctx: { settings, devotionalRead:bool, taskState:'none'|'pending'|'wait'|'done', lastBackupAt:ms|0, dataSince:ms|0 }
  // -> [{ kind, text, href, action }] na ordem devocional, tarefa, backup
  function computeNotices(ctx, now) {
    const n = now || new Date(), s = normalize(ctx.settings), today = U.todayISO(n);
    const minutes = n.getHours() * 60 + n.getMinutes();
    const snoozed = (k) => !!s.snooze[k] && today < s.snooze[k];
    const out = [];
    if (s.notices.devotional && !ctx.devotionalRead && !snoozed('devotional') && minutes >= toMin(s.devotional.on ? s.devotional.time : DEV_FALLBACK)) {
      out.push({ kind: 'devotional', text: 'O devocional de hoje ainda não foi lido por você.', href: '#/espiritual/devocional', action: 'Ler agora' });
    }
    const dayIdx = (n.getDay() + 6) % 7;
    if (s.notices.task && !snoozed('task') && (ctx.taskState === 'none' || ctx.taskState === 'pending') && dayIdx >= TASK_FROM_DAY) {
      out.push({ kind: 'task', text: ctx.taskState === 'none' ? 'Vocês ainda não escolheram a tarefa desta semana.' : 'A sua parte da tarefa da semana ainda não foi concluída.', href: ctx.taskState === 'none' ? '#/tarefas' : '#/tarefas/semana', action: ctx.taskState === 'none' ? 'Escolher a tarefa' : 'Ir para a tarefa' });
    }
    if (s.notices.backup && !snoozed('backup')) {
      if (ctx.lastBackupAt) {
        const d = U.daysSince(U.todayISO(new Date(ctx.lastBackupAt)), n);
        if (d > BACKUP_DAYS) out.push({ kind: 'backup', text: 'Faz ' + d + ' dias desde o seu último backup.', href: '#/mais/backup', action: 'Gerar backup agora' });
      } else if (ctx.dataSince && U.daysSince(U.todayISO(new Date(ctx.dataSince)), n) >= NEVER_BACKUP_GRACE) {
        out.push({ kind: 'backup', text: 'Você ainda não fez nenhum backup deste aparelho.', href: '#/mais/backup', action: 'Gerar backup agora' });
      }
    }
    return out;
  }

  const SETUP_STEPS = [
    'Toque em “Baixar arquivo de lembretes”. O arquivo tres-dobras-lembretes.ics vai para a pasta Downloads.',
    'Abra o arquivo (pela notificação do download ou pelo app Arquivos). Se o Android perguntar, escolha o Google Agenda e confirme a importação.',
    'Se o celular não oferecer o Agenda, importe pelo computador: calendar.google.com → Configurações → Importar e exportar → Importar.',
    'Abra um dos eventos e confira se há uma notificação. Se não houver, adicione uma notificação ao evento.',
    'Cada pessoa importa no próprio celular: os horários valem só para quem importou.'
  ];
  const ALARM_HELP = 'O Google Agenda nem sempre respeita os alarmes de arquivos importados, então vale conferir. Se o alarme não tocar: defina uma notificação padrão para o calendário nas configurações do Agenda, confirme que o Agenda tem permissão para notificar e que o modo “Não perturbe” não está bloqueando, ou conte com o aviso dentro do aplicativo, na tela inicial. Ao importar de novo o arquivo atualizado, o Agenda costuma atualizar os mesmos eventos; se aparecerem duplicados, apague os antigos.';

  CA.reminders = {
    TIME_RE, DAY_NAMES, BYDAY, KINDS, KIND_LABEL, BACKUP_DAYS, NEVER_BACKUP_GRACE, DEV_FALLBACK, TASK_FROM_DAY, SNOOZE_DAYS, SETUP_STEPS, ALARM_HELP,
    DEFAULTS, normalize, validateSettings, nextStart, escText, foldLine, buildICS, snoozeUntil, computeNotices
  };
})(globalThis);
