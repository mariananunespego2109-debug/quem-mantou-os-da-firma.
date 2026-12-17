(function () {
  var socket = io();
  var $ = function (id) { return document.getElementById(id); };
  var ROLES = {
    'Assassino':     { e: '🔪', c: '#ff2f4d', team: 'ASSASSINO', bad: true, d: 'Elimine os moradores sem revelar sua identidade.', how: 'À noite, você e seu parceiro precisam escolher a MESMA vítima.', verb: 'ESCOLHA A VÍTIMA' },
    'Detetive':      { e: '🔍', c: '#3da5ff', team: 'MORADOR', d: 'Investigue uma pessoa por noite.', how: 'Você descobre se o alvo é da equipe dos assassinos.', verb: 'INVESTIGUE ALGUÉM' },
    'Médico':        { e: '💉', c: '#2fe38c', team: 'MORADOR', d: 'Proteja alguém de um ataque.', how: 'Se o alvo for atacado, ele sobrevive. Você pode se proteger.', verb: 'PROTEJA ALGUÉM', self: true },
    'Perito':        { e: '🧪', c: '#b283ff', team: 'MORADOR', d: 'Duas perícias especiais na partida.', how: 'Examine uma pessoa e descubra se ela está ligada aos crimes.', verb: 'PERICIE ALGUÉM' },
    'Guarda-costas': { e: '🛡️', c: '#ffb12e', team: 'MORADOR', d: 'Proteja alguém, mesmo que custe sua vida.', how: 'Se o alvo for atacado, você morre no lugar dele.', verb: 'PROTEJA ALGUÉM' },
    'Chantagista':   { e: '🤐', c: '#ff6fd2', team: 'MORADOR', d: 'Silencie uma pessoa na discussão.', how: 'O alvo não poderá falar no próximo debate.', verb: 'SILENCIE ALGUÉM' },
    'Falsificador':  { e: '✒️', c: '#f5dc3a', team: 'MORADOR', d: 'Plante uma evidência falsa (uma vez).', how: 'Uma pista anônima aparece nas crônicas e confunde a cidade.', verb: 'FALSIFIQUE', noTarget: true },
    'Cidadão':       { e: '🏙️', c: '#6fd0ff', team: 'MORADOR', d: 'Descubra os assassinos e sobreviva.', how: 'Converse, desconfie e vote com sabedoria.' }
  };
  var ACTING = ['Assassino', 'Detetive', 'Médico'];
  var ICON = { death: '💀', save: '🛡️', silence: '🤐', vote: '⚖️', win: '🏆', start: '🌙', join: '👋', leave: '🚪', info: '📰' };
  var PHASE = {
    lobby: { t: 'LOBBY', title: 'A FIRMA AGUARDA', help: '' },
    night: { t: 'NOITE', title: 'A FIRMA ADORMECE', help: 'Use sua habilidade em segredo antes que o tempo acabe.' },
    discussion: { t: 'DISCUSSÃO', title: 'QUEM ESTÁ MENTINDO?', help: 'Conversem! Só os vivos podem falar.' },
    vote: { t: 'VOTAÇÃO', title: 'A FIRMA VAI JULGAR', help: 'Vote em quem você acha culpado.' },
    ended: { t: 'FIM DE JOGO', title: 'CASO ENCERRADO', help: '' }
  };

  window.CST = { socket: socket, call: function () { return call.apply(null, arguments); }, toast: function () { return toast.apply(null, arguments); }, esc: function (s) { return esc(s); }, mini: function (p, c) { return mini(p, c); }, vibe: function (p) { vibe(p); }, state: function () { return st; }, me: function () { return me; }, player: function (id) { return player(id); }, isGame: function () { return view === 'game'; } };
  var me = { playerId: null, code: null, name: null, role: null, partner: null, partnerCharacter: null, revealed: false, actionTarget: null, vote: null, forged: false };
  var prevAliveMap = {}, st = null, prevPhase = null, prevEventAt = null, prevAlive = null, endKey = null, view = 'entry', joining = false;
  var LS = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function call(ev, data) { return new Promise(function (res) { socket.emit(ev, data, res); }); }
  function toast(t, kind) { var d = document.createElement('div'); d.className = 'toast ' + (kind || ''); d.textContent = t; $('toasts').appendChild(d); setTimeout(function () { d.classList.add('out'); }, 2600); setTimeout(function () { d.remove(); }, 3100); }
  function vibe(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function setErr(t) { $('error').textContent = t || ''; }
  function player(id) { return st && st.players.find(function (p) { return p.id === id; }); }
  function meP() { return player(me.playerId); }
  function cname() { return ''; }
  function mini(p, cls) { return '<div class="mini ' + (cls || '') + '" style="--ac:' + (p.character != null ? CAST[p.character].accent : '#777') + '">' + (p.character != null ? avatarSVG(p.character) : '<span class="q">?</span>') + '</div>'; }

  /* ---------- sessão ---------- */
  function saveSession() { LS.set('cst-session', JSON.stringify({ code: me.code, playerId: me.playerId, name: me.name })); LS.set('cst-last', JSON.stringify({ code: me.code, name: me.name })); }
  function loadSession() { try { return JSON.parse(LS.get('cst-session')); } catch (e) { return null; } }
  function clearSession() { LS.del('cst-session'); }

  /* ---------- views ---------- */
  function show(v) {
    view = v;
    ['entry', 'lobby', 'game', 'tutorial'].forEach(function (x) { $(x).hidden = x !== v; });
    $('cover').hidden = v !== 'entry'; $('topbar').hidden = v === 'entry';
    $('roomTag').textContent = me.code ? 'SALA ' + me.code : '';
    document.dispatchEvent(new CustomEvent('cst-view', { detail: v }));
    window.scrollTo(0, 0);
  }
  function resetLocal(msg) {
    me = { playerId: null, code: null, name: me.name, role: null, partner: null, partnerCharacter: null, revealed: false, actionTarget: null, vote: null, forged: false };
    st = null; prevAliveMap = {}; prevPhase = null; prevEventAt = null; prevAlive = null; endKey = null;
    document.body.dataset.phase = 'lobby'; $('reveal').hidden = true; $('fx').hidden = true;
    ['lobbyChat', 'gameChat', 'secretMessages'].forEach(function (id) { $(id).innerHTML = ''; });
    $('privateResult').hidden = true;
    document.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('active', x.dataset.tab === 'join'); }); $('joinForm').hidden = false; $('createForm').hidden = true;
    show('entry'); var last; try { last = JSON.parse(LS.get('cst-last')); } catch (e) {}
    if (last) { $('joinCode').value = last.code || ''; $('playerName').value = last.name || ''; }
    if (msg) setErr(msg);
  }

  /* ---------- entrar / criar / sair ---------- */
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.onclick = function () { SFX.play('click'); document.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('active', x === b); }); $('joinForm').hidden = b.dataset.tab !== 'join'; $('createForm').hidden = b.dataset.tab !== 'create'; setErr(''); };
  });
  function afterJoin(r, name) {
    me.playerId = r.playerId; me.code = r.code; me.name = name || me.name; me.revealed = r.rejoined ? me.revealed : false;
    saveSession();
    $('joinLink').href = r.joinUrl; $('joinLink').textContent = r.joinUrl; $('tvLink').href = r.tvUrl; loadQR(r.code);
    $('lobbyChat').innerHTML = ''; $('gameChat').innerHTML = '';
    (r.chat || []).forEach(addChat);
    $('roomCode').textContent = r.code; show('lobby'); SFX.play('join');
  }
  $('createBtn').onclick = async function () {
    SFX.unlock(); var n = $('createName').value;
    var r = await call('create-room', { name: n, maxPlayers: $('maxPlayers').value });
    if (!r || !r.ok) return setErr((r && r.error) || 'Não foi possível criar a sala.'); afterJoin(r, n.trim());
  };
  $('joinBtn').onclick = async function () {
    SFX.unlock(); var n = $('playerName').value, sess = loadSession();
    var r = await call('join-room', { code: $('joinCode').value, name: n, playerId: sess && sess.code === $('joinCode').value.trim().toUpperCase() ? sess.playerId : undefined });
    if (!r || !r.ok) { SFX.play('error'); return setErr((r && r.error) || 'Não foi possível entrar.'); } afterJoin(r, n.trim());
  };
  $('leaveBtn').onclick = async function () {
    if (!confirm('Sair da sala? Você poderá voltar depois usando o mesmo nome e o código ' + me.code + '.')) return;
    var code = me.code, name = me.name; await call('leave-room', {}); SFX.play('leave'); clearSession();
    LS.set('cst-last', JSON.stringify({ code: code, name: name })); resetLocal('Você saiu da sala ' + code + '. Para voltar, toque em ENTRAR.');
  };
  $('muteBtn').onclick = function () { SFX.setMuted(!SFX.isMuted()); $('muteBtn').textContent = SFX.isMuted() ? '🔇' : '🔊'; };
  $('muteBtn').textContent = SFX.isMuted() ? '🔇' : '🔊';
  async function loadQR(code) { try { var r = await fetch('/api/room/' + encodeURIComponent(code) + '/qr'); var d = await r.json(); if (d.ok) { $('roomQr').src = d.qr; $('joinLink').href = d.joinUrl; $('joinLink').textContent = d.joinUrl; } } catch (e) {} }

  // reconexão automática (atualizou a página, caiu a internet, etc.)
  socket.on('connect', async function () {
    var sess = loadSession(), want = new URLSearchParams(location.search).get('code');
    if (!sess || joining || (want && want.toUpperCase() !== sess.code && !me.code)) return;
    joining = true; var r = await call('join-room', { code: sess.code, name: sess.name, playerId: sess.playerId }); joining = false;
    if (r && r.ok) { me.name = sess.name; afterJoinQuiet(r); } else if (!me.code) { clearSession(); }
  });
  function afterJoinQuiet(r) {
    me.playerId = r.playerId; me.code = r.code; saveSession();
    $('joinLink').href = r.joinUrl; $('tvLink').href = r.tvUrl; loadQR(r.code); $('roomCode').textContent = r.code;
    $('lobbyChat').innerHTML = ''; $('gameChat').innerHTML = ''; (r.chat || []).forEach(addChat);
    if (view === 'entry') show('lobby'); toast('Conectado à sala ' + r.code, 'ok');
  }

  /* ---------- lobby ---------- */
  function renderLobby(s) {
    var mine = meP(), taken = {};
    s.players.forEach(function (p) { if (p.character != null) taken[p.character] = p; });
    $('pickGrid').innerHTML = CAST.map(function (c, i) {
      var owner = taken[i], isMine = owner && owner.id === me.playerId;
      return '<button class="pick ' + (isMine ? 'mine ' : '') + (owner && !isMine ? 'taken' : '') + '" data-i="' + i + '" style="--ac:' + c.accent + '" ' + (owner && !isMine ? 'disabled' : '') + '>' +
        '<div class="pick-art">' + avatarSVG(i) + '</div><b>' + esc(c.name) + '</b><small>' + (owner ? (isMine ? '✔ VOCÊ' : esc(owner.name)) : 'LIVRE') + '</small></button>';
    }).join('');
    $('pickGrid').querySelectorAll('.pick').forEach(function (b) {
      b.onclick = async function () { var r = await call('pick-character', { index: +b.dataset.i }); if (!r || !r.ok) { SFX.play('error'); toast((r && r.error) || 'Erro', 'bad'); } else SFX.play('pick'); };
    });
    $('pickHint').textContent = mine && mine.character != null ? 'Personagem escolhido! Toque em outro para trocar.' : 'Toque em um personagem livre. Quem não escolher recebe um sorteado.';
    $('lobbyRoster').innerHTML = s.players.map(function (p) { return '<div class="person" style="--ac:' + (p.character != null ? CAST[p.character].accent : '#777') + '">' + mini(p) + '<div><b>' + esc(p.name) + '</b><small>' + (p.character != null ? 'pronto ✔' : 'escolhendo...') + (p.connected ? '' : ' · OFF') + '</small></div></div>'; }).join('');
    $('lobbyCount').textContent = s.players.length + '/' + s.maxPlayers + ' JOGADORES';
    $('startBtn').disabled = $('startNoTutBtn').disabled = !s.canStart;
    $('startHint').textContent = s.players.length < 4 ? 'Faltam ' + (4 - s.players.length) + ' jogador(es) para começar.' : 'Qualquer participante pode iniciar a partida.';
  }
  function startGame(tut) { return async function () { var r = await call('start-game', { tutorial: tut }); if (!r || !r.ok) { SFX.play('error'); toast((r && r.error) || 'Não foi possível iniciar.', 'bad'); } }; }
  $('startBtn').onclick = startGame(true); $('startNoTutBtn').onclick = startGame(false);
  $('skipTutBtn').onclick = async function () { var r = await call('skip-tutorial', {}); if (!r || !r.ok) toast((r && r.error) || 'Erro', 'bad'); else SFX.play('click'); };

  /* ---------- chat ---------- */
  function addChat(m) {
    ['lobbyChat', 'gameChat'].forEach(function (id) {
      var box = $(id), mine = m.from === me.name;
      box.insertAdjacentHTML('beforeend', '<div class="msg ' + (mine ? 'me' : '') + '" style="--ac:' + (m.character != null ? CAST[m.character].accent : '#999') + '">' + (m.character != null ? '<span class="msg-av">' + avatarSVG(m.character) + '</span>' : '') + '<div class="bubble"><b>' + esc(m.from) + '</b>' + esc(m.text) + '</div></div>');
      box.scrollTop = box.scrollHeight;
    });
  }
  socket.on('chat', function (m) { addChat(m); if (m.from !== me.name) SFX.play('pop'); });
  function sendChat(inputId) { return async function () { var i = $(inputId), t = i.value; if (!t.trim()) return; var r = await call('chat', { text: t }); if (r && r.ok) i.value = ''; else { SFX.play('error'); toast((r && r.error) || 'Erro', 'bad'); } }; }
  $('lobbyChatSend').onclick = sendChat('lobbyChatInput'); $('gameChatSend').onclick = sendChat('gameChatInput');
  ['lobbyChatInput', 'gameChatInput', 'secretInput'].forEach(function (id) { $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') $(id.replace('Input', 'Send')).click(); }); });
  $('secretSend').onclick = async function () { var t = $('secretInput').value; if (!t.trim()) return; var r = await call('assassin-chat', { text: t }); if (r && r.ok) $('secretInput').value = ''; else toast((r && r.error) || 'Erro', 'bad'); };

  /* ---------- revelação de função (estilo Among Us) ---------- */
  function showReveal(force) {
    var R = ROLES[me.role]; if (!R) return; var mp = meP(); me.revealed = true;
    var box = $('reveal'); box.hidden = false; box.className = 'reveal ' + (R.bad ? 'bad' : 'good'); box.style.setProperty('--rc', R.c);
    var partner = (me.partners || []).map(function (q) { return '<div class="rv-partner"><small>SEU PARCEIRO</small>' + (q.character != null ? '<div class="mini big" style="--ac:' + CAST[q.character].accent + '">' + avatarSVG(q.character) + '</div>' : '') + '<b>' + esc(q.name) + '</b></div>'; }).join('');
    box.innerHTML = '<div class="rv-stars"></div>' +
      '<div class="rv-intro"><div class="rv-shh">SHHH…</div><div class="rv-sub">' + (force ? 'SUA FUNÇÃO' : 'A PARTIDA VAI COMEÇAR') + '</div></div>' +
      '<div class="rv-main"><div class="rv-team">' + (R.bad ? '⚠ VOCÊ É UM' : 'VOCÊ É UM(A)') + '</div><div class="rv-emoji">' + R.e + '</div><h1 class="rv-role">' + esc(me.role).toUpperCase() + '</h1><div class="rv-badge">' + (R.bad ? 'EQUIPE DOS ASSASSINOS' : 'EQUIPE DOS MORADORES') + '</div>' +
      '<div class="rv-me">' + (mp && mp.character != null ? '<div class="mini big" style="--ac:' + CAST[mp.character].accent + '">' + avatarSVG(mp.character) + '</div>' : '') + partner + '</div>' +
      '<p class="rv-desc">' + R.d + '</p><p class="rv-how">' + R.how + '</p><button class="primary" id="rvOk">ENTENDI</button></div>';
    SFX.play(force ? 'click' : 'start'); setTimeout(function () { SFX.play(R.bad ? 'revealBad' : 'revealGood'); vibe([200, 80, 300]); }, force ? 100 : 2200);
    var close = function () { box.hidden = true; };
    box.querySelector('#rvOk').onclick = close; clearTimeout(showReveal.t); showReveal.t = setTimeout(function () { if (!box.hidden) close(); }, 14000);
  }

  /* ---------- efeitos de tela ---------- */
  function fx(html, cls, ms) { var f = $('fx'); f.className = 'fx ' + (cls || ''); f.innerHTML = html; f.hidden = false; f.onclick = function () { f.hidden = true; }; clearTimeout(fx.t); fx.t = setTimeout(function () { f.hidden = true; }, ms || 4500); }
  function confetti() { var h = ''; for (var i = 0; i < 70; i++) h += '<i style="left:' + Math.random() * 100 + '%;background:hsl(' + Math.random() * 360 + ',90%,60%);animation-delay:' + Math.random() * 1.2 + 's;animation-duration:' + (2 + Math.random() * 2) + 's"></i>'; return '<div class="confetti">' + h + '</div>'; }
  function deathFx(p, mine) { fx(FX.deathHTML(p, mine), 'death', 8500); FX.deathQuakes(); SFX.play('death'); vibe([200,100,200,100,900,200,300]); }

  /* ---------- jogo ---------- */
  function setPhaseTheme(s) { document.body.dataset.phase = s.phase; }
  function instruction(s, alive) {
    if (s.phase === 'ended') return '';
    if (alive === false) return '💀 Você morreu. Mortos não falam. Só assista.';
    if (s.phase === 'night') {
      if (me.role === 'Assassino') return (me.partners && me.partners.length ? '🔪 Escolham a MESMA vítima com seu parceiro.' : '🔪 Escolha quem vai morrer.');
      if (me.role === 'Detetive') return '🔍 Escolha alguém para investigar.';
      if (me.role === 'Médico') return '💉 Escolha alguém para salvar.';
      return '😴 Fique de olhos fechados. Espere amanhecer.';
    }
    if (s.phase === 'discussion') return '💬 Conversem! Quem é o assassino?';
    if (s.phase === 'vote') return '⚖️ Toque em quem deve ser eliminado.';
    return '';
  }
  function renderGame(s) {
    var mp = meP(), R = ROLES[me.role], alive = mp && mp.alive, ph = PHASE[s.phase] || PHASE.lobby;
    // cartão do jogador
    $('meCard').innerHTML = '<div class="me-av" style="--ac:' + (mp && mp.character != null ? CAST[mp.character].accent : '#888') + '">' + (mp && mp.character != null ? avatarSVG(mp.character) : '') + (alive ? '' : '<span class="me-x">✖</span>') + '</div>' +
      '<div class="me-info"><small>VOCÊ É</small><b>' + esc(mp ? mp.name : '') + '</b><span>' + (mp && mp.character != null ? esc(cname(mp.character)) : '') + '</span></div>' +
      '<button class="role-chip" id="roleChip" style="--rc:' + (R ? R.c : '#999') + '">' + (R ? R.e + ' ' + esc(me.role) : '…') + '<small>' + (alive ? 'toque p/ rever' : 'ELIMINADO') + '</small></button>';
    var chip = $('roleChip'); if (chip) chip.onclick = function () { showReveal(true); };
    $('phaseLabel').textContent = 'RODADA ' + Math.max(1, s.round) + ' · ' + ph.t;
    $('phaseTitle').textContent = s.phase === 'ended' ? (s.winner === 'Assassinos' ? 'OS ASSASSINOS VENCERAM' : 'A FIRMA FOI SALVA') : ph.title;
    $('phaseHelp').textContent = instruction(s, alive);
    // ação da noite
    var canAct = s.phase === 'night' && alive && ACTING.indexOf(me.role) >= 0 && R;
    $('playerActions').hidden = !canAct;
    if (canAct) {
      $('actionTitle').textContent = (R.e + ' ' + R.verb);
      $('actionHint').textContent = R.how + (me.role === 'Assassino' ? ' Combinem no canal secreto.' : '');
      $('forgeBtn').hidden = !R.noTarget || me.forged; $('actionGrid').hidden = !!R.noTarget;
      if (!R.noTarget) targetGrid('actionGrid', s.players.filter(function (p) { return p.alive && (p.id !== me.playerId || R.self) && !(me.role === 'Assassino' && (me.partners || []).some(function (q) { return q.id === p.id; })); }), me.actionTarget, function (id) { pickAction(id); });
    }
    // votação
    var canVote = s.phase === 'vote' && alive; $('voteActions').hidden = !canVote;
    if (canVote) { targetGrid('voteGrid', s.players.filter(function (p) { return p.alive && p.id !== me.playerId; }), me.vote, pickVote); $('voteCount').textContent = s.voted + '/' + s.aliveCount + ' votaram'; }
    // chats
    $('assassinChat').hidden = !(me.role === 'Assassino' && alive && s.phase !== 'ended');
    var talk = (s.phase === 'discussion' && alive) || s.phase === 'ended', lock = $('chatLock');
    $('gameChatInput').disabled = $('gameChatSend').disabled = !talk;
    lock.hidden = talk; lock.textContent = alive === false ? '💀 Mortos não falam.' : (s.phase === 'discussion' ? '' : '🤫 A conversa só abre na fase de discussão.');
    if (s.phase === 'discussion' && alive === false) { lock.hidden = false; }
    // moradores
    $('gameRoster').innerHTML = s.players.map(function (p) { return '<div class="strip-item ' + (p.alive ? '' : 'dead') + '" style="--ac:' + (p.character != null ? CAST[p.character].accent : '#777') + '">' + mini(p) + (p.alive ? '' : '<span class="x">✖</span>') + '<b>' + esc(p.name) + '</b><small>' + (p.role ? esc(p.role) : (p.connected ? esc(cname(p.character)) : 'OFF')) + '</small></div>'; }).join('');
    // crônicas
    $('events').innerHTML = s.events.slice().reverse().map(function (e) { return '<div class="event k-' + (e.kind || 'info') + '"><span>' + (ICON[e.kind] || '📰') + '</span>' + esc(e.text) + '</div>'; }).join('');
    // fim de jogo
    var ep = $('endPanel'); ep.hidden = s.phase !== 'ended';
    if (s.phase === 'ended') {
      ep.innerHTML = '<h3>REVELAÇÃO FINAL</h3><div class="final-list">' + s.players.map(function (p) { var rr = ROLES[p.role] || {}; return '<div class="final ' + (rr.bad ? 'bad' : '') + '" style="--ac:' + (p.character != null ? CAST[p.character].accent : '#777') + '">' + mini(p, p.alive ? '' : 'gray') + '<div><b>' + esc(p.name) + '</b><small>' + (rr.e || '') + ' ' + esc(p.role || '') + (p.alive ? ' · sobreviveu' : ' · eliminado') + '</small></div></div>'; }).join('') + '</div><button class="primary big" id="againBtn">🔁 JOGAR NOVAMENTE</button>';
      $('againBtn').onclick = async function () { var r = await call('restart', {}); if (!r || !r.ok) toast((r && r.error) || 'Erro', 'bad'); };
    }
  }
  function targetGrid(id, list, selected, onPick) {
    var g = $(id); g.innerHTML = list.map(function (p) { return '<button class="target ' + (selected === p.id ? 'sel' : '') + '" data-id="' + p.id + '" style="--ac:' + (p.character != null ? CAST[p.character].accent : '#888') + '">' + mini(p) + '<b>' + esc(p.name) + '</b><small>' + esc(cname(p.character)) + '</small></button>'; }).join('');
    g.querySelectorAll('.target').forEach(function (b) { b.onclick = function () { onPick(b.dataset.id); }; });
  }
  async function pickAction(id) { var r = await call('player-action', { target: id }); if (r && r.ok) { me.actionTarget = id; SFX.play('pick'); vibe(30); toast('Ação registrada em segredo ✔', 'ok'); if (st) renderGame(st); } else { SFX.play('error'); toast((r && r.error) || 'Erro', 'bad'); } }
  async function pickVote(id) { var r = await call('vote', { target: id }); if (r && r.ok) { me.vote = id; SFX.play('pick'); vibe(30); toast('Voto registrado ✔', 'ok'); if (st) renderGame(st); } else { SFX.play('error'); toast((r && r.error) || 'Erro', 'bad'); } }
  $('forgeBtn').onclick = async function () { var r = await call('player-action', {}); if (r && r.ok) { me.forged = true; SFX.play('silence'); toast('Evidência plantada 🕵️', 'ok'); $('forgeBtn').hidden = true; } else toast((r && r.error) || 'Erro', 'bad'); };

  /* ---------- estado do servidor ---------- */
  function onState(s) {
    var first = !st; st = s; var mp = meP();
    if (me.playerId && !mp) { clearSession(); resetLocal('Você não está mais nessa sala.'); return; }
    if (!me.code) return;
    setPhaseTheme(s);
    var last = s.events.length ? s.events[s.events.length - 1].at : 0, fresh = prevEventAt == null ? [] : s.events.filter(function (e) { return e.at > prevEventAt; });
    // sons dos acontecimentos
    if (!first) { ['death', 'save', 'silence', 'join', 'leave'].some(function (k) { if (fresh.some(function (e) { return e.kind === k; })) { if (k !== 'death') SFX.play(k === 'save' ? 'save' : k === 'silence' ? 'silence' : k); return true; } return false; }); }
    // mudou de fase
    if (s.phase !== prevPhase) {
      if (prevPhase != null) { if (s.phase === 'night' && prevPhase !== 'lobby') SFX.play('night'); if (s.phase === 'discussion') SFX.play('day'); if (s.phase === 'vote') SFX.play('vote'); }
      if (s.phase === 'lobby') { me.role = null; me.partner = null; me.partners = []; me.revealed = false; me.actionTarget = null; me.vote = null; me.forged = false; }
      if (s.phase === 'night' || s.phase === 'discussion') { me.actionTarget = null; me.vote = null; }
      if (s.phase === 'vote') me.vote = null;
    }
    var newlyDead = s.players.filter(function (p) { return !p.alive && prevAliveMap[p.id] === true; });
    if (!first && s.phase !== 'ended' && newlyDead.length) { var meDead = newlyDead.filter(function (p) { return p.id === me.playerId; })[0]; deathFx(meDead || newlyDead[0], !!meDead); }
    if (s.phase === 'ended') { var key = s.code + ':' + s.round + ':' + s.winner; if (endKey !== key) { endKey = key; var good = (s.winner === 'Moradores') !== !!(ROLES[me.role] && ROLES[me.role].bad); setTimeout(function () { fx('<div class="end-fx ' + (good ? 'win' : 'lose') + '"><div>' + (good ? '🏆' : '💀') + '</div><h1>' + (good ? 'VITÓRIA!' : 'DERROTA') + '</h1><p>' + (s.winner === 'Assassinos' ? 'Os assassinos dominaram a firma.' : 'Os assassinos foram descobertos.') + '</p></div>' + (good ? confetti() : ''), good ? 'win' : 'lose', 5000); SFX.play(good ? 'win' : 'lose'); }, 900); } }
    prevPhase = s.phase; prevEventAt = last; prevAlive = mp ? mp.alive : null; prevAliveMap = {}; s.players.forEach(function (p) { prevAliveMap[p.id] = p.alive; });
    if (s.phase === 'tutorial') { if (view !== 'tutorial') { show('tutorial'); SFX.play('start'); } updateTut(); }
    else if (s.phase === 'lobby') { if (view !== 'lobby') show('lobby'); renderLobby(s); }
    else { if (view !== 'game') show('game'); renderGame(s); }
    document.dispatchEvent(new CustomEvent('cst-state', { detail: s }));
  }
  socket.on('state', onState);
  socket.on('private', function (d) {
    document.dispatchEvent(new CustomEvent('cst-private', { detail: d }));
    if (d.type === 'role') {
      me.role = d.role; me.partner = d.partner; me.partnerCharacter = d.partnerCharacter; me.partners = d.partners || [];
      $('secretMessages').innerHTML = '';
      if (!me.revealed && d.round === 1) { show('game'); showReveal(false); }
      if (st) renderGame(st);
    } else if (d.type === 'reset') { me.role = null; me.revealed = false; }
    else if (d.type === 'assassin-chat') { $('secretMessages').insertAdjacentHTML('beforeend', '<div class="msg"><div class="bubble"><b>' + esc(d.from) + '</b>' + esc(d.text) + '</div></div>'); $('secretMessages').scrollTop = 9999; SFX.play('pop'); }
    else if (d.type === 'sync' || d.type === 'mission-done') { /* tratado em game2.js */ }
    else if (d.type === 'result' || d.type === 'notice') { var n = $('privateResult'); n.hidden = false; n.innerHTML = '<b>' + (d.type === 'result' ? '🔎 RESULTADO SECRETO' : '⚠ AVISO') + '</b><br>' + esc(d.text); SFX.play('save'); vibe(120); }
  });

  function updateTut() {
    if (!st || st.phase !== 'tutorial' || !st.tutorialAt) return;
    var n = st.tutorialSlides, idx = Math.min(n - 1, Math.floor((Date.now() - st.tutorialAt) / (st.tutorialSlideSeconds * 1000))), sl = FX.TUTORIAL[idx];
    if (!sl) return; $('tutIco').textContent = sl.i; $('tutTitle').textContent = sl.t;
    var d = ''; for (var k = 0; k < n; k++) d += '<i class="' + (k < idx ? 'done' : k === idx ? 'on' : '') + '"></i>'; $('tutDots').innerHTML = d;
  }

  /* ---------- relógio ---------- */
  var lastTick = null, CIRC = 2 * Math.PI * 44;
  setInterval(function () {
    if (view === 'tutorial') updateTut();
    if (!st || !st.deadline) { $('timer').textContent = '--'; $('ringFg').style.strokeDashoffset = 0; return; }
    var left = Math.max(0, (st.deadline - Date.now()) / 1000), sec = Math.ceil(left);
    $('timer').textContent = sec + 's';
    var total = st.phase === 'night' ? 45 : st.phase === 'discussion' ? 75 : 30;
    $('ringFg').style.strokeDasharray = CIRC; $('ringFg').style.strokeDashoffset = CIRC * (1 - Math.min(1, left / total));
    document.body.classList.toggle('hurry', sec <= 5 && sec > 0);
    if (sec <= 5 && sec > 0 && sec !== lastTick && view === 'game') { SFX.play('tick'); vibe(20); }
    lastTick = sec;
  }, 250);

  /* ---------- capa e início ---------- */
  renderCast($('cast'));
  var qCode = new URLSearchParams(location.search).get('code');
  if (qCode) { $('joinCode').value = qCode.toUpperCase(); }
  else { try { var last = JSON.parse(LS.get('cst-last')); if (last) { $('joinCode').value = last.code || ''; $('playerName').value = last.name || ''; } } catch (e) {} }
  $('joinCode').addEventListener('input', function () { this.value = this.value.toUpperCase(); });
  show('entry');
})();
