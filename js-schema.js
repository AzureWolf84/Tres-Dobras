/* Esquema dos registros (Etapa 8): valida a forma dos dados de cada tipo.
 * Usado em duas camadas: (1) na entrada (sincronização e backup recusam registros malformados) e
 * (2) na leitura (telas ignoram o que estiver fora do formato, em vez de travar).
 * Tipos desconhecidos passam (compatibilidade com versões futuras); campos extras também. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const str = (v, min, max) => typeof v === 'string' && v.length >= (min || 0) && v.length <= (max === undefined ? 10000 : max);
  const optStr = (v, max) => v === undefined || str(v, 0, max);
  const id = (v) => str(v, 1, 100);
  const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  const bool = (v) => typeof v === 'boolean';
  const oneOf = (v, list) => list.includes(v);
  const arr = (v, max) => Array.isArray(v) && v.length <= max;
  const date = (v) => {
    if (typeof v !== 'string' || !CA.util) return false;
    const d = CA.util.parseDate(v), y = d ? d.getUTCFullYear() : 0;
    return !!d && y >= 1900 && y <= 2100;
  };
  const optDate = (v) => v === undefined || v === '' || date(v);

  const PHASES = ['noivado', 'recem', 'rotina', 'bodas'];
  const TYPES = ['comunicacao', 'tempo', 'servico', 'financas', 'emocional', 'saude', 'sonhos', 'conjugal', 'familia'];
  const MECHS = ['together', 'individual', 'surprise'];

  const snapshot = (s) => isObj(s) && str(s.title, 1, 300) && oneOf(s.type, TYPES) && oneOf(s.mechanic, MECHS) &&
    arr(s.minis, 10) && s.minis.every((m) => str(m, 0, 500)) && arr(s.steps, 30) && s.steps.every((m) => str(m, 0, 1500)) &&
    optStr(s.objective, 1500) && optStr(s.question, 500) && (s.verse === null || s.verse === undefined || (isObj(s.verse) && str(s.verse.ref, 1, 100) && optStr(s.verse.theme, 500)));

  const REACOES = ['🙏', '🙌', '😊', '🥰', '✨', '💛'];
  const RULES = {
    couple: (d) => oneOf(d.phase, PHASES) && oneOf(d.mode, ['two', 'single']) && optDate(d.startDate) && optDate(d.weddingDate),
    person: (d) => str(d.name, 1, 40) && (d.order === 1 || d.order === 2) && id(d.coupleId) && optDate(d.birthDate),
    weekplan: (d) => id(d.coupleId) && date(d.week) && str(d.taskKey, 1, 120) && snapshot(d.snapshot) && (d.giverId === null || d.giverId === undefined || id(d.giverId)),
    progress: (d) => id(d.coupleId) && date(d.week) && id(d.personId) && arr(d.minis, 10) && d.minis.every(bool) && str(d.note, 0, 5000) && bool(d.done),
    customtask: (d) => id(d.coupleId) && str(d.title, 1, 300) && oneOf(d.type, TYPES) && oneOf(d.mechanic, MECHS) && arr(d.minis, 5) && d.minis.every((m) => str(m, 0, 500)) && optStr(d.objective, 1500) && optStr(d.question, 500),
    devlog: (d) => id(d.coupleId) && date(d.date) && id(d.personId) && optStr(d.note, 5000),
    readplan: (d) => id(d.coupleId) && int(d.round, 1, 100000),
    readlog: (d) => id(d.coupleId) && int(d.round, 1, 100000) && int(d.day, 1, 90) && id(d.personId),
    prayer: (d) => id(d.coupleId) && id(d.authorId) && str(d.title, 1, 300) && optStr(d.text, 10000) && oneOf(d.status, ['open', 'answered']) && date(d.createdDate) && optDate(d.answeredDate) && optStr(d.answerNote, 5000),
    gratitude: (d) => id(d.coupleId) && id(d.authorId) && str(d.text, 1, 2000) && date(d.date),
    // Reação no mural: um registro por pessoa e por motivo (id = motivo:pessoa), para não haver conflito entre os dois celulares.
    gratreact: (d) => id(d.coupleId) && id(d.gratId) && id(d.personId) && REACOES.includes(d.emoji),
    // Resposta no mural: um registro por resposta.
    gratreply: (d) => id(d.coupleId) && id(d.gratId) && id(d.authorId) && str(d.text, 1, 500) && optDate(d.date),
    // Reações e respostas em testemunhos: mesmo modelo do mural (um registro por reação e por resposta).
    testreact: (d) => id(d.coupleId) && id(d.testId) && id(d.personId) && REACOES.includes(d.emoji),
    testreply: (d) => id(d.coupleId) && id(d.testId) && id(d.authorId) && str(d.text, 1, 500) && optDate(d.date),
    // Marca de leitura de uma gratidão por uma pessoa (id = gratidão:pessoa). Não gera notificação.
    gratread: (d) => id(d.coupleId) && id(d.gratId) && id(d.personId),
    testimony: (d) => id(d.coupleId) && id(d.authorId) && str(d.title, 1, 300) && str(d.text, 0, 10000) && optDate(d.date),
    fast: (d) => id(d.coupleId) && str(d.title, 1, 300) && oneOf(d.mode, ['food', 'alt']) && str(d.how, 0, 300) && str(d.purpose, 0, 500) && date(d.startDate) && oneOf(d.status, ['active', 'ended']) &&
      arr(d.days, 10) && d.days.length >= 1 && d.days.every((x) => isObj(x) && str(x.focus, 0, 300) && str(x.ref, 0, 100) && str(x.action, 0, 1500)),
    fastlog: (d) => id(d.coupleId) && id(d.fastId) && int(d.day, 1, 10) && id(d.personId),
    worship: (d) => id(d.coupleId) && id(d.roteiroId) && date(d.date) && id(d.authorId),
    wordtalk: (d) => id(d.coupleId) && id(d.qid) && date(d.date),
    memory: (d) => id(d.coupleId) && id(d.authorId) && str(d.title, 1, 300) && date(d.date) && optStr(d.text, 10000) && optStr(d.category, 50) && (d.photoIds === undefined || (arr(d.photoIds, 20) && d.photoIds.every((p) => id(p)))),
    keydate: (d) => id(d.coupleId) && str(d.title, 1, 300) && date(d.date) && bool(d.repeat),
    planrun: (d) => id(d.coupleId) && id(d.planId) && int(d.round, 1, 100000),
    planlog: (d) => id(d.coupleId) && id(d.planId) && int(d.round, 1, 100000) && int(d.day, 1, 60) && id(d.personId)
  };

  // true se os dados têm a forma esperada para o tipo (tipos desconhecidos passam).
  function check(type, data) {
    const rule = RULES[type];
    if (!rule) return true;
    if (!isObj(data)) return false;
    try { return !!rule(data); } catch (e) { return false; }
  }
  // registro vivo, do tipo certo, bem formado e do casal informado
  function mine(rec, type, coupleId) {
    return !!rec && !rec.deleted && rec.type === type && check(type, rec.data) && (type === 'couple' ? rec.id === coupleId : rec.data.coupleId === coupleId);
  }

  CA.schema = { check, mine, RULES, REACOES, TYPES: Object.keys(RULES) };
})(globalThis);
