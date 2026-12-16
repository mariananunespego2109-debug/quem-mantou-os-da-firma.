(function () {
  var socket = io();
  function byId(id) { return document.getElementById(id); }
  var connectedRoom = null, qrRequestFor = null, currentDeadline = null, phaseTotal = 0, curtainTimer = null, fxTimer = null;
  var prevPhase = null, prevDead = {}, prevIds = {}, prevEventAt = 0, firstRender = true, lastTick = null;
  var CURTAIN = { night: ['A NOITE CAI', 'TODOS ESTÃO DORMINDO...'], discussion: ['AMANHECEU', 'QUEM ESTÁ MENTINDO?'], vote: ['HORA DO JULGAMENTO', 'A FIRMA VAI JULGAR.'], ended: ['FIM DE JOGO', null] };
  var ICON = { death: '💀', save: '🛡️', silence: '🤐', vote: '⚖️', win: '🏆', start: '🌙', join: '👋', leave: '🚪', info: '📰', mission: '📁', accuse: '👉' };

  byId('connectBtn').addEventListener('click', connectTV);
  byId('roomCode').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.keyCode === 13) connectTV(); });
  var sb = byId('soundBtn');
  function checkSound() { sb.hidden = SFX.ready() || SFX.isMuted(); }
  ['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { SFX.unlock(); setTimeout(checkSound, 200); }); });
  setInterval(checkSound, 1500);

  var introEl = byId('intro'), introVid = byId('introVid'), introUi = introEl.querySelector('.intro-ui'), introDone = false;
  function endIntro() {
    if (introDone) return; introDone = true; introEl.classList.add('out'); try { introVid.pause(); } catch (e) {}
    setTimeout(function () { introEl.hidden = true; }, 850);
  }
  function playIntro() {
    if (introDone || !introEl.hidden) return;
    introEl.hidden = false; introEl.classList.remove('out'); introUi.classList.add('show'); setTimeout(function () { introUi.classList.remove('show'); }, 5000);
    introVid.muted = SFX.isMuted(); introVid.currentTime = 0;
    var p = introVid.play();
    if (p && p.catch) p.catch(function () { introVid.muted = true; introVid.play().catch(endIntro); byId('introSound').hidden = false; introUi.classList.add('show'); });
  }
  introVid.addEventListener('ended', endIntro); introVid.addEventListener('error', endIntro);
  byId('introSkip').addEventListener('click', function (e) { e.stopPropagation(); endIntro(); });
  byId('introSound').addEventListener('click', function (e) { e.stopPropagation(); introVid.muted = false; byId('introSound').hidden = true; });
  document.addEventListener('keydown', function (e) { if (!introDone && !introEl.hidden && (e.key === 'Enter' || e.key === 'Escape' || e.keyCode === 13)) endIntro(); });

  function connectTV() {
    SFX.unlock();
    var code = byId('roomCode').value.replace(/\s+/g, '').toUpperCase();
    byId('error').textContent = '';
    if (!code) { byId('error').textContent = 'Digite o código da sala.'; return; }
    socket.emit('join-tv', { code: code }, function (result) {
      if (!result || !result.ok) { byId('error').textContent = (result && result.error) || 'Não foi possível conectar.'; return; }
      connectedRoom = result.code; byId('connect').hidden = true; byId('broadcast').hidden = false; byId('roomLabel').textContent = result.code;
      render(result.state); loadJoinQr(result.code); checkSound();
      if (result.state && result.state.phase === 'lobby') playIntro();
    });
  }
  socket.on('state', function (state) {
    if (connectedRoom && state && state.code === connectedRoom) { render(state); if (state.phase === 'lobby') loadJoinQr(state.code); else byId('entryQrPanel').hidden = true; }
  });
  socket.on('chat', function (m) {
    if (!connectedRoom) return;
    var box = byId('tvChat'); var c = (m.character != null && CAST[m.character]) ? CAST[m.character].accent : '#999';
    box.insertAdjacentHTML('beforeend', '<div class="tvmsg" style="--ac:' + c + '">' + (m.character != null ? '<span class="tvmsg-av">' + avatarSVG(m.character) + '</span>' : '') + '<div><b>' + esc(m.from) + '</b> ' + esc(m.text) + '</div></div>');
    while (box.children.length > 7) box.removeChild(box.firstChild);
    SFX.play('pop');
  });
  var roomFromUrl = new URLSearchParams(window.location.search).get('room');
  if (roomFromUrl) { byId('roomCode').value = roomFromUrl.toUpperCase(); if (socket.connected) connectTV(); else socket.once('connect', connectTV); }
  socket.on('connect', function () { byId('connection').textContent = 'CONECTADO'; byId('connection').style.color = '#a9d6aa'; if (connectedRoom) socket.emit('join-tv', { code: connectedRoom }, function () {}); });
  socket.on('disconnect', function () { byId('connection').textContent = 'SEM CONEXÃO'; byId('connection').style.color = '#ff879b'; });

  function loadJoinQr(code) {
    if (qrRequestFor === code) return; qrRequestFor = code;
    fetch('/api/room/' + encodeURIComponent(code) + '/qr').then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) throw new Error(); byId('entryQr').src = d.qr; byId('entryUrl').textContent = d.joinUrl; byId('entryQrPanel').hidden = false;
    }).catch(function () { qrRequestFor = null; });
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function playCurtain(kicker, title) {
    var c = byId('curtain'); byId('curtainKicker').textContent = kicker; byId('curtainTitle').textContent = title;
    c.classList.remove('play'); void c.offsetWidth; c.classList.add('play'); clearTimeout(curtainTimer); curtainTimer = setTimeout(function () { c.classList.remove('play'); }, 3300);
  }
  var tutAt = null, tutN = 9, tutSec = 9, tutIdx = -1;
  function drawTut() {
    if (!tutAt) return; var el = Date.now() - tutAt, idx = Math.min(tutN - 1, Math.floor(el / (tutSec * 1000))), sl = FX.TUTORIAL[idx]; if (!sl) return;
    if (idx !== tutIdx) { tutIdx = idx; byId('tutCard').innerHTML = '<div class="tut-stage">' + FX.scene(idx) + '</div><div class="tut-text"><div class="tut-ico">' + sl.i + '</div><div class="tut-title">' + sl.t + '</div><div class="tut-body">' + sl.h + '</div></div>'; var d = ''; for (var k = 0; k < tutN; k++) d += '<i class="' + (k < idx ? 'done' : k === idx ? 'on' : '') + '"></i>'; byId('tutDots').innerHTML = d; SFX.play('pop'); }
    byId('tutBar').style.transform = 'scaleX(' + (((el % (tutSec * 1000)) / (tutSec * 1000))) + ')';
  }
  setInterval(function () { if (tutAt) drawTut(); }, 250);
  function skipTut() { socket.emit('skip-tutorial', {}, function () {}); }
  byId('tutSkip').addEventListener('click', skipTut);
  document.addEventListener('keydown', function (e) { if (tutAt && (e.key === 'Enter' || e.key === 'Escape' || e.keyCode === 13)) skipTut(); });
  function showFx(html, cls, ms) { var f = byId('tvFx'); f.className = 'tvfx ' + (cls || ''); f.innerHTML = html; f.hidden = false; clearTimeout(fxTimer); fxTimer = setTimeout(function () { f.hidden = true; }, ms || 4500); }
  function confetti() { var h = ''; for (var i = 0; i < 120; i++) h += '<i style="left:' + Math.random() * 100 + '%;background:hsl(' + Math.random() * 360 + ',90%,60%);animation-delay:' + Math.random() * 1.5 + 's;animation-duration:' + (2.2 + Math.random() * 2.5) + 's"></i>'; return '<div class="confetti">' + h + '</div>'; }

  setInterval(function () {
    var fill = byId('timebarFill'), tb = byId('timebar');
    if (currentDeadline && phaseTotal > 0) {
      var left = Math.max(0, currentDeadline - Date.now()), f = Math.min(1, left / phaseTotal); fill.style.transform = 'scaleX(' + f + ')'; tb.classList.toggle('low', f < .2);
      var sec = Math.ceil(left / 1000); byId('roundLabel').textContent = byId('roundLabel').textContent.replace(/ · \d+s$/, '') + ' · ' + sec + 's';
      document.body.classList.toggle('hurry', sec <= 5 && sec > 0);
      if (sec <= 5 && sec > 0 && sec !== lastTick && connectedRoom) SFX.play('tick'); lastTick = sec;
    } else { fill.style.transform = 'scaleX(1)'; tb.classList.remove('low'); document.body.classList.remove('hurry'); }
  }, 500);

  function render(state) {
    var events = state.events || [], players = state.players || [], last = events.length ? events[events.length - 1] : null;
    var phase = String(state.phase || '').toLowerCase(), title = 'A FIRMA AGUARDA.', subtitle = 'Ninguém está acima de qualquer suspeita.';
    byId('roomLabel').textContent = state.code || '------';
    currentDeadline = state.deadline || null;
    byId('roundLabel').textContent = 'RODADA ' + (state.round || 0) + ' · ' + ({ lobby: 'LOBBY', night: 'NOITE', discussion: 'DISCUSSÃO', vote: 'VOTAÇÃO', ended: 'FIM' }[phase] || phase.toUpperCase());
    var newEvents = firstRender ? [] : events.filter(function (e) { return e.at > prevEventAt; });
    if (phase !== prevPhase) {
      phaseTotal = currentDeadline ? Math.max(1000, currentDeadline - Date.now()) : 0;
      document.body.setAttribute('data-phase', phase);
      if (!firstRender) {
        if ((prevPhase === 'lobby' || prevPhase === 'tutorial') && phase === 'night') { playCurtain('A PARTIDA COMEÇOU', 'CONFIRA SUA FUNÇÃO NO CELULAR'); SFX.play('start'); }
        else if (CURTAIN[phase]) {
          var t = CURTAIN[phase][1] || (state.winner === 'Assassinos' ? 'OS ASSASSINOS VENCERAM.' : 'A FIRMA FOI SALVA.'); playCurtain(CURTAIN[phase][0], t);
          SFX.play({ night: 'night', discussion: 'day', vote: 'vote', ended: state.winner === 'Assassinos' ? 'lose' : 'win' }[phase]);
        }
        if (phase === 'ended') setTimeout(function () { showFx('<div class="end-big"><div>' + (state.winner === 'Assassinos' ? '🔪' : '🏆') + '</div><h1>' + (state.winner === 'Assassinos' ? 'OS ASSASSINOS VENCERAM' : 'A FIRMA FOI SALVA') + '</h1></div>' + (state.winner === 'Moradores' ? confetti() : ''), 'end', 7000); }, 3200);
        if (phase === 'lobby') byId('tvChat').innerHTML = '';
      }
    }
    var tut = byId('tutorial'); tut.hidden = phase !== 'tutorial'; tutAt = phase === 'tutorial' ? state.tutorialAt : null; tutN = state.tutorialSlides || 9; tutSec = state.tutorialSlideSeconds || 9; tutIdx = -1; if (phase === 'tutorial') drawTut();
    if (phase === 'night') { title = 'TODOS ESTÃO DORMINDO...'; subtitle = 'Alguém está escolhendo sua próxima vítima.'; }
    else if (phase === 'discussion') { title = 'QUEM ESTÁ MENTINDO?'; subtitle = state.lastNightSummary || 'A firma está reunida. Cada palavra pode ser uma pista.'; }
    else if (phase === 'vote') { title = 'A FIRMA VAI JULGAR.'; subtitle = '⚖️ ' + (state.voted || 0) + ' de ' + (state.aliveCount || 0) + ' já votaram'; }
    else if (phase === 'ended') { title = state.winner === 'Assassinos' ? 'OS ASSASSINOS VENCERAM.' : 'A FIRMA FOI SALVA.'; subtitle = last ? last.text : ''; }
    else if (phase === 'lobby') { title = 'AGUARDANDO OS MORADORES.'; subtitle = players.length + ' na sala · escaneie o QR Code para entrar'; }
    byId('headline').textContent = title; byId('subline').textContent = subtitle;

    // eliminações (animação grande)
    var newlyDead = firstRender ? [] : players.filter(function (p) { return !p.alive && prevIds[p.id] && !prevDead[p.id]; });
    if (newlyDead.length && phase !== 'ended') {
      var p = newlyDead[0];
      setTimeout(function () { showFx(FX.deathHTML(p, false), 'death', 8500); FX.deathQuakes(); SFX.play('death'); }, phase !== prevPhase ? 3300 : 0);
    } else if (newEvents.some(function (e) { return e.kind === 'save'; })) SFX.play('save');
    else if (newEvents.some(function (e) { return e.kind === 'join'; })) SFX.play('join');

    var chip = byId('assChip'); if (chip) chip.innerHTML = '🔪 <b>' + (state.assassins || 1) + '</b> ASSASSINO' + ((state.assassins || 1) > 1 ? 'S' : '') + ' · 📁 MISSÕES SECRETAS';
    var acc = newEvents.filter(function (e) { return e.kind === 'accuse'; })[0];
    if (acc) { var ab = byId('accBanner'); ab.innerHTML = '<span>👉</span> ' + esc(acc.text); ab.hidden = false; ab.classList.remove('go'); void ab.offsetWidth; ab.classList.add('go'); SFX.play('vote'); setTimeout(function () { ab.hidden = true; }, 4600); }
    else if (newEvents.some(function (e) { return e.kind === 'mission'; })) SFX.play('save');
    byId('roster').setAttribute('data-n', players.length);
    byId('roster').innerHTML = players.map(function (p) {
      var ac = p.character != null ? CAST[p.character].accent : '#777', joined = !firstRender && !prevIds[p.id];
      return '<div class="person ' + (p.alive ? '' : 'dead') + (joined ? ' just-joined' : '') + '" style="--ac:' + ac + '"><div class="pt">' + (p.character != null ? avatarSVG(p.character) : '<i>?</i>') + (p.alive ? '' : '<span class="pt-x">✖</span>') + '</div><div class="pi"><b>' + esc(p.name) + '</b><small>' + (p.character != null ? '' : 'escolhendo...') + '</small>' + (!p.alive ? '<div class="role">' + esc(p.role || 'PAPEL REVELADO') + '</div>' : (phase === 'ended' && p.role ? '<div class="role ok">' + esc(p.role) + '</div>' : '')) + (p.connected ? '' : '<em>OFF</em>') + '</div></div>';
    }).join('');
    byId('events').innerHTML = events.slice().reverse().map(function (e) {
      return '<div class="event k-' + (e.kind || 'info') + (!firstRender && e.at > prevEventAt ? ' new' : '') + '"><span>' + (ICON[e.kind] || '📰') + '</span>' + esc(e.text) + '</div>';
    }).join('') || '<p>Aguardando os primeiros acontecimentos...</p>';

    prevPhase = phase; firstRender = false; prevEventAt = last ? last.at : prevEventAt; prevDead = {}; prevIds = {};
    players.forEach(function (p) { prevIds[p.id] = true; if (!p.alive) prevDead[p.id] = true; });
  }
}());
