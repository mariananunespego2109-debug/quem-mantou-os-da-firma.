/* Lobby: escolher 1 ou 2 assassinos. */
(function () {
  var C = window.CST, $ = function (id) { return document.getElementById(id); };
  function renderCfg(s) {
    var two = s.players.length >= s.minForTwo, eff = s.assassins;
    document.querySelectorAll('#assSeg button').forEach(function (b) { var n = +b.dataset.n; b.classList.toggle('on', eff === n); b.disabled = n === 2 && !two; });
    $('assHint').textContent = !two ? 'Para jogar com 2 assassinos são precisos ' + s.minForTwo + ' jogadores.' :
      eff === 2 ? '2 assassinos: eles se conhecem e precisam escolher a mesma vítima.' : '1 assassino: age sozinho.';
  }
  document.querySelectorAll('#assSeg button').forEach(function (b) {
    b.onclick = async function () { var r = await C.call('set-config', { assassins: +b.dataset.n }); if (!r || !r.ok) { SFX.play('error'); C.toast((r && r.error) || 'Erro', 'bad'); } else SFX.play('pick'); };
  });
  document.addEventListener('cst-state', function (e) { if (e.detail.phase === 'lobby') renderCfg(e.detail); });
})();
