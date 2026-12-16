/* Efeitos compartilhados (celular + TV): cena de morte e tutorial animado. */
(function () {
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- MORTE ---------- */
  function particles() {
    var h = '';
    for (var i = 0; i < 90; i++) {
      var a = rnd(0, Math.PI * 2), d = rnd(18, 70), big = Math.random() < .25;
      h += '<i style="--dx:' + (Math.cos(a) * d).toFixed(1) + 'vmin;--dy:' + (Math.sin(a) * d * .8).toFixed(1) + 'vmin;--s:' + (big ? rnd(14, 30) : rnd(5, 12)).toFixed(0) + 'px;animation-delay:' + (1.45 + rnd(0, .12)).toFixed(2) + 's"></i>';
    }
    return '<div class="ds-burst">' + h + '</div>';
  }
  function blood() {
    var h = '';
    for (var i = 0; i < 14; i++) { var s = rnd(50, 190); h += '<i class="blob" style="left:' + rnd(0, 92) + '%;top:' + rnd(2, 84) + '%;width:' + s + 'px;height:' + (s * rnd(.7, 1.1)) + 'px;animation-delay:' + (1.55 + rnd(0, .7)).toFixed(2) + 's"></i>'; }
    for (var j = 0; j < 16; j++) h += '<i class="drip" style="left:' + rnd(0, 98) + '%;height:' + rnd(20, 70) + '%;width:' + rnd(6, 18) + 'px;animation-delay:' + (1.8 + rnd(0, 1.2)).toFixed(2) + 's"></i>';
    return '<div class="ds-blood">' + h + '</div>';
  }
  function deathHTML(p, mine) {
    var av = p.character != null ? avatarSVG(p.character) : '', ac = p.character != null ? CAST[p.character].accent : '#ff2f4d';
    var letters = String(p.name || '').split('').map(function (ch, i) { return '<span style="animation-delay:' + (2.1 + i * .07).toFixed(2) + 's">' + (ch === ' ' ? '&nbsp;' : esc(ch)) + '</span>'; }).join('');
    var shard = function (k) { return '<div class="shard ' + k + '">' + av + '</div>'; };
    return '<div class="ds" style="--ac:' + ac + '">' +
      '<div class="ds-dim"></div><div class="ds-bw"></div>' + blood() + '<div class="ds-vein"></div><div class="ds-scan"></div>' +
      '<div class="ds-card"><div class="ds-pre">…</div>' +
      '<div class="ds-av"><div class="ds-whole">' + av + '</div>' + shard('t') + shard('r') + shard('b') + shard('l') +
      '<div class="ds-slash a"></div><div class="ds-slash b"></div><div class="ds-ring"></div><div class="ds-ring r2"></div>' + particles() + '<span class="ds-skull">💀</span></div>' +
      '<div class="ds-kicker">' + (mine ? 'VOCÊ FOI ELIMINADO' : 'ELIMINADO') + '</div>' +
      '<h2 class="ds-name">' + letters + '</h2><p class="ds-role">' + (p.role ? 'era <b>' + esc(p.role) + '</b>' : '') + '</p>' +
      '<div class="ds-stamp">ELIMINADO</div>' + (mine ? '<small class="ds-note">Mortos não falam… mas você ainda pode assistir.</small>' : '') +
      '</div><div class="ds-flash"></div></div>';
  }
  function quake(ms) { document.body.classList.add('quake'); setTimeout(function () { document.body.classList.remove('quake'); }, ms || 1000); }
  function deathQuakes() { setTimeout(function () { quake(500); }, 1000); setTimeout(function () { quake(1100); }, 1450); setTimeout(function () { quake(500); }, 2650); }

  /* ---------- TUTORIAL (mini filmes animados) ---------- */
  var pp = function (i, cls, style) { return '<div class="pp ' + (cls || '') + '" style="--ac:' + CAST[i].accent + ';' + (style || '') + '">' + avatarSVG(i) + '</div>'; };
  var at = function (l, t, w) { return 'position:absolute;left:' + l + '%;top:' + t + '%;width:' + w + '%;'; };
  function scene(n) {
    var s = '';
    if (n === 0) { // objetivo
      s += '<div class="sc sc0">'; [[0, 8, 10], [1, 38, 10], [2, 68, 10], [3, 8, 54], [4, 38, 54], [5, 68, 54]].forEach(function (c, k) { s += pp(c[0], c[0] === 4 ? 'killer' : 'ok', at(c[1], c[2], 24) + '--k:' + k); });
      s += '<div class="q">QUEM É O ASSASSINO?</div><div class="spot"></div><div class="tag tk">🔪 ASSASSINO!</div><div class="tag tw">🏙️ MORADORES VENCEM!</div></div>';
    } else if (n === 1) { // fases
      s += '<div class="sc sc1"><div class="sky"></div><div class="stars2"></div><div class="orb o1">🌙</div><div class="orb o2">☀️</div><div class="orb o3">⚖️</div>';
      s += '<div class="lab l1">NOITE</div><div class="lab l2">DISCUSSÃO</div><div class="lab l3">VOTAÇÃO</div>';
      [6, 7, 8, 9].forEach(function (i, k) { s += pp(i, 'sl', at(6 + k * 23.5, 62, 20) + '--k:' + k); });
      s += '<div class="em e1">💤 💤 💤</div><div class="em e2">💬 💬 💬</div><div class="em e3">✋ ✋ ✋</div></div>';
    } else if (n === 2) { // assassinos
      s += '<div class="sc sc2">' + pp(0, 'evil', at(7, 16, 22)) + pp(1, 'evil', at(7, 56.7, 22)) + pp(2, 'vic', at(75, 5, 17)) + pp(3, 'vic2', at(75, 37.3, 17)) + pp(4, 'vic2', at(75, 69.7, 17));
      s += '<svg class="lines" viewBox="0 0 400 300"><line class="aim a1" x1="118" y1="95" x2="298" y2="56"/><line class="aim a2" x1="118" y1="225" x2="298" y2="62"/><line class="cut c1" x1="300" y1="14" x2="368" y2="100"/><line class="cut c2" x1="368" y1="14" x2="300" y2="100"/></svg>';
      s += '<div class="bub b1">Vamos nele?</div><div class="bub b2">Fechado 🔪</div><div class="tag tk">MESMA VÍTIMA = ELIMINADO</div></div>';
    } else if (n === 3) { // moradores
      var R = [['🔍', 'Detetive', 'investiga'], ['💉', 'Médico', 'protege'], ['🧪', 'Perito', 'faz laudos'], ['🛡️', 'Guarda-costas', 'morre por você'], ['🤐', 'Chantagista', 'silencia'], ['✒️', 'Falsificador', 'pista falsa'], ['🏙️', 'Cidadão', 'vota bem']];
      s += '<div class="sc sc3">' + R.map(function (r, k) { return '<div class="rc" style="--k:' + k + '"><span>' + r[0] + '</span><b>' + r[1] + '</b><small>' + r[2] + '</small></div>'; }).join('') + '</div>';
    } else if (n === 4) { // discussão
      s += '<div class="sc sc4"><div class="phone"><div class="m m1">' + pp(5) + '<p>Eu vi o Caio saindo.</p></div><div class="m m2">' + pp(1) + '<p>Mentira! Foi a Bia!</p></div><div class="m m3">' + pp(2) + '<p>Calma, vamos pensar…</p></div><div class="inp"><i></i><b>🔒 Mortos não falam</b></div></div>' + pp(7, 'dead', at(3, 38, 22)) + '<span class="skl">💀</span></div>';
    } else if (n === 5) { // votação
      s += '<div class="sc sc5">' + pp(2, 'target', at(38, 6, 24)) + [0, 1, 3, 4].map(function (i, k) { return pp(i, 'voter', at(6 + k * 22.5, 58, 20) + '--k:' + k); }).join('');
      s += '<svg class="lines" viewBox="0 0 400 300">' + [64, 152, 248, 336].map(function (x, k) { return '<text class="hand" style="--x:' + (200 - x) + 'px;--sy:176px;--ey:128px;--d:' + (1.2 + k * 1.3) + 's" x="' + x + '" y="0" text-anchor="middle" font-size="30">✋</text>'; }).join('') + '</svg>';
      s += '<div class="cnt"><b>1</b><b>2</b><b>3</b><b>4</b></div><div class="tag tk">ERA UM ASSASSINO!</div></div>';
    } else { // boa sorte
      s += '<div class="sc sc6"><div class="grid15">'; for (var i = 0; i < 15; i++) s += pp(i, 'g', '--k:' + i); s += '</div><div class="snd">🔊</div><div class="door">🚪 ➜ 🙂</div></div>';
    }
    return s;
  }
  var TUTORIAL = [
    { i: '🎯', t: 'O OBJETIVO', h: '<p>Há <b>assassinos</b> escondidos entre vocês.</p><p class="g">🏙️ <b>Moradores</b> vencem eliminando todos os assassinos.</p><p class="r">🔪 <b>Assassinos</b> vencem quando forem tantos quanto os moradores.</p>' },
    { i: '🔄', t: 'AS 3 FASES', h: '<p>🌙 <b>Noite:</b> cada um usa seu poder em segredo, no celular.</p><p>☀️ <b>Discussão:</b> todos conversam e acusam.</p><p>⚖️ <b>Votação:</b> a maioria elimina alguém.</p><p class="s">Depois, a noite volta. Até alguém vencer.</p>' },
    { i: '🔪', t: 'OS ASSASSINOS', h: '<p>Os assassinos se conhecem e têm um <b>canal secreto</b> no celular.</p><p class="r">À noite, precisam escolher a <b>MESMA vítima</b>.</p><p class="s">Com 11 ou mais jogadores são 3 assassinos.</p>' },
    { i: '🎭', t: 'OS MORADORES', h: '<p>Cada morador pode ter um <b>poder especial</b>, usado à noite.</p><p>Detetive, Médico, Perito, Guarda-costas, Chantagista, Falsificador… ou Cidadão, que confia no olho e no voto.</p>' },
    { i: '💬', t: 'DISCUSSÃO', h: '<p>Use o <b>chat</b> do celular para acusar e se defender.</p><p class="r">💀 <b>Mortos não falam.</b> Quem for eliminado só assiste.</p><p>Quem foi <b>silenciado</b> fica mudo na rodada.</p>' },
    { i: '⚖️', t: 'VOTAÇÃO', h: '<p>Toque em quem você acha culpado. Dá para <b>mudar o voto</b> até o tempo acabar.</p><p>Quem tiver mais votos é eliminado e <b>sua função é revelada</b>.</p><p class="s">Empate: ninguém morre.</p>' },
    { i: '🍀', t: 'BOA SORTE', h: '<p>🔊 Os <b>sons</b> ficam ligados (botão no topo).</p><p>🚪 Saiu sem querer? Entre de novo com o <b>mesmo nome</b>.</p><p>👀 Confira sua função no celular e <b>não mostre pra ninguém</b>.</p>' }
  ];
  window.FX = { deathHTML: deathHTML, quake: quake, deathQuakes: deathQuakes, scene: scene, TUTORIAL: TUTORIAL };
})();
