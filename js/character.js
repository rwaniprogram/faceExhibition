// 대길: 대길 관상 감정소의 감정사. 이 전시를 위해 새로 그린 오리지널 캐릭터입니다.
// 올백 머리, 굵은 눈썹, 웃음 주름, 이를 다 드러낸 함박웃음, 입가의 복점,
// 남색 정장에 빨간 넥타이와 금색 吉 배지. 오른손엔 돋보기, 왼손엔 감정 도장.
//
// 포즈   idle(기본) · examine(돋보기로 들여다봄) · point(돋보기를 치켜듦) · stamp(도장을 듦)
//        slam(도장을 쾅) · laugh(크게 웃음) · shock(깜짝) · think(갸웃)
// 동작   talk(true/false) 입 움직임 · look(-1..1) 관람객 쪽으로 고개와 눈동자 · 자동 눈 깜빡임 · 숨쉬기
(function (root) {
  "use strict";
  const limb = (cls, d) => `<g class="${cls}"><path d="${d}" class="sleeve-o"/><path d="${d}" class="sleeve"/></g>`;
  const SVG = `
<svg class="dg" viewBox="0 0 520 720" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="감정사 대길">
  <defs>
    <pattern id="dgTone" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2.5" cy="2.5" r="1.6" fill="#000" opacity=".28"/></pattern>
    <clipPath id="dgLens"><circle cx="318" cy="268" r="44"/></clipPath>
  </defs>
  <g class="dg-body">
    <path d="M30 720 C40 610 110 556 260 544 C410 556 480 610 490 720 Z" fill="#1d2a4a" stroke="#111" stroke-width="8" stroke-linejoin="round"/>
    <path d="M30 720 C40 610 110 556 260 544 C410 556 480 610 490 720 Z" fill="url(#dgTone)"/>
    <path d="M196 548 L260 690 L324 548 Z" fill="#fff" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
    <path d="M196 548 L260 690 L214 720 L150 720 L132 600 Z" fill="#16223d" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
    <path d="M324 548 L260 690 L306 720 L370 720 L388 600 Z" fill="#16223d" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
    <path d="M244 566 L276 566 L290 612 L260 712 L230 612 Z" fill="#e03131" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
    <path d="M240 548 L280 548 L274 572 L246 572 Z" fill="#b5212b" stroke="#111" stroke-width="6" stroke-linejoin="round"/>
    <path d="M242 618 L282 594 M240 654 L280 630" stroke="#ffc9c9" stroke-width="5" opacity=".8"/>
    <circle cx="352" cy="628" r="19" fill="#f5c542" stroke="#111" stroke-width="5"/>
    <text x="352" y="638" text-anchor="middle" font-size="24" font-weight="900" fill="#7a4b00" font-family="'Gowun Batang', serif">吉</text>
  </g>
  <path class="dg-neck" d="M216 444 L304 444 L312 556 L208 556 Z" fill="#dc9c6f" stroke="#111" stroke-width="7" stroke-linejoin="round"/>
  <g class="dg-head">
    <ellipse cx="142" cy="300" rx="23" ry="37" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <ellipse cx="378" cy="300" rx="23" ry="37" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <path d="M138 284 Q148 300 140 318 M382 284 Q372 300 380 318" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M150 230 C148 150 200 112 260 112 C320 112 372 150 370 230 L372 330 C370 410 322 462 260 466 C198 462 150 410 148 330 Z" fill="#f1bf93" stroke="#111" stroke-width="8" stroke-linejoin="round"/>
    <path d="M158 342 C166 410 206 452 260 456 C300 454 330 434 350 404 C320 430 290 440 260 440 C214 438 176 404 158 342 Z" fill="#dc9c6f" opacity=".55"/>
    <!-- 머리 -->
    <path d="M136 252 C116 150 168 58 262 56 C354 54 408 128 388 252 C382 206 368 172 340 154 C302 136 220 136 182 154 C156 168 142 208 136 252 Z" fill="#121218" stroke="#111" stroke-width="7" stroke-linejoin="round"/>
    <path d="M148 214 C152 186 164 168 184 158" stroke="#121218" stroke-width="16" stroke-linecap="round"/>
    <path d="M196 90 Q262 64 336 94" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/>
    <path d="M176 118 Q252 92 356 124" stroke="#8a96b8" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M300 74 L322 64 M226 70 L242 62" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <!-- 이마 주름 -->
    <path d="M214 178 Q260 168 306 178 M226 194 Q260 186 294 194" stroke="#c98458" stroke-width="4" fill="none" stroke-linecap="round"/>
    <!-- 눈썹 -->
    <g class="dg-brows">
      <path class="dg-brow-l" d="M166 234 L236 220 L238 240 L170 254 Z" fill="#121218" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
      <path class="dg-brow-r" d="M354 234 L284 220 L282 240 L350 254 Z" fill="#121218" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <!-- 눈: 기본 -->
    <g class="dg-eyes dg-eyes-open">
      <g class="dg-lids">
        <path d="M176 274 Q205 250 234 274" stroke="#111" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="M286 274 Q315 250 344 274" stroke="#111" stroke-width="8" fill="none" stroke-linecap="round"/>
        <g class="dg-pupils"><ellipse cx="205" cy="276" rx="9" ry="8" fill="#111"/><ellipse cx="315" cy="276" rx="9" ry="8" fill="#111"/><circle cx="208" cy="273" r="2.6" fill="#fff"/><circle cx="318" cy="273" r="2.6" fill="#fff"/></g>
        <path d="M184 288 Q205 296 226 288 M294 288 Q315 296 336 288" stroke="#111" stroke-width="4" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <!-- 눈: 크게 웃음 -->
    <g class="dg-eyes dg-eyes-laugh" stroke="#111" stroke-width="8" fill="none" stroke-linecap="round">
      <path d="M178 280 Q205 254 232 280"/><path d="M288 280 Q315 254 342 280"/>
    </g>
    <!-- 눈: 깜짝 -->
    <g class="dg-eyes dg-eyes-shock">
      <ellipse cx="205" cy="272" rx="25" ry="22" fill="#fff" stroke="#111" stroke-width="7"/>
      <ellipse cx="315" cy="272" rx="25" ry="22" fill="#fff" stroke="#111" stroke-width="7"/>
      <g class="dg-pupils"><circle cx="205" cy="273" r="7" fill="#111"/><circle cx="315" cy="273" r="7" fill="#111"/></g>
    </g>
    <!-- 눈가 주름 -->
    <path d="M170 270 L156 262 M172 282 L156 286 M350 270 L364 262 M348 282 L364 286" stroke="#111" stroke-width="4.5" stroke-linecap="round"/>
    <!-- 코 -->
    <path d="M264 252 L246 332 Q262 348 288 336" stroke="#111" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M236 334 Q240 322 250 326 M286 330 Q292 322 298 334" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M270 300 Q276 318 272 330" stroke="#fff" stroke-width="5" opacity=".6" stroke-linecap="round"/>
    <!-- 볼 주름, 홍조 -->
    <path d="M200 316 Q176 360 198 404 M320 316 Q344 360 322 404" stroke="#111" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="180" cy="334" rx="20" ry="10" fill="#ef7d6d" opacity=".5"/>
    <ellipse cx="340" cy="334" rx="20" ry="10" fill="#ef7d6d" opacity=".5"/>
    <!-- 입: 함박웃음 -->
    <g class="dg-mouth dg-mouth-grin">
      <path d="M176 368 Q260 458 344 368 Q260 390 176 368 Z" fill="#fff" stroke="#111" stroke-width="7" stroke-linejoin="round"/>
      <path d="M186 376 Q260 410 334 376" stroke="#111" stroke-width="4" fill="none"/>
      <path d="M206 378 L210 410 M232 386 L232 424 M260 390 L260 430 M288 386 L288 424 M314 378 L310 410" stroke="#111" stroke-width="3.5"/>
    </g>
    <!-- 입: 말하기 -->
    <g class="dg-mouth dg-mouth-open">
      <path d="M182 366 Q260 478 338 366 Q260 384 182 366 Z" fill="#7a1020" stroke="#111" stroke-width="7" stroke-linejoin="round"/>
      <path d="M188 369 Q260 386 332 369 L324 386 Q260 402 196 386 Z" fill="#fff"/>
      <path d="M220 432 Q260 412 300 432 Q260 458 220 432 Z" fill="#e5586b"/>
    </g>
    <!-- 입: 오 -->
    <g class="dg-mouth dg-mouth-o">
      <ellipse cx="260" cy="400" rx="30" ry="36" fill="#7a1020" stroke="#111" stroke-width="7"/>
      <path d="M240 422 Q260 410 280 422 Q260 434 240 422 Z" fill="#e5586b"/>
    </g>
    <circle class="dg-mole" cx="322" cy="424" r="5.5" fill="#3a2418"/>
    <path class="dg-sweat" d="M384 166 Q400 192 384 208 Q368 192 384 166 Z" fill="#a5d8ff" stroke="#111" stroke-width="5"/>
    <g class="dg-sparkle" stroke="#f5c542" stroke-width="7" stroke-linecap="round"><path d="M412 120 L412 150 M397 135 L427 135"/><path d="M110 150 L110 172 M99 161 L121 161"/></g>
  </g>
  <!-- 오른팔(화면 오른쪽) + 돋보기 -->
  <g class="dg-arm dg-r-down">${limb("", "M408 590 Q446 650 452 760")}</g>
  <g class="dg-arm dg-r-examine">
    ${limb("", "M408 590 L478 482 L380 350")}
    <path d="M378 346 L350 304" stroke="#7a4b00" stroke-width="16" stroke-linecap="round"/><path d="M378 346 L350 304" stroke="#c98b3c" stroke-width="9" stroke-linecap="round"/>
    <circle cx="380" cy="350" r="30" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <path d="M360 340 Q380 330 400 340 M358 354 Q378 346 398 354" stroke="#111" stroke-width="4" fill="none"/>
    <g clip-path="url(#dgLens)"><rect x="270" y="220" width="100" height="100" fill="#fff"/><ellipse cx="318" cy="272" rx="30" ry="26" fill="#fff" stroke="#111" stroke-width="6"/><circle class="dg-bigpupil" cx="318" cy="274" r="13" fill="#111"/><circle cx="324" cy="268" r="4" fill="#fff"/></g>
    <circle cx="318" cy="268" r="44" fill="#a5d8ff" opacity=".28"/>
    <circle cx="318" cy="268" r="46" fill="none" stroke="#111" stroke-width="13"/><circle cx="318" cy="268" r="46" fill="none" stroke="#c98b3c" stroke-width="7"/>
    <path d="M292 244 Q300 234 312 232" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>
  <g class="dg-arm dg-r-point">
    ${limb("", "M408 590 L490 480 L466 330")}
    <path d="M466 326 L470 288" stroke="#7a4b00" stroke-width="16" stroke-linecap="round"/><path d="M466 326 L470 288" stroke="#c98b3c" stroke-width="9" stroke-linecap="round"/>
    <circle cx="472" cy="236" r="46" fill="#a5d8ff" opacity=".45"/>
    <circle cx="472" cy="236" r="46" fill="none" stroke="#111" stroke-width="13"/><circle cx="472" cy="236" r="46" fill="none" stroke="#c98b3c" stroke-width="7"/>
    <path d="M446 212 Q454 202 466 200" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="466" cy="330" r="30" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <path d="M446 322 Q466 312 486 322 M444 336 Q464 328 484 336" stroke="#111" stroke-width="4" fill="none"/>
  </g>
  <!-- 왼팔(화면 왼쪽) + 도장 -->
  <g class="dg-arm dg-l-down">${limb("", "M112 590 Q74 650 68 760")}</g>
  <g class="dg-arm dg-l-stamp">
    ${limb("", "M112 590 L40 480 L118 374")}
    <rect x="98" y="384" width="40" height="52" rx="6" fill="#c98b3c" stroke="#111" stroke-width="6"/>
    <rect x="92" y="432" width="52" height="18" rx="4" fill="#e03131" stroke="#111" stroke-width="6"/>
    <circle cx="118" cy="372" r="30" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <path d="M98 364 Q118 354 138 364 M96 378 Q116 370 136 378" stroke="#111" stroke-width="4" fill="none"/>
  </g>
  <g class="dg-arm dg-l-slam">
    ${limb("", "M112 590 L24 560 L60 470")}
    <rect x="40" y="480" width="40" height="52" rx="6" fill="#c98b3c" stroke="#111" stroke-width="6"/>
    <rect x="34" y="528" width="52" height="18" rx="4" fill="#e03131" stroke="#111" stroke-width="6"/>
    <circle cx="60" cy="468" r="30" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <path d="M10 560 L-20 580 M18 586 L-12 616 M44 590 L36 626" stroke="#111" stroke-width="6" stroke-linecap="round"/>
  </g>
  <g class="dg-arm dg-l-thumb">
    ${limb("", "M112 590 L44 490 L124 428")}
    <circle cx="126" cy="430" r="32" fill="#f1bf93" stroke="#111" stroke-width="7"/>
    <path d="M118 402 Q114 360 132 356 Q146 356 142 400" fill="#f1bf93" stroke="#111" stroke-width="7" stroke-linejoin="round"/>
    <path d="M104 424 L146 424 M104 440 L146 440" stroke="#111" stroke-width="4"/>
  </g>
</svg>`;

  const POSES = ["idle", "examine", "point", "stamp", "slam", "laugh", "shock", "think"];

  function createCharacter() {
    const wrap = document.createElement("div");
    wrap.className = "dg-wrap";
    wrap.innerHTML = SVG;
    const svg = wrap.firstElementChild;
    svg.dataset.pose = "idle";
    let mouthTimer = null; let blinkTimer = null;
    const blink = () => {
      blinkTimer = setTimeout(() => { svg.classList.add("is-blink"); setTimeout(() => svg.classList.remove("is-blink"), 130); blink(); }, 2200 + Math.random() * 3200);
    };
    blink();
    return {
      el: wrap,
      pose(name) {
        if (!POSES.includes(name) || svg.dataset.pose === name) return;
        svg.dataset.pose = name;
        wrap.classList.remove("hop"); void wrap.offsetWidth; wrap.classList.add("hop");
      },
      /** 도장 쾅: 들었다가 내려찍음. 다 찍으면 resolve */
      slam() {
        return new Promise((resolve) => {
          svg.dataset.pose = "stamp";
          setTimeout(() => { svg.dataset.pose = "slam"; wrap.classList.remove("shake"); void wrap.offsetWidth; wrap.classList.add("shake"); resolve(); }, 380);
          setTimeout(() => { svg.dataset.pose = "laugh"; }, 1100);
        });
      },
      talk(on) {
        clearInterval(mouthTimer);
        svg.classList.toggle("is-talking", !!on);
        if (on) {
          let i = 0;
          mouthTimer = setInterval(() => { i += 1; svg.dataset.mouth = ["open", "grin", "open", "o"][i % 4]; }, 120);
        } else delete svg.dataset.mouth;
      },
      look(x, y = 0) {
        svg.style.setProperty("--lx", Math.max(-1, Math.min(1, x || 0)).toFixed(3));
        svg.style.setProperty("--ly", Math.max(-1, Math.min(1, y || 0)).toFixed(3));
      },
      destroy() { clearInterval(mouthTimer); clearTimeout(blinkTimer); },
    };
  }
  root.DG = Object.assign(root.DG || {}, { createCharacter });
})(window);
