/* Três Dobras — leitura do QR Code pela câmera deste aparelho.
 * Usa o leitor nativo do navegador (BarcodeDetector, disponível no Chrome do Android). Não usa biblioteca externa.
 * Onde o navegador não tem o recurso, suportado() é false e a tela mostra apenas o campo para colar o código. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  function suportado() {
    return !!(g.BarcodeDetector && g.navigator && g.navigator.mediaDevices && g.navigator.mediaDevices.getUserMedia);
  }

  // Abre a câmera e procura um código do casal (TD2.). Ao achar, para a câmera e chama onCode(texto).
  // Devolve { cancelar() }. Lança erro se não houver permissão ou câmera.
  async function lerQR(onCode) {
    if (!suportado()) throw new Error('Este navegador não lê QR Code pela câmera. Cole o código no campo, ou use o Chrome do Android.');
    const detector = new g.BarcodeDetector({ formats: ['qr_code'] });
    const stream = await g.navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    const doc = g.document;
    const overlay = doc.createElement('div');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Leitura do QR Code');
    overlay.style.cssText = 'position:fixed;inset:0;background:#000;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px';
    const video = doc.createElement('video');
    video.setAttribute('playsinline', ''); video.muted = true; video.autoplay = true;
    video.style.cssText = 'max-width:100%;max-height:70vh;border-radius:12px';
    video.srcObject = stream;
    const aviso = doc.createElement('p');
    aviso.style.cssText = 'color:#fff;margin:0;text-align:center;font-size:15px';
    aviso.textContent = 'Aponte a câmera para o QR Code do outro celular.';
    const cancelar = doc.createElement('button');
    cancelar.type = 'button'; cancelar.textContent = 'Cancelar';
    cancelar.style.cssText = 'padding:10px 18px;border-radius:10px;border:0;font:inherit;cursor:pointer';
    overlay.append(video, aviso, cancelar);
    doc.body.appendChild(overlay);
    let parado = false, timer = null;
    const parar = () => {
      if (parado) return; parado = true;
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      overlay.remove();
    };
    cancelar.onclick = parar;
    try { await video.play(); } catch (e) { parar(); throw new Error('Não foi possível abrir a câmera.'); }
    timer = setInterval(async () => {
      if (parado) return;
      try {
        const codigos = await detector.detect(video);
        const achado = codigos.find((c) => /^TD2\./.test(String(c.rawValue || '')));
        if (achado) { const texto = achado.rawValue; parar(); onCode(texto); }
        else if (codigos.length) aviso.textContent = 'Este QR Code não é o do casal. Procure o código do outro celular.';
      } catch (e) { /* quadro ainda não pronto: tenta de novo */ }
    }, 400);
    return { cancelar: parar };
  }

  CA.leitorQR = { suportado, lerQR };
})(globalThis);
