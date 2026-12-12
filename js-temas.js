/* Três Dobras — escolha de tema. Cada aparelho guarda o próprio tema (não é sincronizado).
 * O tema é aplicado já ao carregar, antes da primeira tela. Sem armazenamento, volta ao Clássico. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const LISTA = [
    { id: 'classico', nome: 'Clássico', desc: 'O visual atual. Claro ou escuro, conforme o celular.' },
    { id: 'zellige', nome: 'Zellige', desc: 'Azulejo marroquino, azul-cobalto e ouro.' },
    { id: 'artdeco', nome: 'Art Déco', desc: 'Preto, ouro e esmeralda, com linhas de época.' },
    { id: 'sumie', nome: 'Sumi-e', desc: 'Papel de arroz, tinta e um selo vermelho.' },
    { id: 'iluminura', nome: 'Iluminura', desc: 'Manuscrito antigo, com moldura dourada.' },
    { id: 'kilim', nome: 'Kilim', desc: 'Tecido artesanal, faixas e cores de terra.' },
    { id: 'artnouveau', nome: 'Art Nouveau', desc: 'Curvas botânicas e verde de estufa.' }
  ];
  const CHAVE = 'tres-dobras-tema';

  function ler() {
    try { const v = g.localStorage.getItem(CHAVE); return LISTA.some((t) => t.id === v) ? v : 'classico'; }
    catch (e) { return 'classico'; }
  }
  function aplicar(id) {
    const tema = LISTA.some((t) => t.id === id) ? id : 'classico';
    const el = g.document && g.document.documentElement;
    if (el) { if (tema === 'classico') el.removeAttribute('data-tema'); else el.setAttribute('data-tema', tema); }
    return tema;
  }
  function escolher(id) {
    try { g.localStorage.setItem(CHAVE, id); } catch (e) { /* sem armazenamento: vale só nesta sessão */ }
    return aplicar(id);
  }
  // Leitura: tamanho da letra e contraste. Também por aparelho.
  const CHAVE_LEITURA = 'tres-dobras-leitura';
  const ZOOM = { normal: 1, grande: 1.15, muito: 1.3 };
  function lerLeitura() {
    try {
      const v = JSON.parse(g.localStorage.getItem(CHAVE_LEITURA) || 'null');
      return { letra: ZOOM[v && v.letra] ? v.letra : 'normal', contraste: !!(v && v.contraste) };
    } catch (e) { return { letra: 'normal', contraste: false }; }
  }
  function aplicarLeitura(l) {
    const el = g.document && g.document.documentElement;
    if (!el) return;
    el.style.setProperty('--zoom', String(ZOOM[l.letra] || 1));
    if (l.contraste) el.setAttribute('data-contraste', 'alto'); else el.removeAttribute('data-contraste');
  }
  function guardarLeitura(l) {
    try { g.localStorage.setItem(CHAVE_LEITURA, JSON.stringify(l)); } catch (e) { /* sem armazenamento: vale só nesta sessão */ }
    aplicarLeitura(l);
    return l;
  }
  CA.temas = {
    LISTA: LISTA, atual: ler, aplicar: aplicar, escolher: escolher,
    lerLeitura: lerLeitura,
    escolherLetra: (letra) => guardarLeitura(Object.assign(lerLeitura(), { letra: letra })),
    definirContraste: (ligado) => guardarLeitura(Object.assign(lerLeitura(), { contraste: !!ligado }))
  };
  aplicar(ler());
  aplicarLeitura(lerLeitura());
})(globalThis);
