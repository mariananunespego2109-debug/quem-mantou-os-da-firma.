/* Tutorial interativo (celular): aprenda jogando, com simulações de ações reais. */
(function () {
  var C = window.CST, $ = function (id) { return document.getElementById(id); };
  var ov = $('tutOv'), esc = C.esc;
  var NPC = { bia: { name: 'Bia', character: 2 }, caio: { name: 'Caio', character: 5 }, guia: { name: 'Detetive', character: 7 }, eu: { name: 'Você', character: 0 } };
  var T = { i: 0, timers: [] };
  var STEPS;
  function later(fn, ms) { T.timers.push(setTimeout(fn, ms)); }
  function clearT() { T.timers.forEach(clearTimeout); T.timers = []; }
  function dock(on) { return '<div class="dock" style="position:static;transform:none;width:auto;margin:14px -16px -16px;border-radius:0 0 24px 24px">' + [['🗂️', 'CASO'], ['📌', 'MISSÕES'], ['🎒', 'OBJETOS'], ['🖐️', 'AÇÕES']].map(function (b, k) { return '<button class="' + (on === k ? 'on' : '') + '" data-d="' + k + '"><i>' + b[0] + '</i><span>' + b[1] + '</span></button>'; }).join('') + '</div>'; }
  function go(el, fn) { el.classList.add('to-go'); el.onclick = function () { el.classList.remove('to-go'); el.onclick = null; SFX.play('pick'); fn(); }; }
  function ghost(msg) { var d = document.createElement('div'); d.className = 'to-note'; d.textContent = msg; return d; }
  function npc(p, extra) { return '<div class="to-npc">' + C.mini(p) + '<b>' + esc(p.name) + '</b>' + (extra || '') + '</div>'; }

  function frame(step, idx) {
    ov.innerHTML = '<div class="to-bar"><div class="to-prog"><i style="width:' + Math.round((idx + 1) / STEPS.length * 100) + '%"></i></div><button id="toSkip">PULAR ✕</button></div>' +
      '<div class="to-title"><small>LIÇÃO ' + (idx + 1) + ' DE ' + STEPS.length + '</small>' + step.t + '</div>' +
      '<div class="to-stage"><div class="to-guide">' + C.mini(NPC.guia) + '</div><div class="to-bubble" id="toSay">' + step.say + '</div><div class="to-sim" id="toSim"></div></div>' +
      '<div class="to-note" id="toNote">' + (step.note || 'Toque no botão que está piscando 👆') + '</div>';
    $('toSkip').onclick = close;
  }
  function show(i) {
    clearT(); T.i = i; var s = STEPS[i]; frame(s, i); SFX.play('pop'); ov.scrollTop = 0;
    var sim = $('toSim'); s.run(sim, function () { if (i + 1 < STEPS.length) show(i + 1); else close(); });
  }
  function say(h) { var b = $('toSay'); b.innerHTML = h; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
  function note(t) { var n = $('toNote'); if (n) n.textContent = t; }
  function flyTo(sim, emoji, dx, dy) { var f = document.createElement('div'); f.className = 'to-flyitem'; f.textContent = emoji; f.style.setProperty('--fx', dx + 'px'); f.style.setProperty('--fy', dy + 'px'); f.style.left = '40%'; f.style.top = '60%'; sim.appendChild(f); setTimeout(function () { f.remove(); }, 1300); }
  function continueBtn(sim, label, next) { var b = document.createElement('button'); b.className = 'primary to-next'; b.textContent = label || 'CONTINUAR ▶'; sim.appendChild(b); go(b, next); }
  function tiles(sim, keys, on) { // mini versão da aba AÇÕES
    var A = { steal: ['🫳', 'ROUBAR'], trade: ['🔄', 'TROCAR'], give: ['🎁', 'ENTREGAR'], investigate: ['🔎', 'INVESTIGAR'], accuse: ['👉', 'ACUSAR'] };
    sim.innerHTML = '<div class="tiles">' + Object.keys(A).map(function (k) { return '<button class="tile" data-k="' + k + '" ' + (k === on ? '' : 'disabled') + '><span>' + A[k][0] + '</span><b>' + A[k][1] + '</b></button>'; }).join('') + '</div>' + dock(3);
    return sim.querySelector('[data-k="' + on + '"]');
  }
  function targets(sim, title, list, pick) {
    sim.innerHTML = '<h3 class="sec">' + title + '</h3><div class="target-grid">' + list.map(function (p, k) { return '<button class="target" data-k="' + k + '" style="--ac:' + (CAST[p.character] ? CAST[p.character].accent : '#888') + '">' + C.mini(p) + '<b>' + esc(p.name) + '</b></button>'; }).join('') + '</div>';
    sim.querySelectorAll('.target').forEach(function (b) { if (+b.dataset.k === pick) go(b, function () { b.classList.add('sel'); }); else b.style.opacity = .45; });
    return sim.querySelector('.target[data-k="' + pick + '"]');
  }

  STEPS = [
    { t: 'A FIRMA', say: 'Bem-vindo, novato. Eu sou o <b>Detetive</b>. Preste atenção na história…', note: 'Leia e toque em continuar.', run: function (sim, next) {
      sim.innerHTML = '<div class="to-story"><p style="animation-delay:.3s">🏢 <b>23h47.</b> A festa de fim de ano da <b class="red">Firma</b> acabou em silêncio.</p><p style="animation-delay:2s">🔪 Alguém trancou as portas. E <b class="red">alguém entre vocês</b> não é quem diz ser.</p><p style="animation-delay:3.8s">🗂️ Cada um recebeu um <b>papel secreto</b>, <b>objetos</b> nos bolsos e <b>missões</b> que ninguém pode saber.</p><p style="animation-delay:5.6s">🕵️ Descubra quem mente. Ou finja muito bem.</p></div>';
      later(function () { continueBtn(sim, 'ENTRAR NA FIRMA ▶', next); }, 6400); } },
    { t: 'ENTRAR NA PARTIDA', say: 'Para entrar, digite o <b>código da sala</b> que aparece na TV e seu <b>nome</b>. Depois toque em ENTRAR.', run: function (sim, next) {
      sim.innerHTML = '<div class="to-fake"><label>Código da sala<input value="K7Q2A9" readonly></label><label>Seu nome<input value="Você" readonly></label><button class="primary" id="toJoin">ENTRAR</button></div>';
      go($('toJoin'), function () { C.toast('Entrou na sala K7Q2A9 ✔', 'ok'); next(); }); } },
    { t: 'ESCOLHA SEU SUSPEITO', say: 'Escolha o <b>personagem</b> que vai ser você. Todo mundo vai te reconhecer pela foto!', run: function (sim, next) {
      sim.innerHTML = '<div class="target-grid">' + [0, 3, 4, 6, 8, 9].map(function (c, k) { return '<button class="target" data-k="' + k + '" style="--ac:' + CAST[c].accent + '">' + C.mini({ character: c }) + '<b>LIVRE</b></button>'; }).join('') + '</div>';
      var chosen = sim.querySelector('.target[data-k="2"]'); sim.querySelectorAll('.target').forEach(function (b) { if (b !== chosen) b.style.opacity = .5; });
      go(chosen, function () { chosen.classList.add('sel'); chosen.querySelector('b').textContent = '✔ VOCÊ'; say('Perfeito! Agora é só esperar o <b>início da partida</b>.'); later(function () { continueBtn(sim, 'CONTINUAR ▶', next); }, 500); }); } },
    { t: 'SEU PAPEL SECRETO', say: 'Quando a partida começa, você recebe uma <b>função secreta</b>. Toque na carta para virar. Nunca mostre a tela!', run: function (sim, next) {
      sim.innerHTML = '<div id="toCard" style="text-align:center;padding:30px 10px;border:3px solid #ff2f4d;border-radius:6px;background:#000;font:2.6rem var(--head);letter-spacing:.2em">SHHH…<br><small style="font-size:.9rem;letter-spacing:.2em">TOQUE PARA VIRAR</small></div>';
      go($('toCard'), function () { var c = $('toCard'); c.style.borderColor = '#3da5ff'; c.innerHTML = '<div style="font-size:4rem">🔍</div><div style="font:2.4rem var(--head);color:#3da5ff;letter-spacing:.12em">DETETIVE</div><div style="font-size:.9rem">EQUIPE DOS MORADORES</div><p style="font-size:.9rem;margin:8px 0 0">Você investiga uma pessoa por noite.</p>'; say('Você é <b>Detetive</b>! Se fosse <b class="red">Assassino</b>, veria também seu parceiro (no modo de 2 assassinos).'); later(function () { continueBtn(sim, 'ENTENDI ▶', next); }, 400); }); } },
    { t: 'SUAS MISSÕES', say: 'Além do papel, cada um recebe <b>missões secretas</b>. Abra a aba <b>MISSÕES</b>.', run: function (sim, next) {
      sim.innerHTML = '<div class="tutfill"></div>' + dock(0); var f = sim.querySelector('.tutfill'); f.innerHTML = '<p class="hint">Aqui fica o seu caso…</p>';
      go(sim.querySelector('[data-d="1"]'), function () {
        sim.innerHTML = '<div class="folder-h"><span>📁 DOSSIÊ CONFIDENCIAL</span><b>0/2</b></div><article class="mission"><div class="m-no">CASO Nº 1</div><p>Troque um objeto com <b>Bia</b> sem levantar suspeitas.</p><div class="m-foot"><div class="who">' + C.mini(NPC.bia) + '<b>Bia</b></div><span class="pts">+10 pts</span></div><small class="auto">Registrada automaticamente quando você fizer.</small></article><article class="mission" id="toM2"><div class="m-no">CASO Nº 2</div><p>Coloque um objeto em outro lugar da sala, sem ninguém ver.</p><div class="m-foot"><span></span><span class="pts">+10 pts</span></div><button class="primary sm" id="toDo">✔ CUMPRIR</button></article>' + dock(1);
        say('Missões de <b>ação no jogo</b> se cumprem sozinhas. As <b>físicas</b> (na vida real) você confirma em <b>CUMPRIR</b>. Tente!'); note('Só você vê isso. Cumpra sem levantar suspeita.');
        go($('toDo'), function () { $('toM2').classList.add('done'); $('toM2').insertAdjacentHTML('beforeend', '<div class="stamp">CUMPRIDA</div>'); SFX.play('revealGood'); say('+10 pontos! Assassinos têm <b class="red">missões exclusivas</b> para despistar.'); later(function () { continueBtn(sim, 'CONTINUAR ▶', next); }, 400); }); }); } },
    { t: 'OBJETOS E INVENTÁRIO', say: 'Você carrega <b>objetos</b> nos bolsos. Abra <b>OBJETOS</b> e examine um.', run: function (sim, next) {
      sim.innerHTML = '<div class="tutfill"></div>' + dock(1); sim.querySelector('.tutfill').innerHTML = '<p class="hint">Missões…</p>';
      go(sim.querySelector('[data-d="2"]'), function () {
        sim.innerHTML = '<div class="folder-h"><span>🎒 SEUS OBJETOS</span><b>3</b></div><div class="inv-grid"><button class="item" id="toIt"><span class="ie">📝</span><b>Bilhete</b><small>Um bilhete dobrado.</small></button><button class="item"><span class="ie">🗝️</span><b>Chave</b><small>Uma chave antiga.</small></button><button class="item sus"><span class="ie">🔪</span><b>Faca</b><small>Incrimina quem a carregar.</small><em>SUSPEITO</em></button></div><div id="toDet"></div>' + dock(2);
        say('Toque no <b>Bilhete</b> para <b>verificar</b>. Objetos guardam pistas… e objetos 🔪 <b class="red">suspeitos</b> incriminam!');
        go($('toIt'), function () { $('toDet').innerHTML = '<div class="paper"><div class="pap-h">📝 BILHETE</div><p class="typed">O bilhete diz: "Cuidado com Caio. Conversem à meia-noite."</p></div>'; say('Cada objeto tem um <b>segredo</b>. A 🧩 <b>Pista</b> revela quem é <b>inocente</b>. Só você vê o seu inventário.'); later(function () { continueBtn(sim, 'CONTINUAR ▶', next); }, 500); }); }); } },
    { t: 'TROCAR OBJETOS', say: 'Na aba <b>AÇÕES</b> você <b>rouba, troca, entrega</b> e investiga. Você tem <b>2 ações por fase</b>. Escolha TROCAR.', run: function (sim, next) {
      var t = tiles(sim, 0, 'trade'); go(t, function () {
        sim.innerHTML = '<h3 class="sec">1) ESCOLHA O OBJETO</h3><div class="inv-grid"><button class="item" id="toK"><span class="ie">🗝️</span><b>Chave</b></button><button class="item" disabled style="opacity:.4"><span class="ie">📝</span><b>Bilhete</b></button></div>';
        go($('toK'), function () { var tg = targets(sim, '2) ESCOLHA A PESSOA', [NPC.bia, NPC.caio], 0); say('Agora escolha <b>Bia</b> para propor a troca.'); var old = tg.onclick; tg.onclick = function () { SFX.play('pick'); flyTo(sim, '🗝️', 120, -80); sim.innerHTML = '<div class="paper"><div class="pap-h">📨 PROPOSTA ENVIADA</div><p>Bia decide se aceita. Quem recebe vê: <i>"Você quer a 🗝️ Chave de ' + 'Você?"</i></p>' + npc(NPC.bia) + '</div>'; say('A outra pessoa <b>aceita escolhendo um objeto dela</b>… ou recusa.'); later(function () { sim.innerHTML = '<div class="paper"><div class="pap-h">🔄 TROCA FEITA</div><p>Bia aceitou e devolveu 📷 <b>Fotografia</b>. Sua missão foi <b>cumprida</b> automaticamente!</p></div>'; SFX.play('revealGood'); later(function () { continueBtn(sim, 'CONTINUAR ▶', next); }, 400); }, 1700); }; }); }); } },
    { t: 'INVESTIGAR E ROUBAR', say: 'Desconfia de alguém? Use <b>INVESTIGAR</b> para descobrir o que a pessoa carrega, sem ela saber.', run: function (sim, next) {
      var t = tiles(sim, 0, 'investigate'); go(t, function () { var tg = targets(sim, 'INVESTIGAR QUEM?', [NPC.bia, NPC.caio], 1); go(tg, function () {
        sim.innerHTML = '<div class="paper"><div class="pap-h">🔎 INVESTIGAÇÃO</div>' + npc(NPC.caio) + '<p class="typed">Caio carrega 3 objetos. ⚠ Entre eles há algo SUSPEITO: 🔪 Faca ensanguentada.</p></div>'; SFX.play('save'); say('Achou! Quem carrega um objeto <b class="red">suspeito</b> merece atenção… mas um assassino pode <b>plantar</b> isso em um inocente!'); note('ROUBAR funciona parecido: 65% de chance, e a vítima só nota se falhar.'); later(function () { continueBtn(sim, 'CONTINUAR ▶', next); }, 600); }); tg.classList.add('to-go'); }); } },
    { t: 'ACUSAR E VOTAR', say: 'Na <b>discussão</b>, você pode <b>ACUSAR</b> alguém em público (1 vez por rodada). Faça isso!', run: function (sim, next) {
      var t = tiles(sim, 0, 'accuse'); go(t, function () { var tg = targets(sim, 'ACUSAR QUEM?', [NPC.bia, NPC.caio], 1); go(tg, function () {
        sim.innerHTML = '<div class="paper" style="text-align:center"><div class="pap-h">👉 ACUSAÇÃO PÚBLICA</div><p style="font-size:1.1rem"><b>Você</b> acusa <b>Caio</b>!</p><small>Aparece no chat e na TV para todos.</small></div>'; SFX.play('vote'); say('Depois da discussão vem a <b>votação</b>. Quem tiver mais votos é <b>eliminado</b> e tem a função revelada.'); later(function () {
          var tg2 = targets(sim, '⚖️ VOTAÇÃO: QUEM É ELIMINADO?', [NPC.bia, NPC.caio], 1); go(tg2, function () { sim.innerHTML = '<div class="paper" style="text-align:center"><div style="font-size:4rem">💀</div><div class="pap-h">CAIO FOI ELIMINADO</div><p>Revelação: era <b class="red">ASSASSINO</b> 🔪</p></div>'; SFX.play('death'); say('Boa! Os moradores acertaram.'); later(function () { continueBtn(sim, 'CONTINUAR ▶', next); }, 800); }); tg2.classList.add('to-go'); }, 1800); }); tg.classList.add('to-go'); }); } },
    { t: 'COMO VENCER', say: 'Pronto, você já sabe jogar! Veja como a partida termina:', note: 'Você pode rever este tutorial a qualquer hora pelo botão ❓.', run: function (sim, next) {
      sim.innerHTML = '<div class="to-win"><div style="animation-delay:.2s">🏙️ <b>Moradores vencem</b> eliminando <b>todos</b> os assassinos (1 ou 2).</div><div style="animation-delay:1s">🔪 <b>1 assassino:</b> ele vence quando sobrar o mesmo número de assassinos e moradores.</div><div style="animation-delay:1.8s">🔪🔪 <b>2 assassinos:</b> eles se conhecem, precisam escolher a <b>mesma vítima</b> e só perdem quando os dois caírem.</div><div style="animation-delay:2.6s">📁 Missões cumpridas dão <b>pontos</b> no final.</div></div>';
      later(function () { continueBtn(sim, '🎮 ENTENDI, VAMOS JOGAR!', next); }, 3400); } }
  ];

  function open() { if (!ov.hidden) return; ov.hidden = false; document.body.style.overflow = 'hidden'; show(0); }
  function close() { clearT(); ov.hidden = true; ov.innerHTML = ''; document.body.style.overflow = ''; try { localStorage.setItem('cst-tut-seen', '1'); } catch (e) {} }
  ['helpBtn', 'lobbyTutBtn', 'tutPlayBtn'].forEach(function (id) { var b = $(id); if (b) b.onclick = function () { SFX.play('click'); open(); }; });
  var autoDone = false;
  document.addEventListener('cst-state', function (e) { if (e.detail.phase === 'tutorial' && !autoDone) { autoDone = true; open(); } else if (e.detail.phase !== 'tutorial') { autoDone = false; if (!ov.hidden && e.detail.phase !== 'lobby') close(); } });
  window.TUT = { open: open, close: close };
})();
