// Run against an npm run build served on localhost or HTTPS with a fresh Chrome context.
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const base = process.env.TEST_URL || 'http://127.0.0.1:4173/guitar-path/';
  const context = await chromium.launchPersistentContext('', {
    headless: true,
    ...devices['Pixel 5'],
    reducedMotion: 'reduce',
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  });
  try {
    const page = context.pages()[0] || (await context.newPage());
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (resp) => {
      if (resp.status() >= 400) errors.push(resp.url());
    });
    await page.goto(base);
    await page.locator('.offline-label.ready').waitFor();
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const cdp = await context.newCDPSession(page);
    const { manifestUrl, url, errors: manifestErrors } = await cdp.send('Page.getAppManifest');
    assert.equal(url || manifestUrl, base + 'manifest.webmanifest');
    assert.deepEqual(manifestErrors, []);
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
    await page.locator('.member').click();
    assert.equal(await page.locator('#preferences').isVisible(), true);
    assert.equal(await page.locator('[data-awake]').isChecked(), true);
    await page.locator('[data-close]:visible').click();
    console.log('PASS · Manifest, installation criteria, active service worker');
    await context.setOffline(true);
    const response = await page.reload();
    assert.ok(response.fromServiceWorker());
    await page.locator('.home').waitFor();
    const online = await page.evaluate(() =>
      fetch('./sw.js?network-check', { cache: 'no-store' }).then(
        () => true,
        () => false,
      ),
    );
    assert.equal(online, false, 'Uncached request must fail');
    const loopURL = base + '?session=block-01-week-01-session-06&play=sweet-child-target-thirds';
    await page.goto(loopURL);
    await page.locator('#pulse').waitFor();
    await page.locator('.step-info').click();
    const wakeStatus = await page.locator('[data-lock-state]').textContent();
    console.log('Screen ·', wakeStatus);
    await page.locator('[data-awake]').uncheck();
    await page.locator('#parts [data-close]').click();
    await page.locator('#fullscreen').click();
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.locator('[data-rate=comfortable]').click();
    await page.locator('[rel=next]').click();
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), true);
    await page.locator('.return').click();
    await page.waitForFunction(() => !document.fullscreenElement);
    await page.locator('#session-note').fill('Prueba offline 🎸');
    await page.reload();
    await page.locator('#session-title').waitFor();
    assert.equal(await page.locator('#session-note').inputValue(), 'Prueba offline 🎸');
    assert.equal(await page.locator('#state-sweet-child-target-thirds').inputValue(), 'comfortable');
    await page.goto(base + '?session=block-01-week-01-session-03&play=change-third');
    await page.locator('#reveal').click();
    await page.locator('[data-shape="1"]').click();
    assert.equal(await page.locator('.third').textContent(), 'F');
    assert.equal(await page.locator('#audio-warning').textContent(), '');
    console.log('PASS · Offline start, deep links, fullscreen, notes, status, fretboard');
    await page.evaluate(() => localStorage.setItem('guitar-path:tempo:v1', '156'));
    await page.goto(loopURL);
    await page.locator('.step-info').click();
    assert.equal(await page.locator('[data-awake]').isChecked(), false);
    await page.locator('[data-awake]').check();
    await page.locator('#parts [data-close]').click();
    await page.locator('#repeat').click();
    await page.locator('#pulse').click();
    for (const n of [4, 3, 2, 1])
      await page.waitForFunction((n) => document.querySelector('.count-digit')?.textContent === String(n), n);
    await page.locator('[data-bar="0"] .beat-on').waitFor();
    assert.equal(await page.locator('#audio-warning').textContent(), '');
    await page.locator('#audio').click();
    await page.locator('#audio').click();
    await page.waitForFunction(() => document.querySelector('#round').textContent.includes('2 de 2'));
    await page.locator('[data-bar="3"]').click();
    await page.waitForFunction(() => document.querySelector('#round').textContent.includes('1 de 2'));
    assert.equal(await page.locator('#pulse').getAttribute('aria-label'), 'Pausar pulso');
    await page.locator('#pulse').click();
    await page.locator('#intro-beats').click();
    await page.locator('#repeat').click();
    await page.locator('#restart').click();
    await page.reload();
    await page.locator('#pulse').waitFor();
    for (const id of ['intro-beats', 'repeat'])
      assert.equal(await page.locator('#' + id).getAttribute('aria-pressed'), 'false');
    await page.locator('#pulse').click();
    await page.locator('.beat-seq i:nth-child(2).beat-on').waitFor({ timeout: 1450 });
    await page.setViewportSize({ width: 820, height: 375 });
    const box = await page.locator('#pulse').boundingBox();
    assert.ok(box.y + box.height <= 375);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.waitForFunction(() => document.querySelector('#round').textContent.includes('2 de 2'));
    await page.locator('[data-bar="3"]').click();
    await page.waitForFunction(() => document.querySelector('#round').textContent === 'Vueltas completas');
    assert.equal(await page.locator('#pulse').getAttribute('aria-label'), 'Iniciar pulso');
    assert.deepEqual(errors, []);
    console.log('PASS · Count-in, repeating cycle, sound, landscape, preferences and natural stop');
  } finally {
    await context.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
