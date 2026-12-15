/* Efeitos sonoros sintetizados (sem arquivos de áudio). */
(function () {
  var ctx = null, muted = false, master = null;
  try { muted = localStorage.getItem('sfxMuted') === '1'; } catch (e) {}
  function ac() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(o) {
    var c = ac(); if (!c || muted) return; o = o || {};
    var f = o.f || 440, t = o.t || 0, d = o.d || .2, v = o.v == null ? .2 : o.v, osc = c.createOscillator(), g = c.createGain(), st = c.currentTime + t;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, st);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), st + d);
    g.gain.setValueAtTime(.0001, st); g.gain.exponentialRampToValueAtTime(v, st + (o.attack || .01)); g.gain.exponentialRampToValueAtTime(.0001, st + d);
    osc.connect(g); g.connect(master); osc.start(st); osc.stop(st + d + .05);
  }
  function noise(o) {
    var c = ac(); if (!c || muted) return; o = o || {};
    var d = o.d || .3, t = o.t || 0, len = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), st = c.currentTime + t;
    src.buffer = buf; f.type = o.hp ? 'highpass' : 'lowpass'; f.frequency.value = o.hp || o.lp || 3000;
    g.gain.setValueAtTime(o.v == null ? .3 : o.v, st); g.gain.exponentialRampToValueAtTime(.0001, st + d);
    src.connect(f); f.connect(g); g.connect(master); src.start(st);
  }
  var S = {
    click: function () { tone({ f: 620, d: .07, type: 'square', v: .05 }); },
    pop: function () { tone({ f: 520, d: .09, type: 'sine', v: .12, slide: 820 }); },
    error: function () { tone({ f: 180, d: .2, type: 'sawtooth', v: .12, slide: 120 }); },
    join: function () { tone({ f: 440, d: .12, v: .12 }); tone({ f: 660, t: .1, d: .18, v: .12 }); },
    leave: function () { tone({ f: 500, d: .12, v: .1, slide: 300 }); },
    pick: function () { tone({ f: 700, d: .08, type: 'triangle', v: .12 }); tone({ f: 1050, t: .07, d: .12, type: 'triangle', v: .1 }); },
    start: function () { for (var i = 0; i < 14; i++) noise({ t: i * .13, d: .12, v: .12 + i * .012, lp: 900 + i * 90 }); tone({ f: 60, t: 1.8, d: .6, type: 'sine', v: .4, slide: 30 }); },
    revealBad: function () { noise({ d: .9, v: .5, lp: 500 }); tone({ f: 90, d: 1.2, type: 'sawtooth', v: .25, slide: 40 }); tone({ f: 233, t: .05, d: 1, type: 'square', v: .08, slide: 220 }); tone({ f: 247, t: .05, d: 1, type: 'square', v: .08, slide: 233 }); },
    revealGood: function () { noise({ d: .5, v: .25, lp: 900 }); [392, 494, 587, 784].forEach(function (f, i) { tone({ f: f, t: .08 + i * .1, d: .5, type: 'triangle', v: .16 }); }); tone({ f: 98, d: .6, v: .3, slide: 60 }); },
    death: function () {
      noise({ d: .3, v: .6, lp: 2500 }); tone({ f: 70, d: .8, v: .6, slide: 28 });                 // impacto
      noise({ t: .85, d: .22, v: .5, hp: 3500 }); tone({ f: 1800, t: .85, d: .2, type: 'sawtooth', v: .12, slide: 300 });      // corte
      tone({ f: 420, t: .95, d: .9, type: 'sawtooth', v: .2, slide: 45 }); noise({ t: 1.0, d: .5, v: .35, lp: 700 });         // queda
      tone({ f: 55, t: 1.2, d: .5, v: .55, slide: 25 });
      tone({ f: 80, t: 1.9, d: .12, v: .4 }); tone({ f: 80, t: 2.15, d: .12, v: .35 });                                       // batimentos
      tone({ f: 1000, t: 2.6, d: 1.6, type: 'sine', v: .08, attack: .02 });                                                   // linha reta
    },
    save: function () { [660, 880, 1320].forEach(function (f, i) { tone({ f: f, t: i * .09, d: .35, type: 'sine', v: .15 }); }); },
    silence: function () { tone({ f: 600, d: .6, type: 'sawtooth', v: .1, slide: 60 }); },
    night: function () { tone({ f: 110, d: 1.8, type: 'sine', v: .22, attack: .5 }); tone({ f: 165, d: 1.8, type: 'sine', v: .12, attack: .6 }); tone({ f: 880, t: .6, d: .5, type: 'sine', v: .05, slide: 700 }); },
    day: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone({ f: f, t: i * .12, d: .5, type: 'triangle', v: .13 }); }); },
    vote: function () { noise({ d: .12, v: .6, lp: 700 }); tone({ f: 150, d: .15, v: .45, slide: 80 }); noise({ t: .22, d: .12, v: .6, lp: 700 }); tone({ f: 150, t: .22, d: .15, v: .45, slide: 80 }); },
    tick: function () { tone({ f: 1000, d: .05, type: 'square', v: .07 }); },
    win: function () { [523, 659, 784, 659, 784, 1047].forEach(function (f, i) { tone({ f: f, t: i * .14, d: .35, type: 'triangle', v: .2 }); }); tone({ f: 130, d: 1, v: .25 }); },
    lose: function () { [392, 370, 349, 262].forEach(function (f, i) { tone({ f: f, t: i * .3, d: .6, type: 'sawtooth', v: .13 }); }); }
  };
  function play(n) { try { if (!muted && S[n]) S[n](); } catch (e) {} }
  function unlock() { try { ac(); } catch (e) {} }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  window.SFX = {
    play: play, unlock: unlock, isMuted: function () { return muted; },
    setMuted: function (m) { muted = !!m; try { localStorage.setItem('sfxMuted', m ? '1' : '0'); } catch (e) {} if (!m) { unlock(); play('pick'); } },
    ready: function () { return !!ctx && ctx.state === 'running'; }
  };
})();
