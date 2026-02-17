/* script.js
   Ambiente em loop, respostas obfuscadas no código,
   rachado full-screen com fadein e som quando os três finais forem completados.
   Ajuste: final de sussurros foi criptografado e agora preserva quebras de linha corretamente.
*/
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  const overlay = $('#overlay');
  const overlayContent = $('#overlay-content');
  const overlayClose = $('#overlay-close');

  const btnSangue = $('#btn-sangue');
  const btnMemoria = $('#btn-memoria');
  const btnSussurros = $('#btn-sussurros');

  const maskA = $('#mask-a');
  const maskB = $('#mask-b');
  const maskC = $('#mask-c');

  let completed = { sangue:false, memoria:false, sussurros:false };
  let pendingCompleteSangue = false;
  let glitchInterval = null;
  let glitchActive = true;
  let overlayCleanup = null;

  // controle para mostrar rachado somente 2s depois com qualquer janela fechada
  let allCompletedTriggered = false;
  let waitingForOverlayClose = false;
  let rachadoShown = false;

  const masks = [maskA, maskB, maskC];

  /* ---------- áudio ---------- */
  const ambienteAudio = new Audio('assets/ambiente.mp3');
  ambienteAudio.loop = true;
  ambienteAudio.preload = 'auto';
  const quebrarAudio = new Audio('assets/quebrar.mp3');
  quebrarAudio.preload = 'auto';

  // tenta autoplay; se bloqueado, aguarda primeiro gesto do usuário
  function tryPlayAmbiente(){
    const p = ambienteAudio.play();
    if (p && typeof p.then === 'function') {
      p.catch(()=> {
        const startOnGesture = () => {
          ambienteAudio.play().catch(()=>{});
          document.removeEventListener('click', startOnGesture);
          document.removeEventListener('touchstart', startOnGesture);
        };
        document.addEventListener('click', startOnGesture, { once: true });
        document.addEventListener('touchstart', startOnGesture, { once: true });
      });
    }
  }
  tryPlayAmbiente();

  /* ---------- glitch visuals ---------- */
  function showOnly(idx){
    masks.forEach((m,i) => {
      if (i === idx) {
        m.classList.add('visible','glitch');
      } else {
        m.classList.remove('visible','glitch');
      }
    });
  }

  function startGlitch(){
    if (glitchInterval) clearInterval(glitchInterval);
    glitchActive = true;
    showOnly(1);
    glitchInterval = setInterval(() => {
      if (!glitchActive) return;
      const r = Math.random();
      let idx = r < 0.65 ? 1 : (r < 0.825 ? 0 : 2);
      showOnly(idx);
      const m = masks[idx];
      const tx = (Math.random() * 32 - 16) + 'px';
      const rot = (Math.random() * 1.2 - 0.6) + 'deg';
      m.style.transform = `translate(-50%,-50%) translateX(${tx}) rotate(${rot}) scale(${1 + (Math.random()*0.008)})`;
      setTimeout(()=> {
        if (glitchActive) m.style.transform = 'translate(-50%,-50%) scale(1)';
      }, 140 + Math.random()*160);
    }, 260 + Math.random()*420);
  }

  function stopGlitchImmediate(){
    glitchActive = false;
    if (glitchInterval) clearInterval(glitchInterval);
    masks.forEach(m => m.classList.remove('glitch'));
  }

  startGlitch();

  /* ---------- overlay open/close ---------- */
  function openOverlay(node){
    if (overlayCleanup) {
      try { overlayCleanup(); } catch(e){}
      overlayCleanup = null;
    }
    overlayContent.innerHTML = '';
    overlayContent.appendChild(node);
    overlay.classList.remove('hidden');
    overlay.style.display = 'flex';
    overlay.setAttribute('aria-hidden','false');

    if (typeof node.start === 'function') {
      setTimeout(()=> {
        try { node.start(); } catch(e){ console.error(e); }
      }, 40);
    }
    overlayCleanup = (typeof node.cleanup === 'function') ? node.cleanup : (()=>{});
    if (overlayContent.focus) overlayContent.focus();
  }

  function closeOverlay(){
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden','true');
    if (overlayCleanup) {
      try { overlayCleanup(); } catch(e){}
    }
    // se estava mostrando a carta do sangue, marcar como completo ao fechar
    if (pendingCompleteSangue) {
      markCompleted('sangue');
      pendingCompleteSangue = false;
    }

    // se os três já foram finalizados e aguardávamos o fechamento, iniciar contagem de 2s
    if (waitingForOverlayClose) {
      waitingForOverlayClose = false;
      setTimeout(()=> {
        maybeShowRachado();
      }, 2000);
    }

    overlayCleanup = null;
    setTimeout(()=> {
      overlay.style.display = 'none';
      overlayContent.innerHTML = '';
    }, 200);
  }

  overlayClose.addEventListener('click', closeOverlay);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeOverlay();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.classList.contains('hidden')) closeOverlay();
  });

  /* ---------- normalizacao e helpers de obfuscação ---------- */
  function normalizeText(t){
    return String(t || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/ç/ig, 'c')
      .replace(/[^a-z0-9\s]/gi, '')
      .toLowerCase()
      .replace(/\s+/g,' ')
      .trim();
  }

  // obfuscacao simples: XOR + base64, com chave interna
  const _encKey = 'k3y$X9';
  function _decrypt(enc){
    try {
      const data = atob(enc);
      let out = '';
      for (let i = 0; i < data.length; i++) {
        out += String.fromCharCode(data.charCodeAt(i) ^ _encKey.charCodeAt(i % _encKey.length));
      }
      try {
        return decodeURIComponent(escape(out));
      } catch (e) {
        return out;
      }
    } catch (e) {
      return '';
    }
  }

  function escapeHtml(s){
    return String(s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#39;');
  }

  /* ---------- respostas obfuscadas ---------- */
  const ENC_SANGUE = 'LVIVTDlKS3YBTT9cBhM8VS1QHVIVQTZNDkBZZzdUG1YXVzlaBFYK';
  const ENC_MEMORIA = {
    '12.08': 'OVwKRQ==',
    '13.05': 'LkANVj1VCg==',
    '21.07': 'KFwLRZueqJAW',
    '02.11': 'JvDYVztYGVI='
  };

  // sussurros final criptografado
  const ENC_SUSSURROS = 'OFIbQbq5zRMcUXhXHl0aRXhIHloKBClMDhMfSytKDhMYVytQBh1zYTRcS126hzcZVytWS1IaSzZNDlAcVrq5zTkpSyoZDVIPSyoVS1AMTTxYS1ccSD0ZG1wLBDVQBh0=';

  /* ---------- SANGUE ---------- */
  function matchesSangueAnswer(input){
    const target = _decrypt(ENC_SANGUE);
    return normalizeText(input) === normalizeText(target);
  }

  function createSangueContent(){
    const wrap = document.createElement('div');
    wrap.className = 'overlay-sangue';

    const left = document.createElement('div');
    left.className = 'sangue-left';
    const downloadBtn = document.createElement('button');
    downloadBtn.className = 'sangue-download';
    downloadBtn.type = 'button';
    downloadBtn.textContent = 'Baixar sangue.zip';
    left.appendChild(downloadBtn);

    const right = document.createElement('div');
    right.style.flex = '1';
    const inputRow = document.createElement('div');
    inputRow.className = 'sangue-input';
    const input = document.createElement('input');
    input.placeholder = 'Digite a resposta...';
    const submit = document.createElement('button');
    submit.textContent = 'Enviar';
    inputRow.appendChild(input);
    inputRow.appendChild(submit);
    const feedback = document.createElement('div');
    feedback.className = 'sangue-note';
    left.appendChild(feedback);

    right.appendChild(inputRow);

    function onDownload(){
      downloadBtn.disabled = true;
      feedback.textContent = 'Preparando...';
      try {
        const a = document.createElement('a');
        a.href = 'assets/sangue.zip';
        a.download = 'sangue.zip';
        document.body.appendChild(a);
        a.click();
        a.remove();
        feedback.textContent = 'Download iniciado.';
      } catch (err){
        feedback.textContent = 'Erro ao baixar.';
      } finally {
        downloadBtn.disabled = false;
      }
    }
    function onSubmit(){
      const v = input.value || '';
      if (matchesSangueAnswer(v)) {
        const container = document.createElement('div');
        container.className = 'sangue-carta';
        const img = document.createElement('img');
        img.src = 'assets/carta.png';
        img.alt = '';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        container.appendChild(img);
        if (overlayCleanup) overlayCleanup();
        overlayContent.innerHTML = '';
        overlayContent.appendChild(container);
        pendingCompleteSangue = true;
      } else {
        feedback.textContent = 'Resposta incorreta.';
      }
    }
    function onKey(e){ if (e.key === 'Enter') onSubmit(); }

    function start(){
      downloadBtn.addEventListener('click', onDownload);
      submit.addEventListener('click', onSubmit);
      input.addEventListener('keydown', onKey);
    }
    function cleanup(){
      downloadBtn.removeEventListener('click', onDownload);
      submit.removeEventListener('click', onSubmit);
      input.removeEventListener('keydown', onKey);
    }

    wrap.start = start;
    wrap.cleanup = cleanup;
    wrap.appendChild(left);
    wrap.appendChild(right);
    return wrap;
  }

  btnSangue.addEventListener('click', () => {
    if (completed.sangue) return;
    openOverlay(createSangueContent());
  });

  /* ---------- MEMORIA ---------- */
  let dates = ['12.08','13.05','21.07','02.11'];

  function shuffleArray(a){
    for (let i = a.length -1; i>0; i--){
      const j = Math.floor(Math.random()*(i+1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  }

  function createMemoriaContent(){
    const wrap = document.createElement('div');
    wrap.className = 'overlay-memoria';

    const leftWrap = document.createElement('div');
    leftWrap.className = 'memoria-left';
    const memImg = document.createElement('img');
    memImg.src = 'assets/memoria.png';
    memImg.alt = '';
    leftWrap.appendChild(memImg);

    const diaryWrap = document.createElement('div');
    diaryWrap.className = 'diario-container';

    const currentOrder = Array.from(dates);
    currentOrder.forEach((dt, idx) => {
      const slot = document.createElement('div');
      slot.className = `diary-slot pos-${idx} mem-slot`;
      slot.dataset.date = dt;
      const dateEl = document.createElement('div');
      dateEl.className = 'date';
      dateEl.textContent = dt;
      const sel = document.createElement('select');
      sel.className = 'mem-select';
      const options = ['','Máscara','Rosa','Coração','Estrela'];
      options.forEach(opt => {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = opt || '- selecione -';
        sel.appendChild(o);
      });
      slot.appendChild(dateEl);
      slot.appendChild(sel);
      diaryWrap.appendChild(slot);
    });

    wrap.appendChild(leftWrap);
    wrap.appendChild(diaryWrap);

    function start(){
      const selects = Array.from(wrap.querySelectorAll('.mem-select'));
      selects.forEach(s => s.addEventListener('change', onMemoryChoiceScoped));
    }
    function cleanup(){
      const selects = Array.from(wrap.querySelectorAll('.mem-select'));
      selects.forEach(s => s.removeEventListener('change', onMemoryChoiceScoped));
    }

    function onMemoryChoiceScoped(){
      const selects = Array.from(wrap.querySelectorAll('.mem-select'));
      const chosen = selects.map(s => s.value).filter(v => v && v !== '');
      selects.forEach(s => {
        Array.from(s.options).forEach(opt => opt.hidden = false);
        chosen.forEach(ch => {
          if (!ch) return;
          if (s.value !== ch) {
            const o = Array.from(s.options).find(x => x.value === ch);
            if (o) o.hidden = true;
          }
        });
      });

      const slots = Array.from(wrap.querySelectorAll('.mem-slot'));
      const allSelected = slots.every(slot => {
        const v = slot.querySelector('select').value;
        return v && v !== '';
      });
      if (!allSelected) return;

      const mapping = {};
      slots.forEach(slot => {
        mapping[slot.dataset.date] = slot.querySelector('select').value;
      });

      // comparar com valores descriptografados
      const correct = Object.keys(ENC_MEMORIA).every(d => {
        const expected = _decrypt(ENC_MEMORIA[d]);
        return mapping[d] === expected;
      });

      if (correct) {
        const container = document.createElement('div');
        container.className = 'diary-full';
        const img = document.createElement('img');
        img.src = 'assets/diariomemoria.png';
        img.alt = '';
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        container.appendChild(img);
        if (overlayCleanup) overlayCleanup();
        overlayContent.innerHTML = '';
        overlayContent.appendChild(container);
        markCompleted('memoria');
      } else {
        const rightWrap = wrap.querySelector('.diario-container');
        if (rightWrap) rightWrap.animate([{ transform:'translateX(0)'},{ transform:'translateX(-10px)'},{ transform:'translateX(10px)'},{ transform:'translateX(0)'}], { duration:380 });
        setTimeout(()=> {
          shuffleArray(dates);
          closeOverlay();
        }, 420);
      }
    }

    wrap.start = start;
    wrap.cleanup = cleanup;
    return wrap;
  }

  btnMemoria.addEventListener('click', () => {
    if (completed.memoria) return;
    openOverlay(createMemoriaContent());
  });

  /* ---------- SUSSURROS (criptografado) ---------- */
  const initialSeq = ['Você ficou.','Ele também ficou.','Você está em silêncio agora?','É melhor ficar.'];
  const moveLoopSeq = ['Paciência.','Não se mova.','Vai acabar em breve.'];
  const finalSeq = ['Você está indo bem.','Eu gosto de silêncios.','Eles são confortáveis','Obrigado.','Desculpa por isso','Obrigado por ficar'];

  const START_DELAY = 20000;
  const MIN_VISIBLE = 10000;
  const GAP_BETWEEN = 7000;
  const SEQ_SILENCE = 10000;
  const FADE_MS = 420;

  function createSussurrosContent(){
    const wrap = document.createElement('div');
    wrap.className = 'overlay-sussurros';

    const center = document.createElement('div');
    center.className = 'sussurros-center';

    const top = document.createElement('div');
    top.className = 'big';
    top.textContent = 'Paciência...';
    center.appendChild(top);

    const msgBox = document.createElement('div');
    msgBox.className = 'sussurros-msg';
    msgBox.textContent = '';
    center.appendChild(msgBox);
    wrap.appendChild(center);

    let alive = true;
    const timers = [];

    function pushTimer(t){ timers.push(t); }

    function showMessage(msg, keepUntilClose = false){
  msgBox.classList.remove('show');
  void msgBox.offsetWidth;

  msgBox.textContent = msg; // apenas texto puro
  msgBox.classList.add('show');

  if (keepUntilClose) return;

  const hideT = setTimeout(()=> {
    msgBox.classList.remove('show');
    const clearT = setTimeout(()=> {
      if (!msgBox.classList.contains('show')) msgBox.textContent = '';
    }, FADE_MS);
    pushTimer(clearT);
  }, MIN_VISIBLE);
  pushTimer(hideT);
}

    function scheduleList(list, at, keepLastUntilClose = false){
      let t = at;
      list.forEach((txt, i) => {
        const isLast = (i === list.length - 1);
        const keep = keepLastUntilClose && isLast;
        const to = setTimeout(()=> {
          if (!alive) return;
          showMessage(txt, keep);
        }, t);
        pushTimer(to);
        t += MIN_VISIBLE + GAP_BETWEEN;
      });
      return t;
    }

    function start(){
      alive = true;
      let t = START_DELAY;
      t = scheduleList(initialSeq, t, false);
      t += SEQ_SILENCE;
      t = scheduleList(moveLoopSeq, t, false);
      t += SEQ_SILENCE;
      t = scheduleList(finalSeq, t, false);
      t += SEQ_SILENCE;
      const tFinal = setTimeout(()=> {
        if (!alive) return;
const finalParagraph = `Sabe… eu nunca quis que fosse assim.
Ele não merecia esse destino, não merecia essa dor.
No fim, tudo sempre girou em torno dele, não foi?
Ele encontrou a felicidade nos olhos dela, e não foi culpa dela que ele tenha partido.
Ele gostaria que ela soubesse disso.
Eu sinto tanto… mais do que consigo dizer.

Logo, ele vai descobrir tudo, e quando isso acontecer…
Por favor, cuida dele por mim.`;
        showMessage(finalParagraph, true);
        markCompleted('sussurros');
      }, t);
      pushTimer(tFinal);
    }

    function cleanup(){
      alive = false;
      timers.forEach(tt => clearTimeout(tt));
      timers.length = 0;
      msgBox.classList.remove('show');
      msgBox.textContent = '';
    }

    wrap.start = start;
    wrap.cleanup = cleanup;
    return wrap;
  }

  btnSussurros.addEventListener('click', () => {
    if (completed.sussurros) return;
    openOverlay(createSussurrosContent());
  });

  /* ---------- completions e show rachado ---------- */
  function maybeShowRachado(){
    if (rachadoShown) return;
    rachadoShown = true;
    stopGlitchImmediate();

    // parar ambiente imediatamente
    try { ambienteAudio.pause(); ambienteAudio.currentTime = 0; } catch(e){}

    // criar overlay full screen com transicao de opacidade
    const r = document.createElement('div');
    r.id = 'rachado-full';
    Object.assign(r.style, {
      position: 'fixed',
      inset: '0',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'black',
      zIndex: 99999,
      opacity: '0',
      transition: 'opacity 800ms ease'
    });
    const img = document.createElement('img');
    img.src = 'assets/rachado.png';
    img.alt = '';
    Object.assign(img.style, {
      width: '100%',
      height: '100%',
      objectFit: 'cover'
    });
    r.appendChild(img);
    document.body.appendChild(r);
    requestAnimationFrame(()=> {
      r.style.opacity = '1';
    });

    const playQ = quebrarAudio.play();
    if (playQ && typeof playQ.then === 'function') {
      playQ.catch(()=>{});
    }

    try { if (maskB) maskB.src = 'assets/rachado.png'; } catch(e){}
  }

  function markCompleted(key){
    if (completed[key]) return;
    completed[key] = true;
    if (key === 'sangue') btnSangue.classList.add('disabled');
    if (key === 'memoria') btnMemoria.classList.add('disabled');
    if (key === 'sussurros') btnSussurros.classList.add('disabled');

    if (completed.sangue && completed.memoria && completed.sussurros) {
      if (allCompletedTriggered) return;
      allCompletedTriggered = true;
      if (!overlay.classList.contains('hidden')) {
        waitingForOverlayClose = true;
      } else {
        setTimeout(()=> {
          maybeShowRachado();
        }, 2000);
      }
    }
  }

})();
