// No web requests or DOM. Run with Node 24.
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const env = { crypto, assert, atob, btoa, structuredClone };
vm.runInNewContext(
  fs.readFileSync('core.js', 'utf8') +
    '\n(' +
    function () {
      const d = fresh('meet', 'Leseinsel');
      d.created = new Date(2026, 11, 21, 22).getTime();
      d.segments = [
        line('Wir haben die Farbe festgelegt.', 1, 2, 'Planung'),
        line('Ich übernehme die Reservierung bis Freitag.', 3.5, 5, 'Garten'),
      ];
      validateDoc(d);
      const a = suggest(d);
      assert.equal(a.decisions.length, 1);
      assert.equal(a.tasks.length, 1);
      assert.equal(a.tasks[0].assignee, 'Garten');
      assert.equal(a.tasks[0].due, '2026-12-25');
      assert.equal(taskFile(d).tasks.length, 0);
      d.tasks = a.tasks;
      d.decisions = a.decisions;
      validateDoc(d);
      const id = taskFile(d).tasks[0].id;
      for (const format of ['srt', 'vtt']) {
        const rows = parseText(output(d, format).replaceAll('\n', '\r\n'), format);
        assert.equal(rows[1].speaker, 'Garten');
        assert.equal(rows[1].start, 3.5);
        assert.equal(rows[1].end, 5);
        assert.equal(rows[1].text, d.segments[1].text);
      }
      assert.equal(cleanText('ähm tee korrektur kaffee komma bitte punkt', []), 'Kaffee, bitte.');
      assert.equal(
        cleanText('c++ und abc', [
          ['c++', 'C++'],
          ['a', 'b'],
        ]),
        'C++ und abc.',
      );
      assert.equal(validDay('2028-02-29'), true);
      assert.equal(validDay('2027-02-29'), false);
      assert.equal(esc('<script>'), '&lt;script&gt;');
      assert.equal(parseTime('00:01,040'), 1.04);
      assert.throws(() => parseTime('00:99,000'));
      const record = { doc: d, pcm: [] };
      const data = { format: 'sprechfaden/1', records: [record], dictionary: [['blau', 'Blau']] };
      const restored = decodeBackup(data).records[0].d;
      assert.notEqual(restored.id, d.id);
      assert.equal(taskFile(restored).tasks[0].id, id);
      for (const mutate of [
        (r) => (r.doc.tasks[0].due = '2027-02-29'),
        (r) => (r.doc.tasks[0].priority = 0),
        (r) => (r.doc.tasks[0].ref = 'bad'),
        (r) => (r.doc.segments[0].id = '"><img>'),
        (r) => (r.doc.segments[1].id = r.doc.segments[0].id),
        (r) => (r.doc.segments[0].start = Infinity),
        (r) => (r.doc.segments[0].end = 0),
        (r) => (r.doc.channels = 3),
        (r) => (r.doc.frames = 99),
        (r) => r.pcm.push('AAAA'),
      ]) {
        const corrupt = JSON.parse(JSON.stringify(data));
        mutate(corrupt.records[0]);
        assert.throws(() => decodeBackup(corrupt));
      }
      assert.throws(() => decodeBackup(taskFile(d)));
    }.toString() +
    ')()',
  env,
);
console.log('Kernprüfung bestanden');
