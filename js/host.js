// 오대박: 얼굴 홈쇼핑 LIVE의 쇼호스트. 이 전시를 위해 새로 그린 오리지널 캐릭터입니다.
// 하늘로 솟은 올림머리, 말린 콧수염, 분홍 스팽글 재킷, 노란 물방울 나비넥타이, 흰 장갑, 손에는 마이크.
//
// 포즈  idle(마이크 들고 서 있기) · point(왼쪽 화면을 가리킴) · cheer(두 팔 번쩍) · shock(깜짝)
//       think(턱 괴기) · wink(윙크 + 엄지 척)
// 동작  talk(true/false) 입 움직임 · look(x, y) 눈동자 · 자동 깜빡임
(function (root) {
  "use strict";
  const OUT = "#1a1446";
  const arm = (cls, d, hand) => `<g class="${cls}"><path d="${d}" stroke="${OUT}" stroke-width="60" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#ff2e88" stroke-width="44" fill="none" stroke-linecap="round"/>${hand}</g>`;
  const glove = (x, y, extra = "") => `<g transform="translate(${x} ${y})">${extra}<circle r="27" fill="#fff" stroke="${OUT}" stroke-width="7"/></g>`;
  const finger = (x, y, ang) => glove(x, y, `<rect x="-6" y="-46" width="16" height="40" rx="8" fill="#fff" stroke="${OUT}" stroke-width="6" transform="rotate(${ang})"/>`);
  const mic = (x, y, ang) => `<g transform="translate(${x} ${y}) rotate(${ang})"><rect x="-10" y="-70" width="20" height="74" rx="8" fill="#2b2b33" stroke="${OUT}" stroke-width="6"/><circle cy="-86" r="24" fill="#cfd6e4" stroke="${OUT}" stroke-width="6"/><path d="M-16 -94 H16 M-18 -84 H18 M-16 -74 H16" stroke="#8b93a7" stroke-width="3"/><rect x="-14" y="-52" width="28" height="12" rx="3" fill="#ffe14d" stroke="${OUT}" stroke-width="4"/></g>`;

  const SVG = `
<svg class="host" viewBox="0 0 500 720" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="쇼호스트 오대박">
  <defs>
    <pattern id="hsSeq" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="4" fill="#fff" opacity=".35"/><circle cx="17" cy="16" r="3" fill="#ffd1e6" opacity=".5"/></pattern>
    <pattern id="hsDot" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="4.5" fill="#ff2e88"/></pattern>
  </defs>
  <g class="hs-all">
  <!-- 몸 -->
  <g class="hs-body">
    <path d="M70 720 C72 590 140 490 250 482 C360 490 428 590 430 720 Z" fill="#ff2e88" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M70 720 C72 590 140 490 250 482 C360 490 428 590 430 720 Z" fill="url(#hsSeq)"/>
    <path d="M205 486 L250 600 L295 486 Z" fill="#fff" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M205 486 L250 600 L226 720 L170 720 L160 560 Z" fill="#ffe14d" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M295 486 L250 600 L274 720 L330 720 L340 560 Z" fill="#ffe14d" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <circle cx="250" cy="640" r="9" fill="${OUT}"/><circle cx="250" cy="690" r="9" fill="${OUT}"/>
    <path d="M330 600 h44 v14 h-44 z" fill="#fff" stroke="${OUT}" stroke-width="5"/>
  </g>
  <!-- 머리 -->
  <g transform="translate(0 38)"><g class="hs-head">
    <ellipse cx="112" cy="262" rx="26" ry="38" fill="#ffc8a2" stroke="${OUT}" stroke-width="8"/>
    <ellipse cx="388" cy="262" rx="26" ry="38" fill="#ffc8a2" stroke="${OUT}" stroke-width="8"/>
    <path d="M230 400 L270 400 L276 486 L224 486 Z" fill="#f2ad86" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M118 236 C118 140 176 104 250 104 C324 104 382 140 382 236 C382 340 330 412 250 414 C170 412 118 340 118 236 Z" fill="#ffc8a2" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>
    <!-- 올림머리 -->
    <path class="hs-hair" d="M116 238 C96 150 120 70 196 40 C230 10 300 -6 352 22 C398 46 396 92 360 100 C392 120 398 176 384 238 C372 190 350 160 318 150 C262 136 196 140 160 160 C136 176 124 204 116 238 Z" fill="#1d1640" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M196 62 C240 30 300 22 340 40" stroke="#7c6cff" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M214 92 C250 74 290 70 326 80" stroke="#b7adff" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M124 210 L132 268 M376 210 L368 268" stroke="#1d1640" stroke-width="16" stroke-linecap="round"/>
    <!-- 볼 -->
    <ellipse cx="168" cy="318" rx="26" ry="16" fill="#ff7aa8" opacity=".55"/>
    <ellipse cx="332" cy="318" rx="26" ry="16" fill="#ff7aa8" opacity=".55"/>
    <!-- 눈썹 -->
    <g class="hs-brows">
      <path class="hs-brow-l" d="M156 202 Q186 180 220 196" stroke="${OUT}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path class="hs-brow-r" d="M280 196 Q314 180 344 202" stroke="${OUT}" stroke-width="15" fill="none" stroke-linecap="round"/>
    </g>
    <!-- 눈 -->
    <g class="hs-eyes hs-eyes-open">
      <ellipse cx="190" cy="248" rx="30" ry="34" fill="#fff" stroke="${OUT}" stroke-width="7"/>
      <ellipse cx="310" cy="248" rx="30" ry="34" fill="#fff" stroke="${OUT}" stroke-width="7"/>
      <g class="hs-pupils"><circle cx="192" cy="252" r="14" fill="${OUT}"/><circle cx="312" cy="252" r="14" fill="${OUT}"/><circle cx="197" cy="246" r="5" fill="#fff"/><circle cx="317" cy="246" r="5" fill="#fff"/></g>
      <g class="hs-lids"><rect x="156" y="210" width="70" height="0" fill="#ffc8a2"/><rect x="276" y="210" width="70" height="0" fill="#ffc8a2"/></g>
    </g>
    <g class="hs-eyes hs-eyes-happy"><path d="M160 256 Q190 220 220 256 M280 256 Q310 220 340 256" stroke="${OUT}" stroke-width="12" fill="none" stroke-linecap="round"/></g>
    <g class="hs-eyes hs-eyes-shock">
      <circle cx="190" cy="246" r="38" fill="#fff" stroke="${OUT}" stroke-width="7"/><circle cx="310" cy="246" r="38" fill="#fff" stroke="${OUT}" stroke-width="7"/>
      <circle cx="190" cy="248" r="8" fill="${OUT}"/><circle cx="310" cy="248" r="8" fill="${OUT}"/>
    </g>
    <g class="hs-eyes hs-eyes-wink">
      <ellipse cx="190" cy="248" rx="30" ry="34" fill="#fff" stroke="${OUT}" stroke-width="7"/><circle cx="194" cy="252" r="14" fill="${OUT}"/><circle cx="199" cy="246" r="5" fill="#fff"/>
      <path d="M282 252 Q310 236 340 252 M286 236 L274 222 M308 230 L308 214" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/>
    </g>
    <!-- 코, 콧수염 -->
    <path d="M238 268 Q228 300 236 312 Q250 322 264 312 Q272 300 262 268" fill="#f7a57f" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path class="hs-stache" d="M250 326 C232 312 196 314 184 334 C176 348 160 344 158 330 C156 356 196 362 216 346 C232 336 244 336 250 340 C256 336 268 336 284 346 C304 362 344 356 342 330 C340 344 324 348 316 334 C304 314 268 312 250 326 Z" fill="#1d1640" stroke="${OUT}" stroke-width="5" stroke-linejoin="round"/>
    <!-- 입 -->
    <g class="hs-mouth hs-mouth-grin"><path d="M196 352 Q250 352 304 352 Q298 404 250 406 Q202 404 196 352 Z" fill="#7a0f3b" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/><path d="M204 354 H296 L292 368 H208 Z" fill="#fff"/><path d="M222 394 Q250 380 278 394 Q266 404 250 404 Q234 404 222 394 Z" fill="#ff6f91"/></g>
    <g class="hs-mouth hs-mouth-open"><ellipse cx="250" cy="372" rx="40" ry="30" fill="#7a0f3b" stroke="${OUT}" stroke-width="8"/><path d="M222 352 H278 L274 362 H226 Z" fill="#fff"/><ellipse cx="250" cy="388" rx="20" ry="10" fill="#ff6f91"/></g>
    <g class="hs-mouth hs-mouth-o"><ellipse cx="250" cy="378" rx="22" ry="30" fill="#7a0f3b" stroke="${OUT}" stroke-width="8"/></g>
    <g class="hs-mouth hs-mouth-smile"><path d="M206 358 Q250 392 294 358" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/></g>
    <!-- 땀, 반짝이 -->
    <path class="hs-sweat" d="M392 168 Q408 196 396 210 Q380 214 380 198 Q382 186 392 168 Z" fill="#7fd8ff" stroke="${OUT}" stroke-width="5"/>
  </g></g>
    <g class="hs-bow">
      <path d="M250 500 L180 466 L176 540 Z" fill="#ffe14d" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M250 500 L320 466 L324 540 Z" fill="#ffe14d" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
      <path d="M250 500 L180 466 L176 540 Z M250 500 L320 466 L324 540 Z" fill="url(#hsDot)"/>
      <rect x="234" y="484" width="32" height="32" rx="9" fill="#ffe14d" stroke="${OUT}" stroke-width="7"/>
    </g>
  <!-- 왼팔 (화면 왼쪽) -->
  ${arm("hs-l hs-l-down", "M150 520 Q112 600 128 668", glove(128, 676))}
  ${arm("hs-l hs-l-point", "M150 520 Q96 500 38 452", finger(30, 446, -58))}
  ${arm("hs-l hs-l-up", "M150 520 Q104 420 118 318", glove(118, 306))}
  ${arm("hs-l hs-l-chin", "M150 520 Q170 500 210 458", glove(214, 452))}
  ${arm("hs-l hs-l-thumb", "M150 520 Q86 540 92 450", finger(92, 440, 0))}
  ${arm("hs-l hs-l-cheek", "M150 520 Q112 480 150 418", glove(152, 410))}
  <!-- 오른팔 (마이크) -->
  ${arm("hs-r hs-r-mic", "M350 520 Q410 510 356 484", mic(352, 476, -14) + glove(354, 482))}
  ${arm("hs-r hs-r-up", "M350 520 Q404 420 392 320", mic(392, 312, 10) + glove(392, 318))}
  ${arm("hs-r hs-r-cheek", "M350 520 Q388 480 350 418", glove(348, 410))}
  <g class="hs-sparkle" fill="#ffe14d" stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
    <path d="M60 150 l10 -28 l10 28 l28 10 l-28 10 l-10 28 l-10 -28 l-28 -10 z"/>
    <path d="M440 110 l7 -20 l7 20 l20 7 l-20 7 l-7 20 l-7 -20 l-20 -7 z"/>
    <path d="M452 320 l6 -16 l6 16 l16 6 l-16 6 l-6 16 l-6 -16 l-16 -6 z"/>
  </g>
  </g>
</svg>`;

  const CSS = `
.host { width: 100%; height: 100%; overflow: visible; }
.host .hs-all { transform-origin: 250px 720px; animation: hs-bob 2.4s ease-in-out infinite; }
.host .hs-head { transform-origin: 250px 420px; transition: transform .25s; }
.host .hs-brows path { transition: transform .2s; transform-box: fill-box; transform-origin: center; }
.host .hs-pupils { transform: translate(calc(var(--lx, 0) * 12px), calc(var(--ly, 0) * 8px)); transition: transform .15s; }
.host .hs-l, .host .hs-r, .host .hs-eyes, .host .hs-mouth, .host .hs-sweat, .host .hs-sparkle { display: none; }
.host .hs-l-down, .host .hs-r-mic, .host .hs-eyes-open, .host .hs-mouth-grin { display: inline; }
.host.is-blink .hs-eyes-open ellipse { transform: scaleY(.1); transform-box: fill-box; transform-origin: center; }
.host.is-blink .hs-pupils { opacity: 0; }
/* 말하기 */
.host[data-mouth] .hs-mouth { display: none !important; }
.host[data-mouth="open"] .hs-mouth-open, .host[data-mouth="grin"] .hs-mouth-grin, .host[data-mouth="o"] .hs-mouth-o, .host[data-mouth="smile"] .hs-mouth-smile { display: inline !important; }
/* 포즈 */
.host[data-pose="point"] .hs-l-down { display: none; } .host[data-pose="point"] .hs-l-point { display: inline; }
.host[data-pose="point"] .hs-head { transform: rotate(-6deg); }
.host[data-pose="point"] .hs-brow-l { transform: translateY(-8px) rotate(-6deg); }
.host[data-pose="cheer"] .hs-l-down, .host[data-pose="cheer"] .hs-r-mic, .host[data-pose="cheer"] .hs-eyes-open { display: none; }
.host[data-pose="cheer"] .hs-l-up, .host[data-pose="cheer"] .hs-r-up, .host[data-pose="cheer"] .hs-eyes-happy, .host[data-pose="cheer"] .hs-sparkle { display: inline; }
.host[data-pose="cheer"] .hs-all { animation: hs-jump .5s ease-in-out infinite alternate; }
.host[data-pose="cheer"] .hs-brows path { transform: translateY(-10px); }
.host[data-pose="shock"] .hs-l-down, .host[data-pose="shock"] .hs-r-mic, .host[data-pose="shock"] .hs-eyes-open { display: none; }
.host[data-pose="shock"] .hs-l-cheek, .host[data-pose="shock"] .hs-r-cheek, .host[data-pose="shock"] .hs-eyes-shock, .host[data-pose="shock"] .hs-sweat { display: inline; }
.host[data-pose="shock"]:not([data-mouth]) .hs-mouth-grin { display: none; } .host[data-pose="shock"]:not([data-mouth]) .hs-mouth-o { display: inline; }
.host[data-pose="shock"] .hs-brows path { transform: translateY(-22px); }
.host[data-pose="shock"] .hs-all { animation: hs-shake .12s linear 6; }
.host[data-pose="think"] .hs-l-down { display: none; } .host[data-pose="think"] .hs-l-chin { display: inline; }
.host[data-pose="think"] .hs-head { transform: rotate(7deg); }
.host[data-pose="think"] .hs-brow-l { transform: translateY(8px) rotate(8deg); } .host[data-pose="think"] .hs-brow-r { transform: translateY(-8px); }
.host[data-pose="think"]:not([data-mouth]) .hs-mouth-grin { display: none; } .host[data-pose="think"]:not([data-mouth]) .hs-mouth-smile { display: inline; }
.host[data-pose="think"] .hs-pupils { transform: translate(10px, -10px); }
.host[data-pose="wink"] .hs-l-down, .host[data-pose="wink"] .hs-eyes-open { display: none; }
.host[data-pose="wink"] .hs-l-thumb, .host[data-pose="wink"] .hs-eyes-wink, .host[data-pose="wink"] .hs-sparkle { display: inline; }
.host[data-pose="wink"] .hs-head { transform: rotate(-5deg); }
.hop .host .hs-all { animation: hs-hop .35s cubic-bezier(.3,1.6,.5,1); }
@keyframes hs-bob { 50% { transform: translateY(6px) scaleY(.99); } }
@keyframes hs-jump { from { transform: translateY(0); } to { transform: translateY(-22px); } }
@keyframes hs-hop { 0% { transform: translateY(0) scale(1); } 40% { transform: translateY(-26px) scale(1.03, .97); } 100% { transform: none; } }
@keyframes hs-shake { 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
`;
  const POSES = ["idle", "point", "cheer", "shock", "think", "wink"];

  function createHost() {
    if (!document.getElementById("host-css")) { const st = document.createElement("style"); st.id = "host-css"; st.textContent = CSS; document.head.append(st); }
    const wrap = document.createElement("div");
    wrap.className = "host-wrap";
    wrap.innerHTML = SVG;
    const svg = wrap.firstElementChild;
    svg.dataset.pose = "idle";
    let mouthTimer = null; let blinkTimer = null;
    const blink = () => { blinkTimer = setTimeout(() => { svg.classList.add("is-blink"); setTimeout(() => svg.classList.remove("is-blink"), 120); blink(); }, 1800 + Math.random() * 3000); };
    blink();
    return {
      el: wrap,
      pose(name) {
        if (!POSES.includes(name) || svg.dataset.pose === name) return;
        svg.dataset.pose = name;
        wrap.classList.remove("hop"); void wrap.offsetWidth; wrap.classList.add("hop");
      },
      talk(on) {
        clearInterval(mouthTimer);
        if (on) { let i = 0; mouthTimer = setInterval(() => { i += 1; svg.dataset.mouth = ["open", "grin", "open", "o", "grin"][i % 5]; }, 110); } else delete svg.dataset.mouth;
      },
      look(x, y = 0) {
        svg.style.setProperty("--lx", Math.max(-1, Math.min(1, x || 0)).toFixed(3));
        svg.style.setProperty("--ly", Math.max(-1, Math.min(1, y || 0)).toFixed(3));
      },
      destroy() { clearInterval(mouthTimer); clearTimeout(blinkTimer); },
    };
  }
  root.DG = Object.assign(root.DG || {}, { createHost });
})(window);
