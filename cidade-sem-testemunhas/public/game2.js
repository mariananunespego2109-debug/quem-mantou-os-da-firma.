/* Missões, objetos, ações e configuração de assassinos (celular). */
(function () {
  var C = window.CST, $ = function (id) { return document.getElementById(id); }, esc = C.esc;
  var G = { sync: null, tab: 'tabCase', flow: null };
  var ACTS = {
    steal:       { e: '🫳', n: 'ROUBAR',     d: 'Pegue um objeto sem ser visto (65% de chance).', target: true, ap: 1 },
    trade:       { e: '🔄', n: 'TROCAR',     d: 'Proponha uma troca. A pessoa decide.', target: true, item: true, ap: 1 },
    give:        { e: '🎁', n: 'ENTREGAR',   d: 'Passe um objeto seu para outra pessoa.', target: true, item: true, ap: 1 },
    investigate: { e: '🔎', n: 'INVESTIGAR', d: 'Descubra o que a pessoa carrega.', target: true, ap: 1 },
    accuse:      { e: '👉', n: 'ACUSAR',     d: 'Aponte o dedo em público (1 por rodada, só na discussão).', target: true, ap: 0 }
  };
  var TYPE = { trade: 'trade-offer' };

  function say(kind, e, title, text, ms) {
    var f = $('actFx'); f.className = 'actfx ' + kind; f.hidden = false;
    f.innerHTML = '<div class="af-card"><div class="af-e">' + e + '</div><h3>' + esc(title) + '</h3><p>' + esc(text || '') + '</p></div>';
    f.onclick = function () { f.hidden = true; }; clearTimeout(say.t); say.t = setTimeout(function () { f.hidden = true; }, ms || 2800);
  }

  /* ---------- lobby: quantidade de assassinos ---------- */
  function renderCfg(s) {
    var two = s.players.length >= s.minForTwo, eff = s.assassins;
    document.querySelectorAll('#assSeg button').forEach(function (b) {
      var n = +b.dataset.n; b.classList.toggle('on', eff === n); b.disabled = n === 2 && !two;
    });
    $('assHint').textContent = !two ? 'Com 2 assassinos são necessários ' + s.minForTwo + '+ jogadores. Por enquanto: 1 assassino.' :
      eff === 2 ? '2 assassinos: eles se conhecem, precisam escolher a MESMA vítima e só perdem quando os dois forem descobertos.' :
        '1 assassino: age sozinho. Os moradores vencem ao descobri-lo; o assassino vence quando sobrar igual número de pessoas.';
  }
  document.querySelectorAll('#assSeg button').forEach(function (b) {
    b.onclick = async function () { var r = await C.call('set-config', { assassins: +b.dataset.n }); if (!r || !r.ok) { SFX.play('error'); C.toast((r && r.error) || 'Erro', 'bad'); } else SFX.play('pick'); };
  });

  /* ---------- dock / abas ---------- */
  function setTab(id) {
    G.tab = id; document.body.dataset.tab = id; document.querySelectorAll('.tabp').forEach(function (t) { t.hidden = t.id !== id; });
    document.querySelectorAll('#dock button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === id); });
    SFX.play('click'); window.scrollTo({ top: 0 });
  }
  document.querySelectorAll('#dock button').forEach(function (b) { b.onclick = function () { setTab(b.dataset.tab); }; });

  /* ---------- renderização ---------- */
  function who(p) { return p ? '<div class="who">' + C.mini(p) + '<b>' + esc(p.name) + '</b></div>' : ''; }
  function itemCard(it, extra) {
    return '<button class="item ' + (it.suspicious ? 'sus' : '') + '" data-uid="' + it.uid + '"><span class="ie">' + it.emoji + '</span><b>' + esc(it.name) + '</b><small>' + esc(it.desc) + '</small>' + (it.suspicious ? '<em>⚠ SUSPEITO</em>' : '') + (extra || '') + '</button>';
  }
  function renderMissions() {
    var S = G.sync, box = $('tabMissions'); if (!S) { box.innerHTML = ''; return; }
    var done = S.missions.filter(function (m) { return m.done; }).length;
    box.innerHTML = '<div class="folder-h"><span>📁 DOSSIÊ CONFIDENCIAL</span><b>' + done + '/' + S.missions.length + '</b></div><p class="hint">Só você vê isto. Cumpra sem levantar suspeita: cada missão vale pontos no ranking final.</p>' +
      S.missions.map(function (m, i) {
        var t = m.target && C.player(m.target.id), phys = /^(gesture|hide)$/.test(m.kind);
        return '<article class="mission ' + (m.done ? 'done ' : '') + (m.evil ? 'evil' : '') + '"><div class="m-no">CASO Nº ' + (i + 1) + (m.evil ? ' · EXCLUSIVA DE ASSASSINO' : '') + '</div>' +
          '<p>' + esc(m.text) + '</p><div class="m-foot">' + (t && m.kind !== 'hide' ? who(t) : '<span></span>') + '<span class="pts">+' + m.points + ' pts</span></div>' +
          (m.done ? '<div class="stamp">CUMPRIDA</div>' : (phys ? '<button class="primary sm" data-m="' + m.id + '">✔ CUMPRIR</button>' : '<small class="auto">Registrada automaticamente quando você fizer na aba AÇÕES.</small>')) + '</article>';
      }).join('');
    box.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = async function () { var r = await C.call('act', { type: 'complete', missionId: b.dataset.m }); if (!r || !r.ok) { SFX.play('error'); C.toast((r && r.error) || 'Erro', 'bad'); } }; });
  }
  function renderInv() {
    var S = G.sync, box = $('tabInv'); if (!S) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="folder-h"><span>🎒 SEUS OBJETOS</span><b>' + S.items.length + '</b></div><p class="hint">Toque num objeto para examiná-lo. Ninguém mais vê seu inventário. Objetos podem ser roubados!</p>' +
      '<div class="inv-grid">' + (S.items.length ? S.items.map(function (it) { return itemCard(it); }).join('') : '<p class="empty">Seus bolsos estão vazios.</p>') + '</div><div id="invDetail" class="paper" hidden></div>';
    box.querySelectorAll('.item').forEach(function (b) {
      b.onclick = async function () {
        var it = S.items.find(function (x) { return x.uid === b.dataset.uid; }); SFX.play('pick');
        var d = $('invDetail'); d.hidden = false; d.innerHTML = '<div class="pap-h">' + it.emoji + ' ' + esc(it.name).toUpperCase() + '</div><p class="hint">Examinando…</p>';
        var r = await C.call('act', { type: 'verify', itemUid: it.uid });
        d.innerHTML = '<div class="pap-h">' + it.emoji + ' ' + esc(it.name).toUpperCase() + '</div><p class="typed">' + esc(r && r.ok ? r.secret : (r && r.error) || 'Erro') + '</p><div class="row"><button class="ghost sm" data-go="give">🎁 Entregar</button><button class="ghost sm" data-go="trade">🔄 Trocar</button></div>';
        d.querySelectorAll('[data-go]').forEach(function (g) { g.onclick = function () { G.flow = { type: g.dataset.go, item: it.uid }; setTab('tabActs'); renderActs(); }; });
        d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
    });
  }
  function apDots(n) { var h = ''; for (var i = 0; i < 2; i++) h += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return h; }
  function renderActs() {
    var S = G.sync, st = C.state(), box = $('tabActs'); if (!S || !st) { box.innerHTML = ''; return; }
    var can = S.canAct, me = C.me(), html = '<div class="folder-h"><span>🖐️ AÇÕES</span><span class="ap" title="Ações restantes nesta fase">' + apDots(S.ap) + '</span></div>';
    if (!can) html += '<p class="hint">' + (st.phase === 'vote' ? 'Votação em andamento: as ações voltam na noite.' : 'Você não pode agir agora.') + '</p>';
    else html += '<p class="hint">Você tem <b>' + S.ap + '</b> ação(ões) nesta fase. Elas recarregam a cada nova fase. Acusar e examinar objetos são gratuitos.</p>';
    if (S.offers.length) {
      html += '<h3 class="sec">📨 PROPOSTAS DE TROCA</h3>' + S.offers.map(function (o) { return '<div class="offer"><b>' + esc(o.from) + '</b> oferece ' + o.item.emoji + ' <b>' + esc(o.item.name) + '</b><div class="row"><button class="primary sm" data-acc="' + o.id + '">ACEITAR</button><button class="ghost sm" data-dec="' + o.id + '">RECUSAR</button></div></div>'; }).join('');
    }
    var f = G.flow;
    if (f && f.respond) {
      html += '<h3 class="sec">ESCOLHA O QUE DEVOLVER</h3><div class="inv-grid">' + S.items.map(function (it) { return itemCard(it); }).join('') + '</div><button class="ghost" id="flowCancel">Cancelar</button>';
    } else if (f && f.type) {
      var A = ACTS[f.type];
      html += '<div class="paper"><div class="pap-h">' + A.e + ' ' + A.n + '</div><p class="hint">' + A.d + '</p>';
      if (A.item && !f.item) html += '<h3 class="sec">1) ESCOLHA O OBJETO</h3><div class="inv-grid">' + S.items.map(function (it) { return itemCard(it); }).join('') + '</div>';
      else if (A.target) {
        if (A.item) html += '<p class="chosen">Objeto: ' + (function () { var it = S.items.find(function (x) { return x.uid === f.item; }); return it ? it.emoji + ' ' + esc(it.name) : '?'; })() + '</p>';
        html += '<h3 class="sec">' + (A.item ? '2) ' : '') + 'ESCOLHA A PESSOA</h3><div class="target-grid" id="actTargets">' + st.players.filter(function (p) { return p.alive && p.id !== me.playerId; }).map(function (p) { return '<button class="target" data-id="' + p.id + '" style="--ac:' + (p.character != null ? CAST[p.character].accent : '#888') + '">' + C.mini(p) + '<b>' + esc(p.name) + '</b></button>'; }).join('') + '</div>';
      }
      html += '<button class="ghost" id="flowCancel">Cancelar</button></div>';
    } else {
      html += '<div class="tiles">' + Object.keys(ACTS).map(function (k) {
        var A = ACTS[k], dis = !can || (A.ap && S.ap < 1) || (k === 'accuse' && (st.phase !== 'discussion' || S.accused));
        return '<button class="tile" data-k="' + k + '" ' + (dis ? 'disabled' : '') + '><span>' + A.e + '</span><b>' + A.n + '</b><small>' + A.d + '</small></button>';
      }).join('') + '</div>';
    }
    box.innerHTML = html;
    box.querySelectorAll('.tile').forEach(function (b) { b.onclick = function () { SFX.play('pick'); G.flow = { type: b.dataset.k }; renderActs(); }; });
    var cancel = $('flowCancel'); if (cancel) cancel.onclick = function () { G.flow = null; renderActs(); };
    box.querySelectorAll('.inv-grid .item').forEach(function (b) { b.onclick = function () { SFX.play('pick'); if (G.flow.respond) return respond(G.flow.respond, true, b.dataset.uid); G.flow.item = b.dataset.uid; renderActs(); }; });
    box.querySelectorAll('#actTargets .target').forEach(function (b) { b.onclick = function () { doAct(b.dataset.id); }; });
    box.querySelectorAll('[data-acc]').forEach(function (b) { b.onclick = function () { SFX.play('pick'); G.flow = { respond: b.dataset.acc }; renderActs(); }; });
    box.querySelectorAll('[data-dec]').forEach(function (b) { b.onclick = function () { respond(b.dataset.dec, false); }; });
  }
  async function respond(offerId, accept, uid) {
    var r = await C.call('act', { type: 'trade-respond', offerId: offerId, accept: accept, itemUid: uid }); G.flow = null;
    if (!r || !r.ok) { SFX.play('error'); C.toast((r && r.error) || 'Erro', 'bad'); renderActs(); return; }
    if (r.declined) C.toast('Oferta recusada.'); else { SFX.play('save'); say('ok', '🔄', 'TROCA FEITA', 'Você recebeu ' + r.gotten.emoji + ' ' + r.gotten.name + '.'); }
  }
  async function doAct(target) {
    var f = G.flow, A = ACTS[f.type]; var r = await C.call('act', { type: TYPE[f.type] || f.type, target: target, itemUid: f.item });
    G.flow = null;
    if (!r || !r.ok) { SFX.play('error'); C.toast((r && r.error) || 'Erro', 'bad'); renderActs(); return; }
    C.vibe(40);
    if (f.type === 'steal') { SFX.play(r.result === 'ok' ? 'save' : 'error'); say(r.result === 'ok' ? 'ok' : 'bad', r.result === 'ok' ? '🫳' : '😬', r.result === 'ok' ? 'ROUBO PERFEITO' : r.result === 'fail' ? 'QUASE!' : 'NADA', r.text); }
    else if (f.type === 'investigate') { SFX.play('save'); say('info', '🔎', 'INVESTIGAÇÃO', r.text, 5200); }
    else if (f.type === 'give') { SFX.play('pick'); say('ok', '🎁', 'ENTREGUE', r.text); }
    else if (f.type === 'trade') { SFX.play('pick'); say('info', '📨', 'PROPOSTA ENVIADA', r.text); }
    else if (f.type === 'accuse') { SFX.play('vote'); say('bad', '👉', 'ACUSAÇÃO FEITA', 'Todos viram. Agora convença a firma.'); }
  }
  function badges() {
    var S = G.sync; if (!S) return;
    var pend = S.missions.filter(function (m) { return !m.done; }).length;
    $('bdgM').hidden = !pend; $('bdgM').textContent = pend;
    var n = S.offers.length; $('bdgA').hidden = !n; $('bdgA').textContent = n;
  }
  function renderAll() { renderMissions(); renderInv(); if (!(G.flow && G.flow.respond && !G.sync.offers.length)) renderActs(); badges(); }

  document.addEventListener('cst-private', function (e) {
    var d = e.detail;
    if (d.type === 'sync') {
      var hadOffers = G.sync ? G.sync.offers.length : 0; G.sync = d;
      if (G.flow && G.flow.respond && !d.offers.some(function (o) { return o.id === G.flow.respond; })) G.flow = null;
      renderAll(); if (d.offers.length > hadOffers) { SFX.play('join'); C.toast('📨 Nova proposta de troca! Veja em AÇÕES.', 'ok'); }
    } else if (d.type === 'mission-done') { SFX.play('revealGood'); C.vibe([80, 40, 160]); say('ok', '📁', 'MISSÃO CUMPRIDA! +' + d.points, d.text, 3200); }
    else if (d.type === 'notice') C.toast(d.text, 'ok');
    else if (d.type === 'reset') { G.sync = null; G.flow = null; setTab('tabCase'); }
  });
  document.addEventListener('cst-state', function (e) {
    var s = e.detail;
    if (s.phase === 'lobby') { renderCfg(s); G.sync = null; G.flow = null; }
    else if (G.sync) { G.sync.canAct = G.sync.canAct && (s.phase === 'night' || s.phase === 'discussion'); if (s.phase === 'vote' || s.phase === 'ended') G.flow = null; renderActs(); }
  });
  document.addEventListener('cst-view', function (e) { document.body.classList.toggle('has-dock', e.detail === 'game'); if (e.detail !== 'game') setTab('tabCase'); });
})();
