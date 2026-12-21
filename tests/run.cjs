// Run from the project directory with Playwright available under .work.
const pw = require('../.work/node_modules/playwright'),
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http'),
  { pathToFileURL } = require('node:url');
const root = path.resolve(process.env.ROOT || '.'),
  work = path.resolve('.work'),
  out = path.resolve(process.env.OUT || '.work/shots');
fs.mkdirSync(out, { recursive: true });
const mime = {
  html: 'text/html',
  js: 'application/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  md: 'text/plain',
};
const server = http.createServer((r, s) => {
  const name = r.url === '/' ? 'index.html' : r.url.slice(1);
  if (!/^(vendor\/)?[A-Za-z0-9._-]+$/.test(name) || !fs.existsSync(path.join(root, name))) {
    s.writeHead(404);
    s.end();
    return;
  }
  s.setHeader('content-type', (mime[name.split('.').pop()] || 'text/plain') + ';charset=utf-8');
  fs.createReadStream(path.join(root, name)).pipe(s);
});
const data = (name, text) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });
const srt =
  '1\n00:00:01,210 --> 00:00:04,600\nPlanung: Wir haben entschieden, die Leseinsel zu öffnen.\n\n2\n00:00:05,100 --> 00:00:10,300\nGarten: Garten prüft den Zugang bis 2027-01-19.\n';
let base;
async function suite(engine, origin) {
  const tag = engine + '-' + origin,
    desktop = { width: 1360, height: 920 };
  const args =
    engine === 'chromium'
      ? [
          '--use-fake-ui-for-media-stream',
          '--use-fake-device-for-media-stream',
          '--use-file-for-fake-audio-capture=' + work + '/probe.wav',
          '--enable-experimental-web-platform-features',
        ]
      : [];
  const browser = await pw[engine].launch({ args });
  const url =
    origin === 'http' ? base : pathToFileURL(path.join(root, process.env.ENTRY || 'index.html')).href;
  const ctx = await browser.newContext({ viewport: desktop, acceptDownloads: true });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5600);
  const log = (...s) => console.log(tag, ...s);
  const errors = [];
  function watch(page) {
    page.on('pageerror', (e) => {
      errors.push(e.message);
      log('ERROR', e.message);
    });
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) log('console', m.text().slice(0, 200));
    });
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && !r.url().startsWith('http://127.0.0.1:'))
        errors.push('external ' + r.url().slice(0, 100));
    });
  }
  watch(p);
  const click = async (a, page = p) =>
    page
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const fill = (s, v) => p.locator(s).first().fill(v);
  const ready = async (page) => {
    await page.goto(url);
    await page.locator('[data-act=consent]').waitFor();
    assert.match(await page.locator('#status').innerText(), /Lokal/);
  };
  const saved = async (page = p) =>
    page.waitForFunction(() => document.querySelector('#status').innerText.includes('Lokal gespeichert'));
  const shot = async (name, size = desktop) => {
    await p.setViewportSize(size);
    await p.waitForTimeout(140);
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'overflow ' + name,
    );
    await p.screenshot({
      path: out + '/' + tag + '-' + name + '.png',
      fullPage: true,
      animations: 'disabled',
    });
  };
  const waitModal = async (t) =>
    p.locator('dialog[open] h2').filter({ hasText: t }).waitFor({ timeout: 40000 });
  async function dl(a, page = p) {
    const [event] = await Promise.all([page.waitForEvent('download'), click(a, page)]);
    const name = work + '/' + tag + '-' + a + path.extname(event.suggestedFilename());
    await event.saveAs(name);
    return fs.readFileSync(name);
  }
  try {
    await ready(p);
    log(
      browser.version(),
      await p.evaluate(() => [
        typeof document.modelContext,
        typeof document.modelContext?.getTools,
        typeof document.modelContext?.executeTool,
        typeof navigator.mediaDevices?.getUserMedia,
        typeof window.SpeechRecognition,
        typeof window.webkitSpeechRecognition,
        typeof navigator.share,
      ]),
    );
    await shot('studio');
    await click('meetMode');
    await click('help');
    await waitModal('Browsercheck');
    await p.keyboard.press('Escape');
    await click('settings');
    await p.locator('#contrast').check();
    assert(await p.locator('html').evaluate((x) => x.classList.contains('contrast')));
    await p.locator('#contrast').uncheck();
    await click('close');
    await p.keyboard.press('Control+k');
    assert(await p.locator('#query').evaluate((x) => x === document.activeElement));
    await p.setViewportSize({ width: 320, height: 680 });
    await click('show');
    assert(await p.locator('#rail').isVisible());
    await click('hide');
    for (const [w, h] of [
      [320, 680],
      [390, 844],
      [740, 340],
    ])
      await shot('studio' + w, { width: w, height: h });
    await p.setViewportSize(desktop);
    await click('theme');
    await shot('dunkel');
    await click('theme');
    await click('models');
    assert(await p.locator('[data-act=downloadModel]').isDisabled());
    await p.locator('#net').check();
    assert(await p.locator('[data-act=downloadModel]').isEnabled());
    await p.locator('#language').selectOption('en');
    await p.locator('strong', { hasText: 'small-en' }).waitFor();
    await p.setInputFiles('#modelFile', data('falsch.zip', 'kaputt'));
    await p.locator('#toast').filter({ hasText: 'Falsche Größe' }).waitFor();
    await p.locator('#language').selectOption('de');
    await p.locator('strong', { hasText: 'small-de' }).waitFor();
    await p.setInputFiles('#modelFile', work + '/de.zip');
    await p.locator('[data-act=forget]').waitFor({ timeout: 30000 });
    await click('close');
    await p.setInputFiles('#importer', work + '/stereo.wav');
    await click('transcribe');
    await p.locator('#stereo').check();
    await click('recognize');
    await p.waitForFunction(() => !document.querySelector('dialog').open, null, { timeout: 60000 });
    log(
      'ASR',
      await p.locator('#toast').innerText(),
      await p
        .locator('.entry')
        .evaluateAll((rows) =>
          rows.map((x) => [
            x.querySelector('button').innerText,
            x.querySelector('input').value,
            x.querySelector('textarea').value,
          ]),
        ),
    );
    assert((await p.locator('textarea.text').allTextContents()).join(' ').includes('morgen'));
    await p.waitForFunction(() => document.querySelector('#toast').hidden, null, { timeout: 8500 });
    await shot('transkript');
    await shot('text390', { width: 390, height: 844 });
    await p.setViewportSize(desktop);
    if (process.env.QUICK) return;
    await saved();
    const markers = await p.evaluate(() => doc.segments.map((s) => [s.start, s.end, s.speaker]));
    log('Zeitmarken', JSON.stringify(markers));
    assert.equal(markers[0][2], 'Links');
    assert.equal(markers[1][2], 'Rechts');
    assert(Math.abs(markers[1][0] - 5.1) < 1);
    await p.locator('[data-act=jump]').nth(1).click();
    await p.waitForFunction(
      () => document.querySelector('audio').currentTime > 4.5 && !document.querySelector('audio').paused,
    );
    await p.evaluate(() => document.querySelector('audio').pause());
    await fill('#title', 'Planung der Leseinsel');
    await fill('.speaker', 'Planung');
    await fill('.text', 'Wir haben entschieden, die Leseinsel zu öffnen.');
    await p.locator('.text').nth(1).fill('Garten prüft den Zugang bis 2027-01-19.');
    await click('times');
    await fill('#begin', '00:00:02.500');
    await fill('#end', '00:00:01.200');
    await click('setTime');
    assert(await p.locator('dialog').isVisible());
    await fill('#end', '00:00:04.500');
    await click('setTime');
    await click('analysis');
    await p.locator('[data-type=task][data-prop=true] [data-act=item]').first().click();
    assert.equal(await p.locator('#due').inputValue(), '2027-01-19');
    assert.equal(await p.locator('#who').inputValue(), 'Garten');
    await fill('#notes', 'Zugang am Tor');
    await click('itemSave');
    await p.locator('[data-type=decision][data-prop=true] [data-act=item]').first().click();
    await click('itemSave');
    await click('toggle');
    await saved();
    await fill('#summary', 'Die Leseinsel öffnet im Garten.');
    await saved();
    await shot('protokoll');
    await shot('protokoll320', { width: 320, height: 698 });
    await p.setViewportSize(desktop);
    if (engine === 'chromium' && origin === 'http') {
      let seen = 0;
      await p.route('http://127.0.0.1:11434/api/generate', async (route) => {
        seen++;
        assert.match(route.request().postDataJSON().prompt, /Garten prüft/);
        await route.fulfill({
          status: 200,
          json: { response: 'Prüftext des Testdoubles.' },
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
      });
      await click('modelSummary');
      await fill('#modelName', 'test');
      await click('summarize');
      assert.equal(seen, 0);
      await p.locator('#postText').check();
      await click('summarize');
      await waitModal('Modellentwurf');
      await click('acceptSummary');
      assert.equal(await p.locator('#summary').inputValue(), 'Prüftext des Testdoubles.');
      assert.equal(seen, 1);
      log('Ollama Testdouble OK');
    }
    await click('export');
    const taskData = JSON.parse(await dl('tasks'));
    assert.equal(taskData.format, 'arbeitsschritte/1');
    const t = taskData.tasks[0];
    assert(
      t.id && t.done && t.assignee === 'Garten' && t.due === '2027-01-19' && t.notes === 'Zugang am Tor',
    );
    assert.deepEqual(
      Object.keys(t),
      'id title notes due priority durationMinutes assignee project done'.split(' '),
    );
    const markdown = (await dl('md')).toString(),
      txt = (await dl('txt')).toString();
    assert(markdown.includes('## Aufgaben') && txt.includes('2027-01-19') && txt.includes('Zugang am Tor'));
    const vtt = await dl('vtt');
    assert(vtt.toString().includes('00:00:02.500') && vtt.toString().includes('Planung'));
    assert((await dl('srt')).toString().includes('00:00:02,500'));
    const wave = await dl('wav');
    assert.equal(wave.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wave.readUInt16LE(22), 2);
    assert.equal(wave.readUInt32LE(40), wave.length - 44);
    await click('close');
    await fill('#query', 'Zugang');
    await click('open');
    await p.locator('.playing').waitFor();
    await fill('#query', '');
    await click('copy');
    await p.waitForFunction(
      () =>
        document.querySelector('#manual') ||
        document.querySelector('#toast').textContent.includes('Zwischenablage'),
    );
    log('Kopieren', await p.locator('#toast').textContent(), await p.locator('#manual').count());
    if (await p.locator('dialog').isVisible()) await click('close');
    await click('settings');
    const backup = await dl('backup');
    const b = JSON.parse(backup);
    assert.equal(b.records.length, 1);
    assert.equal(b.records[0].doc.tasks[0].id, t.id);
    await click('close');
    const fresh = await browser.newContext({ acceptDownloads: true, viewport: desktop }),
      q = await fresh.newPage();
    q.setDefaultTimeout(5800);
    watch(q);
    await ready(q);
    await q.setInputFiles('#restoreFile', data('backup.json', backup));
    await click('restoreNow', q);
    await click('open', q);
    await click('export', q);
    assert.deepEqual(JSON.parse(await dl('tasks', q)), taskData);
    assert((await dl('wav', q)).equals(wave));
    await click('close', q);
    b.records[0].doc.tasks[0].due = '2027-02-31';
    await q.setInputFiles('#restoreFile', data('kaputt.json', JSON.stringify(b)));
    await q.locator('#toast').filter({ hasText: 'gültige' }).waitFor();
    assert.equal(await q.locator('#archive button').count(), 1);
    await fresh.close();
    log('Exporte und Wiederherstellung OK');
    await click('home');
    await p.setInputFiles('#importer', data('lesen.vtt', vtt));
    await p.locator('#title').waitFor();
    assert.equal(await p.locator('.speaker').first().inputValue(), 'Planung');
    await click('home');
    await p.setInputFiles('#importer', data('lesen.srt', srt));
    await p.locator('#title').waitFor();
    assert.equal(await p.locator('.text').count(), 2);
    await click('home');
    await p.setInputFiles('#importer', data('kaputt.srt', '00:02:09 --> 00:01:00\nUnsinn'));
    await p.locator('#toast').filter({ hasText: 'ungültig' }).waitFor();
    assert(await p.locator('.studio').isVisible());
    await click('dictMode');
    await p.setInputFiles(
      '#importer',
      data('notiz.txt', 'ähm lese insel komma morgen punkt\n<img src=x onerror=alert(1)>'),
    );
    await p.locator('#title').waitFor();
    assert.equal(await p.locator('.entry img').count(), 0);
    await click('dict');
    await fill('#spoken', 'lese insel');
    await fill('#written', 'Leseinsel');
    await click('addWord');
    await p.locator('[data-act=delWord]').waitFor();
    await click('close');
    await click('clean');
    await click('applyClean');
    assert.equal(await p.locator('.text').first().inputValue(), 'Leseinsel, morgen.');
    await click('undo');
    assert.match(await p.locator('.text').first().inputValue(), /ähm/);
    await click('addLine');
    assert.equal(await p.locator('.entry').count(), 3);
    await click('removeLine');
    await click('doRemove');
    assert.equal(await p.locator('.entry').count(), 2);
    await saved();
    await click('home');
    await click('demo');
    await fill('#title', 'Nur Beispiel');
    await click('demo');
    assert.notEqual(await p.locator('#title').inputValue(), 'Nur Beispiel');
    await click('home');
    await click('blank');
    await fill('#title', 'Paralleltest');
    await saved();
    const other = await ctx.newPage();
    watch(other);
    other.setDefaultTimeout(5000);
    await ready(other);
    await other.locator('#archive button', { hasText: 'Paralleltest' }).click();
    await other.locator('.text').waitFor();
    await fill('.text', 'Fassung A');
    await saved();
    await other.locator('.text').first().fill('Fassung B');
    await saved(other);
    await other.waitForFunction(() => document.querySelector('#title').value.includes('Konfliktkopie'));
    await click('export', other);
    assert.match((await dl('txt', other)).toString(), /Fassung B/);
    await other.close();
    await click('export');
    assert.match((await dl('txt')).toString(), /Fassung A/);
    await click('close');
    await click('home');
    log('Import, Bereinigung, Tabs OK');
    if (await p.evaluate(() => !!document.modelContext?.getTools)) {
      const get = () =>
        p.evaluate(async () => Array.from(await document.modelContext.getTools(), (t) => t.name));
      log('vorher', await get());
      await click('settings');
      await click('web');
      await p.locator('button', { hasText: 'widerrufen' }).waitFor();
      await click('close');
      log('freigegeben', await get());
      const result = await p.evaluate(async () => {
        const m = document.modelContext,
          tool = (await m.getTools()).find((x) => x.name === 'sprechfaden_entwurf');
        return await m.executeTool(tool, { text: 'Linde am Freitag prüfen' });
      });
      log('WebMCP', JSON.stringify(result));
      await waitModal('Entwurf prüfen');
      await shot('webmcp');
      await click('acceptDraft');
      await p.locator('.text').waitFor();
      assert.equal(await p.locator('.text').inputValue(), 'Linde am Freitag prüfen');
      await click('settings');
      await click('web');
      await click('close');
      assert(!(await get()).includes('sprechfaden_entwurf'));
      await click('home');
    }
    if (process.env.WHISPER) {
      await p.setInputFiles('#importer', work + '/probe.wav');
      await click('transcribe');
      await p.locator('summary').click();
      await click('whisper');
      assert(await p.locator('dialog').isVisible());
      await p.locator('#confirmPost').check();
      await click('whisper');
      await p.waitForFunction(() => !document.querySelector('dialog').open, null, { timeout: 35000 });
      log(
        'whisper.cpp',
        await p.locator('#toast').innerText(),
        await p.locator('textarea.text').allTextContents(),
      );
      assert((await p.locator('.text').count()) > 0);
      await click('home');
    }
    async function fakeInput(page) {
      if (engine !== 'webkit') return;
      // Simulated input, no OS microphone or live speech service.
      await page.evaluate(
        async (s) => {
          const bytes = Uint8Array.from(atob(s), (x) => x.charCodeAt(0)).buffer;
          const buffer = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(bytes);
          const audio = new AudioContext({ sampleRate: 16000 });
          const dst = audio.createMediaStreamDestination();
          const src = audio.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          src.connect(dst);
          window.fixtureAudio = audio;
          Object.defineProperty(navigator, 'mediaDevices', { value: {} });
          Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
            configurable: true,
            value: async function fakeStream() {
              await audio.resume();
              src.start();
              return dst.stream;
            },
          });
          if (navigator.mediaDevices.getUserMedia.name !== 'fakeStream') throw Error('kein Teststream');
        },
        fs.readFileSync(work + '/probe.wav').toString('base64'),
      );
    }
    await fakeInput(p);
    {
      await click('meetMode');
      await click('consent');
      assert(await p.locator('[data-act=start]').isDisabled());
      await p.locator('#agree').check();
      await click('start');
      await p.waitForFunction(() => document.querySelector('#journal')?.innerText.includes('00:02'), null, {
        timeout: 10000,
      });
      await click('pause');
      await p.locator('button', { hasText: 'Fortsetzen' }).waitFor();
      const time = await p.locator('#liveClock').innerText();
      await p.waitForTimeout(1150);
      assert.equal(await p.locator('#liveClock').innerText(), time);
      await click('pause');
      await p.waitForTimeout(2700);
      await click('stop');
      await p.locator('#player').waitFor();
      await click('export');
      const mic = await dl('wav');
      assert(mic.length > 120000);
      await click('close');
      await click('transcribe');
      await click('recognize');
      await p.waitForFunction(() => !document.querySelector('dialog').open, null, { timeout: 60000 });
      log('Mikrofon (Fake Device)', mic.length, await p.locator('.text').allTextContents());
      assert(await p.locator('.text').count());
      await fill('.speaker', 'Teststimme');
      await fill('.text', 'Ich übernehme die Reservierung bis Freitag.');
      await click('analysis');
      await p.locator('[data-type=task][data-prop=true] [data-act=item]').first().click();
      await click('itemSave');
      await saved();
      await click('export');
      const typed = JSON.parse(await dl('tasks'));
      assert.equal(typed.tasks[0].assignee, 'Teststimme');
      await click('close');
      await fill('#query', 'Reservierung');
      await click('open');
      await p.locator('.playing').waitFor();
      await fill('#query', '');
      await click('home');
      if (engine === 'webkit') await p.evaluate(() => window.fixtureAudio.close());
      const crash = await ctx.newPage();
      await ready(crash);
      await crash.bringToFront();
      watch(crash);
      await fakeInput(crash);
      await click('consent', crash);
      await crash.locator('#agree').check();
      await click('start', crash);
      await crash
        .waitForFunction(
          () => Number(document.querySelector('#journal')?.innerText.slice(3, 5)) >= 2,
          null,
          { timeout: 10000 },
        )
        .catch(async (e) => {
          log('Ausfall', await crash.locator('body').innerText());
          throw e;
        });
      await crash.close({ runBeforeUnload: false });
      await p.bringToFront();
      await p.reload();
      await p.locator('#archive button', { hasText: 'Aufnahme offen' }).first().click();
      await click('recover');
      await click('export');
      const recovered = await dl('wav');
      assert(recovered.length > 60000);
      await click('close');
      log('Tababbruch WAV', recovered.length);
      await click('home');
    }
    if (origin === 'http')
      await p.evaluate(async () => {
        await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((_, no) => setTimeout(() => no(Error('No service worker')), 5000)),
        ]);
      });
    await ctx.setOffline(true);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.locator('.studio').waitFor();
    await p.locator('#archive button', { hasText: 'Planung der Leseinsel' }).first().click();
    await click('transcribe');
    await click('recognize');
    await p.waitForFunction(() => !document.querySelector('dialog').open, null, { timeout: 60000 });
    assert((await p.locator('.entry').count()) > 3);
    log('offline OK');
    await click('home');
    await click('models');
    await click('forget');
    await p.locator('#net').waitFor();
    await click('close');
    await click('blank');
    await click('delete');
    await click('deleteNow');
    await p.locator('.studio').waitFor();
    await click('dict');
    await click('delWord');
    await p.locator('[data-act=delWord]').waitFor({ state: 'detached' });
    await click('close');
    assert.deepEqual(errors, []);
    log('PASS');
  } catch (e) {
    log(
      'FAIL',
      e.message.slice(0, 550),
      await p
        .locator('#toast')
        .textContent()
        .catch(() => ''),
    );
    await p.screenshot({ path: out + '/' + tag + '-error.png', fullPage: true }).catch(() => {});
    throw e;
  } finally {
    await browser.close();
  }
}
server.listen(0, '127.0.0.1', async () => {
  base = 'http://127.0.0.1:' + server.address().port + '/';
  try {
    for (const e of (process.env.ENGINES || 'chromium webkit').split(' '))
      for (const o of (process.env.ORIGINS || 'file http').split(' ')) await suite(e, o);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
