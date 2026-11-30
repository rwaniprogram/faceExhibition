// 진행자 캐릭터: 관상 박사. 이 전시를 위해 새로 그린 오리지널 캐릭터입니다.
// 넘긴 올백 머리, 이마의 진찰용 반사경, 동그란 안경, 이를 다 드러낸 함박웃음과 깊은 웃음 주름,
// 흰 가운 속 흰 셔츠와 분홍 넥타이, 목에 건 청진기. 책상 뒤에 앉아 있어 가슴 위까지만 보입니다(책상은 app.js).
//
// 포즈  idle(함박웃음) · point(눈썹 번쩍, 살짝 앞으로) · cheer(활짝) · shock(깜짝, 살짝 뒤로) · think(갸웃) · wink(윙크)
// 동작  talk(true/false) 입이 부드럽게 열렸다 닫힘 · look(x, y) 눈동자와 고개 · 자동 깜빡임
// 모든 포즈 전환은 같은 감속 곡선으로 0.3~0.6초에 걸쳐 이어지고, 튕기거나 흔들리지 않습니다.
//
// 저작권자에게 허락받은 그림을 쓰려면 index.html에서 window.HOST_IMAGE = "그림 파일 주소"를 정하세요.
// 그러면 이 그림 대신 그 그림이 같은 움직임(숨쉬기, 깜짝 흔들림, 말할 때 들썩임)으로 나옵니다.
(function (root) {
  "use strict";
  const OUT = "#1d1a2e"; const SKIN = "#eeb08a"; const SKIN_D = "#d38d66"; const HAIR = "#17151f";

  const SVG = `
<svg class="host" viewBox="0 0 600 760" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="관상 박사">
  <g class="hs-all"><g class="hs-lean">
  <g class="hs-body">
    <path d="M40 760 C50 640 140 572 300 562 C460 572 550 640 560 760 Z" fill="#f5f6fb" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M232 566 L300 690 L368 566 Z" fill="#fff" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M232 566 L300 690 L262 760 L196 760 L168 610 Z" fill="#e7e9f3" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M368 566 L300 690 L338 760 L404 760 L432 610 Z" fill="#e7e9f3" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M286 588 L314 588 L326 624 L300 742 L274 624 Z" fill="#ff8fb3" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M282 570 L318 570 L314 592 L286 592 Z" fill="#f06b98" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M232 566 L266 600 L282 568 M368 566 L334 600 L318 568" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M214 566 C196 640 236 702 300 704 C364 702 404 640 386 566" stroke="#3b3f52" stroke-width="11" fill="none" stroke-linecap="round"/>
    <circle cx="300" cy="712" r="20" fill="#c9d0de" stroke="${OUT}" stroke-width="6"/><circle cx="300" cy="712" r="8" fill="#8e97ab"/>
    <path d="M392 620 L470 620" stroke="#5bc3f0" stroke-width="10" stroke-linecap="round"/><path d="M400 640 L470 640" stroke="#f2577c" stroke-width="10" stroke-linecap="round"/>
  </g>
  <path d="M248 470 L352 470 L360 572 L240 572 Z" fill="${SKIN_D}" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
  <g class="hs-look"><g class="hs-head">
    <ellipse cx="164" cy="300" rx="25" ry="42" fill="${SKIN}" stroke="${OUT}" stroke-width="8"/>
    <ellipse cx="436" cy="300" rx="25" ry="42" fill="${SKIN}" stroke="${OUT}" stroke-width="8"/>
    <path d="M160 284 Q172 300 162 320 M440 284 Q428 300 438 320" stroke="${OUT}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M172 250 C172 150 232 104 300 104 C368 104 428 150 428 250 L432 330 C432 424 382 500 300 506 C218 500 168 424 168 330 Z" fill="${SKIN}" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>
    <path d="M178 352 C190 430 236 482 300 488 C350 484 386 456 408 414 C380 446 346 462 300 464 C246 462 200 420 178 352 Z" fill="${SKIN_D}" opacity=".45"/>
    <path d="M170 250 C150 144 210 70 300 64 C392 70 452 144 430 250 C424 196 408 166 378 150 C338 132 262 132 222 150 C192 166 176 196 170 250 Z" fill="${HAIR}" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M222 92 C258 78 300 76 336 84 M206 116 C250 100 320 98 380 114 M236 136 C270 126 330 126 362 136" stroke="#5a5470" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M250 80 C280 72 320 72 348 80" stroke="#9c97b5" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M174 236 L178 290 M426 236 L422 290" stroke="${HAIR}" stroke-width="14" stroke-linecap="round"/>
    <path d="M176 190 C230 160 370 160 424 190" stroke="#3b3f52" stroke-width="12" fill="none" stroke-linecap="round"/>
    <g class="hs-mirror"><circle cx="300" cy="168" r="38" fill="#dfe5f0" stroke="${OUT}" stroke-width="7"/><circle cx="300" cy="168" r="27" fill="#f6f9ff"/><circle cx="300" cy="168" r="8" fill="#3b3f52"/><path d="M280 150 Q290 142 302 142" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/></g>
    <path d="M238 214 Q270 206 300 212 Q330 206 362 214" stroke="${SKIN_D}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g class="hs-brows">
      <path class="hs-brow-l" d="M200 232 Q236 210 272 226" stroke="${HAIR}" stroke-width="17" fill="none" stroke-linecap="round"/>
      <path class="hs-brow-r" d="M328 226 Q364 210 400 232" stroke="${HAIR}" stroke-width="17" fill="none" stroke-linecap="round"/>
    </g>
    <g class="hs-eyes hs-eyes-happy"><path d="M214 278 Q240 254 266 278 M334 278 Q360 254 386 278" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/></g>
    <g class="hs-eyes hs-eyes-open">
      <ellipse class="hs-eyeball" cx="240" cy="274" rx="20" ry="18" fill="#fff" stroke="${OUT}" stroke-width="6"/><ellipse class="hs-eyeball" cx="360" cy="274" rx="20" ry="18" fill="#fff" stroke="${OUT}" stroke-width="6"/>
      <g class="hs-pupils"><circle cx="242" cy="276" r="9" fill="${OUT}"/><circle cx="362" cy="276" r="9" fill="${OUT}"/><circle cx="245" cy="272" r="3" fill="#fff"/><circle cx="365" cy="272" r="3" fill="#fff"/></g>
    </g>
    <g class="hs-eyes hs-eyes-shock"><circle cx="240" cy="272" r="27" fill="#fff" stroke="${OUT}" stroke-width="6"/><circle cx="360" cy="272" r="27" fill="#fff" stroke="${OUT}" stroke-width="6"/><circle cx="240" cy="274" r="6" fill="${OUT}"/><circle cx="360" cy="274" r="6" fill="${OUT}"/></g>
    <g class="hs-eyes hs-eyes-wink">
      <path d="M214 278 Q240 254 266 278" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <ellipse cx="360" cy="274" rx="20" ry="18" fill="#fff" stroke="${OUT}" stroke-width="6"/><circle cx="362" cy="276" r="9" fill="${OUT}"/><circle cx="365" cy="272" r="3" fill="#fff"/>
    </g>
    <path d="M188 268 L172 262 M188 280 L170 282 M190 292 L176 300 M412 268 L428 262 M412 280 L430 282 M410 292 L424 300" stroke="${SKIN_D}" stroke-width="5" stroke-linecap="round"/>
    <g class="hs-glasses" fill="none" stroke="${OUT}" stroke-width="7">
      <circle cx="240" cy="272" r="40" fill="rgba(200,230,255,.18)"/><circle cx="360" cy="272" r="40" fill="rgba(200,230,255,.18)"/>
      <path d="M280 268 Q300 256 320 268 M200 264 L172 254 M400 264 L428 254"/>
      <path d="M216 246 Q226 238 238 238 M336 246 Q346 238 358 238" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path d="M292 272 Q284 326 266 344 Q284 362 300 356 Q316 362 334 344 Q316 326 308 272" fill="${SKIN}" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M280 346 Q288 352 292 346 M308 346 Q312 352 320 346" stroke="${OUT}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path class="hs-folds" d="M258 340 Q222 372 230 420 M342 340 Q378 372 370 420" stroke="${SKIN_D}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="200" cy="350" rx="26" ry="14" fill="#f07f86" opacity=".35"/><ellipse cx="400" cy="350" rx="26" ry="14" fill="#f07f86" opacity=".35"/>
    <g class="hs-mouth hs-mouth-grin">
      <path d="M220 384 Q300 410 380 384 Q368 456 300 462 Q232 456 220 384 Z" fill="#5a1426" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
      <path d="M228 390 Q300 414 372 390 L366 420 Q300 436 234 420 Z" fill="#fff"/>
      <path d="M250 398 L252 426 M272 404 L273 430 M300 407 L300 432 M328 404 L327 430 M350 398 L348 426" stroke="#c9c2c9" stroke-width="3"/>
      <path d="M244 438 Q300 452 356 438 L348 452 Q300 462 252 452 Z" fill="#fff"/>
      <path d="M270 442 L270 456 M300 447 L300 460 M330 442 L330 456" stroke="#c9c2c9" stroke-width="3"/>
    </g>
    <g class="hs-mouth hs-mouth-open">
      <path d="M224 384 Q300 406 376 384 Q370 484 300 492 Q230 484 224 384 Z" fill="#5a1426" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
      <path d="M232 390 Q300 410 368 390 L362 416 Q300 430 238 416 Z" fill="#fff"/>
      <path d="M256 398 L258 422 M300 405 L300 428 M344 398 L342 422" stroke="#c9c2c9" stroke-width="3"/>
      <ellipse cx="300" cy="468" rx="40" ry="16" fill="#e8607a"/>
    </g>
    <g class="hs-talk">
      <path d="M224 384 Q300 406 376 384 Q370 484 300 492 Q230 484 224 384 Z" fill="#5a1426" stroke="${OUT}" stroke-width="8" stroke-linejoin="round"/>
      <ellipse cx="300" cy="468" rx="40" ry="16" fill="#e8607a"/>
    </g>
    <g class="hs-talk-top"><path d="M226 384 Q300 406 374 384 L370 412 Q300 428 230 412 Z" fill="#fff" stroke="${OUT}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M256 394 L258 418 M300 401 L300 424 M344 394 L342 418" stroke="#c9c2c9" stroke-width="3"/></g>
    <g class="hs-mouth hs-mouth-o"><ellipse cx="300" cy="430" rx="30" ry="38" fill="#5a1426" stroke="${OUT}" stroke-width="8"/><ellipse cx="300" cy="450" rx="16" ry="9" fill="#e8607a"/></g>
    <g class="hs-mouth hs-mouth-smirk"><path d="M236 418 Q300 444 366 404" stroke="${OUT}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M362 396 L374 410" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M290 482 Q300 490 310 482" stroke="${SKIN_D}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path class="hs-sweat" d="M440 176 Q458 206 446 222 Q428 226 428 208 Q430 194 440 176 Z" fill="#8fdcff" stroke="${OUT}" stroke-width="5"/>
  </g></g>
  <g class="hs-sparkle" fill="#ffe14d" stroke="${OUT}" stroke-width="5" stroke-linejoin="round">
    <path d="M60 210 l10 -28 l10 28 l28 10 l-28 10 l-10 28 l-10 -28 l-28 -10 z"/>
    <path d="M520 130 l8 -22 l8 22 l22 8 l-22 8 l-8 22 l-8 -22 l-22 -8 z"/>
    <path d="M536 380 l6 -16 l6 16 l16 6 l-16 6 l-6 16 l-6 -16 l-16 -6 z"/>
  </g>
  </g></g>
</svg>`;

  const CSS = `
.host { width: 100%; height: 100%; overflow: hidden; --e: cubic-bezier(.22,.61,.36,1); --eio: cubic-bezier(.45,0,.25,1); }
.host * { transform-box: view-box; }
.host .hs-all { transform-origin: 300px 760px; animation: hs-breathe 4.2s var(--eio) infinite; }
.host .hs-lean { transform-origin: 300px 760px; transition: transform .6s var(--e); }
.host .hs-look { transform-origin: 300px 500px; transform: translate(calc(var(--lx, 0) * 6px), calc(var(--ly, 0) * 4px)) rotate(calc(var(--lx, 0) * 2deg)); transition: transform .5s var(--e); }
.host .hs-head { transform-origin: 300px 500px; transition: transform .6s var(--e); }
.host .hs-brows path { transition: transform .4s var(--e); transform-box: fill-box; transform-origin: center; }
.host .hs-pupils { transform: translate(calc(var(--lx, 0) * 6px), calc(var(--ly, 0) * 4px)); transition: transform .35s var(--e); }
.host .hs-glasses, .host .hs-mirror { transition: transform .45s var(--e); }
.host .hs-eyes, .host .hs-mouth, .host .hs-sweat, .host .hs-sparkle, .host .hs-talk, .host .hs-talk-top { opacity: 0; transition: opacity .18s var(--e); }
.host .hs-sparkle, .host .hs-sweat { transition: opacity .4s var(--e), transform .6s var(--e); }
.host .hs-eyes-happy, .host .hs-mouth-grin { opacity: 1; }
.host .hs-eyeball { transition: transform .08s linear; transform-box: fill-box; transform-origin: center; }
.host.is-blink .hs-eyeball { transform: scaleY(.1); }
.host.is-blink .hs-pupils { opacity: 0; }
.host .hs-talk { transform-origin: 300px 388px; transform: scaleY(var(--mo, .2)); transition: opacity .12s var(--e); }
.host.talking .hs-mouth { opacity: 0 !important; transition-duration: .08s; }
.host.talking .hs-talk, .host.talking .hs-talk-top { opacity: 1; transition-duration: .08s; }
.host[data-pose="idle"] .hs-head { animation: hs-nod 6s var(--eio) infinite; }
.host[data-pose="point"] .hs-lean { transform: translateY(-6px) scale(1.015); }
.host[data-pose="point"] .hs-brow-l { transform: translateY(-8px) rotate(-5deg); } .host[data-pose="point"] .hs-brow-r { transform: translateY(-8px) rotate(5deg); }
.host[data-pose="point"] .hs-head { transform: rotate(2deg); }
.host[data-pose="cheer"] .hs-sparkle { opacity: 1; }
.host[data-pose="cheer"] .hs-brows path { transform: translateY(-10px); }
.host[data-pose="cheer"] .hs-lean { transform: translateY(-8px); }
.host[data-pose="cheer"] .hs-head { transform: rotate(-2deg); }
.host[data-pose="shock"] .hs-eyes-happy { opacity: 0; } .host[data-pose="shock"] .hs-eyes-shock, .host[data-pose="shock"] .hs-sweat { opacity: 1; }
.host[data-pose="shock"] .hs-mouth-grin { opacity: 0; } .host[data-pose="shock"] .hs-mouth-o { opacity: 1; }
.host[data-pose="shock"] .hs-brows path { transform: translateY(-20px); }
.host[data-pose="shock"] .hs-glasses { transform: translateY(-12px); }
.host[data-pose="shock"] .hs-mirror { transform: translateY(-8px); }
.host[data-pose="shock"] .hs-lean { transform: translateY(-14px) scale(.985); transition-duration: .35s; }
.host[data-pose="think"] .hs-eyes-happy { opacity: 0; } .host[data-pose="think"] .hs-eyes-open { opacity: 1; }
.host[data-pose="think"] .hs-mouth-grin { opacity: 0; } .host[data-pose="think"] .hs-mouth-smirk { opacity: 1; }
.host[data-pose="think"] .hs-head { transform: rotate(-6deg); }
.host[data-pose="think"] .hs-brow-r { transform: translateY(-12px) rotate(8deg); } .host[data-pose="think"] .hs-brow-l { transform: translateY(4px); }
.host[data-pose="think"] .hs-pupils { transform: translate(8px, -6px); }
.host[data-pose="wink"] .hs-eyes-happy { opacity: 0; } .host[data-pose="wink"] .hs-eyes-wink, .host[data-pose="wink"] .hs-sparkle { opacity: 1; }
.host[data-pose="wink"] .hs-head { transform: rotate(5deg); }
@keyframes hs-breathe { 0%, 100% { transform: none; } 50% { transform: translateY(3px) scale(1.003, .997); } }
@keyframes hs-nod { 0%, 100% { transform: rotate(0); } 35% { transform: rotate(1.2deg) translateY(2px); } 70% { transform: rotate(-1deg); } }
.host-img { width: 100%; height: 100%; object-fit: contain; object-position: bottom; transform-origin: 50% 100%; animation: hs-breathe 4.2s cubic-bezier(.45,0,.25,1) infinite; transition: transform .5s cubic-bezier(.22,.61,.36,1); }
.host-img[data-pose="shock"] { animation: none; transform: translateY(-1.2%) scale(.99); }
.host-img[data-pose="cheer"], .host-img[data-pose="point"] { animation: none; transform: translateY(-.8%); }
.host-img.talking { animation: hs-talk .32s cubic-bezier(.45,0,.25,1) infinite alternate; }
@keyframes hs-talk { to { transform: translateY(-3px); } }
`;
  const POSES = ["idle", "point", "cheer", "shock", "think", "wink"];

  function createHost() {
    if (!document.getElementById("host-css")) { const st = document.createElement("style"); st.id = "host-css"; st.textContent = CSS; document.head.append(st); }
    const wrap = document.createElement("div");
    wrap.className = "host-wrap";
    if (root.HOST_IMAGE) { const img = document.createElement("img"); img.className = "host-img"; img.src = root.HOST_IMAGE; img.alt = "진행자"; wrap.append(img); } else wrap.innerHTML = SVG;
    const el = wrap.firstElementChild;
    el.dataset.pose = "idle";
    let mouthTimer = null; let blinkTimer = null;
    const blink = () => { blinkTimer = setTimeout(() => { el.classList.add("is-blink"); setTimeout(() => el.classList.remove("is-blink"), 120); blink(); }, 2200 + Math.random() * 3000); };
    blink();
    return {
      el: wrap,
      pose(name) {
        if (!POSES.includes(name) || el.dataset.pose === name) return;
        el.dataset.pose = name;
      },
      talk(on) {
        // 말하는 동안 입(턱)을 목표 높이로 부드럽게 따라가게 합니다. 목표는 음절처럼 0.08~0.16초마다 바뀝니다.
        cancelAnimationFrame(mouthTimer);
        el.classList.toggle("talking", !!on);
        if (!on) return;
        let mo = 0.3; let goal = 0.8; let next = 0;
        const step = (now) => {
          if (now > next) { goal = Math.random() < 0.18 ? 0.15 : 0.35 + Math.random() * 0.65; next = now + 80 + Math.random() * 80; }
          mo += (goal - mo) * 0.32;
          el.style.setProperty("--mo", mo.toFixed(3));
          mouthTimer = requestAnimationFrame(step);
        };
        mouthTimer = requestAnimationFrame(step);
      },
      look(x, y = 0) {
        el.style.setProperty("--lx", Math.max(-1, Math.min(1, x || 0)).toFixed(3));
        el.style.setProperty("--ly", Math.max(-1, Math.min(1, y || 0)).toFixed(3));
      },
      destroy() { cancelAnimationFrame(mouthTimer); clearTimeout(blinkTimer); },
    };
  }
  root.DG = Object.assign(root.DG || {}, { createHost });
})(window);
