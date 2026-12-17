/* Treino rápido (celular): 5 toques e você já sabe jogar. */
(function () {
  var C = window.CST, $ = function (id) { return document.getElementById(id); };
  var ov = $('tutOv'), esc = C.esc, T = { timers: [] };
  var NPC = [{ name: 'Bia', character: 2 }, { name: 'Caio', character: 5 }, { name: 'Davi', character: 8 }, { name: 'Lia', character: 9 }];
  function later(fn, ms) { T.timers.push(setTimeout(fn, ms)); }
  function clearT() { T.timers.forEach(clearTimeout); T.timers = []; }
  function go(el, fn) { el.classList.add('to-go'); el.onclick = function () { el.classList.remove('to-go'); el.onclick = null; SFX.play('pick'); fn(); }; }
  function grid(sim, pick, title) {
    sim.innerHTML = '<h3 class="sec">' + title + '</h3><div class="target-grid">' + NPC.map(function (p, k) { return '<button class="target" data-k="' + k + '" style="--ac:' + CAST[p.character].accent + '">' + C.mini(p) + '<b>' + esc(p.name) + '</b></button>'; }).join('') + '</div>';
    var hit = sim.querySelector('.target[data-k="' + pick + '"]'); sim.querySelectorAll('.target').forEach(function (b) { if (b !== hit) b.style.opacity = .4; }); return hit;
  }
  function next(sim, fn, label) { var b = document.createElement('button'); b.className = 'primary to-next'; b.textContent = label || 'CONTINUAR ▶'; sim.appendChild(b); go(b, fn); }
  function say(h) { var b = $('toSay'); b.innerHTML = h; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
  var STEPS = [
    { t: 'A HISTÓRIA', say: 'Oi! Eu sou o <b>Detetive</b>. Escuta só:', note: 'Leia e toque em continuar.', run: function (sim, nx) {
      sim.innerHTML = '<div class="to-story"><p style="animation-delay:.3s">🏢 A festa da <b>Firma</b> virou cena de crime.</p><p style="animation-delay:1.8s">🔪 <b class="red">Alguém entre vocês é o assassino.</b></p><p style="animation-delay:3.2s">🕵️ Descubra quem é. Ou finja muito bem.</p></div>';
      later(function () { next(sim, nx, 'VAMOS JOGAR ▶'); }, 4300); } },
    { t: 'SEU PAPEL SECRETO', say: 'Cada um recebe um <b>papel secreto</b>. Toque na carta para virar. Nunca mostre a tela!', run: function (sim, nx) {
      sim.innerHTML = '<div id="toCard" class="tocard">SHHH…<small>TOQUE PARA VIRAR</small></div>';
      go($('toCard'), function () { var c = $('toCard'); c.classList.add('flipped'); c.innerHTML = '<div style="font-size:4rem">🔍</div><b>DETETIVE</b><small>Equipe dos moradores</small>'; say('Você é <b>Detetive</b>! Se fosse o <b class="red">Assassino</b> 🔪, a carta seria vermelha.'); later(function () { next(sim, nx); }, 300); }); } },
    { t: 'A NOITE', say: 'De <b>noite</b> o Assassino escolhe uma vítima e o Detetive investiga. Você é o Detetive: escolha o <b>Caio</b>.', run: function (sim, nx) {
      var hit = grid(sim, 1, '🌙 INVESTIGUE QUEM?'); go(hit, function () { hit.classList.add('sel'); later(function () { sim.innerHTML = '<div class="paper"><div class="pap-h">🔍 RESULTADO SECRETO</div><p class="typed">Caio pertence à equipe dos assassinos.</p></div>'; SFX.play('save'); say('Achou! Só <b>você</b> viu isso. Agora convença os outros.'); later(function () { next(sim, nx); }, 500); }, 400); }); } },
    { t: 'A DISCUSSÃO', say: 'De <b>dia</b> todos conversam. Mande uma mensagem acusando o Caio!', run: function (sim, nx) {
      sim.innerHTML = '<div class="chat" id="toChat" style="height:150px"><div class="msg"><span class="msg-av" style="--ac:' + CAST[2].accent + '">' + avatarSVG(2) + '</span><div class="bubble"><b>Bia</b>Quem será o assassino?</div></div></div><div class="chatrow"><input value="Acho que foi o Caio!" readonly><button id="toSend">Enviar</button></div><p class="hint">💀 Quem morre <b>não pode mais falar</b>. Só assiste.</p>';
      go($('toSend'), function () { $('toChat').insertAdjacentHTML('beforeend', '<div class="msg me"><div class="bubble"><b>Você</b>Acho que foi o Caio!</div></div>'); say('Boa! Quem for <b>eliminado</b> vira espectador: <b>mortos não falam</b>.'); later(function () { next(sim, nx); }, 600); }); } },
    { t: 'VOTAR E VENCER', say: 'No fim da conversa, todos <b>votam</b>. Quem tiver mais votos é eliminado. Vote no <b>Caio</b>!', run: function (sim, nx) {
      var hit = grid(sim, 1, '⚖️ VOTE EM QUEM?'); go(hit, function () { hit.classList.add('sel'); later(function () { sim.innerHTML = '<div class="paper" style="text-align:center"><div style="font-size:4rem">💀</div><div class="pap-h">CAIO FOI ELIMINADO</div><p>Revelação: era <b class="red">ASSASSINO</b> 🔪</p></div><div class="to-win"><div style="animation-delay:.3s">🏙️ <b>Moradores</b> vencem eliminando <b>todos</b> os assassinos.</div><div style="animation-delay:1s">🔪 <b>Assassinos</b> vencem quando sobrarem tantos quanto os moradores.</div></div>'; SFX.play('death'); say('Os moradores venceram! Com <b>2 assassinos</b>, os dois precisam cair.'); later(function () { next(sim, nx, '🎮 ENTENDI, BORA JOGAR!'); }, 1500); }, 400); }); } }
  ];
  function show(i) {
    clearT(); var s = STEPS[i];
    ov.innerHTML = '<div class="to-bar"><div class="to-prog"><i style="width:' + Math.round((i + 1) / STEPS.length * 100) + '%"></i></div><button id="toSkip">PULAR ✕</button></div><div class="to-title"><small>PASSO ' + (i + 1) + ' DE ' + STEPS.length + '</small>' + s.t + '</div><div class="to-stage"><div class="to-guide">' + C.mini({ character: 7 }) + '</div><div class="to-bubble" id="toSay">' + s.say + '</div><div class="to-sim" id="toSim"></div></div><div class="to-note">' + (s.note || 'Toque no que está piscando 👆') + '</div>';
    $('toSkip').onclick = close; SFX.play('pop'); ov.scrollTop = 0;
    s.run($('toSim'), function () { if (i + 1 < STEPS.length) show(i + 1); else close(); });
  }
  function open() { if (!ov.hidden) return; ov.hidden = false; document.body.style.overflow = 'hidden'; show(0); }
  function close() { clearT(); ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; }
  ['helpBtn', 'lobbyTutBtn', 'tutPlayBtn'].forEach(function (id) { var b = $(id); if (b) b.onclick = function () { SFX.play('click'); open(); }; });
  document.addEventListener('cst-state', function (e) { if (e.detail.phase !== 'tutorial' && e.detail.phase !== 'lobby' && !ov.hidden) close(); });
  window.TUT = { open: open, close: close };
})();
