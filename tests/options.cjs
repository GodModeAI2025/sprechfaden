// Supplementary scenarios for the unpacked delivery. No live cloud requests.
const { chromium, webkit } = require('../.work/node_modules/playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path'),
  assert = require('node:assert/strict');
const root = path.resolve(process.env.ROOT || '.work/unpacked/Sprechfaden');
async function run(engine, file) {
  const browser = await engine.launch({
    args:
      engine === chromium
        ? [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
            '--use-file-for-fake-audio-capture=' + path.resolve('.work/probe.wav'),
            '--enable-experimental-web-platform-features',
          ]
        : [],
  });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, offline: true });
    const p = await ctx.newPage();
    p.setDefaultTimeout(7000);
    const net = [],
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) net.push(req.url());
    });
    const click = async (a) =>
      p
        .locator('[data-act="' + a + '"]:visible')
        .first()
        .click();
    await p.addInitScript(() => {
      // Deliberate test doubles. These never open a real provider or a real share sheet.
      Object.defineProperty(navigator, 'share', {
        value: async (d) => {
          window.sharePayload = d;
        },
      });
      class SpeechStub {
        start() {
          const entry = [{ transcript: 'Lokaler Test der Browseranbindung' }];
          entry.isFinal = true;
          this.onresult({ resultIndex: 0, results: [entry] });
        }
        stop() {}
      }
      Object.defineProperty(window, 'SpeechRecognition', { value: SpeechStub });
    });
    await p.goto(pathToFileURL(file).href);
    await p.locator('.studio').waitFor();
    await click('show');
    await click('models');
    await p.locator('#language').selectOption('en');
    await p.locator('strong', { hasText: 'small-en' }).waitFor();
    const choose = async (action, filename) => {
      const [dialog] = await Promise.all([p.waitForEvent('filechooser'), click(action)]);
      await dialog.setFiles(filename);
    };
    await choose('install', '.work/en.zip');
    await p.locator('[data-act=forget]').waitFor({ timeout: 40000 });
    await click('close');
    await choose('import', '.work/english.wav');
    await click('transcribe');
    await click('recognize');
    await click('close');
    assert.equal(await p.locator('.entry').count(), 0);
    await click('transcribe');
    await click('recognize');
    await p.locator('.entry').first().waitFor({ timeout: 45000 });
    const text = (await p.locator('.entry .text').allTextContents()).join(' ');
    console.log(engine.name(), path.basename(file), 'EN', text);
    assert.match(text, /morning|meeting|ten/i);
    await click('from');
    await p.locator('#taskTitle').fill('Reservieren');
    await p.locator('#priority').fill('5');
    await click('itemSave');
    assert(await p.locator('dialog').isVisible());
    await p.locator('#priority').fill('1');
    await click('itemSave');
    await click('analysis');
    await p.locator('[data-prop=false] [data-act=item]').first().click();
    await click('itemDelete');
    assert.equal(await p.locator('[data-prop=false]').count(), 0);
    await p.locator('[data-type=decision][data-act=item]').click();
    await p.locator('#taskTitle').fill('Freitag');
    await click('itemSave');
    await click('export');
    await click('share');
    assert.match(await p.evaluate(() => window.sharePayload.text), /Freitag/);
    await click('close');
    await p.locator('[data-act=home]:visible').first().click();
    await p.evaluate(() => {
      const data = new DataTransfer();
      data.items.add(new File(['Ein Text mit <img src=x>'], 'Ablegen.txt', { type: 'text/plain' }));
      document.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true }));
    });
    await p.locator('#title').waitFor();
    assert.equal(await p.locator('.entry img').count(), 0);
    await click('home');
    if (engine === chromium) {
      await click('consent');
      await p.locator('#agree').check();
      await p.locator('#speech').check();
      await click('start');
      await p.locator('#liveText').filter({ hasText: 'Browseranbindung' }).waitFor();
      await p.waitForTimeout(1250);
      await click('stop');
      await p.locator('.text').first().waitFor();
      assert.match(await p.locator('.text').first().inputValue(), /Browseranbindung/);
      await click('home');
    }
    await p.evaluate(() =>
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: () => Promise.reject(Error('denied')) },
      }),
    );
    await click('consent');
    await p.locator('#agree').check();
    await click('start');
    await p.locator('#toast').filter({ hasText: 'Kein Mikrofonzugriff' }).waitFor();
    assert(await p.locator('.studio').isVisible());
    await p.evaluate(() => Object.defineProperty(window, 'indexedDB', { value: null, configurable: true }));
    await p.addInitScript(() =>
      Object.defineProperty(window, 'indexedDB', { value: null, configurable: true }),
    );
    await p.reload();
    await p.locator('#notice').filter({ hasText: 'Speicher gesperrt' }).waitFor();
    await click('demo');
    await p.locator('.text').first().waitFor();
    assert.deepEqual(errors, []);
    assert.deepEqual(net, []);
    console.log(engine.name(), path.basename(file), 'offline Optionen PASS');
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const engine of [chromium, webkit]) await run(engine, path.join(root, 'index.html'));
  await run(webkit, path.resolve('Ausgabe/Sprechfaden.html'));
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
