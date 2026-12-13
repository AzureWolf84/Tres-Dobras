/* Telas da sincronização (Etapa 5): enviar/receber arquivo, código do casal (texto e QR) e caixa de entrada do menu Compartilhar. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const UI = () => CA.ui;
  const DB = () => CA.db;
  const S = () => CA.sync;
  const INBOX = 'td-inbox'; // cache que o service worker enche quando o app recebe algo pelo menu Compartilhar

  let lastResult = null; // resultado da última mesclagem (mostrado na tela Sincronizar)
  let lastError = '';

  const guard = (fn) => async (ev) => { try { await fn(ev); } catch (x) { UI().toast('Erro: ' + (x && x.message ? x.message : x)); } };
  const back = (href, label) => UI().h('p', null, UI().h('a', { href: '#/' + href }, '‹ ' + label));
  const when = (ms) => new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const isTwo = () => UI().state.couple.data.mode === 'two';

  // ---------- metadados locais da sincronização (nunca sincronizados) ----------
  async function getMeta() { const m = (await DB().meta.get('sync')) || {}; return { lastExportAt: m.lastExportAt || 0, lastImportAt: m.lastImportAt || 0, log: Array.isArray(m.log) ? m.log : [] }; }
  async function saveMeta(m) { await DB().meta.set('sync', m); }
  function addLog(m, entry) { m.log.unshift(entry); if (m.log.length > 20) m.log.length = 20; }
  async function pendingCount() {
    const m = await getMeta();
    return S().pendingCount((await DB().exportBackup()).records, UI().state.deviceId, m.lastExportAt);
  }

  // ---------- enviar ----------
  async function buildFile() {
    const st = UI().state, who = UI().me();
    const backup = await DB().exportBackup();
    return S().buildSyncFile({ coupleId: st.couple.id, deviceId: st.deviceId, personId: who ? who.id : '', personName: who ? who.data.name : '', records: backup.records, version: CA.VERSION, now: Date.now() });
  }

  function download(file) {
    const url = URL.createObjectURL(file);
    const a = UI().h('a', { href: url, download: file.name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  // mode: 'share' tenta o menu Compartilhar e cai para o download; 'download' baixa direto.
  async function sendNow(mode) {
    const obj = await buildFile();
    const sec = await pairSecret(true);
    const text = S().serialize(await S().sealSyncFile(obj, sec));
    const file = new File([text], S().fileName(new Date()), { type: 'application/json' });
    let how = 'download';
    if (mode === 'share' && navigator.canShare && navigator.share) {
      let can = false;
      try { can = navigator.canShare({ files: [file] }); } catch (e) { can = false; }
      if (can) {
        try { await navigator.share({ files: [file], title: 'Três Dobras — sincronização', text: 'Arquivo de sincronização do Três Dobras. Abra no aplicativo do seu cônjuge.' }); how = 'share'; }
        catch (e) { if (e && e.name === 'AbortError') return null; /* sem suporte real: cai para o download */ }
      }
    }
    if (how === 'download') download(file);
    const m = await getMeta();
    m.lastExportAt = Date.now();
    addLog(m, { at: m.lastExportAt, dir: 'out', text: (how === 'share' ? 'Enviado pelo menu Compartilhar' : 'Arquivo baixado') + ': ' + obj.records.length + ' registros, ' + kb(text.length) });
    await saveMeta(m);
    return { how, name: file.name, records: obj.records.length, bytes: text.length };
  }

  // ---------- receber ----------
  async function receiveObject(obj) {
    const st = UI().state;
    if (obj && obj.schema === 2) {
      const sec = await pairSecret(false);
      if (!sec) throw new Error('Este arquivo está cifrado e este aparelho não tem a chave do casal. Entre no casal pelo código (TD2).');
      obj = await S().openSyncFile(obj, sec);
    }
    const info = S().validateSyncFile(obj);
    if (info.coupleId && info.coupleId !== st.couple.id) throw new Error('Este arquivo é de outro casal e não pode ser misturado com os dados deste aparelho.');
    const m = await getMeta(), now = Date.now();
    const plan = await DB().planRecords(obj.records);
    const desc = S().describePlan(plan, { deviceId: st.deviceId, lastExportAt: m.lastExportAt, now });
    await DB().applyPlan(plan); // tudo em uma transação: ou entra por inteiro, ou nada
    m.lastImportAt = now;
    const from = info.from && info.from.name ? info.from.name : 'o outro aparelho';
    addLog(m, { at: now, dir: 'in', text: 'Recebido de ' + from + ': ' + (desc.changed ? desc.groups.map((x) => x.title.toLowerCase() + ' ' + x.text).join('; ') : 'nada de novo') });
    await saveMeta(m);
    await CA.app.loadState();
    lastResult = { at: now, from, exportedAt: info.exportedAt, total: obj.records.length, desc, clock: S().skewCheck(info, now) || desc.futureStamped > 0, sameDevice: !!(info.from && info.from.deviceId && info.from.deviceId === st.deviceId), kind: info.kind };
    lastError = '';
    return lastResult;
  }

  async function readFileJson(file) {
    if (file.size > S().MAX_FILE) throw new Error('Arquivo grande demais para ser um arquivo de sincronização.');
    try { return JSON.parse((await file.text()).replace(/^\uFEFF/, '')); } catch (e) { throw new Error('Arquivo inválido: não é JSON.'); }
  }

  // ---------- caixa de entrada do menu Compartilhar ----------
  async function readInbox() {
    if (!('caches' in g)) return [];
    try {
      if (!(await caches.has(INBOX))) return []; // só existe depois de algo ter sido compartilhado com o app
      const c = await caches.open(INBOX), out = [];
      for (const k of await c.keys()) {
        const r = await c.match(k);
        if (r) out.push({ text: await r.text(), name: decodeURIComponent(r.headers.get('X-Nome') || '') });
        await c.delete(k);
      }
      return out;
    } catch (e) { return []; }
  }

  // Chamado no início do app. Retorna true se tratou algo recebido pelo menu Compartilhar.
  async function consumeInbox() {
    const items = await readInbox();
    if (!items.length) return false;
    try { if (g.history && g.history.replaceState) g.history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* */ }
    const st = UI().state;
    for (const it of items) {
      const looksJson = /^\s*[{[]/.test(it.text);
      if (!looksJson && it.text.includes(S().CODE_PREFIX)) {
        if (!st.couple) { CA.app.joinFromCode(it.text); return true; }
        lastError = 'Este aparelho já faz parte de um casal. O código do casal serve para entrar em um casal novo.';
        continue;
      }
      try {
        let obj;
        try { obj = JSON.parse(it.text.replace(/^\uFEFF/, '')); } catch (e) { throw new Error('O arquivo compartilhado não é um arquivo de sincronização do Três Dobras.'); }
        if (!st.couple) { CA.app.adoptFromObject(obj); return true; }
        await receiveObject(obj);
      } catch (x) { lastError = x.message; }
    }
    location.hash = '#/mais/sincronizar';
    return true;
  }

  // ---------- utilidades de tela ----------
  async function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* tenta o método antigo */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }

  function qrSvg(text) {
    const q = CA.qr.encode(text, { ecc: 'M' }), p = CA.qr.toPath(q, 4);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + p.dim + ' ' + p.dim); svg.setAttribute('class', 'qr'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR Code com o código do casal'); svg.setAttribute('shape-rendering', 'crispEdges');
    const bg = document.createElementNS(ns, 'rect'); bg.setAttribute('width', p.dim); bg.setAttribute('height', p.dim); bg.setAttribute('fill', '#ffffff');
    const path = document.createElementNS(ns, 'path'); path.setAttribute('d', p.d); path.setAttribute('fill', '#000000');
    svg.appendChild(bg); svg.appendChild(path);
    return svg;
  }

  async function switchToTwo() {
    const st = UI().state;
    await DB().put('couple', Object.assign({}, st.couple.data, { mode: 'two' }), st.couple.id);
    await CA.app.loadState();
    UI().toast('Modo alterado para Dois aparelhos.');
    UI().render();
  }

  const modeCard = () => {
    const h = UI().h;
    return h('div', { class: 'card warn' }, h('h3', null, 'Modo atual: Um aparelho só'),
      h('p', { class: 'small' }, 'Para sincronizar dois celulares, o casal precisa estar no modo Dois aparelhos. Cada um continua com o seu perfil e as respostas ficam cada uma no celular de quem registrou.'),
      h('button', { class: 'btn block', type: 'button', id: 'sy-mode-two', onclick: guard(switchToTwo) }, 'Mudar para Dois aparelhos'));
  };

  // ---------- tela: Sincronizar ----------
  function resultCard(r) {
    const h = UI().h, d = r.desc;
    return h('div', { class: 'card', id: 'sy-result', role: 'status' },
      h('span', { class: 'badge ok' }, 'Mesclagem concluída'),
      h('h3', { style: 'margin-top:8px' }, 'Arquivo de ' + r.from),
      h('p', { class: 'small muted' }, (r.exportedAt ? 'Gerado em ' + when(Date.parse(r.exportedAt)) + ' · ' : '') + r.total + ' registros no arquivo'),
      r.sameDevice ? h('p', { class: 'small' }, 'Este arquivo foi gerado neste mesmo aparelho, então nada mudou.') : null,
      d.changed === 0 && !r.sameDevice ? h('p', null, 'Nada de novo: os seus dados já estavam em dia com o arquivo.') : null,
      d.groups.map((x) => h('p', { class: 'small', style: 'margin:0 0 6px' }, h('b', null, x.title + ': '), x.text)),
      d.highlights.length ? h('ul', { class: 'small', style: 'margin:6px 0 10px' }, d.highlights.map((t) => h('li', null, t))) : null,
      d.unchanged ? h('p', { class: 'small muted' }, d.unchanged + (d.unchanged === 1 ? ' registro já estava igual ou era mais antigo e foi mantido.' : ' registros já estavam iguais ou eram mais antigos e foram mantidos.')) : null,
      d.overwritten ? h('div', { class: 'card warn', style: 'margin:8px 0' }, h('p', { class: 'small', style: 'margin:0' }, h('b', null, 'Atenção: '), d.overwritten + (d.overwritten === 1 ? ' edição feita neste aparelho foi substituída' : ' edições feitas neste aparelho foram substituídas') + ' por versões mais recentes do outro aparelho' + (d.overwrittenTitles.length ? ' (' + d.overwrittenTitles.map((t) => '“' + t + '”').join(', ') + ')' : '') + '.')) : null,
      r.clock ? h('div', { class: 'card warn', style: 'margin:8px 0' }, h('p', { class: 'small', style: 'margin:0' }, h('b', null, 'Confira o relógio: '), 'há registros com data no futuro. Com a data ou a hora errada em um dos celulares, a "edição mais recente" pode escolher a versão errada.')) : null,
      h('button', { class: 'btn secondary block', type: 'button', id: 'sy-close', onclick: () => { lastResult = null; UI().render(); } }, 'Fechar'));
  }

  async function viewSync() {
    const U = UI(), h = U.h;
    const meta = await getMeta();
    const pending = await pendingCount();
    const pausada = !!(await readSyncMeta()).nuvemPausada;
    const sendMsg = h('p', { class: 'small', role: 'status', style: 'margin:8px 0 0' });
    const srvMsg = h('p', { class: 'small', role: 'status', style: 'margin:8px 0 0' });
    const avMsg = h('p', { class: 'small', role: 'status', style: 'margin:8px 0 0' });
    const av = await estadoAvisos();
    const sincronizadoPela = !!supabaseCfg() && !!(await pairSecret(false));
    const recvMsg = h('div', { class: 'err', role: 'alert' });
    const kids = [back('mais', 'Mais'), h('h1', null, 'Sincronizar')];
    if (lastError) kids.push(h('div', { class: 'card danger', role: 'alert', id: 'sy-error' }, h('p', { class: 'small', style: 'margin:0 0 8px' }, lastError), h('button', { class: 'chip', type: 'button', onclick: () => { lastError = ''; U.render(); } }, 'Fechar')));
    if (lastResult) kids.push(resultCard(lastResult));

    if (!isTwo()) {
      kids.push(h('p', { class: 'muted' }, 'Mantenha os dois celulares com as mesmas tarefas, orações, memórias e datas.'), modeCard());
    } else {
      kids.push(h('p', { class: 'muted' }, 'Mantenham os dois celulares com as mesmas tarefas, orações, memórias e datas. Sem nuvem: o arquivo viaja pelo WhatsApp.'),
        h('div', { class: 'card' },
          h('div', { class: 'kv' }, h('span', null, 'Alterações ainda não enviadas'), h('b', { id: 'sy-pending' }, String(pending))),
          h('div', { class: 'kv' }, h('span', null, 'Último envio'), h('b', null, meta.lastExportAt ? when(meta.lastExportAt) : 'nunca')),
          h('div', { class: 'kv' }, h('span', null, 'Última recepção'), h('b', null, meta.lastImportAt ? when(meta.lastImportAt) : 'nunca'))),
        h('div', { class: 'card' }, h('h3', null, '1. Enviar as minhas alterações'),
          h('p', { class: 'small' }, 'Gera um arquivo com todos os registros do casal (sem as fotos) e abre o menu Compartilhar. Escolha o WhatsApp e envie para o seu cônjuge.'),
          h('button', { class: 'btn block', type: 'button', id: 'sy-send', onclick: guard(async () => {
            const r = await sendNow('share');
            if (!r) return;
            U.toast(r.how === 'share' ? 'Arquivo enviado pelo menu Compartilhar.' : 'Arquivo baixado. Envie-o pelo WhatsApp.');
            U.render();
          }) }, 'Enviar minhas alterações'),
          h('button', { class: 'btn secondary block', type: 'button', id: 'sy-download', style: 'margin-top:8px', onclick: guard(async () => {
            const r = await sendNow('download');
            sendMsg.textContent = 'Arquivo baixado: ' + r.name + ' (' + r.records + ' registros). Envie-o pelo WhatsApp.';
            U.toast('Arquivo baixado.');
            setTimeout(() => U.render(), 800);
          }) }, 'Baixar o arquivo (.json)'), sendMsg),
        h('div', { class: 'card' }, h('h3', null, '2. Receber as alterações do cônjuge'),
          h('p', { class: 'small' }, 'No WhatsApp, abra o arquivo recebido, toque em Compartilhar e escolha Três Dobras (precisa do app instalado). Ou escolha o arquivo aqui:'),
          h('label', { class: 'btn secondary block', for: 'sy-file' }, 'Escolher o arquivo recebido'),
          h('input', { id: 'sy-file', class: 'sr', type: 'file', accept: '.json,application/json,text/plain', onchange: async (e) => {
            const file = e.target.files && e.target.files[0];
            e.target.value = '';
            if (!file) return;
            try { await receiveObject(await readFileJson(file)); U.render(); } catch (x) { recvMsg.textContent = x.message; }
          } }), recvMsg),
        h('div', { class: 'card danger' }, h('h3', null, 'Cópia do casal no servidor'),
          h('p', { class: 'small' }, pausada
            ? 'A sincronização pela internet está pausada neste aparelho. Os dados continuam aqui e no outro celular.'
            : 'Apaga só a cópia guardada no servidor. Os dados continuam nos dois celulares; a sincronização pela internet pausa neste aparelho até você religar.'),
          pausada
            ? h('button', { class: 'btn block', type: 'button', onclick: async () => {
                try { await retomarSincronizacao(); srvMsg.textContent = 'Sincronização religada.'; setTimeout(() => U.render(), 600); }
                catch (x) { srvMsg.textContent = x.message; }
              } }, 'Voltar a sincronizar')
            : h('button', { class: 'btn danger block', type: 'button', onclick: async () => {
                if (!confirm('Apagar a cópia do casal no servidor? Os dados continuam nos dois celulares, mas a sincronização pela internet fica pausada neste aparelho até você religar.')) return;
                srvMsg.textContent = 'Apagando a cópia no servidor…';
                try {
                  const apagado = await apagarCopiaNoServidor();
                  srvMsg.textContent = apagado ? 'Cópia apagada do servidor. Os dados deste aparelho foram mantidos.' : 'Não havia cópia no servidor. Sincronização pausada neste aparelho.';
                  setTimeout(() => U.render(), 900);
                } catch (x) { srvMsg.textContent = 'Não consegui apagar no servidor: ' + x.message + '. Nada foi alterado.'; }
              } }, 'Apagar a cópia no servidor'),
          srvMsg),
        (sincronizadoPela ? h('div', { class: 'card soft' }, h('h3', null, 'Avisos com o app fechado'),
          h('p', { class: 'small' }, !av.suportado ? 'Disponível no Chrome do Android.'
            : av.ativo ? 'Ativo neste aparelho. O aviso diz só que há novidades; os dados continuam no app.'
            : 'Avisa quando o outro celular muda algo. O aviso não leva conteúdo.'),
          av.suportado ? h('button', { class: 'btn block', type: 'button', onclick: async () => {
            avMsg.textContent = av.ativo ? 'Desativando…' : 'Ativando…';
            try { if (av.ativo) await desativarAvisos(); else await ativarAvisos(); avMsg.textContent = ''; setTimeout(() => U.render(), 300); }
            catch (x) { avMsg.textContent = x.message; }
          } }, av.ativo ? 'Desativar avisos neste aparelho' : 'Ativar avisos neste aparelho') : null,
          avMsg) : null),
        h('div', { class: 'card soft' }, h('h3', null, 'Parear outro aparelho'),
          h('p', { class: 'small' }, 'O outro celular ainda não está no casal? Mostre o código (e o QR Code) para ele entrar.'),
          h('a', { class: 'btn secondary block', href: '#/mais/sincronizar/codigo', id: 'sy-pair' }, 'Código do casal')),
        h('details', { class: 'card' }, h('summary', null, 'Como funciona'),
          h('ul', { class: 'small' },
            h('li', null, 'A mesclagem é automática: para cada item vale a edição mais recente. Nada mais novo que o seu é apagado.'),
            h('li', null, 'Exclusões também sincronizam, e um item excluído não volta sozinho.'),
            h('li', null, 'As fotos ficam só em cada aparelho: o outro celular vê "foto só em outro aparelho".'),
            h('li', null, 'Os arquivos guardam tudo em texto aberto. Apague-os do WhatsApp depois de importar, se preferir.'),
            h('li', null, 'Confira a data e a hora dos dois celulares: o relógio decide qual edição é a mais recente.'))));
      if (meta.log.length) kids.push(h('h2', null, 'Histórico'), h('div', { class: 'list' }, meta.log.map((l) => h('div', { class: 'item' }, h('span', null, h('span', { class: 'small muted' }, when(l.at) + ' · ' + (l.dir === 'out' ? 'enviado' : 'recebido')), h('br'), h('span', { class: 'small' }, l.text))))));
    }
    return h('div', null, kids);
  }

  // ---------- tela: código do casal ----------
  // Segredo do casal: fica só neste aparelho (configuração local, fora do backup). Criado na primeira vez que precisa.
  async function pairSecret(create) {
    const raw = await DB().meta.get('pairSecret');
    if (raw && raw.length) return Uint8Array.from(raw);
    if (!create) return null;
    const sec = S().randomSecret();
    await DB().meta.set('pairSecret', Array.from(sec));
    return sec;
  }

  async function viewCode() {
    const U = UI(), h = U.h, st = U.state;
    const bk = back('mais/sincronizar', 'Sincronizar');
    if (!isTwo()) return h('div', null, bk, h('h1', null, 'Código do casal'), modeCard());
    let code = '', err = '', svg = null;
    try { code = S().encodePairCodeV2(st.couple.id, [st.persons[0].id, st.persons[1].id], await pairSecret(true)); } catch (e) { err = e.message; }
    if (code) { try { svg = qrSvg(code); } catch (e) { svg = null; } }
    const shareText = 'Código do casal no Três Dobras: ' + code + '\n\nNo outro celular: abra o Três Dobras, toque em “Entrar com o código do casal” e cole este código.';
    return h('div', null, bk, h('h1', null, 'Código do casal'),
      h('p', { class: 'muted' }, 'Para o outro celular entrar no casal sem cadastro. O código leva só a chave do casal: nomes, fase e datas chegam pelo arquivo de sincronização, cifrado.'),
      err ? h('div', { class: 'card danger', role: 'alert' }, h('p', { class: 'small', style: 'margin:0' }, err)) : null,
      code ? h('div', null,
        svg ? h('div', { class: 'card qr-wrap' }, svg, h('p', { class: 'small muted', style: 'margin:10px 0 0;text-align:center' }, 'Leia com a câmera do outro celular (ou com o Google Lens), copie o texto e cole em “Entrar com o código do casal”.')) : null,
        h('div', { class: 'field' }, h('label', { for: 'sy-code' }, 'Código (texto)'), h('textarea', { id: 'sy-code', class: 'codebox', rows: '4', readonly: true, value: code })),
        h('button', { class: 'btn block', type: 'button', id: 'sy-copy', onclick: guard(async () => { U.toast((await copyText(code)) ? 'Código copiado.' : 'Não foi possível copiar. Selecione o texto e copie manualmente.'); }) }, 'Copiar o código'),
        navigator.share ? h('button', { class: 'btn secondary block', type: 'button', id: 'sy-share-code', style: 'margin-top:8px', onclick: guard(async () => {
          try { await navigator.share({ title: 'Código do casal — Três Dobras', text: shareText }); } catch (e) { if (!(e && e.name === 'AbortError')) throw e; }
        }) }, 'Compartilhar o código') : null,
        h('h2', null, 'No outro celular'),
        h('ol', { class: 'howto' }, h('li', null, 'Abra o Três Dobras (instalado pelo Chrome).'), h('li', null, 'Na primeira tela, toque em “Entrar com o código do casal”.'), h('li', null, 'Cole o código, escolha quem é você e confirme.'), h('li', null, 'Depois, aqui, toque em “Enviar minhas alterações” para ele receber tudo o que já foi registrado.'))) : null);
  }

  // ---------- início e menu ----------
  async function moreSubtitle() {
    if (!isTwo()) return 'Disponível no modo Dois aparelhos';
    const p = await pendingCount();
    if (p > 0) return p + (p === 1 ? ' alteração ainda não enviada' : ' alterações ainda não enviadas');
    const m = await getMeta();
    return m.lastExportAt || m.lastImportAt ? 'Em dia · última troca em ' + when(Math.max(m.lastExportAt, m.lastImportAt)) : 'Enviar e receber alterações, código do casal';
  }

  // Pendência pela internet: o estado local é diferente do último estado enviado ao servidor.
  async function nuvemPending() {
    const sec = await pairSecret(false);
    if (!sec) return false;
    const raw = await readSyncMeta();
    const hash = await CA.nuvem.stateHash(await buildFile());
    return hash !== ((raw.nuvem && raw.nuvem.hash) || '');
  }
  function horaCurta(ms) { return new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  async function nuvemHomeCard() {
    const h = UI().h, raw = await readSyncMeta(), st = nuvem;
    const pend = await nuvemPending();
    const ultimo = raw.nuvemLastOk || st.lastOk || 0;
    let texto;
    if (raw.nuvemPausada) texto = 'Sincronização pausada neste aparelho. Os dados continuam aqui.';
    else if (st.status === 'sem conexão' || st.status === 'erro') texto = 'Sem conexão agora. Suas alterações estão guardadas e serão enviadas quando a internet voltar.';
    else if (ultimo) texto = 'Sincronizado às ' + horaCurta(ultimo) + '.';
    else texto = 'Aguardando a primeira sincronização.';
    if (pend && !raw.nuvemPausada) texto += ' Há alterações ainda não enviadas.';
    return h('div', { class: 'card' + (pend && !raw.nuvemPausada ? '' : ' soft'), id: 'sy-home' }, h('span', { class: 'badge' }, 'Sincronização'),
      h('p', { class: 'small', style: 'margin:8px 0 10px' }, texto),
      h('a', { class: 'btn secondary block', href: '#/mais/sincronizar' }, 'Ver sincronização'));
  }

  async function homeCard() {
    if (!isTwo()) return null;
    if (supabaseCfg() && (await pairSecret(false))) return nuvemHomeCard();
    const h = UI().h, m = await getMeta(), p = await pendingCount();
    if (p === 0 && (m.lastExportAt || m.lastImportAt)) return null;
    return h('div', { class: 'card' + (p > 0 ? '' : ' soft'), id: 'sy-home' }, h('span', { class: 'badge' }, 'Sincronização'),
      h('p', { class: 'small', style: 'margin:8px 0 10px' }, p > 0 ? 'Você tem ' + p + (p === 1 ? ' alteração que ainda não foi enviada' : ' alterações que ainda não foram enviadas') + ' ao seu cônjuge.' : 'Seu cônjuge usa outro celular? Sincronizem para ver o que cada um registrou.'),
      h('a', { class: 'btn secondary block', href: '#/mais/sincronizar' }, 'Sincronizar'));
  }

  async function route(r) {
    const h = UI().h;
    if (r === 'mais/sincronizar') return viewSync();
    if (r === 'mais/sincronizar/codigo') return viewCode();
    return h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/mais/sincronizar' }, 'Ir para Sincronizar'));
  }

  // ---------- Sincronização pela internet (enviar o estado inteiro, cifrado) ----------
  // Só roda se o endereço do servidor estiver configurado (config.js). Sem internet, nada se perde:
  // as alterações ficam no aparelho e o próximo ciclo envia.
  const nuvem = { running: false, timer: null, rt: null, status: 'desligada', lastOk: 0, lastError: '' };
  function serverBase() { return String((g.CA_BUILD && g.CA_BUILD.serverUrl) || '').replace(/\/+$/, ''); }
  function supabaseCfg() {
    const b = g.CA_BUILD || {};
    return b.supabaseUrl && b.supabaseKey ? { url: String(b.supabaseUrl).replace(/\/+$/, ''), key: String(b.supabaseKey) } : null;
  }
  async function transport(sec) {
    const sb = supabaseCfg();
    if (sb) return CA.nuvem.supabaseTransport(sb, await CA.nuvem.tokenOf(sec));
    return CA.nuvem.workerTransport(serverBase());
  }
  async function readSyncMeta() { return (await DB().meta.get('sync')) || {}; }
  // Canal de tempo real: criado assim que existir casal e chave (inclusive depois de parear com o app aberto).
  async function ensureRealtime() {
    const sb = supabaseCfg();
    if (!sb || nuvem.rt || !CA.nuvem.realtime || !UI().state.couple) return;
    const sec = await pairSecret(false);
    if (!sec) return;
    nuvem.rt = CA.nuvem.realtime(sb, await CA.nuvem.pairIdOf(sec), () => nuvemCycle());
  }
  async function nuvemCycle() {
    if (!(supabaseCfg() || serverBase()) || nuvem.running || !UI().state.couple) return;
    if ((await readSyncMeta()).nuvemPausada) { nuvem.status = 'pausada'; return; }
    const sec = await pairSecret(false);
    if (!sec) { nuvem.status = 'sem chave do casal'; return; }
    await ensureRealtime();
    nuvem.running = true; nuvem.status = 'sincronizando';
    try {
      const raw = await readSyncMeta();
      const res = await CA.nuvem.syncOnce({
        transport: await transport(sec), secret: sec, last: raw.nuvem || { version: 0, hash: '' },
        buildPayload: buildFile, seal: S().sealSyncFile,
        mergeRemote: (sealed) => receiveObject(sealed)
      });
      const after = await readSyncMeta();   // relê: a mesclagem pode ter gravado o registro
      after.nuvem = res.last;
      after.nuvemLastOk = Date.now();
      await DB().meta.set('sync', after);
      nuvem.lastOk = after.nuvemLastOk; nuvem.lastError = ''; nuvem.status = 'sincronizado';
      if (res.pushed) {
        // O texto do aviso usa a última alteração feita aqui, desde o aviso anterior.
        const desde = after.nuvemLastAviso || 0;
        const texto = await textoDoAviso(desde);
        after.nuvemLastAviso = Date.now();
        await DB().meta.set('sync', after);
        avisarOutros(texto);
      }
      // Fotos: falha numa foto não derruba a sincronização do estado.
      let fotos = { baixadas: 0, removidas: 0 };
      try { fotos = await sincronizarFotos(); } catch (e) { /* tenta de novo no próximo ciclo */ }
      // Algo mudou (chegou ou foi enviado): redesenha a tela, sem atrapalhar quem está digitando.
      const foco = (document.activeElement && document.activeElement.tagName) || '';
      if ((res.pulled || res.pushed || fotos.baixadas || fotos.removidas) && !/^(INPUT|TEXTAREA|SELECT)$/.test(foco)) UI().render();
    } catch (e) {
      const antes = nuvem.status;
      nuvem.lastError = e.message || 'Erro ao sincronizar'; nuvem.status = e.code === 'offline' ? 'sem conexão' : 'erro';
      // Redesenha só quando a conexão mudou (não a cada tentativa), e sem atrapalhar quem está digitando.
      const foco = (document.activeElement && document.activeElement.tagName) || '';
      if (antes !== nuvem.status && !/^(INPUT|TEXTAREA|SELECT)$/.test(foco)) UI().render();
    } finally { nuvem.running = false; }
  }
  async function startNuvem() {
    if (!(supabaseCfg() || serverBase()) || nuvem.timer) return;
    nuvem.timer = setInterval(nuvemCycle, 30000);
    // Tempo real: o banco avisa quando há versão nova. O aviso não leva conteúdo; o aparelho busca.
    await ensureRealtime();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) nuvemCycle(); });
    window.addEventListener('online', nuvemCycle);
    nuvemCycle();
  }

  // ---------- Fotos: envio, recebimento e remoção pela internet ----------
  // Formato dentro da cifragem: [4 bytes: tamanho do cabeçalho][cabeçalho JSON][miniatura][imagem].
  const FOTO_LOTE = 5;   // fotos por direção a cada ciclo (não trava o app)
  async function empacotarFoto(meta, thumb, img) {
    const m = Object.assign({}, meta); delete m.thumb;
    const tb = thumb ? new Uint8Array(await thumb.arrayBuffer()) : new Uint8Array(0);
    const ib = new Uint8Array(await img.arrayBuffer());
    const head = new TextEncoder().encode(JSON.stringify({ meta: m, thumbLen: tb.length, imgLen: ib.length, imgType: img.type || 'image/jpeg' }));
    const out = new Uint8Array(4 + head.length + tb.length + ib.length);
    new DataView(out.buffer).setUint32(0, head.length);
    out.set(head, 4); out.set(tb, 4 + head.length); out.set(ib, 4 + head.length + tb.length);
    return out;
  }
  function desempacotarFoto(bytes) {
    const hl = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0);
    const h = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + hl)));
    const ini = 4 + hl, tb = bytes.subarray(ini, ini + h.thumbLen), ib = bytes.subarray(ini + h.thumbLen, ini + h.thumbLen + h.imgLen);
    return { meta: h.meta, thumb: h.thumbLen ? new Blob([tb], { type: 'image/jpeg' }) : null, img: new Blob([ib], { type: h.imgType }) };
  }
  // Remoção de foto: registra a pendência antes de apagar localmente. Sem isso, a foto voltaria do servidor.
  async function registrarFotoApagada(id) {
    const m = await readSyncMeta();
    m.fotosApagadas = Array.from(new Set((m.fotosApagadas || []).concat([id])));
    m.fotosNoServidor = (m.fotosNoServidor || []).filter((x) => x !== id);
    await DB().meta.set('sync', m);
  }
  // Um ciclo de fotos. Envia as novas, baixa as que faltam, remove as apagadas (aqui ou no outro aparelho).
  async function sincronizarFotos() {
    const sec = await pairSecret(false), sb = supabaseCfg();
    if (!sec || !sb) return { enviadas: 0, baixadas: 0, removidas: 0 };
    const pid = await CA.nuvem.pairIdOf(sec), tok = await CA.nuvem.tokenOf(sec);
    const t = CA.nuvem.supabaseTransport(sb, tok);
    const m = await readSyncMeta();
    const noServidor = new Set(m.fotosNoServidor || []);
    const pendentes = (m.fotosApagadas || []).slice();
    const remotas = new Set(await t.listarFotos(pid));
    let removidas = 0, enviadas = 0, baixadas = 0;
    // 1) Apaga no servidor o que foi apagado aqui (pendências).
    const ainda = [];
    for (const id of pendentes) {
      try { await t.apagarFoto(pid, id); remotas.delete(id); removidas++; } catch (e) { ainda.push(id); }
    }
    // 2) Foi apagada no outro aparelho (estava aqui e sumiu do servidor): apaga localmente.
    const locais = await DB().photos.list();
    for (const meta of locais) {
      if (noServidor.has(meta.id) && !remotas.has(meta.id)) { await DB().photos.remove(meta.id); noServidor.delete(meta.id); removidas++; }
    }
    // 3) Envia fotos locais que o servidor ainda não tem.
    const locaisAgora = new Set((await DB().photos.list()).map((x) => x.id));
    for (const meta of await DB().photos.list()) {
      if (enviadas >= FOTO_LOTE) break;
      if (remotas.has(meta.id)) { noServidor.add(meta.id); continue; }
      const img = await DB().photos.blob(meta.id);
      if (!img) continue;
      try {
        const bytes = await empacotarFoto(meta, meta.thumb, img);
        await t.gravarFoto(pid, meta.id, await CA.nuvem.cifrarFoto(bytes, sec, pid, meta.id));
        noServidor.add(meta.id); enviadas++;
      } catch (e) { if (e.code !== 'too-large') throw e; /* foto grande demais: fica só neste aparelho */ }
    }
    // 4) Baixa fotos do servidor que este aparelho ainda não tem.
    for (const id of remotas) {
      if (baixadas >= FOTO_LOTE) break;
      if (locaisAgora.has(id) || ainda.includes(id)) continue;
      try {
        const txt = await t.obterFoto(pid, id);
        if (!txt) continue;
        const { meta, thumb, img } = desempacotarFoto(await CA.nuvem.decifrarFoto(txt, sec, pid, id));
        if (thumb) meta.thumb = thumb;
        await DB().photos.put(Object.assign(meta, { id: id }), img);
        noServidor.add(id); baixadas++;
      } catch (e) { /* uma foto com problema não impede as outras */ }
    }
    const fim = await readSyncMeta();
    fim.fotosNoServidor = Array.from(noServidor);
    fim.fotosApagadas = ainda;
    await DB().meta.set('sync', fim);
    return { enviadas: enviadas, baixadas: baixadas, removidas: removidas };
  }

  // ---------- Avisos com o app fechado (Web Push, sem conteúdo) ----------
  const sbHeaders = (key) => ({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' });
  // Sem service worker (ex.: arquivo único aberto direto), a espera teria fim: limita a 6 segundos com aviso claro.
  const prontoServiceWorker = () => Promise.race([g.navigator.serviceWorker.ready,
    new Promise((_, rej) => setTimeout(() => rej(new Error('Os avisos precisam do aplicativo instalado. Instale-o pelo Chrome e tente de novo.')), 6000))]);
  const avisosSuportados = () => !!(g.Notification && g.navigator && g.navigator.serviceWorker && g.PushManager);
  async function credenciaisAvisos() {
    const sec = await pairSecret(false), sb = supabaseCfg();
    if (!sec || !sb) return null;
    return { sb: sb, pair: await CA.nuvem.pairIdOf(sec), token: await CA.nuvem.tokenOf(sec) };
  }
  async function ativarAvisos() {
    if (!avisosSuportados()) throw new Error('Este navegador não oferece avisos com o app fechado. Use o Chrome do Android.');
    const vapid = (g.CA_BUILD && g.CA_BUILD.vapidPublic) || '';
    if (!vapid) throw new Error('Avisos não configurados neste aplicativo.');
    const cred = await credenciaisAvisos();
    if (!cred) throw new Error('Sincronize pela internet antes de ativar os avisos.');
    if ((await g.Notification.requestPermission()) !== 'granted') throw new Error('Permissão de notificação negada. Libere-a nas configurações do navegador.');
    const reg = await prontoServiceWorker();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: CA.nuvem.fromB64u(vapid) });
    const j = sub.toJSON();
    const r = await fetch(cred.sb.url + '/rest/v1/rpc/registrar_inscricao', { method: 'POST', headers: sbHeaders(cred.sb.key),
      body: JSON.stringify({ p_pair: cred.pair, p_token: cred.token, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }) });
    if (!r.ok) throw new Error('Não foi possível registrar este aparelho. Tente de novo com a internet ligada.');
    const m = await readSyncMeta(); m.avisosEndpoint = j.endpoint; await DB().meta.set('sync', m);
    return true;
  }
  async function desativarAvisos() {
    const cred = await credenciaisAvisos(), m = await readSyncMeta();
    const endpoint = m.avisosEndpoint;
    if (g.navigator && g.navigator.serviceWorker) {
      const reg = await prontoServiceWorker();
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    }
    if (cred && endpoint) {
      await fetch(cred.sb.url + '/rest/v1/rpc/remover_inscricao', { method: 'POST', headers: sbHeaders(cred.sb.key),
        body: JSON.stringify({ p_pair: cred.pair, p_token: cred.token, p_endpoint: endpoint }) }).catch(() => {});
    }
    const fim = await readSyncMeta(); delete fim.avisosEndpoint; await DB().meta.set('sync', fim);
    return true;
  }
  // Após uma mudança enviada, pede à função que avise os outros aparelhos. Falha aqui não afeta a sincronização.
  // Texto do aviso: "Ana respondeu no mural de gratidão". Vem da última alteração feita NESTE aparelho.
  async function textoDoAviso(desde) {
    const meuAparelho = await DB().deviceId(), cid = UI().state.couple ? UI().state.couple.id : null;
    let melhor = null;
    if (cid && CA.notif && CA.notif.ROTULO) {
      for (const t of Object.keys(CA.notif.ROTULO)) {
        for (const r of await DB().list(t)) {
          if (r.by !== meuAparelho || r.updatedAt <= desde || !CA.schema.mine(r, t, cid)) continue;
          if (!melhor || r.updatedAt > melhor.r.updatedAt) melhor = { r: r, t: t };
        }
      }
    }
    if (!melhor) return 'Há novidades no casal.';
    return UI().me().data.name + ' ' + CA.notif.ROTULO[melhor.t](melhor.r);
  }
  async function avisarOutros(texto) {
    const cred = await credenciaisAvisos(), m = await readSyncMeta();
    if (!cred || !m.avisosEndpoint) return;
    fetch(cred.sb.url + '/functions/v1/avisar-casal', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cred.sb.key },
      body: JSON.stringify({ pair: cred.pair, token: cred.token, endpoint: m.avisosEndpoint, texto: texto }) }).catch(() => {});
  }
  async function estadoAvisos() {
    const m = await readSyncMeta();
    return { suportado: avisosSuportados(), ativo: !!m.avisosEndpoint, permissao: g.Notification ? g.Notification.permission : 'indisponível' };
  }

  // ---------- Cópia do casal no servidor: apagar (com confirmação) e voltar a sincronizar ----------
  async function podeApagarServidor() {
    return !!supabaseCfg() && !!(await pairSecret(false));
  }
  // Apaga só a cópia do servidor. Se falhar, nada muda. Se der certo, a sincronização pela internet pausa
  // neste aparelho (senão o próprio aparelho recriaria a cópia no próximo ciclo). Os dados locais não são tocados.
  async function apagarCopiaNoServidor() {
    const sb = supabaseCfg();
    if (!sb) throw new Error('A sincronização pela internet não está configurada neste aplicativo.');
    const sec = await pairSecret(false);
    if (!sec) throw new Error('Este aparelho não tem a chave do casal.');
    const apagado = await CA.nuvem.apagarNoServidor(sb, sec);
    if (nuvem.rt) { nuvem.rt.close(); nuvem.rt = null; }
    const m = await readSyncMeta();
    m.nuvem = { version: 0, hash: '' };
    m.nuvemPausada = true;
    await DB().meta.set('sync', m);
    nuvem.status = 'pausada';
    return apagado;
  }
  async function retomarSincronizacao() {
    const m = await readSyncMeta();
    m.nuvemPausada = false;
    await DB().meta.set('sync', m);
    nuvem.status = 'desligada';
    await nuvemCycle();
  }

  CA.syncView = { ativarAvisos, desativarAvisos, estadoAvisos, _pacote: { empacotarFoto, desempacotarFoto }, registrarFotoApagada, sincronizarFotos, apagarCopiaNoServidor, retomarSincronizacao, podeApagarServidor, route, homeCard, moreSubtitle, consumeInbox, receiveObject, sendNow, copyText, qrSvg, startNuvem, nuvemCycle, nuvemStatus: () => ({ ...nuvem }) };
})(globalThis);
