/* Efeitos compartilhados (celular + TV): cena de morte e tutorial. */
(function () {
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  function blood() {
    var h = '';
    for (var i = 0; i < 16; i++) { var s = rnd(40, 170); h += '<i class="blob" style="left:' + rnd(2, 92) + '%;top:' + rnd(4, 84) + '%;width:' + s + 'px;height:' + s * rnd(.7, 1.1) + 'px;animation-delay:' + (1 + rnd(0, .5)) + 's"></i>'; }
    for (var j = 0; j < 12; j++) h += '<i class="drip" style="left:' + rnd(0, 98) + '%;height:' + rnd(18, 55) + '%;width:' + rnd(6, 16) + 'px;animation-delay:' + (1.2 + rnd(0, .8)) + 's"></i>';
    return '<div class="ds-blood">' + h + '</div>';
  }
  function deathHTML(p, mine) {
    var av = p.character != null ? avatarSVG(p.character) : '', ac = p.character != null ? CAST[p.character].accent : '#ff2f4d';
    var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
    return '<div class="ds" style="--ac:' + ac + '"><div class="ds-flash"></div>' + blood() + '<div class="ds-vein"></div><div class="ds-scan"></div>' +
      '<div class="ds-card"><div class="ds-kicker">' + (mine ? 'VOCÊ FOI ELIMINADO' : 'ELIMINADO') + '</div>' +
      '<div class="ds-av"><div class="half l">' + av + '</div><div class="half r">' + av + '</div><div class="ds-slash"></div><span class="ds-skull">💀</span></div>' +
      '<h2 class="ds-name">' + esc(p.name) + '</h2><p class="ds-role">' + (p.role ? 'era <b>' + esc(p.role) + '</b>' : '') + '</p>' +
      (mine ? '<small class="ds-note">Mortos não falam… mas você ainda pode assistir.</small>' : '') + '</div></div>';
  }
  function quake(ms) { document.body.classList.add('quake'); setTimeout(function () { document.body.classList.remove('quake'); }, ms || 900); }

  var TUTORIAL = [
    { i: '🎯', t: 'O OBJETIVO', h: '<p>Há <b>assassinos</b> escondidos entre vocês.</p><p class="g">🏙️ <b>Moradores</b> vencem descobrindo e eliminando todos os assassinos.</p><p class="r">🔪 <b>Assassinos</b> vencem quando forem tantos quanto os moradores.</p>' },
    { i: '🔄', t: 'AS 3 FASES', h: '<div class="ph"><div><span>🌙</span><b>NOITE</b><small>Cada um usa sua habilidade em segredo, no celular.</small></div><div><span>☀️</span><b>DISCUSSÃO</b><small>Todos conversam, acusam e se defendem.</small></div><div><span>⚖️</span><b>VOTAÇÃO</b><small>A maioria decide quem é eliminado.</small></div></div><p class="s">Depois da votação, a noite volta. Isso repete até alguém vencer.</p>' },
    { i: '🔪', t: 'OS ASSASSINOS', h: '<p>Cada assassino descobre quem são os <b>parceiros</b> na revelação.</p><p>À noite, vocês precisam escolher a <b>MESMA vítima</b>. Combinem no <b>canal secreto</b> do celular.</p><p class="s">Com 11 ou mais jogadores são 3 assassinos.</p>' },
    { i: '🎭', t: 'OS MORADORES', h: '<div class="roles"><div><span>🔍</span><b>Detetive</b><small>investiga se alguém é assassino</small></div><div><span>💉</span><b>Médico</b><small>protege alguém do ataque</small></div><div><span>🧪</span><b>Perito</b><small>faz laudos (2 vezes)</small></div><div><span>🛡️</span><b>Guarda-costas</b><small>morre no lugar do protegido</small></div><div><span>🤐</span><b>Chantagista</b><small>silencia alguém na discussão</small></div><div><span>✒️</span><b>Falsificador</b><small>planta uma pista falsa</small></div><div><span>🏙️</span><b>Cidadão</b><small>conversa e vota com sabedoria</small></div></div>' },
    { i: '💬', t: 'DISCUSSÃO', h: '<p>Use o <b>chat</b> do celular para acusar e se defender.</p><p class="r">💀 <b>Mortos não falam.</b> Quem for eliminado só assiste.</p><p>Quem foi <b>silenciado</b> fica mudo nesta rodada.</p>' },
    { i: '⚖️', t: 'VOTAÇÃO', h: '<p>Toque em quem você acha culpado. Dá para <b>mudar o voto</b> até o tempo acabar.</p><p>Quem tiver mais votos é eliminado e <b>a função dele é revelada</b>.</p><p class="s">Empate: ninguém morre.</p>' },
    { i: '🍀', t: 'BOA SORTE', h: '<p>🔊 Os <b>sons</b> ficam ligados (botão no topo).</p><p>🚪 Saiu sem querer? Entre de novo com o <b>mesmo nome</b>.</p><p>👀 Confira sua função no celular e <b>não mostre pra ninguém</b>.</p>' }
  ];
  window.FX = { deathHTML: deathHTML, quake: quake, TUTORIAL: TUTORIAL };
})();
