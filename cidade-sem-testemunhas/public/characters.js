/* Elenco da capa — edite aqui nomes e visuais. Desenhos em SVG (estilo cartoon). */
(function () {
  var INK = '#160d12';
  var CAST = [
    { name: 'Xaulin Matador de Porco', skin: '#b87a52', hair: 'short', hc: '#1b1210', stache: true, shirt: '#222' },
    { name: 'Leca Perereca',          skin: '#e0b090', hair: 'longstraight', hc: '#1b1210', shirt: '#161616', top: 'strap' },
    { name: 'Cu Sujo',                skin: '#6b4330', hair: 'cap', hc: '#1b1210', cap: '#4a5d3a', shirt: '#efe6d6', smile: 'big' },
    { name: 'Cu Limpo',               skin: '#e8c3a2', hair: 'short', hc: '#2a1a12', stache: true, shirt: '#2f6f9f', collar: true },
    { name: 'Jacintoleite',           skin: '#b4784f', hair: 'short', hc: '#1b1210', stache: true, shirt: '#f2f2f2' },
    { name: 'Janja',                  skin: '#8a5a40', hair: 'curlylong', hc: '#150d0a', glasses: true, shirt: '#1d2a44' },
    { name: 'Lula',                   skin: '#b4784f', hair: 'short', hc: '#1b1210', glasses: true, beard: true, shirt: '#151515' },
    { name: 'Vorcaro',                skin: '#c9926c', hair: 'curlytop', hc: '#150d0a', shirt: '#1d2a44', stache: true },
    { name: 'Bolsonaro',              skin: '#c18a62', hair: 'short', hc: '#1b1210', stache: true, shirt: '#151515', collar: true },
    { name: 'Master',                 skin: '#dcae8c', hair: 'longwavy', hc: '#2b1a12', shirt: '#151515', jacket: true }
  ];

  function hair(c, back) {
    var h = c.hc, s = '';
    if (back) {
      if (c.hair === 'longstraight') s += '<path d="M26 62 Q24 20 60 18 Q96 20 94 62 L98 118 L22 118 Z" fill="' + h + '"/>';
      if (c.hair === 'longwavy') s += '<path d="M24 62 Q22 18 60 16 Q98 18 96 62 Q104 90 94 118 L80 108 L40 108 L26 118 Q16 90 24 62Z" fill="' + h + '"/>';
      if (c.hair === 'curlylong') s += '<g fill="' + h + '"><circle cx="26" cy="60" r="14"/><circle cx="22" cy="80" r="13"/><circle cx="26" cy="100" r="12"/><circle cx="94" cy="60" r="14"/><circle cx="98" cy="80" r="13"/><circle cx="94" cy="100" r="12"/><ellipse cx="60" cy="34" rx="38" ry="24"/></g>';
      return s;
    }
    if (c.hair === 'short') s += '<path d="M32 50 Q30 18 60 17 Q90 18 88 50 Q80 36 60 36 Q40 36 32 50Z" fill="' + h + '"/>';
    if (c.hair === 'curlytop') s += '<g fill="' + h + '"><circle cx="38" cy="32" r="12"/><circle cx="52" cy="24" r="13"/><circle cx="68" cy="24" r="13"/><circle cx="82" cy="32" r="12"/><circle cx="32" cy="46" r="8"/><circle cx="88" cy="46" r="8"/></g>';
    if (c.hair === 'cap') s += '<path d="M30 50 Q30 16 60 15 Q90 16 90 50 Z" fill="' + c.cap + '" stroke="' + INK + '" stroke-width="3"/><path d="M26 50 Q60 40 100 52 L98 58 Q60 48 28 56Z" fill="' + c.cap + '" stroke="' + INK + '" stroke-width="3"/>';
    if (c.hair === 'longstraight') s += '<path d="M32 56 Q32 20 60 19 Q88 20 88 56 Q76 34 60 34 Q44 34 32 56Z" fill="' + h + '"/>';
    if (c.hair === 'longwavy') s += '<path d="M32 58 Q32 20 60 19 Q88 20 88 58 Q70 30 52 36 Q40 40 32 58Z" fill="' + h + '"/>';
    if (c.hair === 'curlylong') s += '<g fill="' + h + '"><circle cx="40" cy="30" r="12"/><circle cx="56" cy="22" r="13"/><circle cx="74" cy="24" r="13"/><circle cx="86" cy="36" r="10"/></g>';
    return s;
  }

  function avatar(c) {
    var s = '<svg viewBox="0 0 120 150" role="img" aria-label="' + c.name + '" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">';
    s += '<g stroke="' + INK + '" stroke-width="3">';
    s += hair(c, true).replace(/<(path|circle|ellipse)/g, '<$1 stroke="' + INK + '" stroke-width="3"');
    // corpo
    s += '<path d="M10 150 Q12 112 44 106 L76 106 Q108 112 110 150Z" fill="' + c.shirt + '"/>';
    if (c.jacket) s += '<path d="M46 106 L60 150 L74 106" fill="none"/><path d="M10 150 Q12 112 44 106 L52 150Z" fill="#2a2a2a"/>';
    if (c.top === 'strap') s += '<path d="M44 106 L50 150 M76 106 L70 150" fill="none"/>';
    if (c.collar) s += '<path d="M46 106 L60 122 L74 106 L66 102 L60 110 L54 102Z" fill="#fff"/>';
    // pescoço e cabeça
    s += '<rect x="48" y="86" width="24" height="24" rx="8" fill="' + c.skin + '"/>';
    s += '<ellipse cx="28" cy="62" rx="6" ry="9" fill="' + c.skin + '"/><ellipse cx="92" cy="62" rx="6" ry="9" fill="' + c.skin + '"/>';
    s += '<ellipse cx="60" cy="58" rx="32" ry="36" fill="' + c.skin + '"/>';
    s += '</g>';
    s += hair(c, false).replace(/<(path|circle|ellipse)/g, '<$1 stroke="' + INK + '" stroke-width="2.5"');
    // rosto
    if (c.beard) s += '<path d="M30 66 Q32 96 60 98 Q88 96 90 66 Q82 82 60 82 Q38 82 30 66Z" fill="' + c.hc + '" stroke="' + INK + '" stroke-width="2"/>';
    s += '<g fill="' + INK + '"><ellipse class="eye" cx="46" cy="58" rx="3.6" ry="4.6"/><ellipse class="eye" cx="74" cy="58" rx="3.6" ry="4.6"/></g>';
    s += '<g fill="none" stroke="' + INK + '" stroke-width="3"><path d="M39 49 Q46 45 53 49"/><path d="M67 49 Q74 45 81 49"/></g>';
    if (c.glasses) s += '<g fill="rgba(255,255,255,.18)" stroke="#c98a2b" stroke-width="3"><circle cx="46" cy="58" r="10"/><circle cx="74" cy="58" r="10"/><path d="M56 57 H64"/></g>';
    if (c.stache || c.beard) s += '<path d="M44 72 Q52 66 60 71 Q68 66 76 72 Q68 77 60 74 Q52 77 44 72Z" fill="' + c.hc + '"/>';
    var big = c.smile === 'big';
    s += '<path d="M48 ' + (c.beard ? 84 : 78) + ' Q60 ' + (big ? 96 : 90) + ' 72 ' + (c.beard ? 84 : 78) + '" fill="' + (big ? '#fff' : 'none') + '" stroke="' + INK + '" stroke-width="3"/>';
    s += '</svg>';
    return s;
  }

  window.renderCast = function (el) {
    if (!el) return;
    el.innerHTML = CAST.map(function (c, i) {
      return '<figure class="cast-card" style="--i:' + i + '"><div class="cast-art">' + avatar(c) + '</div><figcaption>' + c.name + '</figcaption></figure>';
    }).join('');
  };
  window.CAST = CAST;
})();
