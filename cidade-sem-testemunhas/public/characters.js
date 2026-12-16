/* Elenco do jogo — edite aqui nomes e visuais. Retratos em SVG (estilo ilustração realista). */
(function () {
  var INK = '#120a0e', uid = 0;
  // 0–9: recortes da capa (public/personagens/pNN.jpg). 10–14: extras ilustrados.
  // Para trocar um extra por arte própria, basta colocar "img: '/personagens/p11.jpg'" no personagem.
  var IMGS = ['#ff4d4d', '#ff9a3d', '#ffd23a', '#52e08a', '#3dd6d0', '#4aa8ff', '#9b7bff', '#ff5fb0', '#c8ff4a', '#ff7a5c'];
  var CAST = IMGS.map(function (ac, k) { return { img: '/personagens/p' + (k < 9 ? '0' : '') + (k + 1) + '.jpg', accent: ac }; }).concat([
    { skin: '#c99468', hair: 'bob', hc: '#17110f', outfit: 'blazerblouse', c1: '#3b3b46', c2: '#e8e8ee', accent: '#ff6b6b', tone: true },
    { skin: '#b67b52', hair: 'fade', hc: '#a8a8a8', beard: true, bc: '#9a9a9a', glasses: true, outfit: 'suit', c1: '#26303f', c2: '#a3202f', accent: '#b8b8ff', tone: true },
    { skin: '#6f4630', hair: 'bald', hc: '#111', beard: true, bc: '#17110f', outfit: 'bomber', c1: '#3a2a22', c2: '#c0392b', accent: '#ffb347', tone: true },
    { skin: '#8b5a3f', hair: 'afro', hc: '#120a08', outfit: 'hoodie', c1: '#c0392b', c2: '#ffffff', accent: '#ff8fa3', tone: true },
    { skin: '#e6b896', hair: 'ponytail', hc: '#5a3a22', outfit: 'denim', c1: '#4d79b5', c2: '#f2f2f2', accent: '#7ee8c7', tone: true },
    { img: '/personagens/p15.jpg', accent: '#ff8a5c' },
    { img: '/personagens/p16.jpg', accent: '#ffd23a' },
    { img: '/personagens/p17.jpg', accent: '#c58bff' }
  ]);

  function shade(hex, amt) { // amt -1..1
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))); };
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  var P = function (d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '" ' + (extra || '') + '/>'; };

  function outfit(c) {
    var s = '', c1 = c.c1, c2 = c.c2, dk = shade(c1, -.35), skin = c.skin, body = 'M14 200 C16 154 44 134 80 132 C116 134 144 154 146 200 Z';
    switch (c.outfit) {
      case 'suit':
        s += P(body, c1) + P('M62 130 L80 170 L98 130 L90 128 L80 140 L70 128Z', '#f3f3f3') + P('M62 130 L40 200 L58 200 L80 170Z', dk) + P('M98 130 L120 200 L102 200 L80 170Z', dk) +
          P('M76 138 L84 138 L86 176 L80 186 L74 176Z', c2) + '<path d="M80 150 V180" stroke="' + shade(c2, -.3) + '" stroke-width="1.4"/>' + P('M108 160 l8 0 l0 4 l-8 0z', c2); break;
      case 'hoodie':
        s += P(body, c1) + P('M50 128 C50 150 66 156 80 156 C94 156 110 150 110 128 C100 136 90 140 80 140 C70 140 60 136 50 128Z', dk) +
          '<path d="M70 150 L67 178 M90 150 L93 178" stroke="' + c2 + '" stroke-width="2.6" stroke-linecap="round"/>' + P('M54 184 Q80 172 106 184 L108 200 L52 200Z', shade(c1, -.18)); break;
      case 'denim':
        s += P(body, c1) + P('M62 130 Q80 164 98 130 L90 128 L80 142 L70 128Z', c2) + P('M62 130 L44 200 L62 200 L74 160Z', shade(c1, -.22)) + P('M98 130 L116 200 L98 200 L86 160Z', shade(c1, -.22)) +
          '<path d="M80 160 V200" stroke="' + shade(c1, -.3) + '" stroke-width="1.6" stroke-dasharray="3 3"/>'; break;
      case 'leather':
        s += P(body, c1) + P('M64 130 Q80 160 96 130 L90 128 L80 142 L70 128Z', c2) + P('M62 130 L38 200 L56 200 L76 158Z', shade(c1, .12)) + P('M98 130 L122 200 L104 200 L84 158Z', shade(c1, .12)) +
          '<path d="M44 160 Q60 150 70 168" stroke="rgba(255,255,255,.18)" stroke-width="2" fill="none"/>'; break;
      case 'polo':
        s += P(body, c1) + P('M62 130 L72 148 L80 140 L88 148 L98 130 L90 126 L80 136 L70 126Z', c2) + '<path d="M80 140 V164" stroke="' + shade(c1, -.3) + '" stroke-width="2"/><circle cx="80" cy="150" r="1.6" fill="#fff"/><circle cx="80" cy="158" r="1.6" fill="#fff"/>'; break;
      case 'turtle':
        s += P(body, c1) + P('M60 112 L100 112 L102 138 L58 138Z', shade(c1, -.08)) + '<path d="M60 120 H100 M59 127 H101 M58 134 H102" stroke="' + shade(c1, -.3) + '" stroke-width="1.4" opacity=".7"/>'; break;
      case 'blazerblouse':
        s += P(body, c1) + P('M62 130 Q80 168 98 130 L90 128 L80 146 L70 128Z', c2) + P('M62 130 L40 200 L58 200 L78 158Z', shade(c1, -.25)) + P('M98 130 L120 200 L102 200 L82 158Z', shade(c1, -.25)) +
          '<path d="M70 140 Q80 160 90 140" stroke="#e8c35a" stroke-width="1.4" fill="none"/><circle cx="80" cy="154" r="3" fill="#e8c35a"/>'; break;
      case 'tank':
        s += P('M14 200 C16 160 44 140 80 138 C116 140 144 160 146 200 Z', skin) + P('M54 200 L56 150 Q80 146 104 150 L106 200Z', c1) + P('M56 152 Q60 134 66 128 L70 130 Q64 142 62 152Z', c1) + P('M104 152 Q100 134 94 128 L90 130 Q96 142 98 152Z', c1) +
          '<path d="M68 132 Q80 160 92 132" stroke="' + c2 + '" stroke-width="1.6" fill="none"/><circle cx="80" cy="150" r="2.6" fill="' + c2 + '"/>'; break;
      case 'bomber':
        s += P(body, c1) + P('M60 128 Q80 144 100 128 L100 138 Q80 152 60 138Z', c2) + '<path d="M80 146 V200" stroke="' + shade(c1, -.4) + '" stroke-width="2"/><path d="M30 190 L130 190" stroke="' + c2 + '" stroke-width="6" opacity=".9"/><path d="M40 160 Q50 156 60 166" stroke="rgba(255,255,255,.2)" stroke-width="2" fill="none"/>'; break;
      case 'shirtvest':
        s += P(body, c2) + P('M62 130 L76 158 L80 150 L84 158 L98 130 L90 126 L80 138 L70 126Z', '#fff') + P('M58 140 L44 200 L74 200 L76 158Z', c1) + P('M102 140 L116 200 L86 200 L84 158Z', c1) + '<circle cx="62" cy="180" r="1.8" fill="#d9c27a"/><circle cx="98" cy="180" r="1.8" fill="#d9c27a"/>'; break;
      default: s += P(body, c1);
    }
    return s;
  }

  function hairBack(c) {
    var h = c.hc;
    if (c.hair === 'bob') return P('M47 72 C43 30 62 22 80 22 C100 22 117 30 113 72 L113 114 Q96 120 80 115 Q64 120 47 114Z', h);
    if (c.hair === 'afro') { var a = ''; [[80,40,36],[46,56,18],[114,56,18],[38,78,12],[122,78,12],[60,24,20],[100,24,20]].forEach(function (q) { a += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="' + h + '"/>'; }); return a; }
    if (c.hair === 'ponytail') return P('M106 56 C146 52 152 122 118 148 C130 112 118 92 104 84Z', h);
    if (c.hair === 'longstraight') return P('M46 76 C40 30 62 20 80 20 C100 20 120 30 114 76 L120 156 L40 156Z', h);
    if (c.hair === 'longwavy') return P('M46 76 C40 30 62 20 80 20 C100 20 120 30 114 76 C122 100 112 130 122 156 L40 156 C48 130 38 100 46 76Z', h);
    if (c.hair === 'curlylong') { var t = ''; [[44,60,16],[40,84,15],[44,108,14],[116,60,16],[120,84,15],[116,108,14],[80,38,30]].forEach(function (a) { t += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + a[2] + '" fill="' + h + '"/>'; }); return t; }
    return '';
  }
  function hairFront(c) {
    var h = c.hc, hl = shade(h, .22);
    switch (c.hair) {
      case 'fade': return P('M51 66 C48 34 64 26 80 26 C96 26 112 34 109 66 C106 54 100 47 80 47 C60 47 54 54 51 66Z', h) + P('M52 66 C52 58 54 54 56 52 L56 70Z', shade(h, .08)) + '<path d="M62 34 Q80 28 98 36" stroke="' + hl + '" stroke-width="2" fill="none" opacity=".5"/>';
      case 'cap': return P('M49 64 C48 30 66 24 80 24 C96 24 112 30 111 64 Z', c.cap) + P('M46 62 Q80 52 118 64 L114 71 Q82 62 48 70Z', shade(c.cap, -.25)) + '<path d="M58 36 Q80 28 102 38" stroke="rgba(255,255,255,.2)" stroke-width="2" fill="none"/>';
      case 'bob': case 'ponytail': return P('M51 70 C50 36 64 28 80 28 C98 28 111 38 109 70 C100 50 90 44 78 44 C66 44 56 52 51 70Z', h) + '<path d="M64 34 Q82 28 100 38" stroke="' + hl + '" stroke-width="2" fill="none" opacity=".45"/>';
      case 'afro': return P('M50 62 C48 30 64 20 80 20 C96 20 112 30 110 62 C100 46 90 42 80 42 C70 42 60 46 50 62Z', h);
      case 'bald': return '<path d="M62 40 Q80 30 98 40" stroke="rgba(255,255,255,.25)" stroke-width="3" fill="none"/>';
      case 'longstraight': return P('M51 70 C50 38 64 30 80 30 C98 30 111 40 109 70 C100 52 90 46 78 46 C66 46 56 54 51 70Z', h) + '<path d="M66 36 Q82 30 100 40" stroke="' + hl + '" stroke-width="2" fill="none" opacity=".45"/>';
      case 'longwavy': return P('M50 74 C48 38 64 28 80 28 C98 28 112 38 110 74 C100 48 86 40 70 46 C60 50 54 58 50 74Z', h) + '<path d="M62 34 Q82 28 102 38" stroke="' + hl + '" stroke-width="2" fill="none" opacity=".45"/>';
      case 'curlylong': { var t = ''; [[56,38,14],[70,28,15],[88,28,15],[104,38,14],[48,56,10],[112,56,10]].forEach(function (a) { t += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + a[2] + '" fill="' + h + '"/>'; }); return t; }
      case 'curlytop': { var u = ''; [[56,36,14],[70,26,15],[88,26,15],[104,36,14],[50,52,9],[110,52,9],[80,34,14]].forEach(function (a) { u += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + a[2] + '" fill="' + h + '"/>'; }); return u; }
    }
    return '';
  }

  function avatarSVG(i, opts) {
    var c = CAST[i % CAST.length]; if (!c) return ''; opts = opts || {};
    if (c.img) return '<svg viewBox="0 0 160 200" role="img" aria-label="Personagem ' + (i + 1) + '" xmlns="http://www.w3.org/2000/svg"><image href="' + c.img + '" width="160" height="200" preserveAspectRatio="xMidYMid slice"/></svg>';
    var id = 'g' + (++uid), skin = c.skin, sk2 = shade(skin, -.22), sk3 = shade(skin, .15);
    var s = '<svg viewBox="0 0 160 200" role="img" aria-label="Personagem ' + (i + 1) + '" style="' + (c.tone ? 'filter:grayscale(1) sepia(1) hue-rotate(-38deg) saturate(2.6) contrast(1.15) brightness(.95)' : '') + '" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">';
    s += '<defs><linearGradient id="' + id + 's" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>' +
      '<radialGradient id="' + id + 'h" cx=".4" cy=".25" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>';
    s += hairBack(c);
    s += outfit(c);
    s += P('M66 104 L66 134 Q80 144 94 134 L94 104Z', sk2);               // pescoço
    if (c.outfit === 'turtle') s += P('M62 112 L98 112 L100 138 L60 138Z', shade(c.c1, -.04)) + '<path d="M61 120 H99 M60 128 H100" stroke="' + shade(c.c1, -.3) + '" stroke-width="1.4" opacity=".7"/>';
    s += '<ellipse cx="51" cy="78" rx="5.5" ry="10" fill="' + sk2 + '"/><ellipse cx="109" cy="78" rx="5.5" ry="10" fill="' + sk2 + '"/>';
    var face = 'M52 64 C52 42 64 34 80 34 C96 34 108 42 108 64 L108 84 C108 102 96 116 80 120 C64 116 52 102 52 84Z';
    s += P(face, skin) + P(face, 'url(#' + id + 's)') + P(face, 'url(#' + id + 'h)');
    if (c.beard) s += P('M52 78 C52 108 64 122 80 124 C96 122 108 108 108 78 C104 94 96 98 80 98 C64 98 56 94 52 78Z', c.bc || c.hc, 'opacity=".95"');
    // olhos sérios
    s += '<g><path d="M58 76 Q66 70 75 76 Q66 80 58 76Z" fill="#f4eee8"/><path d="M85 76 Q94 70 102 76 Q94 80 85 76Z" fill="#f4eee8"/>' +
      '<circle class="eye" cx="67" cy="76" r="3" fill="#1b0f0b"/><circle class="eye" cx="93" cy="76" r="3" fill="#1b0f0b"/><circle cx="68" cy="75" r="1" fill="#fff"/><circle cx="94" cy="75" r="1" fill="#fff"/>' +
      '<path d="M58 76 Q66 71 75 76 M85 76 Q94 71 102 76" stroke="' + INK + '" stroke-width="1.6" fill="none"/></g>';
    s += '<path d="M56 66 Q66 61 77 66 M83 66 Q94 61 104 66" stroke="' + shade(c.hc === '#111' ? '#222' : c.hc, -.1) + '" stroke-width="3.6" fill="none"/>';
    s += '<path d="M80 78 L77 94 Q80 97 84 94" stroke="' + sk2 + '" stroke-width="2.2" fill="none"/>';
    if (c.glasses) s += '<g fill="rgba(180,220,255,.12)" stroke="' + '#1b1b1b' + '" stroke-width="2.4"><rect x="55" y="68" width="24" height="17" rx="6"/><rect x="82" y="68" width="24" height="17" rx="6"/><path d="M79 74 H82"/></g>';
    if (c.stache) s += P('M64 100 Q72 93 80 98 Q88 93 96 100 Q88 104 80 101 Q72 104 64 100Z', c.hc);
    if (c.beard) s += P('M66 102 Q80 96 94 102 Q88 106 80 104 Q72 106 66 102Z', shade(c.bc || c.hc, .1));
    s += '<path d="M71 107 Q80 109 89 107" stroke="' + (c.beard ? '#0d0707' : shade(skin, -.5)) + '" stroke-width="2.4" fill="none"/>';
    s += hairFront(c);
    if (c.outfit === 'tank') s += '<path d="M66 134 Q80 150 94 134" stroke="' + c.c2 + '" stroke-width="1.6" fill="none"/>';
    s += '</svg>';
    return s;
  }

  function portrait(i, cls) { var c = CAST[i]; return '<div class="portrait ' + (cls || '') + '" style="--ac:' + c.accent + '">' + avatarSVG(i) + '</div>'; }

  window.renderCast = function () {};
  window.CAST = CAST; window.avatarSVG = avatarSVG; window.portrait = portrait;
})();
