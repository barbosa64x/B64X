/*!
 * B64X Mascot — componente reutilizável, 100% offline, sem dependências.
 * Use em qualquer app PS4 (B64X, e os próximos): basta incluir este arquivo
 * e chamar B64XMascot.mount(elemento, opções).
 *
 * Expressões disponíveis: "neutro", "pensando", "confirmado", "feliz",
 * "preocupado", "surpreso", "alerta".
 *
 * As 4 reações principais do fluxo B64X (espera, conclusão de etapa,
 * sucesso e erro) mapeiam assim:
 *   pensando          -> espera / carregamento
 *   confirmado        -> conclusão de uma etapa (reação leve, não é a final)
 *   feliz             -> sucesso (reação final, mais forte)
 *   preocupado        -> erro
 *
 * Exemplo:
 *   <div id="mascote"></div>
 *   <script src="b64x-mascot.js"></script>
 *   <script>
 *     const mascote = B64XMascot.mount(document.getElementById('mascote'), {
 *       expression: 'pensando',
 *       colorA: '#4fa8ff',
 *       colorB: '#2a6ebd',
 *       size: 72
 *     });
 *     // depois, conforme o estado do seu app:
 *     mascote.setExpression('feliz');
 *     mascote.setColors('#36d26a', '#1f9950');
 *   </script>
 */
(function (global) {
  'use strict';

  var STYLE_ID = 'b64x-mascot-styles';
  var PRESETS = {
    azul: { colorA: '#4fa8ff', colorB: '#2a6ebd' },
    verde: { colorA: '#36d26a', colorB: '#1f9950' },
    vermelho: { colorA: '#ff6b6b', colorB: '#c23a3a' },
    amarelo: { colorA: '#f5c344', colorB: '#c99415' }
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '.b64x-mascot{display:inline-block;line-height:0;}' +
      '.b64x-mascot[data-bob="1"]{animation:b64x-mascot-bob 2.6s ease-in-out infinite;}' +
      '.b64x-mascot-blink{animation:b64x-mascot-blink 4s ease-in-out infinite;transform-origin:33px 29px;}' +
      '.b64x-mascot-pop{animation:b64x-mascot-pop 0.45s cubic-bezier(.2,1.4,.4,1) both;transform-origin:54px 12px;}' +
      '@keyframes b64x-mascot-bob{0%,100%{transform:translateY(0);}50%{transform:translateY(-6px);}}' +
      '@keyframes b64x-mascot-blink{0%,92%,100%{transform:scaleY(1);}96%{transform:scaleY(0.1);}}' +
      '@keyframes b64x-mascot-pop{0%{transform:scale(0);}55%{transform:scale(1.25);}100%{transform:scale(1);}}' +
      '@media (prefers-reduced-motion:reduce){' +
      '.b64x-mascot[data-bob="1"],.b64x-mascot-blink,.b64x-mascot-pop{animation:none !important;}' +
      '}';
    document.head.appendChild(style);
  }

  // Each face is plain SVG markup, matching the B64X design-system mascot 1:1.
  var FACES = {
    neutro:
      '<circle cx="24" cy="29" r="3.4" fill="#0a1322"/>' +
      '<circle cx="42" cy="29" r="3.4" fill="#0a1322"/>' +
      '<path d="M25 41 h16" stroke="#0a1322" stroke-width="2.2" fill="none" stroke-linecap="round"/>',

    pensando:
      '<g class="b64x-mascot-blink">' +
      '<circle cx="24" cy="29" r="3.6" fill="#0a1322"/>' +
      '<circle cx="42" cy="29" r="3.6" fill="#0a1322"/>' +
      '</g>' +
      '<path d="M20 23 q4 -4 8 -1" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M38 22 q4 -3 8 1" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M26 42 q7 4 14 0" stroke="#0a1322" stroke-width="2.4" fill="none" stroke-linecap="round"/>',

    confirmado:
      '<path d="M19 29 q5 4.5 10 0" stroke="#0a1322" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M37 29 q5 4.5 10 0" stroke="#0a1322" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M26 41 q7 4.5 14 0" stroke="#0a1322" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<g class="b64x-mascot-pop">' +
      '<circle cx="54" cy="12" r="9.5" fill="#30d158"/>' +
      '<path d="M49.5 12.3 52.3 15.3 58.3 8.8" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</g>',

    feliz:
      '<path d="M18 28 q6 6 12 0" stroke="#0a1322" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M36 28 q6 6 12 0" stroke="#0a1322" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M22 39 q11 10 22 0" stroke="#0a1322" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="16" cy="38" r="3.2" fill="rgba(255,255,255,0.35)"/>' +
      '<circle cx="50" cy="38" r="3.2" fill="rgba(255,255,255,0.35)"/>',

    preocupado:
      '<circle cx="24" cy="30" r="3.4" fill="#0a1322"/>' +
      '<circle cx="42" cy="30" r="3.4" fill="#0a1322"/>' +
      '<path d="M18 24 q6 -2 10 1" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M38 25 q4 -3 10 -1" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M24 44 q9 -7 18 0" stroke="#0a1322" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M49 33 q2 3 0 6" stroke="rgba(255,255,255,0.5)" stroke-width="2" fill="none" stroke-linecap="round"/>',

    surpreso:
      '<circle cx="24" cy="29" r="5" fill="#0a1322"/>' +
      '<circle cx="42" cy="29" r="5" fill="#0a1322"/>' +
      '<circle cx="25.5" cy="27.5" r="1.4" fill="rgba(255,255,255,0.6)"/>' +
      '<circle cx="43.5" cy="27.5" r="1.4" fill="rgba(255,255,255,0.6)"/>' +
      '<path d="M18 20 q6 -3 9 0" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M39 20 q6 -3 9 0" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="33" cy="43" rx="5" ry="6" fill="#0a1322"/>',

    alerta:
      '<circle cx="24" cy="30" r="3.4" fill="#0a1322"/>' +
      '<circle cx="42" cy="30" r="3.4" fill="#0a1322"/>' +
      '<path d="M18 23 h10" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M38 21 q5 -4 10 0" stroke="#0a1322" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M26 42 h14" stroke="#0a1322" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<circle cx="54" cy="12" r="9.5" fill="#f5c344"/>' +
      '<path d="M54 7.5v5.2" stroke="#0a1322" stroke-width="1.8" stroke-linecap="round"/>' +
      '<circle cx="54" cy="15.8" r="1.1" fill="#0a1322"/>'
  };

  var uid = 0;

  function mount(container, options) {
    if (!container) throw new Error('B64XMascot.mount: elemento de destino não encontrado');
    options = options || {};
    var expression = FACES[options.expression] ? options.expression : 'neutro';
    var colorA = options.colorA || '#4fa8ff';
    var colorB = options.colorB || '#2a6ebd';
    var size = options.size || 72;
    var bob = options.bob !== false;
    var gradId = 'b64x-mascot-grad-' + (uid++);

    injectStyles();

    container.innerHTML =
      '<div class="b64x-mascot" data-bob="' + (bob ? '1' : '0') + '" style="width:' + size + 'px;height:' + size + 'px;">' +
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 66 66" aria-hidden="true">' +
      '<circle cx="33" cy="33" r="30" fill="url(#' + gradId + ')"/>' +
      '<circle cx="33" cy="33" r="30" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>' +
      '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + colorA + '"/>' +
      '<stop offset="100%" stop-color="' + colorB + '"/>' +
      '</linearGradient></defs>' +
      '<g data-face>' + FACES[expression] + '</g>' +
      '</svg>' +
      '</div>';

    var root = container.querySelector('.b64x-mascot');
    var svg = root.querySelector('svg');
    var gradStops = svg.querySelectorAll('stop');
    var faceGroup = svg.querySelector('[data-face]');

    return {
      el: root,
      setExpression: function (name) {
        if (!FACES[name]) return;
        faceGroup.innerHTML = FACES[name];
      },
      setColors: function (a, b) {
        gradStops[0].setAttribute('stop-color', a);
        gradStops[1].setAttribute('stop-color', b || a);
      },
      setPreset: function (name) {
        var p = PRESETS[name];
        if (p) this.setColors(p.colorA, p.colorB);
      },
      setBob: function (on) {
        root.setAttribute('data-bob', on ? '1' : '0');
      }
    };
  }

  global.B64XMascot = { mount: mount, FACES: Object.keys(FACES), PRESETS: PRESETS };
})(typeof window !== 'undefined' ? window : this);
