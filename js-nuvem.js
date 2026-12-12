/* Três Dobras — sincronização pela internet (enviar o estado inteiro, cifrado).
 * Transportes: Supabase (funções obter_estado/gravar_estado + canal de tempo real) ou Worker (antigo).
 * Sem tela: as funções que leem o banco, mesclam e gravam são recebidas como parâmetros.
 * O servidor só vê um identificador derivado do segredo e um estado cifrado. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const subtle = () => (g.crypto || globalThis.crypto).subtle;
  const enc = new TextEncoder(), dec = new TextDecoder();

  function toB64u(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64u(str) {
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Identificador do casal no servidor: 32 hexadecimais derivados do segredo (não revela o segredo).
  async function pairIdOf(secret) {
    const base = await subtle().importKey('raw', secret, 'HKDF', false, ['deriveBits']);
    const bits = await subtle().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('tres-dobras:pair:v2') }, base, 128);
    return Array.prototype.map.call(new Uint8Array(bits), (b) => ('0' + b.toString(16)).slice(-2)).join('');
  }

  // Token de acesso ao banco: derivado do segredo (outro rótulo que o do identificador e o da chave).
  // Sem ele, nem ler nem gravar nem apagar o casal. É enviado em cada chamada, como senha de escrita.
  async function tokenOf(secret) {
    const base = await subtle().importKey('raw', secret, 'HKDF', false, ['deriveBits']);
    const bits = await subtle().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('tres-dobras:token:v1') }, base, 256);
    return toB64u(new Uint8Array(bits));
  }

  // ---------- Fotos cifradas ----------
  // Chave própria das fotos (rótulo diferente do estado, do token e do identificador).
  // A foto é cifrada com AES-GCM; o identificador do casal e o da foto entram como dado autenticado:
  // uma foto cifrada não serve em outro casal nem em outro identificador.
  const FOTO_MAX_BYTES = 1000000;          // foto já redimensionada no aparelho: até 1 MB
  const FOTO_MAX_CHARS = 1500000;          // limite do banco (base64url de 1 MB com IV e marca de autenticação)
  async function fotoKey(secret) {
    const base = await subtle().importKey('raw', secret, 'HKDF', false, ['deriveKey']);
    return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('tres-dobras:foto:v1') },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function fotoAad(pairId, fotoId) { return enc.encode('tres-dobras|foto|' + pairId + '|' + fotoId); }
  async function cifrarFoto(bytes, secret, pairId, fotoId) {
    if (!(bytes instanceof Uint8Array)) throw new Error('Foto inválida.');
    if (bytes.length > FOTO_MAX_BYTES) { const err = new Error('Foto grande demais: reduza para até 1 MB antes de enviar.'); err.code = 'too-large'; throw err; }
    const iv = (g.crypto || globalThis.crypto).getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: iv, additionalData: fotoAad(pairId, fotoId) }, await fotoKey(secret), bytes));
    const out = new Uint8Array(iv.length + ct.length); out.set(iv, 0); out.set(ct, iv.length);
    const txt = toB64u(out);
    if (txt.length > FOTO_MAX_CHARS) { const err = new Error('Foto grande demais depois de cifrada.'); err.code = 'too-large'; throw err; }
    return txt;
  }
  async function decifrarFoto(txt, secret, pairId, fotoId) {
    const data = fromB64u(txt);
    const iv = data.subarray(0, 12), ct = data.subarray(12);
    try {
      return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: iv, additionalData: fotoAad(pairId, fotoId) }, await fotoKey(secret), ct));
    } catch (e) { const err = new Error('Foto não pôde ser aberta: chave ou identificador incorreto.'); err.code = 'bad-key'; throw err; }
  }

  // Impressão digital do estado local (sem o IV, que muda a cada cifragem).
  async function stateHash(payload) {
    const digest = await subtle().digest('SHA-256', enc.encode(JSON.stringify(payload.records)));
    return toB64u(new Uint8Array(digest));
  }

  function netError() { const err = new Error('Sem conexão com o servidor.'); err.code = 'offline'; return err; }

  // ---------- Transporte Supabase: chamadas às funções do banco ----------
  // cfg: { url: 'https://<ref>.supabase.co', key: chave publicável }
  function supabaseTransport(cfg, token) {
    const headers = { 'apikey': cfg.key, 'Authorization': 'Bearer ' + cfg.key, 'Content-Type': 'application/json' };
    async function rpc(fn, body) {
      let res;
      try { res = await fetch(cfg.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: headers, body: JSON.stringify(body) }); }
      catch (e) { throw netError(); }
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      if (!res.ok) {
        const msg = (data && data.message) || 'Erro no servidor (' + res.status + ').';
        const err = new Error(msg); err.code = /acesso negado/.test(msg) ? 'denied' : 'server'; throw err;
      }
      return data;
    }
    return {
      async apagar(pairId) {
        const r = await rpc('apagar_casal', { p_pair: pairId, p_token: token });
        return !!(r && r.apagado);
      },
      async gravarFoto(pairId, fotoId, dados) {
        await rpc('gravar_foto', { p_pair: pairId, p_token: token, p_foto: fotoId, p_dados: dados });
        return true;
      },
      async obterFoto(pairId, fotoId) {
        const r = await rpc('obter_foto', { p_pair: pairId, p_token: token, p_foto: fotoId });
        return r && r.existe ? r.dados : null;
      },
      async listarFotos(pairId) {
        const r = await rpc('listar_fotos', { p_pair: pairId, p_token: token });
        return (r && r.fotos) || [];
      },
      async apagarFoto(pairId, fotoId) {
        const r = await rpc('apagar_foto', { p_pair: pairId, p_token: token, p_foto: fotoId });
        return !!(r && r.apagada);
      },
      async pull(pairId) {
        const r = await rpc('obter_estado', { p_pair: pairId, p_token: token });
        if (!r || !r.existe) return null;
        return { version: r.versao, sealed: JSON.parse(dec.decode(fromB64u(r.estado))) };
      },
      async push(pairId, sealed, version) {
        const r = await rpc('gravar_estado', { p_pair: pairId, p_token: token, p_versao_esperada: version, p_estado: toB64u(enc.encode(JSON.stringify(sealed))) });
        if (r && r.ok) return r.versao;
        const err = new Error('Versão desatualizada.'); err.code = 'conflict'; err.version = r && r.versao; throw err;
      }
    };
  }

  // ---------- Transporte Worker (servidor próprio, mantido para compatibilidade) ----------
  function workerTransport(base) {
    async function request(path, opts) {
      let res;
      try { res = await fetch(base + path, opts); } catch (e) { throw netError(); }
      let data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      if (res.status === 404 && data && data.code === 'no-state') return null;
      if (res.status === 409) { const err = new Error('Versão desatualizada.'); err.code = 'conflict'; err.version = data && data.version; throw err; }
      if (!res.ok) { const err = new Error((data && data.error) || 'Erro no servidor (' + res.status + ').'); err.code = (data && data.code) || 'server'; throw err; }
      return data;
    }
    return {
      async pull(pairId) {
        const r = await request('/pairs/' + pairId + '/state', { method: 'GET' });
        if (!r) return null;
        return { version: r.version, sealed: JSON.parse(dec.decode(fromB64u(r.blob))) };
      },
      async push(pairId, sealed, version) {
        const r = await request('/pairs/' + pairId + '/state', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: version, blob: toB64u(enc.encode(JSON.stringify(sealed))) })
        });
        return r.version;
      }
    };
  }

  /* Um ciclo de sincronização.
   * deps: { transport, secret, buildPayload(): obj, seal(obj, secret): sealed,
   *         mergeRemote(sealed): Promise, last: { version, hash } }
   * Devolve { last, pushed, pulled }. */
  async function syncOnce(deps) {
    const pairId = await pairIdOf(deps.secret);
    const t = deps.transport;
    const last = { version: (deps.last && deps.last.version) || 0, hash: (deps.last && deps.last.hash) || '' };
    let pulled = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      // 1) O estado local mudou desde o último ciclo (alteração própria)?
      const before = await stateHash(await deps.buildPayload());
      const localChanged = before !== last.hash;
      // 2) Há versão mais nova no servidor? Baixa e mescla (união: nada local se perde).
      const remote = await t.pull(pairId);
      if (remote && remote.version > last.version) {
        await deps.mergeRemote(remote.sealed);
        last.version = remote.version;
        pulled = true;
      }
      // 3) Só envia se o estado mudou de fato: alteração própria ou algo novo entrou pela mesclagem.
      const after = await stateHash(await deps.buildPayload());
      if (!localChanged && after === before) {
        last.hash = after;
        return { last: last, pushed: false, pulled: pulled };
      }
      try {
        const sealed = await deps.seal(await deps.buildPayload(), deps.secret);
        last.version = await t.push(pairId, sealed, last.version);
        last.hash = after;
        return { last: last, pushed: true, pulled: pulled };
      } catch (e) {
        if (e.code !== 'conflict') throw e;
        // Outro aparelho enviou antes. NÃO adotamos a versão nova sem baixá-la: a próxima volta baixa e mescla.
      }
    }
    const err = new Error('Não foi possível sincronizar agora: muitos envios ao mesmo tempo. Tentaremos de novo.');
    err.code = 'conflict';
    throw err;
  }

  // ---------- Tempo real (protocolo Phoenix do Supabase Realtime) ----------
  // Recebe o aviso "novo_estado" do banco e chama onEvent. O aviso não leva conteúdo.
  // Reconecta sozinho com espera crescente. close() encerra.
  function realtime(cfg, pairId, onEvent, WS) {
    const WebSocketImpl = WS || g.WebSocket;
    const topic = 'realtime:casal:' + pairId;
    let ws = null, closed = false, hb = null, retry = 0, ref = 0, retryTimer = null;
    const url = cfg.url.replace(/^https/, 'wss') + '/realtime/v1/websocket?apikey=' + encodeURIComponent(cfg.key) + '&vsn=1.0.0';
    const send = (topicName, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: topicName, event: event, payload: payload, ref: String(++ref) })); };
    function open() {
      if (closed) return;
      try { ws = new WebSocketImpl(url); }
      catch (e) { // endereço ou ambiente sem WebSocket: tenta de novo mais tarde, sem derrubar o ciclo
        retry = Math.min(retry + 1, 5);
        retryTimer = setTimeout(open, 1000 * Math.pow(2, retry));
        return;
      }
      ws.onopen = () => {
        retry = 0;
        send(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false }, access_token: cfg.key });
        hb = setInterval(() => send('phoenix', 'heartbeat', {}), 25000);
      };
      ws.onmessage = (m) => {
        let msg = null; try { msg = JSON.parse(m.data); } catch (e) { return; }
        if (msg.topic === topic && msg.event === 'broadcast' && msg.payload && msg.payload.event === 'novo_estado') onEvent();
      };
      ws.onclose = () => {
        clearInterval(hb);
        if (closed) return;
        retry = Math.min(retry + 1, 5);
        retryTimer = setTimeout(open, 1000 * Math.pow(2, retry));
      };
      ws.onerror = () => { try { ws.close(); } catch (e) { /* já fechado */ } };
    }
    open();
    return {
      close() { closed = true; clearInterval(hb); clearTimeout(retryTimer); try { if (ws) ws.close(); } catch (e) { /* já fechado */ } }
    };
  }

  // Apaga a cópia do casal no servidor. Só funciona com o segredo do casal (o token é derivado dele).
  // Devolve true se apagou, false se o casal não existia no servidor.
  async function apagarNoServidor(cfg, secret) {
    const pid = await pairIdOf(secret), tok = await tokenOf(secret);
    return supabaseTransport(cfg, tok).apagar(pid);
  }

  CA.nuvem = { pairIdOf, tokenOf, stateHash, toB64u, fromB64u, supabaseTransport, workerTransport, syncOnce, realtime, apagarNoServidor, cifrarFoto, decifrarFoto, FOTO_MAX_BYTES };
})(typeof window !== 'undefined' ? window : globalThis);
