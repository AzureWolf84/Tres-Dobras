/* Três Dobras — central de notificações. Mostra o que o OUTRO aparelho fez desde a última leitura.
 * Não cria registros novos: usa a data da última alteração e o aparelho de origem de cada registro. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const DB = () => CA.db, UI = () => CA.ui;

  // Frase para cada tipo de registro (quem fez aparece ao lado, com o nome).
  const ROTULO = {
    prayer: (r) => (r.data.status === 'answered' ? 'marcou um pedido de oração como respondido' : 'fez um pedido de oração'),
    gratitude: () => 'registrou uma gratidão no mural',
    gratreply: () => 'respondeu no mural de gratidão',
    gratreact: (r) => 'reagiu no mural de gratidão com ' + (r.data.emoji || ''),
    testimony: () => 'registrou um testemunho',
    testreact: (r) => 'reagiu a um testemunho com ' + (r.data.emoji || ''),
    testreply: () => 'respondeu a um testemunho',
    devlog: () => 'registrou o devocional do dia',
    progress: () => 'atualizou uma tarefa da semana',
    weekplan: () => 'escolheu a tarefa da semana',
    customtask: () => 'criou uma tarefa',
    memory: () => 'adicionou uma memória',
    keydate: () => 'adicionou uma data importante',
    readlog: () => 'registrou a leitura do plano',
    readplan: () => 'mudou o plano de leitura',
    worship: () => 'registrou um culto',
    wordtalk: () => 'registrou uma conversa sobre a Palavra',
    fastlog: () => 'registrou um jejum',
    fast: () => 'mudou um jejum',
    planlog: () => 'registrou no plano',
    planrun: () => 'atualizou o plano',
    person: () => 'alterou o perfil',
    couple: () => 'alterou os dados do casal'
  };
  // Para onde leva ao tocar (sem identificador: lista). Os tipos com item próprio usam destinoDe.
  const DESTINO = {
    prayer: 'espiritual/oracao', gratitude: 'espiritual/gratidao', gratreply: 'espiritual/gratidao', gratreact: 'espiritual/gratidao',
    testreact: 'memorias', testreply: 'memorias', testimony: 'memorias', memory: 'memorias/album', keydate: 'memorias/datas', devlog: 'espiritual',
    progress: 'tarefas', weekplan: 'tarefas', customtask: 'tarefas'
  };

  // Destino exato: leva direto ao item (gratidão, pedido, testemunho) e não só à lista.
  function destinoDe(t, r) {
    if (t === 'gratitude') return 'espiritual/gratidao/' + r.id;
    if (t === 'gratreply' || t === 'gratreact') return 'espiritual/gratidao/' + r.data.gratId;
    if (t === 'prayer') return 'espiritual/oracao/' + r.id;
    if (t === 'testimony') return 'espiritual/testemunhos/' + r.id;
    if (t === 'testreply' || t === 'testreact') return 'espiritual/testemunhos/' + r.data.testId;
    return DESTINO[t] || '';
  }

  const pessoa = (id) => (UI().state.persons || []).find((p) => p.id === id) || null;
  function quemFez(r) {
    const id = r.data.authorId || r.data.personId;
    const p = id ? pessoa(id) : null;
    if (p) return p.data.name;
    const sp = UI().spouse ? UI().spouse() : null;
    return sp ? sp.data.name : 'Seu cônjuge';
  }

  // Marca de leitura por aparelho. Sem marca, mostra tudo o que o outro aparelho já fez (caso de quem acabou de entrar no casal).
  async function lerMarca() {
    const m = (await DB().meta.get('notif')) || null;
    return m && typeof m.lidasAte === 'number' ? m.lidasAte : 0;
  }

  // Lista do que o outro aparelho fez desde a última leitura, do mais recente para o mais antigo.
  async function coletar() {
    const cid = UI().state.couple ? UI().state.couple.id : null;
    if (!cid) return [];
    const desde = await lerMarca();
    const meuAparelho = await DB().deviceId();
    const out = [];
    for (const t of CA.schema.TYPES) {
      if (!ROTULO[t]) continue;
      const lista = await DB().list(t);
      for (const r of lista) {
        if (r.deleted || r.by === meuAparelho || r.updatedAt <= desde) continue;
        if (!CA.schema.mine(r, t, cid)) continue;
        out.push({ id: r.id, tipo: t, quando: r.updatedAt, quem: quemFez(r), texto: ROTULO[t](r), destino: destinoDe(t, r) });
      }
    }
    out.sort((a, b) => b.quando - a.quando);
    return out.slice(0, 100);
  }

  async function contagem() {
    try { return (await coletar()).length; } catch (e) { return 0; }
  }
  async function marcarLidas() {
    await DB().meta.set('notif', { lidasAte: Date.now() });
  }

  CA.notif = { coletar, contagem, marcarLidas, ROTULO, destinoDe };
})(globalThis);
