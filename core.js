'use strict';
const $ = (q) => document.querySelector(q),
  $$ = (q) => Array.from(document.querySelectorAll(q));
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const pad = (n) => String(n).padStart(2, '0');
function clock(s, ms = false) {
  const t = Math.round(s * 1000),
    v = Math.floor(t / 1000);
  return (
    [Math.floor(v / 3600), Math.floor(v / 60) % 60, v % 60].map(pad).join(':') +
    (ms ? '.' + String(t % 1000).padStart(3, '0') : '')
  );
}
const short = (s) => clock(s).replace(/^00:/, '');
function localDate(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}
function check(ok, msg = 'Datei ungültig oder zu groß. Bitte Format und Werte überprüfen.') {
  if (!ok) throw new Error(msg);
}
const validDay = (s) =>
  s === '' || (/^\d{4}-\d\d-\d\d$/.test(s) && localDate(new Date(s + 'T12:00:00')) === s);
const textOK = (v, n = 20000) => typeof v === 'string' && v.length <= n && !v.includes('\0');
const keyOK = (v) => typeof v === 'string' && /^[a-f0-9]{24}$/.test(v);
function fresh(kind, title) {
  return {
    id: uid(),
    kind,
    title,
    created: Date.now(),
    rev: 0,
    segments: [],
    tasks: [],
    decisions: [],
    summary: '',
    rate: 16000,
    channels: 1,
    frames: 0,
    parts: 0,
    live: false,
    source: 'Manuell',
  };
}
function line(text = '', start = 0, end = start + 4, speaker = '') {
  return { id: uid(), text, start, end, speaker };
}
function task(title, ref = '', assignee = '', due = '') {
  return {
    id: uid(),
    title,
    ref,
    notes: '',
    due,
    priority: 2,
    durationMinutes: 30,
    assignee,
    project: '',
    done: false,
  };
}
function validateDoc(d) {
  check(
    d &&
      keyOK(d.id) &&
      ['dict', 'meet'].includes(d.kind) &&
      textOK(d.title, 200) &&
      textOK(d.summary, 50000) &&
      textOK(d.source, 120),
  );
  check(
    Number.isSafeInteger(d.created) &&
      d.created > 0 &&
      d.created < 9e12 &&
      Number.isSafeInteger(d.rev) &&
      d.rev >= 0 &&
      typeof d.live === 'boolean',
  );
  check(
    [1, 2].includes(d.channels) &&
      Number.isInteger(d.rate) &&
      d.rate >= 8000 &&
      d.rate <= 96000 &&
      Number.isInteger(d.frames) &&
      d.frames >= 0 &&
      d.frames <= d.rate * 7200 &&
      Number.isInteger(d.parts) &&
      d.parts >= 0 &&
      d.parts < 30000,
  );
  let ids = new Set();
  for (const group of [d.segments, d.tasks, d.decisions]) {
    check(Array.isArray(group) && group.length <= 5000);
    for (const x of group) {
      check(x && keyOK(x.id) && !ids.has(x.id));
      ids.add(x.id);
    }
  }
  for (const s of d.segments)
    check(
      textOK(s.text) &&
        textOK(s.speaker, 100) &&
        Number.isFinite(s.start) &&
        Number.isFinite(s.end) &&
        s.start >= 0 &&
        s.end > s.start &&
        s.end < 360000,
    );
  const refs = new Set(d.segments.map((s) => s.id));
  for (const x of [...d.tasks, ...d.decisions])
    check(
      (x.proposal === undefined || textOK(x.proposal)) &&
        textOK(x.title) &&
        x.title.trim() &&
        (!x.ref ? x.ref === '' : refs.has(x.ref)),
    );
  for (const t of d.tasks)
    check(
      ['assignee', 'project', 'notes'].every((k) => textOK(t[k])) &&
        typeof t.due === 'string' &&
        validDay(t.due) &&
        [1, 2, 3, 4].includes(t.priority) &&
        Number.isInteger(t.durationMinutes) &&
        t.durationMinutes > 0 &&
        t.durationMinutes <= 1440 &&
        typeof t.done === 'boolean',
    );
}
function parseTime(t) {
  const m = /^(?:(\d{1,2}):)?([0-5]?\d):([0-5]\d)(?:[.,](\d{1,3}))?$/.exec(t);
  check(m, 'Ungültige Zeit. Beispiel 00:01:23.500');
  return +(m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + Number('0.' + (m[4] || 0));
}
function parseText(raw, ext) {
  const data = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  check(data && !data.includes('\0') && !data.includes('\uFFFD'), 'Keine lesbare UTF-8-Datei.');
  if (ext === 'txt')
    return data
      .split(/\n+/)
      .flatMap((x) => x.match(/.{1,12000}/gu) || [])
      .map((t, i) => line(t.trim(), 4 * i));
  const out = [];
  for (const rawBlock of data.split(/\n[ \t]*\n+/)) {
    let block = rawBlock.split('\n');
    if (ext === 'vtt' && /^(WEBVTT|NOTE|STYLE|REGION)\b/.test(block[0])) continue;
    if (!block[0].includes('-->')) block.shift();
    const match = /^(\S+)\s+-->\s+(\S+)/.exec(block.shift());
    check(match, 'Zeitmarke im Untertitel fehlt oder ist ungültig.');
    let t = block.join('\n').trim(),
      sp = '';
    const v = t.match(/^<v ([^>]+)>/) || t.match(/^([^:\n]{1,60}):\s+/);
    if (v) {
      sp = v[1];
      t = t.slice(v[0].length).replace(/<\/v>$/, '');
    }
    const unescape = (x) => x.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    check(t, 'Ein Untertitel enthält keinen Text.');
    out.push(line(unescape(t), parseTime(match[1]), parseTime(match[2]), unescape(sp)));
  }
  check(out.length, 'Keine Untertitel gefunden.');
  return out.sort((a, b) => a.start - b.start);
}
function cleanText(t, dict, fill = true, punct = true) {
  const word = (pattern) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + pattern + ')(?![\\p{L}\\p{N}])', 'giu');
  if (fill) t = t.replace(word('äh+|ähm+|öhm+|hmm+|quasi|sozusagen'), ' ');
  if (punct) {
    for (const [k, v] of Object.entries({
      'neuer absatz': '\n\n',
      'neue zeile': '\n',
      fragezeichen: '?',
      ausrufezeichen: '!',
      doppelpunkt: ':',
      komma: ',',
      punkt: '.',
    }))
      t = t.replace(word(k), v);
    t = t.replace(/(\p{L}+)\s+(?:nein korrektur|ich korrigiere|korrektur)\s+(\p{L}+)/giu, '$2');
  }
  for (const [k, v] of dict) t = t.replace(word(k.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&')), () => v);
  t = t
    .replace(/[ \t]+/g, ' ')
    .replace(/ +([.,!?:;\n])/g, '$1')
    .replace(/\n /g, '\n')
    .trim();
  if (punct && t) {
    t = t.replace(/(^|[.!?]\s+|\n)(\p{Ll})/gu, (_, p, c) => p + c.toUpperCase());
    if (!/[.!?:;]$/.test(t)) t += '.';
  }
  return t;
}
function suggest(d) {
  const decisions = [],
    tasks = [],
    quotes = [],
    date = new Date(d.created);
  for (const s of d.segments) {
    for (const t of s.text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((t) => t.trim())
      .filter(Boolean)) {
      const isDecision =
        /\b(entschieden|entscheidung|beschluss|beschlossen|vereinbart|entscheiden|beschließen|einig|festgelegt)\b/i.test(
          t,
        );
      if (isDecision && !d.decisions.some((x) => x.ref === s.id && (x.title === t || x.proposal === t)))
        decisions.push({ title: t, ref: s.id, id: uid() });
      if (
        /(aufgabe\b|ich werde|übernehme|übernimmt|kümmert sich|liefert|sendet|schickt|erstellt|prüft|bis (?:zum |morgen|heute|\d)|to-?do\b|muss\b|soll\b|ich mache|ich schicke|ich prüfe)/i.test(
          t,
        ) &&
        !d.tasks.some((x) => x.ref === s.id && (x.title === t || x.proposal === t))
      ) {
        let due = t.match(/\b\d{4}-\d\d-\d\d\b/)?.[0] || '';
        const de = t.match(/\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/);
        if (de) due = [de[3], pad(de[2]), pad(de[1])].join('-');
        const day = t
          .match(
            /\bbis (heute|morgen|übermorgen|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)\b/i,
          )?.[1]
          .toLowerCase();
        if (day) {
          const dt = new Date(date),
            wk = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
          dt.setDate(
            dt.getDate() +
              ({ heute: 0, morgen: 1, übermorgen: 2 }[day] ??
                ((wk.indexOf(day) - dt.getDay() + 7) % 7 || 7)),
          );
          due = localDate(dt);
        }
        const who = t.match(
          /(?:^|:\s*)([\p{L}-]+)\s+(?:übernimmt|schickt|liefert|prüft|erstellt|sendet|kümmert|muss|soll)\b/iu,
        )?.[1];
        tasks.push(
          task(
            t,
            s.id,
            who && !/^(ich|wir|er|sie|man|du)$/i.test(who) ? who : s.speaker,
            validDay(due) ? due : '',
          ),
        );
      }
      quotes.push({
        ref: s.id,
        title: t,
        score:
          (isDecision ? 6 : 0) +
          (/ziel|wichtig|thema|ergebnis|plan|termin/i.test(t) ? 3 : 0) +
          Math.min(t.length / 90, 1),
      });
    }
  }
  const best = new Set([...quotes].sort((a, b) => b.score - a.score).slice(0, 4));
  return { tasks, decisions, quotes: quotes.filter((x) => best.has(x)) };
}
function output(d, type) {
  const md = type === 'md',
    list = d.segments
      .filter((s) => s.text.trim())
      .slice()
      .sort((a, b) => a.start - b.start);
  if (['srt', 'vtt'].includes(type)) {
    const v = type === 'vtt',
      time = (n) => (v ? clock(n, true) : clock(n, true).replace('.', ','));
    const subtitle = (x) =>
      x
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replace(/\n\s*\n/g, '\n');
    return (
      (v ? 'WEBVTT\n\n' : '') +
      list
        .map(
          (s, i) =>
            `${i + 1}\n${time(s.start)} --> ${time(s.end)}\n${s.speaker ? (v ? '<v ' + subtitle(s.speaker) + '>' : subtitle(s.speaker) + ': ') : ''}${subtitle(s.text.trim())}${v && s.speaker ? '</v>' : ''}\n`,
        )
        .join('\n')
    );
  }
  const safe = (s) => (md ? s.replace(/[\\`*_\[\]<>#!|~&]/g, '\\$&') : s);
  const main = list
    .map(
      (s) =>
        (d.kind === 'meet' ? '[' + clock(s.start) + '] ' : '') +
        (s.speaker ? safe(s.speaker) + ': ' : '') +
        safe(s.text),
    )
    .join(d.kind === 'meet' ? '\n\n' : ' ');
  if (
    type === 'plain' ||
    (d.kind === 'dict' && !d.tasks.length && !d.decisions.length && !d.summary && !md)
  )
    return main;
  const auto = suggest(d),
    ref = (x) => {
      const s = list.find((a) => a.id === x.ref);
      return s ? ' [' + clock(s.start) + ']' : '';
    };
  const section = (title, body) => (body ? '\n\n' + (md ? '## ' : '') + title + '\n\n' + body : '');
  return (
    (md ? '# ' : '') +
    safe(d.title) +
    section(
      d.summary ? 'Zusammenfassung' : 'Kernaussagen (Auszug)',
      d.summary ? safe(d.summary) : auto.quotes.map((q) => safe(q.title) + ref(q)).join('\n\n'),
    ) +
    section('Entscheidungen', d.decisions.map((t) => '- ' + safe(t.title) + ref(t)).join('\n')) +
    section(
      'Aufgaben',
      d.tasks
        .map(
          (t) =>
            '- [' +
            (t.done ? 'x' : ' ') +
            '] ' +
            [t.title, t.assignee, t.due, t.notes].filter(Boolean).map(safe).join(' · ') +
            ref(t),
        )
        .join('\n'),
    ) +
    section('Transkript', main)
  );
}
function taskFile(d, items = d.tasks) {
  return {
    format: 'arbeitsschritte/1',
    tasks: items.map((t) => ({
      id: t.id,
      title: t.title,
      notes: t.notes,
      due: t.due,
      priority: t.priority,
      durationMinutes: t.durationMinutes,
      assignee: t.assignee,
      project: t.project || d.title,
      done: t.done,
    })),
  };
}

// One revision and its audio parts are committed together.
let db;
function openDB() {
  return new Promise((ok, no) => {
    const req = indexedDB.open('sprechfaden.local.v1', 1);
    req.onupgradeneeded = () => {
      for (const n of ['docs', 'pcm', 'options', 'models']) req.result.createObjectStore(n);
    };
    req.onsuccess = () => {
      db = req.result;
      db.onversionchange = () => db.close();
      ok();
    };
    req.onerror = () => no(req.error);
  });
}
function tx(names, mode, fn) {
  return new Promise((ok, no) => {
    const trans = db.transaction(names, mode),
      store = (n) => trans.objectStore(n);
    let result, err;
    trans.oncomplete = () => ok(result);
    trans.onabort = () => no(err || trans.error || new Error('Speichervorgang abgebrochen.'));
    const abort = (e) => {
      err = e;
      trans.abort();
    };
    try {
      fn(store, (x) => (result = x), abort);
    } catch (e) {
      abort(e);
    }
  });
}
const read = (n, k) =>
  tx([n], 'readonly', (s, done) => {
    (k === undefined ? s(n).getAll() : s(n).get(k)).onsuccess = (e) => done(e.target.result);
  });
const put = (n, k, v) => tx([n], 'readwrite', (s) => (v === undefined ? s(n).delete(k) : s(n).put(v, k)));
const range = (id) => IDBKeyRange.bound([id, 0], [id, 99999]);
const audioParts = (id) =>
  tx(['pcm'], 'readonly', (s, done) => {
    s('pcm').getAll(range(id)).onsuccess = (e) => done(e.target.result);
  });
function commit(d, parts = [], remove = false) {
  validateDoc(d);
  const snapshot = structuredClone(d);
  return tx(['docs', 'pcm'], 'readwrite', (s, done, abort) => {
    const docs = s('docs'),
      pcm = s('pcm');
    docs.get(snapshot.id).onsuccess = (e) => {
      const prev = e.target.result;
      if ((prev?.rev || 0) !== snapshot.rev) {
        abort(new Error('Konflikt mit anderem Tab'));
        return;
      }
      if (remove) {
        docs.delete(snapshot.id);
        pcm.delete(range(snapshot.id));
        return;
      }
      snapshot.rev++;
      snapshot.changed = Date.now();
      docs.put(snapshot, snapshot.id);
      parts.forEach((v, i) => pcm.put(v, [snapshot.id, snapshot.parts - parts.length + i]));
      done(snapshot);
    };
  });
}
function pack64(buf) {
  const a = new Uint8Array(buf);
  let out = '';
  for (let i = 0; i < a.length; i += 24576) out += btoa(String.fromCharCode(...a.subarray(i, i + 24576)));
  return out;
}
function decodeBackup(data) {
  check(
    data?.format === 'sprechfaden/1' &&
      Array.isArray(data.records) &&
      data.records.length <= 2000 &&
      Array.isArray(data.dictionary) &&
      data.dictionary.length <= 500,
  );
  for (const pair of data.dictionary)
    check(Array.isArray(pair) && pair.length === 2 && pair.every((t) => textOK(t, 120) && t.trim()));
  const records = data.records.map(({ doc, pcm }) => {
    validateDoc(doc);
    check(Array.isArray(pcm) && pcm.length === doc.parts);
    let size = 0;
    const parts = pcm.map((s) => {
      check(typeof s === 'string' && s.length < 15000000);
      const bytes = Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
      check(bytes.length > 0 && bytes.length % (doc.channels * 2) === 0);
      size += bytes.length;
      return bytes.buffer;
    });
    check(size === doc.frames * 2 * doc.channels);
    const d = fresh(doc.kind, doc.title);
    for (const key of Object.keys(d)) if (!['id', 'rev', 'live'].includes(key)) d[key] = doc[key];
    return { d, parts };
  });
  return { records, dict: data.dictionary };
}
