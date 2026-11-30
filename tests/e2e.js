// 화면 전체를 끝까지 돌려 보는 테스트 (Playwright 필요)
//   python3 -m http.server 8765  을 켜 둔 뒤
//   node tests/e2e.js sample          : 카메라 없이 예시 얼굴로
//   node tests/e2e.js cam face.y4m    : 가짜 카메라 영상(y4m)으로 실제 얼굴 인식까지
// 장면마다 화면을 찍어 tests/shots_* 에 저장합니다.
const { chromium } = require('playwright');
const fs = require('fs');
const mode = process.argv[2] || 'sample';
(async () => {
  const args = mode === 'cam'
    ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + require('path').resolve(process.argv[3] || 'face.y4m'), '--enable-unsafe-swiftshader']
    : [];
  const b = await chromium.launch({ args });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, permissions: ['camera'] });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  const url = 'http://localhost:8765/' + (mode === 'cam' ? '?relax=1' : '?sample=1');
  await pg.goto(url);
  const dir = __dirname + '/shots_' + mode + '_' + Date.now();
  fs.mkdirSync(dir, { recursive: true });
  let last = '', n = 0, ticks = 0;
  const t0 = Date.now();
  await pg.waitForTimeout(3000);
  await pg.screenshot({ path: `${dir}/00_boot.png` });
  await pg.$eval('.start .go', (b) => b.click());
  while (Date.now() - t0 < 240000) {
    const sc = await pg.$eval('#stage', (e) => e.dataset.scene);
    if (sc !== last) {
      last = sc; await pg.waitForTimeout(600);
      await pg.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_${sc}.png` });
      console.log(((Date.now() - t0) / 1000) | 0, 's scene', sc);
    }
    if (++ticks % 6 === 0 && ['read','closing','shoot','ponder','hello'].includes(sc)) {
      await pg.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_${sc}_x.png` });
    }
    const choices = await pg.$$('.choices button');
    if (choices.length && sc !== 'card') {
      await pg.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_choices.png` });
      await choices[0].evaluate((b) => b.click());
    }
    if (sc === 'card') {
      await pg.waitForTimeout(2500);
      await pg.screenshot({ path: `${dir}/${String(++n).padStart(2, '0')}_done2.png` });
      console.log('CERT', await pg.evaluate(() => { const c = document.querySelector('.card'); return [c.scrollHeight, c.clientHeight, c.innerText]; }));
      break;
    }
    if (sc !== 'shoot') await pg.keyboard.press('Space');
    await pg.waitForTimeout(700);
  }
  const txt = await pg.$eval('#stage', (e) => e.innerText.slice(0, 4000)).catch(() => '');
  fs.writeFileSync(dir + '/text.txt', txt);
  console.log('DIR', dir);
  console.log('ERRS', errs.slice(0, 20).join('\n'));
  await b.close();
})();
