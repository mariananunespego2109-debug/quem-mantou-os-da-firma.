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
    n = [0, 2, 9, 7, 8][n]; var s = ''; if (n >= 3) n++; // cena de missões removida
    if (n === 0) { // história
      s = '<div class="sc sc0"><img class="bgimg" src="/capa.jpg" alt=""><div class="shade"></div><div class="lns"><p style="--d:.4s">🏢 23h47. A festa da <b>Firma</b> acabou em silêncio.</p><p style="--d:2.6s">🔪 Alguém trancou as portas.</p><p style="--d:4.8s">🕵️ E <b>um de vocês</b> não é quem diz ser.</p></div></div>';
    } else if (n === 1) { // entrar
      s = '<div class="sc sc1"><div class="qr"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="ph">📱</div><div class="scan"></div><div class="row">' + [2, 5, 7, 9, 12, 14].map(function (c, k) { return pp(c, 'j', '--k:' + k); }).join('') + '</div><div class="tag tk">ESCANEIE E ESCOLHA SEU PERSONAGEM</div></div>';
    } else if (n === 2) { // papel
      s = '<div class="sc sc2"><div class="shh">SHHH…</div><div class="flip"><div class="f1">🂠</div><div class="f2"><span>🔍</span><b>DETETIVE</b><small>só você vê</small></div></div>' + pp(3, 'me', '') + '<div class="tag tk">SEU PAPEL É SECRETO</div></div>';
    } else if (n === 3) { // missões
      s = '<div class="sc sc3"><div class="doss d1"><small>CASO Nº 1</small>Troque um objeto com <b>Bia</b></div><div class="doss d2"><small>CASO Nº 2</small>Faça <b>Caio</b> dizer "orçamento"</div><div class="doss d3 evil"><small>ASSASSINO · CASO Nº 3</small>Incrimine alguém com a 🔪</div><div class="stp">CUMPRIDA</div><div class="tag tk">MISSÕES SECRETAS DÃO PONTOS</div></div>';
    } else if (n === 4) { // objetos
      s = '<div class="sc sc4">' + pp(4, 'a', at(6, 28, 24)) + pp(8, 'b', at(70, 28, 24)) + '<div class="it i1">🗝️</div><div class="it i2">📷</div><div class="it i3">🔪</div><div class="bag">🎒 INVENTÁRIO</div><div class="tag tk">TROQUE, ENTREGUE OU ROUBE OBJETOS</div></div>';
    } else if (n === 5) { // ações
      s = '<div class="sc sc5"><div class="tl">' + [['🫳', 'ROUBAR'], ['🔄', 'TROCAR'], ['🎁', 'ENTREGAR'], ['🔎', 'INVESTIGAR'], ['👉', 'ACUSAR']].map(function (a, k) { return '<div class="tile5" style="--k:' + k + '"><span>' + a[0] + '</span><b>' + a[1] + '</b></div>'; }).join('') + '</div><div class="aps"><i></i><i></i> 2 AÇÕES POR FASE</div></div>';
    } else if (n === 6) { // investigar
      s = '<div class="sc sc6">' + pp(5, 'tgt', at(36, 12, 28)) + '<div class="lens">🔎</div><div class="found">⚠ SUSPEITO<br>🔪 Faca ensanguentada</div><div class="tag tk">SÓ VOCÊ VÊ O RESULTADO</div></div>';
    } else if (n === 9) { // noite
      s = '<div class="sc sc9"><div class="moon">🌙</div>' + [3, 6, 9, 12].map(function (c, k) { return pp(c, 'z', at(6 + k * 23.5, 48, 20) + '--k:' + k); }).join('') + '<div class="zz">💤 💤</div><div class="kn">🔪</div><div class="tag tk">DE NOITE, O ASSASSINO ESCOLHE UMA VÍTIMA</div></div>';
    } else if (n === 7) { // acusações e votos
      s = '<div class="sc sc7">' + pp(1, 'acc', at(6, 20, 20)) + pp(6, 'tg', at(68, 20, 22)) + '<div class="fing">👉</div><div class="ban">ACUSA!</div><div class="votes">⚖️ ✋ ✋ ✋</div><div class="elim">ELIMINADO · ERA ASSASSINO 🔪</div></div>';
    } else { // vencer
      s = '<div class="sc sc8"><div class="col c1"><h4>1 ASSASSINO</h4><div class="ppl">🔪 🧍 🧍 🧍</div><p>Morador vence ao descobri-lo.</p></div><div class="col c2"><h4>2 ASSASSINOS</h4><div class="ppl">🔪 🔪 🧍 🧍 🧍</div><p>Se conhecem. Mesma vítima!</p></div><div class="tag tk">🏆 DESCUBRA QUEM MATOU OS DA FIRMA</div></div>';
    }
    return s;
  }
  var TUTORIAL = [
    { i: '📖', t: 'A HISTÓRIA', h: '<p>A festa da <b>Firma</b> virou cena de crime.</p><p class="r">🔪 Tem um assassino entre vocês.</p><p class="g">🕵️ Descubra quem é!</p>' },
    { i: '🎭', t: 'SEU PAPEL SECRETO', h: '<p>Cada um vê seu <b>papel</b> no celular.</p><p class="r">🔪 <b>Assassino</b> (1 ou 2): elimina os moradores.</p><p class="g">🏙️ <b>Moradores</b>: acham o assassino. O Detetive investiga, o Médico salva.</p>' },
    { i: '🌙', t: 'A NOITE', h: '<p>Todo mundo fecha os olhos.</p><p class="r">🔪 O assassino escolhe uma vítima no celular.</p><p class="s">Com 2 assassinos, os dois escolhem a mesma pessoa.</p>' },
    { i: '💬', t: 'DISCUSSÃO E VOTO', h: '<p>De dia, todos <b>conversam</b> e acusam.</p><p>Depois <b>votam</b>: mais votado é eliminado e mostra o papel.</p><p class="r">💀 Mortos não falam.</p>' },
    { i: '🏆', t: 'COMO VENCER', h: '<p class="g">🏙️ <b>Moradores:</b> eliminem todos os assassinos.</p><p class="r">🔪 <b>Assassinos:</b> igualem o número de moradores.</p>' }
  ];
  window.FX = { deathHTML: deathHTML, quake: quake, deathQuakes: deathQuakes, scene: scene, TUTORIAL: TUTORIAL };
})();
