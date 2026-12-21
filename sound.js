'use strict';
const models = {
  de: {
    title: 'Deutsch',
    name: 'vosk-model-small-de-0.15',
    size: 46499967,
    hash: 'b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43',
  },
  en: {
    title: 'Englisch (USA)',
    name: 'vosk-model-small-en-us-0.15',
    size: 41205931,
    hash: '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498',
  },
};
const speechAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
async function verify(bytes, m) {
  check(
    bytes?.byteLength === m.size,
    'Dateigröße stimmt nicht. Bitte das passende Original-ZIP auswählen.',
  );
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  check(
    Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('') === m.hash,
    'Prüfsumme falsch. Modell wurde verworfen.',
  );
}
function wav(parts, rate, channels) {
  const size = parts.reduce((n, b) => n + b.byteLength, 0),
    header = new ArrayBuffer(44),
    view = new DataView(header);
  let p = 0;
  const str = (t) => {
    for (const c of t) view.setUint8(p++, c.charCodeAt(0));
  };
  const num = (n, s = 4) => {
    view['setUint' + s * 8](p, n, true);
    p += s;
  };
  str('RIFF');
  num(size + 36);
  str('WAVEfmt ');
  num(16);
  num(1, 2);
  num(channels, 2);
  num(rate);
  num(rate * channels * 2);
  num(channels * 2, 2);
  num(16, 2);
  str('data');
  num(size);
  return new Blob([header, ...parts], { type: 'audio/wav' });
}
const audioBlob = async (d) => wav(await audioParts(d.id), d.rate, d.channels);
const sample = (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767);
async function decodeAudio(buf) {
  const ctx = new OfflineAudioContext(2, 1, 16000);
  try {
    return await ctx.decodeAudioData(buf);
  } catch {
    throw new Error('Audioformat nicht lesbar. Bitte PCM-WAV oder MP3 versuchen.');
  }
}
async function convertFile(file, d) {
  check(file.size <= 180e6, 'Bitte eine Audiodatei bis 180 MB auswählen.');
  const data = await decodeAudio(await file.arrayBuffer());
  check(data.duration <= 7200 && data.length, 'Maximal zwei Stunden je Aufnahme.');
  const left = data.getChannelData(0),
    right = data.numberOfChannels >= 2 ? data.getChannelData(1) : null;
  d.channels = right ? 2 : 1;
  d.frames = data.length;
  d.rate = data.sampleRate;
  const parts = [];
  for (let i = 0; i < data.length; i += 160000) {
    const n = Math.min(160000, data.length - i),
      a = new Int16Array(n * d.channels);
    for (let j = 0; j < n; j++) {
      a[j * d.channels] = sample(left[i + j]);
      if (right) a[j * 2 + 1] = sample(right[i + j]);
    }
    parts.push(a.buffer);
  }
  d.parts = parts.length;
  return parts;
}
async function tracks(d, separate) {
  const audio = await decodeAudio(await (await audioBlob(d)).arrayBuffer());
  const a = audio.getChannelData(0);
  if (audio.numberOfChannels === 1) return [a];
  const b = audio.getChannelData(1);
  if (separate) return [a, b];
  return [a.map((v, i) => (v + b[i]) / 2)];
}
// The worker receives only verified model bytes and PCM. No fetch in the recognition path.
function recognize() {
  self.onmessage = async ({ data: { zip, tracks, name } }) => {
    try {
      const api = await LoadVosk({ print: () => {}, printErr: () => {} });
      api.SetLogLevel(-1);
      const files = fflate.unzipSync(new Uint8Array(zip)),
        fs = api.FS;
      for (const [path, bytes] of Object.entries(files)) {
        if (!path.startsWith(name + '/') || path.includes('..')) throw Error();
        if (path.endsWith('/')) fs.mkdir('/' + path.slice(0, -1));
        else fs.writeFile('/' + path, bytes);
        delete files[path];
      }
      const model = new api.Model('/' + name),
        chunk = 8000,
        ptr = api._malloc(chunk * 4);
      const out = [];
      for (let c = 0; c < tracks.length; c++) {
        const rec = new api.Recognizer(model, 16000),
          a = tracks[c];
        rec.SetWords(true);
        function collect(json) {
          const result = JSON.parse(json);
          let group;
          for (const w of result.result || []) {
            if (!group || w.start - group.end > 0.72 || w.end - group.start > 13) {
              group = {
                start: w.start,
                end: w.end,
                speaker: tracks.length === 2 ? (c ? 'Rechts' : 'Links') : '',
                text: w.word,
              };
              out.push(group);
            } else {
              group.end = w.end;
              group.text += ' ' + w.word;
            }
          }
        }
        for (let i = 0; i < a.length; i += chunk) {
          const n = Math.min(chunk, a.length - i);
          for (let j = 0; j < n; j++) api.HEAPF32[ptr / 4 + j] = a[i + j] * 32767;
          if (rec.AcceptWaveform(ptr, n)) collect(rec.Result());
          self.postMessage({ progress: Math.round((100 * (c + (i + n) / a.length)) / tracks.length) });
        }
        collect(rec.FinalResult());
        rec.delete();
      }
      self.postMessage({ out: out.sort((a, b) => a.start - b.start) });
    } catch {
      self.postMessage({ error: true });
    }
  };
}
async function transcribe(d, language, separate, progress, signal) {
  const m = models[language],
    zip = await read('models', language);
  check(zip, 'Modell fehlt. Bitte zuerst unter Sprachmodelle installieren.');
  await verify(zip, m);
  const channels = await tracks(d, separate);
  signal.throwIfAborted();
  return new Promise((ok, no) => {
    const src = URL.createObjectURL(
      new Blob([zipSource, '\n', voskSource, '\n(', recognize.toString(), ')()'], {
        type: 'text/javascript',
      }),
    );
    const w = new Worker(src);
    const fail = () =>
      finish(null, 'Lokale Erkennung fehlgeschlagen. Speicher, WebAssembly und Modell prüfen.');
    let timer;
    function finish(rows, err) {
      clearTimeout(timer);
      w.terminate();
      URL.revokeObjectURL(src);
      if (err) no(new Error(err));
      else ok(rows.map((s) => line(s.text, s.start, Math.max(s.start + 0.01, s.end), s.speaker)));
    }
    signal.addEventListener('abort', () => finish(null, 'Erkennung abgebrochen.'), { once: true });
    function reset() {
      clearTimeout(timer);
      timer = setTimeout(fail, 120000);
    }
    reset();
    w.onerror = fail;
    w.onmessage = ({ data }) => {
      reset();
      if (data.error) fail();
      else if (data.out) finish(data.out);
      else progress(data.progress);
    };
    w.postMessage({ zip, tracks: channels, name: m.name }, [zip, ...channels.map((t) => t.buffer)]);
  });
}
async function localPost(url, body, signal) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal,
      body,
      headers: typeof body === 'string' ? { 'Content-Type': 'application/json' } : {},
    });
    check(res.ok);
    return await res.json();
  } catch {
    throw Error(
      signal.aborted
        ? 'Abgebrochen.'
        : 'Lokaler Dienst antwortet nicht wie erwartet. Adresse, Modell und CORS prüfen.',
    );
  }
}
async function whisper(d, signal) {
  const a = (await tracks(d, false))[0],
    pcm = Int16Array.from(a, sample),
    body = new FormData();
  body.append('file', wav([pcm.buffer], 16000, 1), 'aufnahme.wav');
  body.append('response_format', 'verbose_json');
  body.append('language', 'de');
  body.append('no_context', 'true');
  const res = await localPost('http://127.0.0.1:8080/inference', body, signal);
  check(Array.isArray(res.segments), 'Dienst liefert keine Zeitmarken.');
  return res.segments
    .filter((s) => typeof s.text === 'string' && s.text.trim() && s.start < d.frames / d.rate)
    .map((s) => line(s.text.trim(), s.start, Math.min(s.end, d.frames / d.rate)));
}
// Worklet batches at ~85 ms. The main thread journals one-second pieces.
function processor() {
  class Capture extends AudioWorkletProcessor {
    constructor() {
      super();
      this.buf = new Float32Array(2048);
      this.n = 0;
      this.port.onmessage = (e) => {
        if (e.data === 'flush') {
          this.port.postMessage(this.buf.slice(0, this.n));
          this.n = 0;
          this.port.postMessage('end');
        }
      };
    }
    process(inputs) {
      const a = inputs[0]?.[0];
      if (a)
        for (const v of a) {
          this.buf[this.n++] = v;
          if (this.n === this.buf.length) {
            this.port.postMessage(this.buf);
            this.n = 0;
          }
        }
      return true;
    }
  }
  registerProcessor('capture', Capture);
}
async function microphone(onChunk, onEnd) {
  check(
    navigator.mediaDevices?.getUserMedia && window.AudioContext,
    'Mikrofon hier nicht verfügbar. HTTPS oder localhost nutzen oder eine Datei importieren.',
  );
  let ctx,
    stream,
    source,
    node,
    paused = false,
    resolveFlush;
  const cleanup = () => {
    stream?.getTracks().forEach((t) => t.stop());
    node?.disconnect();
    source?.disconnect();
    ctx?.close().catch(() => {});
  };
  try {
    try {
      ctx = new AudioContext({ sampleRate: 16000 });
    } catch {
      ctx = new AudioContext();
    }
    await ctx.resume();
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false });
    source = ctx.createMediaStreamSource(stream);
    if (ctx.audioWorklet) {
      const url = URL.createObjectURL(
        new Blob(['(', processor.toString(), ')()'], { type: 'text/javascript' }),
      );
      try {
        await ctx.audioWorklet.addModule(url);
        node = new AudioWorkletNode(ctx, 'capture');
        node.port.onmessage = ({ data }) => {
          if (data === 'end') resolveFlush?.();
          else if (!paused && data.length) onChunk(data);
        };
      } catch {
        node = null;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (!node) {
      node = ctx.createScriptProcessor(2048, 1, 1);
      node.onaudioprocess = (e) => {
        if (!paused) onChunk(e.inputBuffer.getChannelData(0).slice());
      };
    }
    stream.getAudioTracks()[0].onended = onEnd;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    node.connect(gain);
    gain.connect(ctx.destination);
    return {
      rate: ctx.sampleRate,
      start() {
        source.connect(node);
      },
      async pause(yes) {
        if (yes) {
          source.disconnect();
          if (node.port)
            await new Promise((r) => {
              resolveFlush = r;
              node.port.postMessage('flush');
              setTimeout(r, 350);
            });
          paused = true;
        } else {
          paused = false;
          source.connect(node);
        }
      },
      cleanup,
    };
  } catch (e) {
    cleanup();
    throw Error('Kein Mikrofonzugriff. Berechtigung und Eingabegerät prüfen oder Audio importieren.');
  }
}
