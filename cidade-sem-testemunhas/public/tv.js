(function () {
  var socket = io();
  function byId(id) { return document.getElementById(id); }
  var connectedRoom = null;
  var qrRequestFor = null;
  var currentDeadline = null;
  var prevPhase = null, prevDead = {}, prevIds = {}, prevEventAt = 0, firstRender = true, phaseStart = 0, phaseTotal = 0;
  var curtainTimer = null;
  var CURTAIN = { night: ['A NOITE CAI', 'TODOS ESTÃO DORMINDO...'], discussion: ['AMANHECEU', 'QUEM ESTÁ MENTINDO?'], vote: ['HORA DO JULGAMENTO', 'A CIDADE VAI JULGAR.'], ended: ['FIM DE JOGO', null], lobby: null };
  function playCurtain(kicker, title) {
    var c = byId('curtain'); byId('curtainKicker').textContent = kicker; byId('curtainTitle').textContent = title;
    c.classList.remove('play'); void c.offsetWidth; c.classList.add('play');
    clearTimeout(curtainTimer); curtainTimer = setTimeout(function () { c.classList.remove('play'); }, 3300);
  }
  byId('connectBtn').addEventListener('click', connectTV);
  byId('roomCode').addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.keyCode === 13) connectTV();
  });

  function connectTV() {
    var code = byId('roomCode').value.replace(/\s+/g, '').toUpperCase();
    byId('error').textContent = '';
    if (!code) { byId('error').textContent = 'Digite o código da sala.'; return; }
    socket.emit('join-tv', { code: code }, function (result) {
      if (!result || !result.ok) {
        byId('error').textContent = (result && result.error) || 'Não foi possível conectar.';
        return;
      }
      connectedRoom = result.code;
      byId('connect').hidden = true;
      byId('broadcast').hidden = false;
      byId('roomLabel').textContent = result.code;
      render(result.state);
      loadJoinQr(result.code);
    });
  }

  socket.on('state', function (state) {
    if (connectedRoom && state && state.code === connectedRoom) { render(state); if (state.phase === 'lobby') loadJoinQr(state.code); else byId('entryQrPanel').hidden = true; }
  });
  var roomFromUrl = new URLSearchParams(window.location.search).get('room');
  if (roomFromUrl) { byId('roomCode').value = roomFromUrl.toUpperCase(); connectTV(); }

  socket.on('connect', function () {
    if (byId('connection')) {
      byId('connection').textContent = 'CONECTADO';
      byId('connection').style.color = '#a9d6aa';
    }
  });
  socket.on('disconnect', function () {
    if (byId('connection')) {
      byId('connection').textContent = 'SEM CONEXÃO';
      byId('connection').style.color = '#ff879b';
    }
  });

  function loadJoinQr(code) {
    if (qrRequestFor === code) return;
    qrRequestFor = code;
    fetch('/api/room/' + encodeURIComponent(code) + '/qr').then(function (response) { return response.json(); }).then(function (data) {
      if (!data.ok) throw new Error(data.error || 'QR indisponível');
      byId('entryQr').src = data.qr;
      byId('entryUrl').textContent = data.joinUrl;
      byId('entryQrPanel').hidden = false;
    }).catch(function () { qrRequestFor = null; });
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character];
    });
  }
  setInterval(function(){ var tb=byId('timebar'); if(currentDeadline&&phaseTotal>0){ var f=Math.max(0,Math.min(1,(currentDeadline-Date.now())/phaseTotal)); byId('timebarFill').style.transform='scaleX('+f+')'; tb.classList.toggle('low',f<0.2); } else { byId('timebarFill').style.transform='scaleX(1)'; tb.classList.remove('low'); }
    if(currentDeadline){ var left=Math.max(0,Math.ceil((currentDeadline-Date.now())/1000)); byId('roundLabel').textContent = byId('roundLabel').textContent.replace(/ · \d+s$/, '') + ' · ' + left + 's'; } }, 500);
  function render(state) {
    var events = state.events || [];
    var last = events.length ? events[events.length - 1].text : '';
    var title = 'A CIDADE AGUARDA.';
    var subtitle = 'Ninguém está acima de qualquer suspeita.';
    var phase = String(state.phase || '').toLowerCase();
    byId('roomLabel').textContent = state.code || '------';
    currentDeadline = state.deadline || null;
    if (phase !== prevPhase) {
      phaseTotal = currentDeadline ? Math.max(1000, currentDeadline - Date.now()) : 0;
      document.body.setAttribute('data-phase', phase);
      if (!firstRender && CURTAIN[phase]) {
        var t = CURTAIN[phase][1] || (state.winner === 'Assassinos' ? 'OS ASSASSINOS VENCERAM.' : 'A CIDADE FOI SALVA.');
        playCurtain(CURTAIN[phase][0], t);
      }
    }
    byId('roundLabel').textContent = 'RODADA ' + (state.round || 0) + ' · ' + phase.toUpperCase();
    if (phase === 'night') { title = 'TODOS ESTÃO DORMINDO...'; subtitle = 'Alguém está escolhendo sua próxima vítima.'; }
    else if (phase === 'day') { title = 'UMA NOVA MANHÃ...'; subtitle = last || 'A cidade desperta.'; }
    else if (phase === 'discussion') { title = 'QUEM ESTÁ MENTINDO?'; subtitle = 'A cidade está reunida. Cada palavra pode ser uma pista.'; }
    else if (phase === 'vote') { title = 'A CIDADE VAI JULGAR.'; subtitle = 'O destino de um morador será decidido.'; }
    else if (phase === 'ended') { title = state.winner === 'Assassinos' ? 'OS ASSASSINOS VENCERAM.' : 'A CIDADE FOI SALVA.'; subtitle = last; }
    else if (phase === 'lobby') { title = 'AGUARDANDO OS MORADORES.'; subtitle = 'Escaneie o QR Code para entrar. Qualquer jogador pode iniciar.'; }
    byId('headline').textContent = title;
    byId('subline').textContent = subtitle;
    var rosterPlayers = state.players || [];
    byId('roster').innerHTML = (state.players || []).map(function (player) {
      var cls = (player.alive ? '' : 'dead') + (!firstRender && !player.alive && !prevDead[player.id] && prevIds[player.id] ? ' just-died' : '') + (!firstRender && !prevIds[player.id] ? ' just-joined' : '');
      return '<div class="person ' + cls + '"><b>' + esc(player.name) + '</b><small>' + (player.alive ? 'VIVO' : 'ELIMINADO') + ' · ' + (player.connected ? 'CONECTADO' : 'DESCONECTADO') + '</small>' + (!player.alive ? '<div class="role">' + esc(player.role || 'PAPEL REVELADO') + '</div>' : '') + '</div>';
    }).join('');
    var lastAt = events.length ? events[events.length - 1].at || 0 : 0;
    byId('events').innerHTML = events.slice().reverse().map(function (event, i) {
      return '<div class="event' + (!firstRender && (event.at || 0) > prevEventAt ? ' new' : '') + '">' + esc(event.text) + '</div>';
    }).join('') || '<p>Aguardando os primeiros acontecimentos...</p>';
  
    prevPhase = phase; prevEventAt = lastAt; firstRender = false;
    prevDead = {}; prevIds = {};
    rosterPlayers.forEach(function (p) { prevIds[p.id] = true; if (!p.alive) prevDead[p.id] = true; });
  }
}());
