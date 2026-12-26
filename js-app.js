(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const U = CA.util;
  const DB = CA.db;
  const BUILD = g.CA_BUILD || {};
  const SINGLE = !!BUILD.single;
  const ICON = BUILD.icon || 'icon.svg';

  const PHASES = {
    noivado: { label: 'Noivado', desc: 'Preparando o casamento' },
    recem: { label: 'Recém-casados', desc: 'Primeiros anos de casamento' },
    rotina: { label: 'Casados na rotina', desc: 'Construindo o dia a dia a dois' },
    bodas: { label: 'Longa jornada', desc: 'Muitos anos juntos, renovando a aliança' }
  };

  const state = { couple: null, persons: [], meId: null, deviceId: null, deferredInstall: null, updateWorker: null };
  CA.state = state;

  // ---------- DOM helpers (sem innerHTML com dados do usuário) ----------
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'string') e.style.cssText = v; // CSSOM: permitido pela política de segurança
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    (function add(list) {
      for (const c of list) {
        if (Array.isArray(c)) add(c);
        else if (c === null || c === undefined || c === false) continue;
        else e.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
      }
    })(kids);
    return e;
  }

  function svgIcon(d) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }

  const ICONS = {
    home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    tasks: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9',
    book: 'M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z',
    heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
    more: 'M5 12h.01M12 12h.01M19 12h.01'
  };

  function welcomeArt() {
    const wrap = document.createElement('div');
    // SVG estático e confiável (sem dados do usuário)
    wrap.innerHTML =
      '<svg viewBox="0 0 200 200" role="img" aria-label="Duas alianças entrelaçadas sob uma cruz">' +
      '<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6C63B5"/><stop offset="1" stop-color="#E58F7B"/></linearGradient></defs>' +
      '<g fill="none" stroke="url(#g1)" stroke-width="9" stroke-linecap="round">' +
      '<circle cx="80" cy="130" r="38"/><circle cx="120" cy="130" r="38"/>' +
      '<path d="M100 22v62M80 44h40"/></g></svg>';
    return wrap.firstChild;
  }

  function toast(msg) {
    const old = document.querySelector('.toast');
    if (old) old.remove();
    const t = h('div', { class: 'toast', role: 'status' }, msg);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  }

  // ---------- Estado ----------
  async function loadState() {
    state.deviceId = await DB.deviceId();
    const coupleId = await DB.meta.get('coupleId');
    state.meId = (await DB.meta.get('meId')) || null;
    state.couple = null;
    state.persons = [];
    if (coupleId) {
      const rec = await DB.getRecord(coupleId);
      if (CA.schema.mine(rec, 'couple', coupleId)) {
        state.couple = rec;
        state.persons = (await DB.list('person'))
          .filter((p) => CA.schema.mine(p, 'person', coupleId))
          .sort((a, b) => a.data.order - b.data.order);
      }
    }
  }

  const me = () => state.persons.find((p) => p.id === state.meId) || state.persons[0] || null;
  const spouse = () => state.persons.find((p) => p.id !== (me() && me().id)) || null;
  const meName = () => (me() ? me().data.name : '');
  const spouseName = () => (spouse() ? spouse().data.name : '');
  const isSingleDevice = () => state.couple && state.couple.data.mode === 'single';

  // ---------- Roteamento ----------
  function route() {
    return (location.hash.replace(/^#\/?/, '') || '').replace(/\/+$/, '');
  }
  function go(path) { location.hash = '#/' + path; }

  let notifN = 0; // novidades do outro celular (para o sino)
  let renderSeq = 0; // descarta renderizações antigas que terminam depois de uma mais nova
  let lastRoute = null; // rota da última tela montada: distingue "navegar" de "atualizar a mesma tela"

  // Títulos sem salto de nível (h1 → h3) ganham aria-level, sem mudar a aparência: o leitor de tela vê uma hierarquia coerente.
  function fixHeadings(main) {
    let prev = 1;
    main.querySelectorAll('h1, h2, h3, h4').forEach((hd) => {
      let lvl = +hd.tagName[1];
      if (lvl > prev + 1) { lvl = prev + 1; hd.setAttribute('aria-level', String(lvl)); }
      prev = lvl;
    });
  }
  function setTitle(root) {
    const h1 = root.querySelector('main h1');
    document.title = (h1 && h1.textContent.trim() ? h1.textContent.trim() + ' · ' : '') + CA.APP_NAME;
  }
  function mount(root, tab, view, navigated, first) {
    const y = window.scrollY;
    root.replaceChildren(shell(tab, view));
    const main = root.querySelector('main');
    if (main) fixHeadings(main);
    setTitle(root);
    window.scrollTo(0, navigated ? 0 : y); // atualizar a mesma tela não joga o usuário para o topo
    if (navigated && !first) { // leitor de tela e teclado: o foco vai para o título da nova tela
      const h1 = root.querySelector('main h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
    if (CA.memView) CA.memView.commit(); // libera as URLs de imagem da tela anterior
  }
  // Resumo para o Azure Den: até 2 KB neste navegador, só com a permissão dada no Den. Nada sai do aparelho.
  async function resumoDen() {
    try {
      if (!(localStorage.getItem('azure-den.resumo.ok') || '').split(' ').includes('dobras')) return;
      const L = CA.spiritContent.DEVOTIONALS, hoje = new Date(), eu = me(), par = spouse(), dia = U.todayISO(), agenda = {};
      const log = (await DB.list('devlog')).filter((r) => CA.schema.mine(r, 'devlog', state.couple.id) && r.data.date === dia);
      const leu = (p) => !!p && log.some((r) => r.data.personId === p.id);
      for (let i = 0; i < 5; i++) {
        const q = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + i, 12), v = L[CA.engine.dayNumber(q) % L.length];
        agenda[U.todayISO(q)] = [String(v.title).slice(0, 60), String(v.ref).slice(0, 30)];
      }
      const d = { dia, agenda, leu: leu(eu), par: par ? [String(par.data.name).slice(0, 30), leu(par)] : null };
      const k = 'azure-den.resumo.dobras'; let s = JSON.stringify(d); if (!(localStorage.getItem(k) || '').endsWith(s + '}')) localStorage.setItem(k, `{"v":1,"em":${Date.now()},"dados":${s}}`);
    } catch (e) { /* sem espaço ou sem acesso: o app segue igual */ }
  }

  async function render() {
    const seq = ++renderSeq;
    const root = document.getElementById('app');
    if (!state.couple) {
      root.replaceChildren(h('main', { class: 'shell' }, renderOnboarding()));
      document.title = CA.APP_NAME;
      return;
    }
    const r = route();
    resumoDen();
    notifN = await CA.notif.contagem();
    const navigated = r !== lastRoute, first = lastRoute === null;
    lastRoute = r;
    const tab = r.split('/')[0];
    let view;
    const mod = tab === 'tarefas' ? CA.tasksView : tab === 'espiritual' ? CA.spiritView : tab === 'memorias' ? CA.memView : null;
    if (mod) { view = await mod.route(r); if (seq !== renderSeq) return; mount(root, tab, view, navigated, first); return; }
    switch (r) {
      case '': view = await viewHome(); break;
      case 'mais': view = await viewMore(); break;
      case 'mais/perfil': view = viewProfile(); break;
      case 'mais/backup': view = await viewBackup(); break;
      case 'mais/aparencia': view = viewAparencia(); break;
      case 'mais/versao': view = viewVersion(); break;
      case 'notificacoes': view = await viewNotificacoes(); break;
      case 'buscar': view = viewBusca(); break;
      case 'mais/aparelho': view = await viewDevice(); break;
      default:
        if (r.startsWith('mais/sincronizar')) { view = await CA.syncView.route(r); break; }
        if (r.startsWith('mais/lembretes')) { view = await CA.remView.route(r); break; }
        if (r.startsWith('mais/exportar')) { view = await CA.exportView.route(r); break; }
        view = h('div', null, h('h1', null, 'Página não encontrada'), h('a', { class: 'btn', href: '#/' }, 'Ir para o início'));
    }
    if (seq !== renderSeq) return;
    mount(root, tab, view, navigated, first);
  }

  function shell(tab, view) {
    const nav = [
      ['', 'Início', 'home'], ['tarefas', 'Tarefas', 'tasks'], ['espiritual', 'Espiritual', 'book'],
      ['memorias', 'Memórias', 'heart'], ['mais', 'Mais', 'more']
    ];
    const who = me();
    return h('div', { class: 'shell' },
      h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) { m.focus(); m.scrollIntoView(); } } }, 'Pular para o conteúdo'),
      h('header', { class: 'topbar' },
        h('div', { class: 'brand' }, h('img', { src: ICON, alt: '' }), CA.APP_NAME),
        h('a', { class: 'bell', href: '#/notificacoes', 'aria-label': 'Notificações' + (notifN ? ': ' + notifN + ' novas' : '') }, '🔔', notifN ? h('span', { class: 'bell-n' }, String(notifN)) : null),
        isSingleDevice() && who ? h('button', { class: 'chip', type: 'button', 'aria-label': 'Trocar quem está usando o aparelho', onclick: switchPerson }, 'Usando: ' + who.data.name) : null
      ),
      h('main', { id: 'main', tabindex: '-1' }, view),
      state.updateWorker ? h('div', { class: 'banner card warn' },
        h('p', null, h('b', null, 'Nova versão disponível.')),
        h('button', { class: 'btn block', type: 'button', onclick: () => state.updateWorker.postMessage({ type: 'SKIP_WAITING' }) }, 'Atualizar agora')) : null,
      h('nav', { class: 'tabs', 'aria-label': 'Navegação principal' }, h('div', { class: 'in' },
        nav.map(([p, label, ic]) => h('a', { href: '#/' + p, 'aria-current': tab === p ? 'page' : null }, svgIcon(ICONS[ic]), label))))
    );
  }

  async function switchPerson() {
    const other = spouse();
    if (!other) return;
    await DB.meta.set('meId', other.id);
    state.meId = other.id;
    toast('Agora usando como ' + other.data.name);
    render();
  }

  // ---------- Restauração de backup ----------
  async function readBackupFile(file, senha) {
    if (file.size > 20 * 1024 * 1024) throw new Error('Arquivo muito grande para ser um backup.');
    let obj;
    try { obj = JSON.parse(await file.text()); } catch (x) { throw new Error('Arquivo inválido: não é JSON.'); }
    if (CA.backupCifra && CA.backupCifra.ehCifrado(obj)) {
      if (!senha) throw new Error('Este backup tem senha. Digite a senha no campo acima e escolha o arquivo de novo.');
      obj = await CA.backupCifra.decifrarBackup(obj, senha);
    }
    return DB.validateBackup(obj);
  }

  const liveCouples = (obj) => obj.records.filter((r) => r && r.type === 'couple' && r.deleted === false && r.data);

  // ---------- Onboarding ----------
  const ob = { step: 0, me: '', spouse: '', mode: 'two', phase: '', weddingDate: '', startDate: '', error: '', adopt: null, code: '', who: '' };

  // ---------- Entrar em um casal que já existe (código do casal, arquivo de sincronização ou backup) ----------
  function personsOf(records, coupleId) {
    return records.filter((r) => r && r.type === 'person' && r.deleted === false && r.data && r.data.coupleId === coupleId).sort((a, b) => a.data.order - b.data.order);
  }
  function beginAdoptFromObject(obj) {
    const info = CA.sync.validateSyncFile(obj);
    const couples = liveCouples(obj).sort((a, b) => b.updatedAt - a.updatedAt);
    if (!couples.length) throw new Error('Este arquivo não contém um casal.');
    const coupleId = info.coupleId && couples.some((c) => c.id === info.coupleId) ? info.coupleId : couples[0].id;
    const ps = personsOf(obj.records, coupleId);
    if (ps.length < 2) throw new Error('O arquivo está incompleto: faltam as pessoas do casal.');
    ob.adopt = { source: 'file', kind: info.kind, records: obj.records, coupleId, persons: ps.slice(0, 2).map((p) => ({ id: p.id, name: p.data.name })), label: info.kind === 'sync' ? 'arquivo de sincronização' : 'backup' };
    ob.who = ''; ob.step = 'who'; ob.error = '';
  }
  function beginAdoptFromCode(text) {
    if (/TD1\./.test(String(text))) throw new Error('Este código é de uma versão antiga, que expõe nomes e datas. No outro celular, abra "Código do casal" de novo para gerar um código novo (TD2).');
    const info = CA.sync.decodePairCodeV2(text);
    ob.pending2 = info; ob.adopt = null; ob.who = ''; ob.step = 'file2'; ob.error = '';
  }
  // Segunda etapa da entrada pelo código: o arquivo traz nomes, fase e datas, cifrados com o segredo do código.
  async function importPairFile(file) {
    if (!file || !ob.pending2) return;
    try {
      let text = await file.text(), obj = null;
      try { obj = JSON.parse(text); } catch (e) { throw new Error('Este arquivo não é um arquivo de sincronização.'); }
      if (obj && obj.schema === 2) obj = await CA.sync.openSyncFile(obj, ob.pending2.secret);
      if (!obj || obj.coupleId !== ob.pending2.coupleId) throw new Error('Este arquivo não é deste casal. Use o arquivo enviado pelo outro celular depois de gerar este código.');
      beginAdoptFromObject(obj);
      ob.adopt.secret = ob.pending2.secret; ob.adopt.coupleId = ob.pending2.coupleId;
      ob.pending2 = null;
    } catch (x) { ob.error = x.message || 'Não foi possível abrir o arquivo.'; }
    render();
  }
  async function finishAdopt() {
    const a = ob.adopt;
    if (!a || !ob.who) { ob.error = 'Escolha quem é você.'; return render(); }
    try {
      await DB.applyRecords(a.records);
      await DB.meta.set('coupleId', a.coupleId);
      if (a.secret) await DB.meta.set('pairSecret', Array.from(a.secret));
      await DB.meta.set('meId', ob.who);
      if (a.source === 'file' && a.kind === 'sync') await DB.meta.set('sync', { lastExportAt: 0, lastImportAt: Date.now(), log: [{ at: Date.now(), dir: 'in', text: 'Entrou no casal por arquivo de sincronização: ' + a.records.length + ' registros' }] });
      if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) { /* ignorado */ } }
      Object.assign(ob, { step: 0, adopt: null, code: '', who: '', error: '' });
      await loadState();
      location.hash = '#/';
      toast('Pronto! Você entrou no casal como ' + meName() + '.');
      render();
    } catch (x) { ob.error = x.message; render(); }
  }
  // Também usados quando algo chega pelo menu Compartilhar.
  function joinFromCode(text) { ob.code = text; try { beginAdoptFromCode(text); } catch (x) { ob.step = 'join'; ob.error = x.message; } }
  function adoptFromObject(obj) { try { beginAdoptFromObject(obj); } catch (x) { ob.step = 0; ob.error = x.message; } }

  function stepsBar() {
    return h('div', { class: 'steps', 'aria-hidden': 'true' }, [0, 1, 2].map((i) => h('i', { class: ob.step - 1 >= i ? 'on' : '' })));
  }

  function renderOnboarding() {
    if (ob.step === 0) {
      return h('section', { class: 'welcome' },
        welcomeArt(),
        h('h1', null, CA.APP_NAME),
        h('p', { class: 'muted' }, 'Tarefas, devocionais e memórias para vocês crescerem juntos e mais perto de Deus.'),
        h('p', { class: 'verse' }, (function () { const v = CA.bible.resolve('Eclesiastes 4:12'); return '“' + (v ? v.parts[0].t : 'Versículo indisponível neste aparelho.') + '” — Eclesiastes 4:12 (ARC)'; })()),
        h('button', { class: 'btn block', type: 'button', onclick: () => { ob.step = 1; ob.error = ''; render(); } }, 'Começar'),
        h('p', { class: 'muted small', style: 'margin:16px 0 8px' }, 'Seu cônjuge ou você já usa o aplicativo em outro aparelho?'),
        h('button', { class: 'btn secondary block', type: 'button', id: 'ob-join', onclick: () => { ob.step = 'join'; ob.error = ''; render(); } }, 'Entrar com o código do casal'),
        h('div', { class: 'field', style: 'margin-top:10px' }, h('label', { for: 'ob-senha-backup' }, 'Senha do backup (só se ele tiver senha)'), h('input', { id: 'ob-senha-backup', type: 'password', autocomplete: 'off' })),
        h('label', { class: 'btn secondary block', for: 'ob-restore', style: 'margin-top:10px' }, 'Restaurar de um backup ou arquivo de sincronização'),
        h('input', { id: 'ob-restore', class: 'sr', type: 'file', accept: '.json,application/json,text/plain', onchange: async (e) => {
          const file = e.target.files && e.target.files[0];
          e.target.value = '';
          if (!file) return;
          try { beginAdoptFromObject(await readBackupFile(file, document.getElementById('ob-senha-backup').value)); } catch (x) { ob.error = x.message; }
          render();
        } }),
        h('div', { class: 'err', role: 'alert' }, ob.error)
      );
    }
    if (ob.step === 'join') {
      return h('section', null, h('h1', null, 'Entrar com o código do casal'),
        h('p', { class: 'muted' }, 'No outro celular, abra Mais → Sincronizar → Código do casal. Leia o QR Code com a câmera deste aparelho ou cole o código.'),
        CA.leitorQR && CA.leitorQR.suportado() ? h('button', { class: 'btn secondary block', type: 'button', id: 'ob-qr', onclick: async () => {
          ob.error = '';
          try { await CA.leitorQR.lerQR((texto) => { ob.code = texto; try { beginAdoptFromCode(texto); } catch (x) { ob.error = x.message; } render(); }); }
          catch (x) { ob.error = x.message; render(); }
        } }, 'Ler QR Code com a câmera') : h('p', { class: 'small muted' }, 'A leitura pela câmera funciona no Chrome do Android. Neste navegador, cole o código.'),
        h('div', { class: 'field' }, h('label', { for: 'ob-code' }, 'Código do casal'), h('textarea', { id: 'ob-code', rows: '4', placeholder: 'TD2.…', value: ob.code, oninput: (e) => { ob.code = e.target.value; } })),
        h('div', { class: 'err', role: 'alert' }, ob.error),
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary', type: 'button', onclick: () => { ob.step = 0; ob.error = ''; render(); } }, 'Voltar'),
          h('button', { class: 'btn', type: 'button', id: 'ob-code-go', onclick: () => { try { beginAdoptFromCode(ob.code); } catch (x) { ob.error = x.message; } render(); } }, 'Continuar')));
    }
    if (ob.step === 'file2' && ob.pending2) {
      return h('section', null, h('h1', null, 'Traga o arquivo do outro celular'),
        h('p', { class: 'muted' }, 'O código confirma o casal. Os nomes, a fase e as datas vêm no arquivo de sincronização, cifrado. No outro celular, toque em "Enviar minhas alterações" e traga o arquivo aqui.'),
        h('div', { class: 'field' }, h('label', { for: 'ob-file2' }, 'Arquivo de sincronização (.json)'), h('input', { id: 'ob-file2', type: 'file', accept: '.json,application/json', onchange: (e) => importPairFile(e.target.files && e.target.files[0]) })),
        h('div', { class: 'err', role: 'alert' }, ob.error),
        h('div', { class: 'row' }, h('button', { class: 'btn secondary', type: 'button', onclick: () => { ob.step = 'join'; ob.pending2 = null; ob.error = ''; render(); } }, 'Voltar')));
    }
    if (ob.step === 'who' && ob.adopt) {
      const a = ob.adopt;
      return h('section', null, h('h1', null, 'Quem é você?'),
        h('p', { class: 'muted' }, 'Você vai entrar no casal ' + a.persons[0].name + ' & ' + a.persons[1].name + ' (' + a.label + ').'),
        a.persons.map((p) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'who', value: p.id, checked: ob.who === p.id, onchange: () => { ob.who = p.id; } }), h('span', null, h('b', null, p.name)))),
        h('div', { class: 'err', role: 'alert' }, ob.error),
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary', type: 'button', onclick: () => { ob.step = a.source === 'code' ? 'join' : 0; ob.adopt = null; ob.error = ''; render(); } }, 'Voltar'),
          h('button', { class: 'btn', type: 'button', id: 'ob-adopt', onclick: finishAdopt }, 'Entrar neste casal')));
    }
    if (ob.step === 1) {
      const err = h('div', { class: 'err', role: 'alert' }, ob.error);
      return h('section', null, stepsBar(), h('h1', null, 'Quem são vocês?'), h('p', { class: 'muted' }, 'Os nomes aparecem nas tarefas e nos devocionais.'),
        h('div', { class: 'field' }, h('label', { for: 'ob-me' }, 'Seu nome'), h('input', { id: 'ob-me', type: 'text', maxlength: '40', autocomplete: 'given-name', value: ob.me, oninput: (e) => { ob.me = e.target.value; } })),
        h('div', { class: 'field' }, h('label', { for: 'ob-sp' }, 'Nome do seu cônjuge ou noivo(a)'), h('input', { id: 'ob-sp', type: 'text', maxlength: '40', value: ob.spouse, oninput: (e) => { ob.spouse = e.target.value; } })),
        h('h2', null, 'Como vão usar o aplicativo?'),
        [['two', 'Dois aparelhos', 'Cada um no seu celular, sincronizando por arquivo ou código.'], ['single', 'Um aparelho só', 'O casal compartilha este celular e alterna quem está usando.']].map(([v, t, d]) =>
          h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'mode', value: v, checked: ob.mode === v, onchange: () => { ob.mode = v; } }), h('span', null, h('b', null, t), h('span', { class: 'muted small' }, d)))),
        err,
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary', type: 'button', onclick: () => { ob.step = 0; ob.error = ''; render(); } }, 'Voltar'),
          h('button', { class: 'btn', type: 'button', onclick: () => {
            const a = ob.me.trim(), b = ob.spouse.trim();
            if (!a || !b) { ob.error = 'Informe os dois nomes.'; return render(); }
            if (a.toLowerCase() === b.toLowerCase()) { ob.error = 'Os nomes precisam ser diferentes.'; return render(); }
            ob.me = a; ob.spouse = b; ob.error = ''; ob.step = 2; render();
          } }, 'Continuar')));
    }
    if (ob.step === 2) {
      return h('section', null, stepsBar(), h('h1', null, 'Em que fase estão?'), h('p', { class: 'muted' }, 'Isso define as trilhas de conteúdo. Dá para mudar depois.'),
        Object.entries(PHASES).map(([k, p]) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'phase', value: k, checked: ob.phase === k, onchange: () => { ob.phase = k; } }), h('span', null, h('b', null, p.label), h('span', { class: 'muted small' }, p.desc)))),
        h('div', { class: 'err', role: 'alert' }, ob.error),
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary', type: 'button', onclick: () => { ob.step = 1; ob.error = ''; render(); } }, 'Voltar'),
          h('button', { class: 'btn', type: 'button', onclick: () => { if (!ob.phase) { ob.error = 'Escolha uma fase.'; return render(); } ob.error = ''; ob.step = 3; render(); } }, 'Continuar')));
    }
    return h('section', null, stepsBar(), h('h1', null, 'Datas importantes'), h('p', { class: 'muted' }, 'Opcional. Servem para contar o tempo juntos e para as contagens regressivas em Memórias.'),
      h('div', { class: 'field' }, h('label', { for: 'ob-st' }, 'Início do namoro'), h('input', { id: 'ob-st', type: 'date', value: ob.startDate, oninput: (e) => { ob.startDate = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'ob-wd' }, 'Casamento (ou data prevista)'), h('input', { id: 'ob-wd', type: 'date', value: ob.weddingDate, oninput: (e) => { ob.weddingDate = e.target.value; } })),
      h('div', { class: 'err', role: 'alert' }, ob.error),
      h('div', { class: 'row' },
        h('button', { class: 'btn secondary', type: 'button', onclick: () => { ob.step = 2; ob.error = ''; render(); } }, 'Voltar'),
        h('button', { class: 'btn', type: 'button', onclick: finishOnboarding }, 'Concluir')));
  }

  function validateDates(startDate, weddingDate) {
    if (startDate) {
      if (!U.parseDate(startDate)) return 'Data de início do namoro inválida.';
      if (U.daysSince(startDate) < 0) return 'O início do namoro não pode estar no futuro.';
    }
    if (weddingDate && !U.parseDate(weddingDate)) return 'Data do casamento inválida.';
    if (startDate && weddingDate && weddingDate < startDate) return 'O casamento não pode ser anterior ao início do namoro.';
    return '';
  }

  async function finishOnboarding() {
    const bad = validateDates(ob.startDate, ob.weddingDate);
    if (bad) { ob.error = bad; return render(); }
    const coupleId = U.uid();
    await DB.put('couple', { phase: ob.phase, mode: ob.mode, startDate: ob.startDate || '', weddingDate: ob.weddingDate || '' }, coupleId);
    const p1 = await DB.put('person', { name: ob.me, order: 1, coupleId });
    await DB.put('person', { name: ob.spouse, order: 2, coupleId });
    await DB.meta.set('coupleId', coupleId);
    await DB.meta.set('meId', p1.id);
    if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) { /* ignorado */ } }
    Object.assign(ob, { step: 0, me: '', spouse: '', mode: 'two', phase: '', weddingDate: '', startDate: '', error: '', adopt: null, code: '', who: '' });
    await loadState();
    location.hash = '#/';
    render();
  }

  // ---------- Views ----------
  function elapsedText(label, dateStr) {
    const e = U.elapsed(dateStr);
    if (!e) return null;
    const parts = [];
    if (e.years) parts.push(U.plural(e.years, 'ano', 'anos'));
    if (e.months) parts.push(U.plural(e.months, 'mês', 'meses'));
    if (e.days || !parts.length) parts.push(U.plural(e.days, 'dia', 'dias'));
    return label + ' ' + parts.join(', ').replace(/, ([^,]*)$/, ' e $1') + ' (' + U.plural(e.totalDays, 'dia', 'dias') + ' no total)';
  }

  async function viewHome() {
    const c = state.couple.data;
    const lines = [];
    const w = elapsedText('Casados há', c.weddingDate);
    if (w) lines.push(w);
    else if (c.weddingDate && U.daysSince(c.weddingDate) < 0) lines.push('Faltam ' + U.plural(-U.daysSince(c.weddingDate), 'dia', 'dias') + ' para o casamento');
    const s = elapsedText('Juntos há', c.startDate);
    if (s) lines.push(s);

    let persisted = null;
    if (navigator.storage && navigator.storage.persisted) { try { persisted = await navigator.storage.persisted(); } catch (e) { persisted = null; } }

    let tasksCard = null, spiritCard = null, memCard = null, syncCard = null, remCard = null, resumoCard = null;
    try { resumoCard = await CA.busca.cartaoResumo(); } catch (x) { resumoCard = null; }
    try { tasksCard = await CA.tasksView.homeCard(); } catch (x) { tasksCard = null; }
    try { spiritCard = await CA.spiritView.homeCard(); } catch (x) { spiritCard = null; }
    try { memCard = await CA.memView.homeCard(); } catch (x) { memCard = null; }
    try { syncCard = await CA.syncView.homeCard(); } catch (x) { syncCard = null; }
    try { remCard = await CA.remView.homeCard(); } catch (x) { remCard = null; }

    return h('div', null,
      h('div', { class: 'card hero' },
        h('p', { class: 'muted' }, U.greeting() + ','),
        h('h1', null, meName() + ' & ' + spouseName()),
        lines.map((l) => h('p', { class: 'small', style: 'margin:4px 0 0' }, l)),
        h('p', { class: 'small', style: 'margin:8px 0 0' }, 'Fase: ' + PHASES[c.phase].label)),
      DB.volatile ? armazenamentoAviso() : null,
      resumoCard,
      remCard,
      syncCard,
      tasksCard,
      spiritCard,
      memCard,
      persisted === false ? h('div', { class: 'card warn' },
        h('h3', null, 'Seus dados ainda não estão protegidos'),
        h('p', { class: 'small' }, 'Sem nuvem, os dados vivem só neste aparelho. Se o Chrome precisar de espaço ou se você limpar os dados do navegador, tudo pode ser apagado. Instale o aplicativo e faça backups.'),
        h('div', { class: 'row' },
          h('button', { class: 'btn secondary', type: 'button', onclick: protect }, 'Proteger dados'),
          h('a', { class: 'btn secondary', href: '#/mais/backup' }, 'Fazer backup'))) : null
    );
  }

  async function protect() {
    let ok = false;
    try { ok = !!(navigator.storage && navigator.storage.persist && (await navigator.storage.persist())); } catch (e) { ok = false; }
    toast(ok ? 'Armazenamento protegido pelo navegador.' : 'O navegador não concedeu a proteção. Instale o app e mantenha backups.');
    render();
  }

  async function viewMore() {
    const item = (href, t, d) => h('a', { class: 'item', href: '#/' + href }, h('span', null, h('b', null, t), h('br'), h('span', { class: 'muted small' }, d)), h('span', { 'aria-hidden': 'true' }, '›'));
    let syncSub = 'Enviar e receber alterações';
    try { syncSub = await CA.syncView.moreSubtitle(); } catch (x) { /* mantém o texto padrão */ }
    return h('div', null, h('h1', null, 'Mais'), h('div', { class: 'list' },
      item('mais/perfil', 'Perfil do casal', 'Nomes, fase, datas e modo de uso'),
      item('mais/sincronizar', 'Sincronizar com o cônjuge', syncSub),
      item('mais/lembretes', 'Lembretes', 'Arquivo de agenda (.ics) e avisos na tela inicial'),
      item('mais/exportar', 'Exportar em PDF', 'Álbum do casal e diário de oração'),
      item('buscar', 'Buscar', 'Procurar em gratidões, pedidos, testemunhos e memórias'),
      item('mais/aparencia', 'Aparência', 'Tema do aplicativo. Cada aparelho escolhe o seu'),
      item('mais/backup', 'Backup e restauração', 'Salvar e recuperar seus dados em arquivo'),
      item('mais/aparelho', 'Armazenamento e instalação', 'Proteção dos dados e instalação do app'),
      item('mais/versao', 'Versão e histórico', 'v' + CA.VERSION + ' · etapas de desenvolvimento')));
  }

  function viewProfile() {
    const c = state.couple.data;
    const f = { me: meName(), spouse: spouseName(), phase: c.phase, mode: c.mode, start: c.startDate || '', wed: c.weddingDate || '', bme: me().data.birthDate || '', bsp: spouse().data.birthDate || '' };
    const err = h('div', { class: 'err', role: 'alert' });
    const save = async () => {
      const a = f.me.trim(), b = f.spouse.trim();
      if (!a || !b) { err.textContent = 'Informe os dois nomes.'; return; }
      if (a.toLowerCase() === b.toLowerCase()) { err.textContent = 'Os nomes precisam ser diferentes.'; return; }
      const bad = validateDates(f.start, f.wed);
      if (bad) { err.textContent = bad; return; }
      const be = CA.dates.validateBirthDate(f.bme), bs = CA.dates.validateBirthDate(f.bsp);
      if (be || bs) { err.textContent = be || bs; return; }
      await DB.put('couple', { phase: f.phase, mode: f.mode, startDate: f.start, weddingDate: f.wed }, state.couple.id);
      const m = me(), s = spouse();
      await DB.put('person', Object.assign({}, m.data, { name: a, birthDate: f.bme }), m.id);
      await DB.put('person', Object.assign({}, s.data, { name: b, birthDate: f.bsp }), s.id);
      await loadState();
      toast('Perfil salvo.');
      go('mais');
    };
    const whoSel = h('select', { id: 'p-who', onchange: async (ev) => {
      await DB.meta.set('meId', ev.target.value);
      state.meId = ev.target.value;
      toast('Agora você é ' + meName() + ' neste aparelho.');
      render();
    } }, state.persons.map((p) => h('option', { value: p.id }, p.data.name)));
    whoSel.value = me().id;
    return h('div', null, h('p', null, h('a', { href: '#/mais' }, '‹ Mais')), h('h1', null, 'Perfil do casal'),
      h('div', { class: 'field' }, h('label', { for: 'p-who' }, 'Quem é você neste aparelho?'), whoSel),
      h('div', { class: 'field' }, h('label', { for: 'p-me' }, 'Seu nome'), h('input', { id: 'p-me', type: 'text', maxlength: '40', value: f.me, oninput: (e) => { f.me = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'p-sp' }, 'Cônjuge ou noivo(a)'), h('input', { id: 'p-sp', type: 'text', maxlength: '40', value: f.spouse, oninput: (e) => { f.spouse = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'p-ph' }, 'Fase'), (function () {
        const sel = h('select', { id: 'p-ph', onchange: (e) => { f.phase = e.target.value; } }, Object.entries(PHASES).map(([k, p]) => h('option', { value: k }, p.label)));
        sel.value = f.phase; return sel; })()),
      h('div', { class: 'field' }, h('label', { for: 'p-md' }, 'Modo de uso'), (function () {
        const sel = h('select', { id: 'p-md', onchange: (e) => { f.mode = e.target.value; } }, h('option', { value: 'two' }, 'Dois aparelhos'), h('option', { value: 'single' }, 'Um aparelho só'));
        sel.value = f.mode; return sel; })()),
      h('div', { class: 'field' }, h('label', { for: 'p-st' }, 'Início do namoro'), h('input', { id: 'p-st', type: 'date', value: f.start, oninput: (e) => { f.start = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'p-wd' }, 'Casamento (ou data prevista)'), h('input', { id: 'p-wd', type: 'date', value: f.wed, oninput: (e) => { f.wed = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'p-bm' }, 'Seu aniversário (opcional)'), h('input', { id: 'p-bm', type: 'date', value: f.bme, oninput: (e) => { f.bme = e.target.value; } })),
      h('div', { class: 'field' }, h('label', { for: 'p-bs' }, 'Aniversário do cônjuge (opcional)'), h('input', { id: 'p-bs', type: 'date', value: f.bsp, oninput: (e) => { f.bsp = e.target.value; } })),
      err, h('button', { class: 'btn block', type: 'button', onclick: save }, 'Salvar'));
  }

  // Aviso de armazenamento: mostra o motivo técnico e a orientação para o caso. Sem o motivo, o usuário não consegue agir.
  function armazenamentoAviso() {
    const info = DB.armazenamento ? DB.armazenamento() : { motivo: null };
    const nome = (info.motivo && info.motivo.nome) || 'desconhecido';
    const orientacao = {
      SecurityError: 'O Chrome bloqueou os dados deste site. Em Configurações > Configurações do site > Cookies e dados do site, permita os dados de azurewolf84.github.io e desligue o bloqueio. Se estiver em aba anônima, saia dela e abra o app normalmente.',
      QuotaExceededError: 'Falta espaço no celular. Libere armazenamento (fotos, aplicativos ou cache) e tente de novo.',
      UnknownError: 'Os dados deste site parecem danificados. Faça um backup (Mais > Backup e restauração). Depois, em Configurações do site > azurewolf84.github.io, toque em Limpar dados, abra o app e restaure o backup.',
      VersionError: 'O armazenamento deste site está numa versão diferente. Feche outras abas do Três Dobras e tente de novo; se continuar, faça backup e limpe os dados do site.',
      InvalidStateError: 'O navegador não consegue usar o armazenamento agora. Feche outras abas do Três Dobras, reinicie o Chrome e tente de novo.'
    }[nome] || 'Tente de novo. Se continuar, informe o motivo técnico abaixo.';
    return h('div', { class: 'card danger' }, h('h3', null, 'Armazenamento indisponível'),
      h('p', { class: 'small' }, 'Sem armazenamento, tudo o que você registrar some ao fechar o aplicativo.'),
      h('p', { class: 'small' }, orientacao),
      h('p', { class: 'small muted' }, 'Motivo técnico: ' + nome + (info.motivo && info.motivo.mensagem ? ' — ' + info.motivo.mensagem : '')),
      h('button', { class: 'btn secondary block', type: 'button', onclick: async () => {
        try { await DB.tentarDeNovo(); } catch (e) { /* o aviso se atualiza abaixo */ }
        render();
      } }, 'Tentar de novo'));
  }

  // Aparência: cada aparelho escolhe o próprio tema. A escolha não é enviada ao outro celular.
  function viewAparencia() {
    const atual = CA.temas.atual();
    const opcoes = CA.temas.LISTA.map((t) => {
      const props = { class: 'tema-op', type: 'button', 'aria-pressed': t.id === atual ? 'true' : 'false',
        onclick: () => { CA.temas.escolher(t.id); render(); } };
      const prev = { class: 'tema-prev' };
      if (t.id !== 'classico') prev['data-tema'] = t.id;
      return h('button', props,
        h('div', prev, h('span', { class: 'tp-top' }, 'Três Dobras'),
          h('div', { class: 'tp-card' }, h('b', null, 'Boa noite,'), h('div', null, 'Antelmo & Caren')),
          h('span', { class: 'tp-btn' }, 'Ler agora')),
        h('b', null, t.nome + (t.id === atual ? ' · em uso' : '')),
        h('span', null, t.desc));
    });
    return h('div', null, h('p', null, h('a', { href: '#/mais' }, '‹ Mais')), h('h1', null, 'Aparência'),
      h('p', { class: 'muted' }, 'Escolha o visual que mais combina com você. Cada aparelho guarda a própria escolha; o outro celular não é afetado.'),
      h('div', { class: 'temas' }, opcoes),
      viewLeitura());
  }

  // Leitura: tamanho da letra e contraste, por aparelho.
  function viewLeitura() {
    const l = CA.temas.lerLeitura();
    const letra = (id, nome) => h('button', { class: 'btn ' + (l.letra === id ? '' : 'secondary'), type: 'button', 'aria-pressed': l.letra === id ? 'true' : 'false',
      onclick: () => { CA.temas.escolherLetra(id); render(); } }, nome);
    return h('div', { class: 'card', style: 'margin-top:16px' }, h('h3', null, 'Leitura'),
      h('p', { class: 'small muted' }, 'Ajustes deste aparelho. Não afetam o outro celular.'),
      h('p', { class: 'small' }, 'Tamanho da letra'),
      h('div', { class: 'row' }, letra('normal', 'Normal'), letra('grande', 'Grande'), letra('muito', 'Muito grande')),
      h('label', { class: 'check', style: 'margin-top:12px' }, h('input', { type: 'checkbox', id: 'ler-contraste', checked: l.contraste,
        onchange: (e) => { CA.temas.definirContraste(e.target.checked); render(); } }), ' Contraste alto'));
  }

  // Central de notificações: o que o outro celular fez desde a última leitura. Toque leva à tela certa.
  async function viewNotificacoes() {
    const lista = await CA.notif.coletar();
    const quando = (ms) => new Date(ms).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return h('div', null, h('p', null, h('a', { href: '#/' }, '‹ Início')), h('h1', null, 'Notificações'),
      h('p', { class: 'muted' }, 'O que o outro celular fez desde a última vez que você abriu esta tela.'),
      lista.length ? h('button', { class: 'btn block', type: 'button', id: 'notif-lidas', onclick: async () => { await CA.notif.marcarLidas(); render(); } }, 'Marcar tudo como lido') : null,
      lista.length ? null : h('div', { class: 'card soft', style: 'margin-top:12px' }, h('p', { style: 'margin:0' }, 'Nada novo do outro celular.')),
      lista.map((n) => h('a', { class: 'card', href: n.destino ? '#/' + n.destino : '#/', style: 'display:block;text-decoration:none;color:inherit;margin-top:10px' },
        h('b', null, n.quem + ' '), n.texto, h('div', { class: 'muted small' }, quando(n.quando)))));
  }

  // Busca: procura uma palavra em tudo o que o casal registrou.
  function viewBusca() {
    const campo = h('input', { type: 'search', id: 'busca-q', placeholder: 'Ex.: oração, Jesus, viagem…', 'aria-label': 'Buscar nos registros' });
    const area = h('div', null);
    const rodar = async () => {
      const termo = campo.value;
      const achados = await CA.busca.pesquisar(termo);
      area.replaceChildren();
      if (norm2(termo).length < 2) { area.appendChild(h('p', { class: 'muted' }, 'Digite pelo menos 2 letras.')); return; }
      if (!achados.length) { area.appendChild(h('p', { class: 'muted' }, 'Nada encontrado para "' + termo + '".')); return; }
      achados.forEach((a) => area.appendChild(h('a', { class: 'card', href: a.destino ? '#/' + a.destino : '#/', style: 'display:block;text-decoration:none;color:inherit;margin-top:10px' },
        h('span', { class: 'tag' }, a.tipo), h('p', { class: 'small', style: 'margin:6px 0 0' }, a.trecho),
        h('div', { class: 'muted small' }, new Date(a.quando).toLocaleDateString('pt-BR')))));
    };
    campo.oninput = rodar;
    return h('div', null, h('p', null, h('a', { href: '#/mais' }, '‹ Mais')), h('h1', null, 'Buscar'),
      h('div', { class: 'field' }, campo), area);
  }
  const norm2 = (t) => String(t || '').trim();

  async function viewBackup() {
    const last = await DB.meta.get('lastBackupAt');
    const result = h('div', { class: 'small', role: 'status' });
    const senhaInput = h('input', { id: 'bk-senha', type: 'password', autocomplete: 'off', placeholder: 'Senha (opcional, mínimo ' + CA.backupCifra.MIN_SENHA + ' caracteres)' });
    const exportFn = async () => {
      const senha = senhaInput.value;
      if (senha && senha.length < CA.backupCifra.MIN_SENHA) { result.className = 'small card danger'; result.textContent = 'A senha precisa ter pelo menos ' + CA.backupCifra.MIN_SENHA + ' caracteres. Deixe em branco para gerar sem senha.'; return; }
      let data = await DB.exportBackup();
      if (senha) data = await CA.backupCifra.cifrarBackup(data, senha);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = h('a', { href: url, download: 'tres-dobras-backup-' + U.todayISO() + (senha ? '-protegido' : '') + '.json' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      await DB.meta.set('lastBackupAt', new Date().toISOString());
      toast('Backup gerado.');
      render();
    };
    const importFn = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const obj = await readBackupFile(file, senhaInput.value);
        const couples = liveCouples(obj);
        if (couples.length && !couples.some((c) => c.id === state.couple.id)) {
          throw new Error('Este backup é de outro casal e não pode ser misturado com o casal deste aparelho. Para usá-lo aqui, apague os dados deste aparelho e restaure pela tela inicial.');
        }
        const r = await DB.importBackup(obj);
        await loadState();
        result.className = 'small card';
        result.textContent = 'Backup restaurado: ' + r.added + ' novo(s), ' + r.updated + ' atualizado(s), ' + r.kept + ' mantido(s) por serem mais recentes' + (r.invalid ? ', ' + r.invalid + ' ignorado(s) por serem inválidos' : '') + '.';
      } catch (x) {
        result.className = 'small card danger';
        result.textContent = x.message;
      }
      e.target.value = '';
    };
    return h('div', null, h('p', null, h('a', { href: '#/mais' }, '‹ Mais')), h('h1', null, 'Backup e restauração'),
      h('p', { class: 'muted' }, 'Como não há nuvem, o backup é a sua garantia. Ele inclui tarefas, textos e datas; as fotos do álbum ficam fora, por ficarem só neste aparelho.'),
      h('div', { class: 'card' }, h('p', { class: 'small muted', id: 'bk-last' }, last ? 'Último backup: ' + new Date(last).toLocaleString('pt-BR') + ' (' + (CA.dates.agoText(U.todayISO(new Date(last))) || 'hoje') + ')' : 'Nenhum backup feito neste aparelho ainda.'),
        h('div', { class: 'field' }, h('label', { for: 'bk-senha' }, 'Senha do backup (opcional)'), senhaInput),
        h('p', { class: 'small muted' }, 'Com senha, o arquivo fica cifrado. Sem senha, ele é texto legível. Se a senha for esquecida, o backup não pode ser aberto: não há recuperação.'),
        h('button', { class: 'btn block', type: 'button', onclick: exportFn }, 'Gerar backup (.json)')),
      h('div', { class: 'card' }, h('h3', null, 'Restaurar de um arquivo'), h('p', { class: 'small muted' }, 'A restauração não apaga nada: cada registro é mesclado e a edição mais recente vence.'),
        h('p', { class: 'small muted' }, 'Se o backup tiver senha, digite-a no campo acima antes de escolher o arquivo.'),
        h('label', { class: 'btn secondary block', for: 'imp' }, 'Escolher arquivo de backup'),
        h('input', { id: 'imp', class: 'sr', type: 'file', accept: '.json,application/json', onchange: importFn }), result),
      h('div', { class: 'card danger' }, h('h3', null, 'Apagar tudo neste aparelho'), h('p', { class: 'small muted' }, 'Remove perfil, registros e fotos deste aparelho. Não afeta o outro celular. Faça um backup antes.'),
        h('button', { class: 'btn danger block', type: 'button', onclick: async () => {
          if (!confirm('Apagar TODOS os dados deste aparelho? Esta ação não pode ser desfeita.')) return;
          // Se o aparelho está num casal sincronizado, pergunta também sobre a cópia do servidor.
          if (await CA.syncView.podeApagarServidor()) {
            if (confirm('Este aparelho está sincronizado com o outro celular pela internet. Apagar também a cópia do casal no servidor? (Sim: o servidor fica sem a cópia. Não: o servidor fica como está.)')) {
              try { await CA.syncView.apagarCopiaNoServidor(); }
              catch (x) { alert('Não consegui apagar no servidor: ' + x.message + '. Nada foi apagado deste aparelho.'); return; }
            }
          }
          await DB.wipe(); state.couple = null; state.persons = []; state.meId = null; location.hash = '#/'; location.reload();
        } }, 'Apagar tudo')));
  }

  async function viewDevice() {
    let persisted = null, est = null;
    if (navigator.storage && navigator.storage.persisted) { try { persisted = await navigator.storage.persisted(); } catch (e) { /* */ } }
    if (navigator.storage && navigator.storage.estimate) { try { est = await navigator.storage.estimate(); } catch (e) { /* */ } }
    const standalone = (g.matchMedia && g.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    const kv = (k, v) => h('div', { class: 'kv' }, h('span', null, k), h('b', null, v));
    const mb = (n) => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
    return h('div', null, h('p', null, h('a', { href: '#/mais' }, '‹ Mais')), h('h1', null, 'Armazenamento e instalação'),
      h('div', { class: 'card' },
        kv('Versão do aplicativo', SINGLE ? 'HTML único' : 'PWA'),
        kv('Armazenamento local', DB.volatile ? 'Indisponível (só memória)' : 'IndexedDB'),
        kv('Proteção contra limpeza', persisted === null ? 'Não informado' : persisted ? 'Concedida' : 'Não concedida'),
        est && est.usage !== undefined ? kv('Espaço usado', mb(est.usage) + (est.quota ? ' de ' + mb(est.quota) : '')) : null,
        kv('Aberto como app instalado', standalone ? 'Sim' : 'Não'),
        kv('Funciona offline', !SINGLE && 'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Sim' : SINGLE ? 'Sim, mas sem instalar' : 'Após o primeiro carregamento completo')),
      persisted === false ? h('button', { class: 'btn secondary block', type: 'button', onclick: protect, style: 'margin-bottom:12px' }, 'Pedir proteção dos dados') : null,
      SINGLE ? h('div', { class: 'card warn' }, h('h3', null, 'Esta é a cópia em HTML único'), h('p', { class: 'small' }, 'Ela não instala como aplicativo e guarda dados separados do aplicativo instalado pelo GitHub Pages. Para migrar, gere um backup aqui e restaure no aplicativo instalado.'))
        : state.deferredInstall ? h('button', { class: 'btn block', type: 'button', onclick: install }, 'Instalar no celular')
        : h('div', { class: 'card soft' }, h('p', { class: 'small' }, standalone ? 'O aplicativo já está instalado.' : 'Para instalar no Chrome do Android: menu ⋮ → “Instalar app” ou “Adicionar à tela inicial”.')),
      h('div', { class: 'card warn' }, h('h3', null, 'Risco de perda de dados'), h('p', { class: 'small' }, 'Limpar os dados do Chrome, desinstalar o app ou trocar de celular apaga tudo o que está só neste aparelho. A proteção do navegador reduz o risco, mas não o elimina. Faça backups periódicos.')));
  }

  async function install() {
    const ev = state.deferredInstall;
    if (!ev) return;
    ev.prompt();
    try { await ev.userChoice; } catch (e) { /* */ }
    state.deferredInstall = null;
    render();
  }

  function viewVersion() {
    return h('div', null, h('p', null, h('a', { href: '#/mais' }, '‹ Mais')), h('h1', null, 'Versão e histórico'),
      h('div', { class: 'card' }, h('p', null, h('b', null, CA.APP_NAME + ' v' + CA.VERSION), ' · Etapa ' + CA.STAGE + ' de ' + CA.ROADMAP.length)),
      h('h2', null, 'Alterações'),
      h('ul', { class: 'timeline' }, CA.CHANGELOG.map((c) => h('li', null, h('b', null, 'v' + c.v), h('span', { class: 'muted small' }, ' · ' + U.fmtDate(c.date) + ' · Etapa ' + c.stage), h('ul', null, c.items.map((i) => h('li', { style: 'border:0;padding:2px 0' }, i)))))),
      h('h2', null, 'Etapas do projeto'),
      h('ul', { class: 'timeline' }, CA.ROADMAP.map((r) => h('li', null,
        h('span', { class: 'stage-tag' }, 'Etapa ' + r.stage + ' · ' + r.title), ' ', r.stage <= CA.STAGE ? h('span', { class: 'badge ok' }, 'concluída') : h('span', { class: 'badge' }, 'prevista'), h('br'), h('span', { class: 'muted small' }, r.desc)))));
  }

  // ---------- Service worker ----------
  function setupServiceWorker() {
    if (SINGLE || !('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const offer = (w) => { if (state.updateWorker === w) return; state.updateWorker = w; render(); };
      // Acompanha o worker em qualquer estado (evita perder o evento se ele já estiver instalando).
      const track = (w) => {
        if (!w) return;
        const check = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); };
        w.addEventListener('statechange', check);
        check();
      };
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      track(reg.installing);
      reg.addEventListener('updatefound', () => track(reg.installing));
      reg.update().catch(() => {}); // a cada abertura do app (o Chrome só checa sozinho a cada 24 h)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => { /* sem service worker: o app segue funcionando online */ });
  }

  // ---------- Boot ----------
  async function boot() {
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.deferredInstall = e; if (state.couple) render(); });
    window.addEventListener('appinstalled', () => { state.deferredInstall = null; toast('Aplicativo instalado.'); });
    window.addEventListener('hashchange', render);
    let lastDay = U.todayISO();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || U.todayISO() === lastDay) return;
      lastDay = U.todayISO();
      if (state.couple) render();
    });
    try {
      await DB.init();
      await CA.bible.load();
      await loadState();
    } catch (e) {
      document.getElementById('app').replaceChildren(h('main', { class: 'shell' }, h('h1', null, 'Erro ao iniciar'), h('p', null, 'Não foi possível abrir o armazenamento local: ' + e.message),
        h('button', { class: 'btn block', type: 'button', onclick: () => location.reload() }, 'Tentar de novo')));
      return;
    }
    try { await CA.syncView.consumeInbox(); } catch (x) { /* o que veio pelo Compartilhar é tratado quando possível */ }
    await render();
    setupServiceWorker();
    try { CA.syncView.startNuvem(); } catch (x) { /* sincronização pela internet é opcional */ }
    try { DB.pedirPersistencia && DB.pedirPersistencia(); } catch (x) { /* sem suporte */ }
  }

  CA.ui = { h, svgIcon, toast, go, me, spouse, state, render, PHASES };
  CA.app = { boot, render, loadState, PHASES, joinFromCode, adoptFromObject };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(globalThis);
