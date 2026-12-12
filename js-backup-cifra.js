/* Três Dobras — backup com senha (opcional). Chave derivada da senha com PBKDF2-SHA256 (600.000 iterações)
 * e dados cifrados com AES-GCM. Sem senha, o backup continua como texto (padrão). Não há recuperação de senha. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const subtle = () => (g.crypto || globalThis.crypto).subtle;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const ITER = 600000, ITER_MAX = 2000000, MIN_SENHA = 8;
  const AAD = enc.encode('tres-dobras|backup-cifrado|1');

  function b64u(bytes) {
    let s = ''; const a = new Uint8Array(bytes);
    for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fromB64u(str) {
    if (typeof str !== 'string' || !/^[A-Za-z0-9_-]+$/.test(str)) throw new Error('Backup inválido.');
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out;
  }
  async function chave(senha, salt, iter) {
    const base = await subtle().importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveKey']);
    return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function verificarSenha(senha) {
    if (typeof senha !== 'string' || senha.length < MIN_SENHA) { const e = new Error('A senha do backup precisa ter pelo menos ' + MIN_SENHA + ' caracteres.'); e.code = 'senha-curta'; throw e; }
  }

  // Recebe o backup comum (objeto) e devolve o envelope cifrado. Não guarda a senha em lugar nenhum.
  async function cifrarBackup(obj, senha) {
    verificarSenha(senha);
    const salt = (g.crypto || globalThis.crypto).getRandomValues(new Uint8Array(16));
    const iv = (g.crypto || globalThis.crypto).getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv: iv, additionalData: AAD }, await chave(senha, salt, ITER), enc.encode(JSON.stringify(obj))));
    return { app: obj.app, schema: 1, kind: 'backup-cifrado', kdf: { name: 'PBKDF2', hash: 'SHA-256', iter: ITER, salt: b64u(salt) }, cipher: 'AES-GCM', iv: b64u(iv), ct: b64u(ct) };
  }

  // Abre o envelope. Senha errada ou arquivo alterado: mesma mensagem (não revela qual dos dois).
  async function decifrarBackup(env, senha) {
    if (!env || env.kind !== 'backup-cifrado' || !env.kdf) throw new Error('Este arquivo não é um backup cifrado.');
    verificarSenha(senha);
    const iter = env.kdf.iter;
    if (!Number.isInteger(iter) || iter < ITER || iter > ITER_MAX) throw new Error('Backup com parâmetros não suportados.');
    const salt = fromB64u(env.kdf.salt), iv = fromB64u(env.iv), ct = fromB64u(env.ct);
    let texto;
    try {
      texto = dec.decode(await subtle().decrypt({ name: 'AES-GCM', iv: iv, additionalData: AAD }, await chave(senha, salt, iter), ct));
    } catch (e) { throw new Error('Senha incorreta, ou o backup foi alterado.'); }
    try { return JSON.parse(texto); } catch (e) { throw new Error('Backup cifrado corrompido.'); }
  }

  const ehCifrado = (o) => !!o && o.kind === 'backup-cifrado';
  CA.backupCifra = { cifrarBackup, decifrarBackup, ehCifrado, MIN_SENHA: MIN_SENHA };
})(globalThis);
