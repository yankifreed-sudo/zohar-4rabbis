// demo2.js - נבנה על ידי מערכת/אתר/demo2/build.py מתוך הנגן של "דוגמה 1". לא לערוך ביד: עורכים את build.py, js_bind.txt, js_tail.txt.
(() => {
'use strict';
const CAT = window.CATALOG;
const IS_FILE = location.protocol === 'file:';
const KEY = 'zohar-audio-demo2-v1';        // 29.11 "דוגמה 1": הבחירות האחרונות של המאזין (קודם: 'zohar-toldot-4rabbis-v1')
const PKEY = 'zohar-audio-demo-progress-v1';   // "ההספק שלי"
// 24.11 ערב: העותק הפשוט - רק מה שצריך כדי לשמוע (פסקה, שפה, מבטא, מגיד שיעור, נגן וטקסט). דף ההגייה, התיקונים, השאלות,
// "לא הצליח" וכל כלי הפיתוח נשארו בקובץ ומוסתרים (body.simple ב-CSS), ואין פנייה לשרת (/api) כדי שלא יהיו שגיאות בעותק המפורסם.
const SIMPLE = true;
const fetch = (u, o) => (SIMPLE && /\/api\//.test(String(u))) ? Promise.reject(new Error('העותק הפשוט: אין שרת')) : window.fetch(u, o);
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
// 5.11: the translation is called "תרגום" everywhere the user sees it (the internal code stays "he");
// 'pair' = sentence by sentence: the Aramaic sentence, then its translation (the organization's sentence pairs, N <-> N).
// 5.11: the user sees "לשון הזוהר" for the Aramaic (code 'ar') and "תרגום" for the translation (code 'he').
// 29.11 "דוגמה 1" (יענקי), מימין לשמאל: משולב (= מה שנקרא "לשון הזוהר - עם תרגום מיידי") | לשון הזוהר | תרגום | פסוק בפסוק
const LANG_OPTS = [['pair', 'משולב'], ['ar', 'לשון הזוהר'], ['he', 'תרגום'], ['both', 'פסוק בפסוק']];
const PAD_BEFORE = 0.05, PAD_AFTER = 0.15;     // safety margins around a sentence's timings (both sit inside the silence between sentences)
// "השמע", מימין לשמאל: מאמר | פסוק | משפט = כמה מושמע בלחיצה אחת, ולאן "הבא" ו"הקודם" קופצים. "ברצף" הוא מתג נפרד (state.cont).
const MODE_OPTS = [['article', 'מאמר'], ['one', 'פסוק'], ['sentence', 'משפט']];
// השתיקות של "ברצף" (שניות): אחרי משפט / אחרי פסוק / אחרי מאמר. שלושה אורכים לבחירה (יענקי מחליט לפי השמיעה).
const GAPS = [['short', 'קצרה', [0.3, 0.7, 1.5]], ['mid', 'בינונית', [0.5, 1, 2]], ['long', 'ארוכה', [0.8, 1.5, 3]]];
// "איפה אתה שומע?" - the heading and the modes exactly as on ממלכת הזוהר (page זוהר-אודיו, 5.11), in their order;
// the default there is "באוזניות בלימוד מרוכז". Display only: the choice is shown and remembered, the sound is not changed.
const LISTEN_MODES = [
  ['sleep', '🌙', 'באוזניות לפני השינה'],
  ['focus', '🎧', 'באוזניות בלימוד מרוכז'],
  ['car', '🚗', 'ברכב'],
  ['walk', '🚶', 'בהליכה ברחוב'],
  ['bus', '🚌', 'באוטובוס וברכבת'],
  ['home', '🏠', 'בבית, ברמקול'],
  ['hall', '🏛', 'בבית המדרש ובשיעור בציבור'],
  ['shop', '🏪', 'בחנות ובמקום העבודה'],
  ['bg', '🔈', 'ברקע, בעבודה שקטה'],
  ['hard', '👂', 'לשמיעה מוחלשת'],
  ['drill', '🔁', 'לחזרה ושינון'],
];
const LISTEN_DEFAULT = 'focus';
// 10.11 "מגיד שיעור": the voices come from voices.json (via voices.js, built by voices_audio.py); michael = the catalog's audio
const VOICES = window.VOICES || { default: 'michael', voices: [{ id: 'michael', name: 'מיכאל', catalog: true }], audio: {} };
const VOICE_DEFAULT = VOICES.default || 'michael';
// 18.11 "כל הניסיונות": attempts.js (built by מערכת/אתר/attempts_build.py, local only - not published) gives every reading
// attempt a number (by time) and a category, and adds the old attempts' paragraph-א audio as extra voices (engine "archive").
// Without attempts.js (the published copy) the menu is the plain voice list, as before.
const ATT = (window.ATTEMPTS && Array.isArray(window.ATTEMPTS.attempts)) ? window.ATTEMPTS : null;
// 18.11: two views - "לפי שיטה" (source · engine · addition) and "לפי שמיעה" (how it sounds); main = clearly different
function attApplyView(view) {
  const AG = window.ATT_GROUPS; if (!ATT || !AG) return;
  const snd = view === 'sound' && AG.sound_groups;
  ATT.cats = snd ? AG.sound_groups : AG.groups;
  for (const a of ATT.attempts) {
    const g = AG.map[a.num];
    a.main = !!(g && g[1]);
    a.cat = snd ? (AG.sound_map[a.num] || 0) : (g ? g[0] : 0);
  }
}
attApplyView((() => { try { return (JSON.parse(localStorage.getItem(KEY) || '{}') || {}).attView; } catch (e) { return null; } })());
if (ATT) {
  VOICES.audio = VOICES.audio || {};
  const shown = new Set(VOICES.voices.map(v => v.id));
  for (const a of ATT.attempts) {
    const vid = a.voice || a.id;
    if (!a.voice) {                                              // an old attempt: its own audio
      VOICES.voices.push({ id: a.id, name: a.label, engine: 'archive', catalog: false, combos: null, note: '' });
      VOICES.audio[a.id] = a.audio || {};
    } else if (!shown.has(a.voice)) continue;                    // a voice of voices.json that is not in this copy
    const v = VOICES.voices.find(x => x.id === vid);
    if (v) { v.att = a; v.name = a.label; }
  }
  const last = Math.max(0, ...ATT.attempts.map(a => a.num));
  let extra = 0;                                                 // a voice added to voices.json after attempts.js was built
  for (const v of VOICES.voices) if (!v.att) v.att = { num: last + (++extra), cat: 0, label: v.name, id: v.id };
  VOICES.voices.sort((x, y) => x.att.num - y.att.num);
}
// 24.11 ערב: the simple copy shows only the paragraphs that have a recording in some voice (the others have no audio yet)
if (SIMPLE) {
  const have = new Set();
  for (const vid in (VOICES.audio || {})) for (const k in VOICES.audio[vid]) if (VOICES.audio[vid][k] && VOICES.audio[vid][k].file) have.add(k.split('_').slice(0, 2).join('_'));
  if (have.size) {
    CAT.articles.forEach(a => { a.paragraphs = a.paragraphs.filter(p => have.has(p.id)); });
    CAT.articles = CAT.articles.filter(a => a.paragraphs.length);
  }
}
// 24.11 ערב: the engines (voices.json "engines"): every rabbi has a voice per engine (src); the menu shows the rabbis of the
// chosen engine, and the small switch next to the player ("מנוע: Piper / v4") moves to the same rabbi in the other engine
const ENGINES = Array.isArray(VOICES.engines) && VOICES.engines.length ? VOICES.engines : null;
const el = id => document.getElementById(id);
// 29.11 "דוגמה 1": lang 'pair' = "משולב" (ברירת המחדל); mode = כמה מושמע בלחיצה (מאמר / פסוק / משפט); cont = "ברצף";
// gap = אורך השתיקות; voiceManual = המאזין בחר מגיד שיעור בעצמו (ואז שינוי הגייה לא מחליף לו אותו)
const DEFAULTS = { voice: VOICE_DEFAULT, voiceManual: false, lang: 'pair', accent: 'sephardi', mode: 'one', cont: false, gap: 'mid', folded: false, hintSeen: false, titles: false,
                   speed: 1, listen: LISTEN_DEFAULT, para: null, engine: ENGINES ? (VOICES.default_engine || ENGINES[0].id) : null };

// ---------- remembered choices (localStorage, never required) ----------
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return Object.assign({}, DEFAULTS, s || {}); }
  catch (e) { return Object.assign({}, DEFAULTS); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode etc. */ } }
const state = load();
if (!SPEEDS.includes(state.speed)) state.speed = 1;
if (!LISTEN_MODES.some(m => m[0] === state.listen)) state.listen = LISTEN_DEFAULT;
if (!CAT.accents.some(a => a.code === state.accent)) state.accent = 'sephardi';
if (!LANG_OPTS.some(o => o[0] === state.lang)) state.lang = 'pair';
if (!VOICES.voices.some(v => v.id === state.voice)) { state.voice = VOICE_DEFAULT; state.voiceManual = false; }
if (!MODE_OPTS.some(o => o[0] === state.mode)) state.mode = 'one';
if (!GAPS.some(g => g[0] === state.gap)) state.gap = 'mid';
state.cont = !!state.cont; state.voiceManual = !!state.voiceManual;
if (SIMPLE) state.titles = false;                           // no title recordings in this copy
const voiceSrc = v => v.src || (ENGINES ? ENGINES[0].id : '');
const engineVoices = () => ENGINES ? VOICES.voices.filter(v => voiceSrc(v) === state.engine) : VOICES.voices;
function voiceForEngine(e, vid) {                           // the same rabbi in engine e (or the first voice of e)
  const r = (VOICES.voices.find(v => v.id === vid) || {}).rabbi;
  return VOICES.voices.find(v => voiceSrc(v) === e && v.rabbi === r) || VOICES.voices.find(v => voiceSrc(v) === e);
}
if (ENGINES) {
  if (!ENGINES.some(e => e.id === state.engine)) state.engine = VOICES.default_engine || ENGINES[0].id;
  const v0 = VOICES.voices.find(v => v.id === state.voice);
  if (!v0 || voiceSrc(v0) !== state.engine) { const w = voiceForEngine(state.engine, state.voice); if (w) state.voice = w.id; }
}
// 29.11 "דוגמה 1": the "מגיד שיעור" menu is back, with the three maggidim. Every accent has a default maggid
// (voices.json "accent_rabbi": ספרדי = הרב חיים זאיד, חסידי = ר' מיילעך בידערמאן, ליטאי = ר' מיכאל פלג): choosing an accent
// moves to its maggid, unless the listener chose another maggid himself (state.voiceManual) - then he stays.
// "accent_soon" = accents that are not open yet ("בקרוב", cannot be chosen); also an accent with no recording at all.
const ACCR = VOICES.accent_rabbi || null;
const ACC_SOON = new Set(VOICES.accent_soon || []);
const RABBIS = ACCR ? [...new Set(CAT.accents.map(a => ACCR[a.code]).concat(VOICES.voices.map(v => v.rabbi)).filter(Boolean))] : [];
const rabbiVoices = r => VOICES.voices.filter(v => v.rabbi === r);
const voiceHasAcc = (v, accent) => !!v && Object.keys((VOICES.audio || {})[v.id] || {}).some(k => k.endsWith('_' + accent));
const rabbiHasAcc = (r, accent) => rabbiVoices(r).some(v => voiceHasAcc(v, accent));
const rabbiHasAny = r => CAT.accents.some(a => rabbiHasAcc(r, a.code));
const accSoon = accent => !!ACCR && (ACC_SOON.has(accent) || !RABBIS.some(r => rabbiHasAcc(r, accent)));
const curRabbi = () => (VOICES.voices.find(v => v.id === state.voice) || {}).rabbi;
function pickVoice(r) {                                     // the voice of maggid r for the chosen accent: the chosen engine first
  const vs = rabbiVoices(r);
  return vs.find(v => voiceSrc(v) === state.engine && voiceHasAcc(v, state.accent)) || vs.find(v => voiceHasAcc(v, state.accent)) ||
         vs.find(v => voiceSrc(v) === state.engine) || vs[0];
}
function syncVoiceToAccent() {
  if (!ACCR) return;
  const v = pickVoice((state.voiceManual && curRabbi()) || ACCR[state.accent]);
  if (v) { state.voice = v.id; if (ENGINES) state.engine = voiceSrc(v); }
}
if (ACCR) {
  if (accSoon(state.accent)) { const open = CAT.accents.find(a => !accSoon(a.code)); if (open) state.accent = open.code; }
  if (state.voiceManual && !rabbiHasAny(curRabbi())) state.voiceManual = false;
  syncVoiceToAccent();
}

// ---------- catalog helpers ----------
const PARAS = [];
CAT.articles.forEach((a, ai) => a.paragraphs.forEach((p, pi) => PARAS.push({ a, p, ai, pi, idx: PARAS.length })));
const byId = Object.fromEntries(PARAS.map(x => [x.p.id, x]));
const hasFile = s => !!(s && s.file);
const voiceOf = id => VOICES.voices.find(v => v.id === id) || VOICES.voices[0];
const voiceAudio = (vid, key) => { const s = ((VOICES.audio || {})[vid] || {})[key]; return hasFile(s) ? s : null; };
const audioOfV = (vid, p, lang, accent) => voiceOf(vid).catalog
  ? (s => hasFile(s) ? s : null)(p.audio && p.audio[lang] && p.audio[lang][accent]) : voiceAudio(vid, `${p.id}_${lang}_${accent}`);
const titleAudioOfV = (vid, p, accent) => voiceOf(vid).catalog
  ? (s => hasFile(s) ? s : null)(p.title_audio && p.title_audio.he && p.title_audio.he[accent]) : voiceAudio(vid, `${p.id}_title_he_${accent}`);
const audioOf = (p, lang, accent) => audioOfV(state.voice, p, lang, accent);
const titleAudioOf = (p, accent) => titleAudioOfV(state.voice, p, accent);
const langHasAudio = (lang, accent) => PARAS.some(x => audioOf(x.p, lang, accent));
const accentHasAudio = accent => CAT.languages.some(l => langHasAudio(l.code, accent)) || PARAS.some(x => titleAudioOf(x.p, accent));
const voiceHasAccent = (vid, accent) => PARAS.some(x => CAT.languages.some(l => audioOfV(vid, x.p, l.code, accent)) || titleAudioOfV(vid, x.p, accent));
const langsOf = () => (state.lang === 'both' || state.lang === 'pair') ? ['ar', 'he'] : [state.lang];
const accentName = code => (CAT.accents.find(a => a.code === code) || {}).name || code;
const langName = code => code === 'ar' ? 'לשון הזוהר' : 'תרגום';

// ---------- audio source: files from a server, the embedded pack when opened as a local file ----------
// The pack (audio_pack.js) is needed only when the sound goes through Web Audio (Chrome mutes file:// media there).
// Since 5.11 nothing is processed, so the pack is not loaded; set USE_PACK_WHEN_FILE = true when Web Audio is connected again.
const USE_PACK_WHEN_FILE = false;
let packLoaded = false;
const urlCache = {};
const packReady = new Promise(resolve => {
  if (!IS_FILE || !USE_PACK_WHEN_FILE) return resolve(false);
  const s = document.createElement('script');
  s.src = 'audio_pack.js';
  s.onload = () => { packLoaded = !!window.AUDIO_PACK; resolve(packLoaded); };
  s.onerror = () => resolve(false);
  document.head.appendChild(s);
});
async function srcFor(file) {
  if (!IS_FILE) return (CAT.audio_dir || 'audio') + '/' + file;
  await packReady;
  if (!packLoaded) return (CAT.audio_dir || 'audio') + '/' + file;   // no pack: plays, but the equalizer is bypassed
  if (urlCache[file]) return urlCache[file];
  const data = window.AUDIO_PACK[file];
  if (!data) return null;
  const blob = await (await fetch(data)).blob();
  return (urlCache[file] = URL.createObjectURL(blob));
}

// ---------- rendering ----------
// "דוגמה 2" (29.11): the text is the original page's own HTML ("זוהר בגרסא", saved by demo2/capture.py). Nothing is drawn
// here: the rows of the page are only tied to the catalog's sentences. In every article (.maamar-wrap[data-gwrap=N]) the
// rows of pasuk S are .zline[data-seg=S] (the Zohar's words) and .tline[data-seg=S] (the translation), one row = one sentence.
// The page was saved twice, at a computer's width and at a phone's (the site fits its lines to the width): two <template>s.
const content = document.getElementById('content');
let zaWide = null;
function render() {
  for (const a of CAT.articles) for (const p of a.paragraphs) {
    const m = /^m(\d+)_p(\d+)$/.exec(p.id); if (!m) continue;
    const wrap = content.querySelector(`.maamar-wrap[data-gwrap="${+m[1]}"]`); if (!wrap) continue;
    const head = wrap.querySelector('.maamar-head .t') || wrap.querySelector('.maamar-head');
    if (head && !head.querySelector('.za-mark')) { const am = document.createElement('span'); am.className = 'za-mark'; am.dataset.ai = String(CAT.articles.indexOf(a)); head.appendChild(am); }
    const pt = wrap.querySelector(`.ptitle[data-seg="${+m[2]}"]`);
    if (pt) { pt.classList.add('za-ptitle'); pt.dataset.pid = p.id; const mk = document.createElement('span'); mk.className = 'za-mark'; mk.dataset.pid = p.id; pt.appendChild(mk); }
    for (const [lang, cls] of [['ar', 'zline'], ['he', 'tline']]) {
      const rows = wrap.querySelectorAll(`.${cls}[data-seg="${+m[2]}"]`), sents = (p.text[lang] && p.text[lang].sentences) || [];
      if (rows.length !== sents.length) { console.warn('דוגמה 2: מספר השורות בדף שונה ממספר המשפטים', p.id, lang, rows.length, sents.length); continue; }
      rows.forEach((r, k) => { r.classList.add('za-sent'); r.dataset.id = p.id; r.dataset.lang = lang; r.dataset.i = String(sents[k].i); r.title = 'לחיצה: להקריא מכאן'; });
    }
  }
}
function zaMount() {                                         // the page's text for this width (again when the width crosses 760px)
  const wide = !window.matchMedia('(max-width: 760px)').matches;
  if (wide === zaWide) return false;
  zaWide = wide;
  const tpl = document.getElementById(wide ? 'zaTplWide' : 'zaTplNarrow');
  content.innerHTML = ''; content.appendChild(tpl.content.cloneNode(true));
  render();
  return true;
}
const paraEl = id => content.querySelector(`.za-ptitle[data-pid="${id}"]`);
const titleEl = id => null;
const sentEl = (id, lang, i) => content.querySelector(`.za-sent[data-id="${id}"][data-lang="${lang}"][data-i="${i}"]`);

// ---------- controls ----------
// 6.11: short labels for the narrow row (the full name stays as the tooltip)
const SHORT = {};      // the drop-down menus of the narrow panel show the full names
function segButtons(rowId, opts, get, set, soonFn, selId) {
  const row = document.getElementById(rowId); row.innerHTML = '';
  const sel = selId && document.getElementById(selId); if (sel) sel.innerHTML = '';
  for (const [code, name] of opts) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.value = code; b.title = name;
    const full = document.createElement('span'); full.className = 'za-full'; full.textContent = name;
    const short = document.createElement('span'); short.className = 'za-short'; short.textContent = SHORT[code] || name;
    b.append(full, short);
    const soon = soonFn ? soonFn(code) : false;
    if (soon) { b.classList.add('za-soon'); const badge = document.createElement('span'); badge.className = 'za-badge'; badge.textContent = 'בקרוב'; b.appendChild(badge); b.title = name + ' - אין עדיין הקלטה'; }
    b.setAttribute('aria-pressed', String(get() === code));
    b.addEventListener('click', () => { set(code); refreshControls(); save(); });
    row.appendChild(b);
    if (sel) { const o = document.createElement('option'); o.value = code; o.textContent = (SHORT[code] || name) + (soon ? ' (בקרוב)' : ''); o.title = name; sel.appendChild(o); }
  }
  if (sel) { sel.value = get(); sel.onchange = () => { set(sel.value); refreshControls(); save(); }; }
}
// the one settings row (6.11): never wraps; when it does not fit, narrow it step by step
function fitSettings() {                                    // 29.11: the settings wrap to more rows; only the header's height is measured
  placeListenMenu();
}
// ---------- 18.11 "כל הניסיונות": category + attempt + previous / next (only with attempts.js) ----------
const pad2 = n => String(n).padStart(2, '0');
// available = has audio in the chosen language(s) and accent (any paragraph; the old attempts have paragraph א only)
const attOk = vid => langsOf().some(l => PARAS.some(x => audioOfV(vid, x.p, l, state.accent))) ||
                     (state.titles && PARAS.some(x => titleAudioOfV(vid, x.p, state.accent)));
const attCats = () => (ATT.cats || []).concat(VOICES.voices.some(v => !v.att.cat) ? [{ id: 0, name: 'נוספו אחר כך' }] : []);
// RLM marks keep "34 · Piper · מיכאל" in this order inside the right-to-left menu (a number next to Latin letters jumps otherwise)
const RLM = '‏';
const attText = v => (RLM + (v.att.main ? '★ ' : '') + `${pad2(v.att.num)} · ${v.att.label}` + (v.att.rejected ? ` ✗ נפסל · ${v.att.rejected}` : '')).replace(/ · /g, ` ${RLM}·${RLM} `);
const esc1 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function attCurCat() {
  const cats = attCats().map(c => c.id);
  return cats.includes(state.attCat) ? state.attCat : voiceOf(state.voice).att.cat;
}
function refreshAttempts(vs) {
  document.body.classList.add('has-att');
  const pb = document.getElementById('pagesBtn');               // "דפי ניסיון": only where attempts.js is (the local site)
  if (pb && !window.PUBLISHED_READONLY) { pb.hidden = false; pb.textContent = `דפי ניסיון (${(ATT.pages || []).length})`; }
  const row = document.getElementById('attRow'); row.hidden = false;
  const slot = document.getElementById('attVoiceSlot');
  if (vs.parentElement !== slot) slot.appendChild(vs);           // the attempt select moves from the settings row to this row
  const cs = document.getElementById('attCat'), cat = attCurCat();
  cs.innerHTML = attCats().map(c => {
    const all = VOICES.voices.filter(v => v.att.cat === c.id), ok = all.filter(v => attOk(v.id)).length;
    const mn = all.filter(v => v.att.main).length;
    const cnt = window.ATT_GROUPS ? `${mn} עיקריים, ${all.length} בסך הכול` : `${ok}/${all.length}`;
    return `<option value="${c.id}" title="${esc1(c.about || c.name)}">${c.id ? c.id + '. ' : ''}${esc1(c.name)} (${cnt})</option>`;
  }).join('');
  cs.value = String(cat);
  cs.onchange = () => {
    state.attCat = Number(cs.value);
    const first = VOICES.voices.find(v => v.att.cat === state.attCat && attOk(v.id));
    if (first && first.id !== state.voice) { state.voice = first.id; refreshControls(); save(); afterVoiceChange(); }
    else { refreshControls(); save(); }
  };
  const av = document.getElementById('attView');
  if (av) {
    av.hidden = !window.ATT_GROUPS; av.value = state.attView === 'sound' ? 'sound' : 'method';
    av.onchange = () => { state.attView = av.value; attApplyView(state.attView); state.attCat = voiceOf(state.voice).att.cat; refreshControls(); save(); };
  }
  const mo = document.getElementById('attMainOnly');
  if (mo) { mo.checked = !!state.attMainOnly; mo.onchange = () => { state.attMainOnly = mo.checked; refreshControls(); save(); }; }
  const showV = v => !state.attMainOnly || v.att.main || v.id === state.voice;
  const list = VOICES.voices.filter(v => v.att.cat === cat && showV(v));
  let opts = list.map(v => {
    const ok = attOk(v.id), why = ok ? '' : ' – ' + (v.note || 'לא זמין');
    const sty = window.ATT_GROUPS ? (v.att.main ? ' style="font-weight:700;color:#0b57d0"' : ' style="color:#8a8a8a"') : '';
    return `<option value="${v.id}"${sty}${ok ? '' : ' disabled'} title="${esc1(attText(v) + (v.att.about ? ' – ' + v.att.about : ''))}">${esc1(attText(v) + why)}</option>`;
  }).join('');
  if (!list.some(v => v.id === state.voice)) opts = `<option value="" disabled>— בחר ניסיון —</option>` + opts;
  vs.innerHTML = opts;
  vs.value = list.some(v => v.id === state.voice) ? state.voice : '';
  vs.onchange = () => { if (!vs.value) return; state.voice = vs.value; state.attCat = voiceOf(vs.value).att.cat; refreshControls(); save(); afterVoiceChange(); };
  const order = VOICES.voices, k = order.findIndex(v => v.id === state.voice);
  const step = d => { for (let j = k + d; j >= 0 && j < order.length; j += d) if (attOk(order[j].id) && (!state.attMainOnly || order[j].att.main)) return order[j]; return null; };
  const prev = document.getElementById('attPrev'), next = document.getElementById('attNext');
  const pv = step(-1), nv = step(1);
  prev.disabled = !pv; next.disabled = !nv;
  prev.title = pv ? 'הקודם: ' + attText(pv) : 'אין ניסיון קודם זמין';
  next.title = nv ? 'הבא: ' + attText(nv) : 'אין ניסיון הבא זמין';
  prev.onclick = () => { if (pv) pick(pv); };
  next.onclick = () => { if (nv) pick(nv); };
  function pick(v) { state.voice = v.id; state.attCat = v.att.cat; refreshControls(); save(); afterVoiceChange(); }
  const v = voiceOf(state.voice), a = v.att, info = document.getElementById('attInfo');
  const part = (() => {                                          // "(קטע)": which sentences of paragraph א it has
    const au = VOICES.audio && VOICES.audio[v.id];
    if (!au || v.catalog) return '';
    const e = au[`m01_p01_${langsOf()[0]}_${state.accent}`] || au[`m01_p01_${langsOf()[1] || ''}_${state.accent}`];
    if (!e || !e.partial) return '';
    const ss = e.timings.sentences.map(s => s.i + 1);
    return ` · <b>קטע</b>: ${ss.length === 1 ? 'משפט ' + ss[0] : 'משפטים ' + ss[0] + '–' + ss[ss.length - 1]} של פסקה א`;
  })();
  info.innerHTML = list.some(x => x.id === state.voice) || cat === a.cat
    ? `<b>ניסיון ${pad2(a.num)} מתוך ${order.length}</b>` + (a.when ? ` · ${esc1(a.when_he || a.when)}` : '') +
      (a.rejected ? ` · <span class="rej">✗ נפסל: ${esc1(a.rejected)}</span>` : '') + part +
      (a.about ? ` · ${esc1(a.about)}` : '') + (a.src ? ` · מקור: ${esc1(a.src)}` : '')
    : 'בחר ניסיון מהקטגוריה הזו (מה שמסומן "לא זמין" אין לו הקלטה בשפה ובמבטא שנבחרו).';
}
function afterVoiceChange() {
  // the old attempts have paragraph א only: when the current paragraph has no audio in the new voice, go to one that has
  const has = p => langsOf().some(l => audioOf(p, l, state.accent));
  const idx = currentIdx();
  if (!has(PARAS[idx].p)) {
    const k = PARAS.findIndex(y => has(y.p));
    if (k >= 0) {
      if (playing) { startPara(k); return; }
      token++; audio.pause(); cur = null; clearActive(); markCurrent(k);
      const el = paraEl(PARAS[k].p.id); if (el) scrollToBand(el);
      updateUi(); return;
    }
  }
  onLangOrAccentChanged();
}
function refreshControls() {
  segButtons('langRow', LANG_OPTS, () => state.lang, v => { state.lang = v; onLangOrAccentChanged(); },
    code => code === 'both' ? !(langHasAudio('ar', state.accent) || langHasAudio('he', state.accent))
         : code === 'pair' ? !(langHasAudio('ar', state.accent) && langHasAudio('he', state.accent))
         : !langHasAudio(code, state.accent), 'langSel');
  segButtons('accentRow', CAT.accents.map(a => [a.code, a.name]), () => state.accent,
    v => { if (ACCR && accSoon(v)) return; state.accent = v; syncVoiceToAccent(); onLangOrAccentChanged(); },
    code => ACCR ? accSoon(code) : !accentHasAudio(code), 'accentSel');
  if (ACCR) {                                                     // an accent that is not open yet cannot be chosen
    document.querySelectorAll('#accentRow button').forEach(b => { if (accSoon(b.dataset.value)) { b.disabled = true; b.title = b.title.replace(' - אין עדיין הקלטה', '') + ' - בקרוב'; } });
    document.querySelectorAll('#accentSel option').forEach(o => { if (accSoon(o.value)) o.disabled = true; });
  }
  const vs = el('voiceSel');                                      // "מגיד שיעור"
  if (ATT) refreshAttempts(vs);                                   // 18.11: category + attempt + previous / next (not in this copy)
  else if (ACCR) {                                                // 29.11: the three maggidim; the default one follows the accent
    vs.innerHTML = RABBIS.map(r => {
      const name = (rabbiVoices(r)[0] || {}).name || r, ok = rabbiHasAcc(r, state.accent);
      const why = !rabbiHasAny(r) ? 'בקרוב' : (ok ? '' : 'אין הקלטה בהגייה הזו');
      return `<option value="${r}"${ok || r === curRabbi() ? '' : ' disabled'}>${esc1(name)}${why ? ' – ' + why : ''}</option>`;
    }).join('');
    vs.value = curRabbi();
    vs.onchange = () => {
      const r = vs.value, v = pickVoice(r);
      state.voiceManual = r !== ACCR[state.accent];               // the accent's own maggid = not a choice against the default
      if (v) { state.voice = v.id; if (ENGINES) state.engine = voiceSrc(v); }
      refreshControls(); save(); afterVoiceChange();
    };
  } else {
    vs.innerHTML = engineVoices().map(v => {
      const ok = voiceHasAccent(v.id, state.accent);
      return `<option value="${v.id}"${ok ? '' : ' disabled'}>${v.name}${ok ? '' : ' – ' + (v.note || 'לא זמין בהגייה הזו')}</option>`;
    }).join('');
    vs.value = state.voice;
    vs.onchange = () => { state.voice = vs.value; refreshControls(); save(); onLangOrAccentChanged(); };
  }
  refreshEngine();
  segButtons('modeRow', MODE_OPTS, () => state.mode, v => { state.mode = v; onModeChanged(); }, null, 'modeSel');
  el('contToggle').checked = !!state.cont; el('contYn').textContent = state.cont ? 'כן' : 'לא';
  const gs = el('gapSel');
  if (gs.options.length !== GAPS.length) gs.innerHTML = GAPS.map(g => `<option value="${g[0]}">שתיקה ${g[1]} (${g[2].join(' / ')} שנ')</option>`).join('');
  gs.value = state.gap;
  el('titlesToggle').checked = !!state.titles;
  el('speedVal').textContent = state.speed + '×';
  const ss = el('speedSel');
  if (ss.options.length !== SPEEDS.length) { ss.innerHTML = SPEEDS.map(v => `<option value="${v}">${v}×</option>`).join(''); ss.onchange = () => setSpeed(+ss.value); }
  ss.value = String(state.speed);
  el('speedDown').disabled = SPEEDS.indexOf(state.speed) === 0;
  el('speedUp').disabled = SPEEDS.indexOf(state.speed) === SPEEDS.length - 1;
  const missing = langsOf().filter(l => !langHasAudio(l, state.accent));
  el('notice').textContent = missing.length
    ? `אין עדיין הקלטה ב${missing.map(langName).join(' וב')} בהגייה ה${accentName(state.accent)}ת של ${voiceOf(state.voice).name} (בקרוב)` +
      (missing.length < langsOf().length ? ` - מושמע ${langName(langsOf().find(l => !missing.includes(l)))} בלבד.` : '.')
    : '';
  refreshListenUi();
  fitSettings();
  updateUi();
}
// 24.11 ערב: the small engine switch next to the player: "מנוע: Piper / v4" (Piper = the default)
function refreshEngine() {
  const box = document.getElementById('engineSw');
  if (!box) return;
  if (!ENGINES || ENGINES.length < 2) { box.hidden = true; return; }
  box.hidden = false; box.innerHTML = '';
  box.appendChild(document.createTextNode('מנוע: '));
  ENGINES.forEach((e, k) => {
    if (k) box.appendChild(document.createTextNode(' / '));
    const w = voiceForEngine(e.id, state.voice);
    const any = w && PARAS.some(x => CAT.languages.some(l => audioOfV(w.id, x.p, l.code, state.accent)));
    const b = document.createElement('button'); b.type = 'button'; b.dataset.engine = e.id;
    const off = !any && state.engine !== e.id;
    b.innerHTML = `<bdi>${e.name}</bdi>` + (off ? ' (לא זמין)' : '');
    b.setAttribute('aria-pressed', String(state.engine === e.id));
    b.title = (e.about || e.name) + (any ? '' : ' – לא זמין ב' + (w ? w.name : 'קול הזה') + ' במבטא הזה');
    if (off) b.disabled = true;
    b.addEventListener('click', () => {
      if (state.engine === e.id || !w) return;
      state.engine = e.id; state.voice = w.id;
      refreshControls(); save(); afterVoiceChange();
    });
    box.appendChild(b);
  });
}
function refreshListenUi() {
  const row = document.getElementById('listenRow'); row.innerHTML = '';
  for (const [code, icon, name] of LISTEN_MODES) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.value = code;
    const ic = document.createElement('span'); ic.className = 'za-ic'; ic.textContent = icon;
    b.append(ic, document.createTextNode(' ' + name));
    b.setAttribute('aria-pressed', String(state.listen === code));
    b.addEventListener('click', () => { state.listen = code; applyListeningMode(code); refreshControls(); save(); listenMenu(false); });
    row.appendChild(b);
  }
  const lm = LISTEN_MODES.find(m => m[0] === state.listen) || LISTEN_MODES[1];
  const cur = document.getElementById('listenCur'); cur.textContent = '';
  const ci = document.createElement('span'); ci.className = 'za-ic'; ci.textContent = lm[1];
  const cn = document.createElement('span'); cn.className = 'za-nm'; cn.textContent = ' ' + lm[2];
  cur.append(ci, cn);
  document.getElementById('listenBtn').title = 'איפה אתה שומע? ' + lm[2];
}
// the drop-down of "איפה אתה שומע?" (6.11): the heading button opens/closes it; a choice or a click outside closes it
function listenMenu(open) {
  const m = document.getElementById('listenMenu'), b = document.getElementById('listenBtn');
  m.classList.toggle('za-open', open); b.setAttribute('aria-expanded', String(open));
  if (open) placeListenMenu();
}
function placeListenMenu() {
  const m = document.getElementById('listenMenu');
  if (!m.classList.contains('za-open')) return;
  const r = document.getElementById('listenBtn').getBoundingClientRect(), vw = window.innerWidth;
  const vh = window.innerHeight;
  const w = Math.min(290, vw - 16);
  let right = vw - r.right;                                           // RTL: the menu's right edge under the button's right edge
  right = Math.max(8, Math.min(right, vw - w - 8));                   // ... but always inside the screen
  m.style.right = right + 'px'; m.style.left = 'auto'; m.style.width = w + 'px';
  const below = vh - r.bottom - 8, above = r.top - 8;
  if (below >= 220 || below >= above) { m.style.top = (r.bottom + 4) + 'px'; m.style.bottom = 'auto'; m.style.maxHeight = (below - 4) + 'px'; }
  else { m.style.bottom = (window.innerHeight - r.top + 4) + 'px'; m.style.top = 'auto'; m.style.maxHeight = (above - 4) + 'px'; }
}
document.getElementById('listenBtn').addEventListener('click', () => listenMenu(!document.getElementById('listenMenu').classList.contains('za-open')));
document.addEventListener('click', e => {
  const m = document.getElementById('listenMenu');
  if (m.classList.contains('za-open') && !m.contains(e.target) && !document.getElementById('listenBtn').contains(e.target)) listenMenu(false);
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') listenMenu(false); });
window.addEventListener('resize', fitSettings);
document.addEventListener('scroll', placeListenMenu, true);
function applyListeningMode(code) {
  // RESERVED FOR A FUTURE HOOKUP (5.11): the listening mode is display only. When the audio processing per mode is decided,
  // connect it here (Web Audio graph on `audio`, or a pre-made version per mode). Today nothing changes in the sound.
}
function restartHere() {                                    // a choice changed: go on from the sentence we are on, the new way
  if (playing && cur) { const s = lastSent && lastSent.pid === PARAS[cur.idx].p.id ? lastSent : null; startPara(cur.idx, s ? { at: s } : {}); }
  else { token++; audio.pause(); clearWait(); cur = null; clearActive(); updateUi(); }
}
function onLangOrAccentChanged() { restartHere(); }
function onModeChanged() { restartHere(); }
document.getElementById('titlesToggle').addEventListener('change', e => { state.titles = e.target.checked; refreshControls(); save(); });
document.getElementById('speedDown').addEventListener('click', () => setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(state.speed) - 1)]));
document.getElementById('speedUp').addEventListener('click', () => setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(state.speed) + 1)]));
function setSpeed(v) { state.speed = v; applySpeed(); refreshControls(); save(); }

// ---------- player ----------
const audio = new Audio();
// 9.11: the progress bar seeks: click or drag on it moves inside the file that is playing (a sentence segment stays
// inside its own start / end). The bar runs left to right, like the time.
(() => {
  const bar = document.querySelector('.za-progress');
  let drag = false;
  const seekTo = ev => {
    if (!audio.duration) return;
    const r = bar.getBoundingClientRect();
    let t = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * audio.duration;
    const it = typeof cur !== 'undefined' && cur && cur.items && cur.items[cur.k];
    if (it && it.endTime != null) t = Math.min(Math.max(t, it.startTime || 0), it.endTime - 0.05);
    try { audio.currentTime = t; } catch (e) {}
    document.getElementById('bar').style.width = (100 * t / audio.duration) + '%';
  };
  bar.addEventListener('pointerdown', ev => { drag = true; bar.classList.add('za-drag'); bar.setPointerCapture(ev.pointerId); seekTo(ev); });
  bar.addEventListener('pointermove', ev => { if (drag) seekTo(ev); });
  const end = () => { drag = false; bar.classList.remove('za-drag'); };
  bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
})();
audio.preload = 'auto';
function applySpeed() {
  audio.playbackRate = state.speed;
  audio.preservesPitch = true; audio.mozPreservesPitch = true; audio.webkitPreservesPitch = true;
}
// No Web Audio processing since 5.11 (the equalizer was replaced by the display-only "איפה אתה שומע?"): the <audio>
// element plays the file as it is. A future hookup goes into applyListeningMode().

let cur = null;          // { idx, items, k }
let playing = false;
let token = 0;
let activeEl = null;
let rafId = 0;
let lastSent = null;     // { pid, lang, i }: the sentence that was marked last ("play" and "next" continue from it)
let waitTimer = 0, waitNext = null;                          // a silence between two parts ("ברצף", and inside a pasuk)
const PADS = PAD_BEFORE + PAD_AFTER;
const isNarrow = () => window.matchMedia('(max-width: 899px)').matches;
const gapOf = kind => (GAPS.find(g => g[0] === state.gap) || GAPS[1])[2][kind];     // 0 = after a sentence, 1 = a pasuk, 2 = an article
function clearWait() { clearTimeout(waitTimer); waitTimer = 0; waitNext = null; }
function wait(sec, fn) {                                     // a short, natural silence, then fn (pause keeps fn for the next "play")
  audio.pause();
  if (!(sec > 0.03)) { fn(); return; }
  const my = token;
  waitNext = fn;
  waitTimer = setTimeout(() => { waitTimer = 0; if (my !== token || !waitNext || !playing) return; waitNext = null; fn(); }, sec * 1000);
}

// ---------- 29.11 "ההספק שלי": what the listener heard - in his own browser only (localStorage), no account, no server ----------
function loadProg() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) {}
  p = (p && typeof p === 'object') ? p : {};
  return { done: p.done || {}, started: p.started || {}, heard: p.heard || {}, days: p.days || {}, total: +p.total || 0, last: p.last || null };
}
let prog = loadProg(), progDirty = false, progSaved = 0;
function saveProg(force) {
  if (!progDirty) return;
  const now = Date.now();
  if (!force && now - progSaved < 5000) return;
  progSaved = now; progDirty = false;
  try { localStorage.setItem(PKEY, JSON.stringify(prog)); } catch (e) {}
}
const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const paraStatus = pid => prog.done[pid] ? 2 : (prog.started[pid] ? 1 : 0);
const artStatus = a => { const ps = a.paragraphs.map(p => paraStatus(p.id)); return ps.every(s => s === 2) ? 2 : (ps.some(s => s) ? 1 : 0); };
function setMark(m, st, what) {
  m.className = 'za-mark' + (st === 2 ? ' za-done' : st === 1 ? ' za-half' : '');
  m.textContent = st === 2 ? '✓' : '';
  m.title = st === 2 ? `שמעת את ה${what} עד הסוף` : st === 1 ? `התחלת את ה${what} ולא סיימת` : '';
}
function updateMarks() {
  content.querySelectorAll('.za-mark[data-pid]').forEach(m => setMark(m, paraStatus(m.dataset.pid), 'פסוק'));
  content.querySelectorAll('.za-mark[data-ai]').forEach(m => setMark(m, artStatus(CAT.articles[+m.dataset.ai]), 'מאמר'));
}
function markHeard(p, lang, i) {                             // a sentence was heard (almost) to its end
  const h = prog.heard[p.id] || (prog.heard[p.id] = {}), list = h[lang] || (h[lang] = []);
  if (list.includes(i)) return;
  list.push(i); progDirty = true;
  let changed = false;
  if (!prog.started[p.id]) { prog.started[p.id] = 1; changed = true; }
  // a pasuk is done when all its sentences were heard in one of the two languages (a click alone never marks it)
  const full = l => { const ss = (p.text[l] && p.text[l].sentences) || []; return ss.length && ss.every(s => (h[l] || []).includes(s.i)); };
  if (!prog.done[p.id] && (full('ar') || full('he'))) { prog.done[p.id] = 1; changed = true; }
  if (changed) { updateMarks(); saveProg(true); }
}
let trkItem = null, trkT = null, trkWall = 0;
const heardAcc = {};
function track() {                                           // on every "timeupdate": learning time, and which sentences were really heard
  const it = cur && cur.items[cur.k], now = performance.now();
  if (!it || audio.paused || !playing) { trkItem = null; trkT = null; trkWall = 0; return; }
  if (trkWall) { const dw = (now - trkWall) / 1000; if (dw > 0 && dw < 2) { const d = today(); prog.days[d] = (prog.days[d] || 0) + dw; prog.total += dw; progDirty = true; } }
  trkWall = now;
  const t = audio.currentTime;
  if (trkItem === it && trkT != null) {
    const dt = t - trkT;
    if (dt > 0 && dt < 2.5) {                                // a seek (the bar) is not listening
      const s = it.a.timings.sentences.find(z => t >= z.start - 0.1 && t <= z.end + 0.3);
      if (s) {
        const key = it.x.p.id + '|' + it.lang + '|' + s.i;
        heardAcc[key] = (heardAcc[key] || 0) + dt;
        if (heardAcc[key] >= 1 && !prog.started[it.x.p.id]) { prog.started[it.x.p.id] = 1; progDirty = true; updateMarks(); }
        if (heardAcc[key] >= 0.8 * (s.end - s.start)) markHeard(it.x.p, it.lang, s.i);
      }
    }
  }
  trkItem = it; trkT = t;
  saveProg(false);
}
function rememberPlace(pid, lang, i) {                       // for "המשך מאיפה שעצרתי": the sentence and the choices
  prog.last = { para: pid, lang, i, when: Date.now(),
    choices: { lang: state.lang, accent: state.accent, voice: state.voice, voiceManual: state.voiceManual, engine: state.engine, mode: state.mode, cont: state.cont, gap: state.gap, speed: state.speed } };
  progDirty = true;
}
function resumeLast() {
  const L = prog.last, x = L && byId[L.para];
  if (!x) return;
  const c = L.choices || {};
  if (LANG_OPTS.some(o => o[0] === c.lang)) state.lang = c.lang;
  if (CAT.accents.some(a => a.code === c.accent) && !accSoon(c.accent)) state.accent = c.accent;
  if (VOICES.voices.some(v => v.id === c.voice)) { state.voice = c.voice; state.voiceManual = !!c.voiceManual; if (ENGINES && c.engine) state.engine = c.engine; }
  if (MODE_OPTS.some(o => o[0] === c.mode)) state.mode = c.mode;
  if (GAPS.some(g => g[0] === c.gap)) state.gap = c.gap;
  if (SPEEDS.includes(c.speed)) state.speed = c.speed;
  state.cont = !!c.cont;
  token++; audio.pause(); clearWait(); cur = null; clearActive();
  applySpeed(); refreshControls(); save();
  startPara(x.idx, { at: { lang: L.lang, i: L.i }, exact: true });
}
const fmtTime = sec => { const m = Math.floor(sec / 60); return m < 1 ? (sec >= 1 ? 'פחות מדקה' : '0 דקות') : m < 60 ? `${m} דקות` : `${Math.floor(m / 60)} שע' ו-${m % 60} דק'`; };
function gRender() {
  const nd = PARAS.filter(x => prog.done[x.p.id]).length, nh = PARAS.filter(x => !prog.done[x.p.id] && prog.started[x.p.id]).length;
  const ad = CAT.articles.filter(a => artStatus(a) === 2).length;
  const num = (b, s) => `<div class="zg-num"><b>${b}</b><span>${s}</span></div>`;
  el('gNums').innerHTML = num(`${nd} <small style="font-size:.6em">מתוך ${PARAS.length}</small>`, 'פסוקים ששמעת עד הסוף' + (nh ? ` (ועוד ${nh} שהתחלת)` : '')) +
    num(`${ad} <small style="font-size:.6em">מתוך ${CAT.articles.length}</small>`, 'מאמרים שהושלמו') +
    num(fmtTime(prog.days[today()] || 0), 'למדת היום') + num(fmtTime(prog.total), 'למדת בסך הכול');
  const ul = el('gList'); ul.innerHTML = '';
  CAT.articles.forEach(a => {
    const li = document.createElement('li'), m = document.createElement('span'), st = artStatus(a);
    setMark(m, st, 'מאמר');
    const t = document.createElement('span'); t.textContent = a.title_display || a.title;
    const s = document.createElement('small'); s.textContent = (st === 2 ? 'הושלם · ' : '') + `${a.paragraphs.filter(p => prog.done[p.id]).length} מתוך ${a.paragraphs.length} פסוקים`;
    li.append(m, t, s); ul.appendChild(li);
  });
}
function gShow(open) { saveProg(true); if (open) gRender(); el('gpage').hidden = !open; }
el('progBtn').addEventListener('click', () => gShow(true));
el('gClose').addEventListener('click', () => gShow(false));
el('gpage').addEventListener('click', e => { if (e.target === el('gpage')) gShow(false); });
el('gReset').addEventListener('click', () => {
  if (!window.confirm('למחוק את כל ההספק שנשמר בדפדפן הזה (הסימונים, זמן הלימוד והמקום שבו עצרת)?\nאי אפשר לבטל את המחיקה.')) return;
  prog = { done: {}, started: {}, heard: {}, days: {}, total: 0, last: null };
  for (const k in heardAcc) delete heardAcc[k];
  progDirty = true; saveProg(true); updateMarks(); gRender(); updateUi();
});
el('resumeBtn').addEventListener('click', resumeLast);
audio.addEventListener('timeupdate', track);
window.addEventListener('pagehide', () => saveProg(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) saveProg(true); });

// ---------- what is played: the parts (items) of one pasuk, by "לשון" and by "השמע" ----------
// u = the "sentence unit" of an item (in "משולב": the Zohar's sentence and its translation are one unit).
// A translation sentence that is (almost) the same as the Zohar's sentence (catalog: translation_same, 90%+) is read once
// only: in "משולב" (pair) and - since 29.11 - also in "פסוק בפסוק" (both).
function segItem(x, lang, a, k, u) {
  const s = a.timings.sentences[k];
  return { x, kind: 'text', lang, a, seg: k, u, startTime: Math.max(0, s.start - PAD_BEFORE), endTime: s.end + PAD_AFTER };
}
function paraItems(x) {
  const p = x.p, items = [], missing = [];
  const ar = audioOf(p, 'ar', state.accent), he = audioOf(p, 'he', state.accent);
  const sents = a => a ? a.timings.sentences : [];
  for (const l of langsOf()) if (!(l === 'ar' ? ar : he)) missing.push(l);
  const heSame = s => !!ar && sents(ar).some(z => z.i === s.i) && !!((p.text.he.sentences.find(z => z.i === s.i) || {}).translation_same);
  let u = 0;
  if (state.lang === 'pair') {
    const n = Math.max(sents(ar).length, sents(he).length);
    for (let k = 0; k < n; k++) {
      const before = items.length;
      if (sents(ar)[k]) items.push(segItem(x, 'ar', ar, k, u));
      if (sents(he)[k] && !heSame(sents(he)[k])) items.push(segItem(x, 'he', he, k, u));
      if (items.length > before) u++;
    }
    return { items, missing };
  }
  for (const l of langsOf()) {
    const a = l === 'ar' ? ar : he, ss = sents(a);
    if (!a) continue;
    const skip = s => state.lang === 'both' && l === 'he' && heSame(s);
    if (state.mode === 'sentence') { ss.forEach((s, k) => { if (!skip(s)) items.push(segItem(x, l, a, k, u++)); }); continue; }
    if (!ss.some(skip)) { items.push({ x, kind: 'text', lang: l, a, u: u++, startTime: 0, from: 0, to: ss.length - 1 }); continue; }   // the whole file
    let run = null;                                          // the file without the skipped sentences: runs of sentences
    ss.forEach((s, k) => {
      if (skip(s)) { run = null; return; }
      if (!run) { run = { x, kind: 'text', lang: l, a, u: u++, startTime: Math.max(0, s.start - PAD_BEFORE), endTime: s.end + PAD_AFTER, from: k, to: k }; items.push(run); }
      else { run.endTime = s.end + PAD_AFTER; run.to = k; }
    });
  }
  return { items, missing };
}
function findStart(items, lang, i) {                         // where sentence i of lang is read: the item, and the time inside it
  for (let k = 0; k < items.length; k++) {
    const it = items[k]; if (it.lang !== lang) continue;
    const ss = it.a.timings.sentences;
    if (it.seg != null) { if (ss[it.seg].i === i) return { k }; continue; }
    const j = ss.findIndex(z => z.i === i);
    if (j >= it.from && j <= it.to) return { k, t: j === it.from ? null : Math.max(0, ss[j].start - PAD_BEFORE) };
  }
  return null;
}
const sentOfItem = it => ({ pid: it.x.p.id, lang: it.lang, i: it.a.timings.sentences[it.seg != null ? it.seg : it.from].i });
function markCurrent(idx) {
  content.querySelectorAll('.za-cur').forEach(e => e.classList.remove('za-cur'));
  const pe = paraEl(PARAS[idx].p.id); if (pe) pe.classList.add('za-cur');
  state.para = PARAS[idx].p.id; save();
}
// o.at = { lang, i }: start from that sentence (a click on a sentence, "next sentence", "המשך מאיפה שעצרתי")
function startPara(idx, o) {
  o = o || {};
  clearWait();
  const { items, missing } = paraItems(PARAS[idx]);
  cur = { idx, items, k: -1 };
  markCurrent(idx);
  if (!items.length) {
    msg(`אין הקלטה לפסוק ${PARAS[idx].p.letter} (${missing.map(langName).join(', ')}) - בקרוב`);
    const n = idx + 1;
    if (n < PARAS.length && (state.cont || (state.mode === 'article' && PARAS[n].ai === PARAS[idx].ai))) { startPara(n); return; }
    stop(); return;
  }
  let k = 0, t = null;
  if (o.at) { const f = findStart(items, o.at.lang, o.at.i) || findStart(items, 'ar', o.at.i) || findStart(items, 'he', o.at.i); if (f) { k = f.k; t = f.t; } }
  while (!o.exact && t == null && k > 0 && items[k - 1].u === items[k].u) k--;      // "משולב": from the start of the unit (the Zohar's sentence first)
  if (t != null) items[k] = Object.assign({}, items[k], { startTime: t });
  cur.k = k - 1;
  nextItem();
}
let gapStart = 0, lastGapMs = null;                     // the silence between two parts (measured, for checking)
const prefetched = {};
function prefetch(url) {                                 // warm the browser cache with the next file, so the switch is quick
  if (!url || prefetched[url]) return;
  const a = new Audio(); a.preload = 'auto'; a.src = url; prefetched[url] = a;
}
function nextItem() {
  cur.k++;
  playItem(cur.items[cur.k]);
}
// the part that was playing ended: what now? ("השמע" = how much one press plays; "ברצף" = go on by itself)
function itemEnded() {
  if (!cur) return;
  gapStart = performance.now();
  const it = cur.items[cur.k], nx = cur.items[cur.k + 1];
  if (nx) {
    if (state.mode === 'sentence' && nx.u !== it.u) {       // the end of a sentence
      if (!state.cont) { finishUnit(); return; }
      wait(gapOf(0) - PADS, nextItem); return;
    }
    // inside the pasuk: the pasuk in the Zohar's words and then in translation = a pasuk's silence; sentence parts = a sentence's
    const g = (it.seg == null && nx.lang !== it.lang) ? gapOf(1) : (nx.u === it.u ? gapOf(0) * 0.6 : gapOf(0)) - PADS;
    wait(g, nextItem); return;
  }
  const i = cur.idx, n = i + 1;                              // the end of the pasuk
  if (n >= PARAS.length) { stop(true); return; }
  const newArt = PARAS[n].ai !== PARAS[i].ai;
  if (!newArt && (state.mode === 'article' || state.cont)) { wait(gapOf(1), () => startPara(n)); return; }
  if (newArt && state.cont) { wait(gapOf(2), () => startPara(n)); return; }
  finishUnit();
}
async function playItem(it) {
  const my = ++token;
  const url = await srcFor(it.a.file);
  if (my !== token) return;
  if (!url) { msg('קובץ חסר: ' + it.a.file); itemEnded(); return; }
  if (audio.src !== url && !(audio.src && audio.src.endsWith(url))) audio.src = url;      // same file (next part): just seek
  applySpeed();
  await new Promise(res => { if (audio.readyState >= 1) res(); else audio.addEventListener('loadedmetadata', res, { once: true }); });
  if (my !== token) return;
  if (it.endTime != null && audio.duration) it.endTime = Math.min(it.endTime, audio.duration);
  try { audio.currentTime = it.startTime || 0; } catch (e) {}
  const nx = cur && cur.items[cur.k + 1];
  if (nx && nx.a.file !== it.a.file) srcFor(nx.a.file).then(prefetch);
  try { await audio.play(); } catch (e) { msg('הדפדפן לא אישר השמעה: ' + e.message); playing = false; updateUi(); return; }
  if (my !== token) return;
  lastGapMs = gapStart ? Math.round(performance.now() - gapStart) : null;
  playing = true; msg('');
  if (lastSent && activeEl) rememberPlace(lastSent.pid, lastSent.lang, lastSent.i), clearActive();
  updateUi(); scheduleTick();
}
function segmentDone() {
  // a part that is not the whole file (a sentence, or a run of sentences) ends at its endTime
  const it = cur && cur.items[cur.k];
  if (!it || it.endTime == null || it.done || !playing || waitNext) return false;
  if (audio.currentTime >= it.endTime) { it.done = true; itemEnded(); return true; }
  return false;
}
audio.addEventListener('timeupdate', segmentDone);
audio.addEventListener('ended', () => { const it = cur && cur.items[cur.k]; if (cur && playing && it && !it.done) { it.done = true; itemEnded(); } });
audio.addEventListener('error', () => { const it = cur && cur.items[cur.k]; if (cur && playing && it && !it.done) { it.done = true; msg('שגיאה בטעינת ' + it.a.file); itemEnded(); } });
function finishUnit() {                                    // the unit ended and "ברצף" is off: stop here (the mark stays on the last sentence)
  playing = false; token++; audio.pause(); clearWait();
  cur = null; updateUi(); saveProg(true);
}
function stop(finished) {
  playing = false; token++;
  audio.pause(); clearWait();
  if (finished) { msg('הסתיים.'); }
  cur = null; clearActive(); updateUi(); saveProg(true);
}
function pause() { playing = false; audio.pause(); if (waitTimer) { clearTimeout(waitTimer); waitTimer = 0; } updateUi(); saveProg(true); }
async function play() {
  if (cur && waitNext) { const f = waitNext; clearWait(); playing = true; updateUi(); f(); return; }      // paused inside a silence
  const it = cur && cur.items[cur.k];
  if (it && !it.done && audio.src && !audio.ended) {
    try { await audio.play(); playing = true; updateUi(); scheduleTick(); } catch (e) { msg(e.message); }
    return;
  }
  const idx = currentIdx(), pid = PARAS[idx].p.id;
  // "משפט": play = the sentence we are on (again); the other modes: the pasuk from its start
  startPara(idx, state.mode === 'sentence' && lastSent && lastSent.pid === pid ? { at: lastSent } : {});
}
function currentIdx() { return cur ? cur.idx : (state.para && byId[state.para] ? byId[state.para].idx : 0); }
function goPara(n) {
  if (playing) { startPara(n); return; }
  token++; audio.pause(); clearWait(); cur = null; clearActive(); lastSent = null;
  markCurrent(n);
  const pe = paraEl(PARAS[n].p.id); if (pe) scrollToBand(pe);
  updateUi();
}
function goSent(n, s) {                                    // to a sentence: play it when playing, otherwise only mark it
  if (playing) { startPara(n, { at: s }); return; }
  token++; audio.pause(); clearWait(); cur = null;
  markCurrent(n);
  setActive(sentEl(s.pid, s.lang, s.i));
  lastSent = s; updateUi();
}
// "הבא" / "הקודם" jump by "השמע": an article, a pasuk or a sentence
function jump(d) {
  const idx = currentIdx();
  if (state.mode === 'article') {
    const ai = PARAS[idx].ai, first = PARAS.findIndex(x => x.ai === ai);
    if (d > 0) { const n = PARAS.findIndex(x => x.ai === ai + 1); if (n >= 0) goPara(n); return; }
    goPara(idx > first ? first : Math.max(0, PARAS.findIndex(x => x.ai === ai - 1)));       // inside an article: back to its start
    return;
  }
  if (state.mode === 'one') { goPara(Math.min(PARAS.length - 1, Math.max(0, idx + d))); return; }
  const firstOf = list => list.filter((it, k) => !k || list[k - 1].u !== it.u);          // the first item of every unit
  const units = firstOf(paraItems(PARAS[idx]).items);
  let at = -1;
  const here = cur && cur.items[cur.k] ? sentOfItem(cur.items[cur.k]) : (lastSent && lastSent.pid === PARAS[idx].p.id ? lastSent : null);
  if (here) { const f = findStart(units, here.lang, here.i); if (f) at = f.k; else { const all = paraItems(PARAS[idx]).items, g = findStart(all, here.lang, here.i); if (g) at = units.findIndex(it => it.u === all[g.k].u); } }
  const to = at < 0 ? (d > 0 ? 0 : -1) : at + d;
  if (to >= 0 && to < units.length) { goSent(idx, sentOfItem(units[to])); return; }
  for (let n = idx + d; n >= 0 && n < PARAS.length; n += d) {                               // the next / previous pasuk that has a recording
    const us = firstOf(paraItems(PARAS[n]).items);
    if (us.length) { goSent(n, sentOfItem(us[d > 0 ? 0 : us.length - 1])); return; }
  }
}
el('playBtn').addEventListener('click', () => { playing ? pause() : play(); });
el('prevBtn').addEventListener('click', () => jump(-1));
el('nextBtn').addEventListener('click', () => jump(1));
el('contToggle').addEventListener('change', e => { state.cont = e.target.checked; el('contYn').textContent = state.cont ? 'כן' : 'לא'; save(); });
el('gapSel').addEventListener('change', e => { state.gap = e.target.value; save(); });
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !/INPUT|BUTTON|SELECT|TEXTAREA|SUMMARY/.test(e.target.tagName)) { e.preventDefault(); playing ? pause() : play(); }
  if (e.key === 'Escape') gShow(false);
});
content.addEventListener('click', e => {
  if (e.target.closest('a, summary, details, sup, button, .tcredit, .zref')) return;      // the page's own links and notes
  const s = e.target.closest('.za-sent');
  if (s) {
    const x = byId[s.dataset.id], lang = s.dataset.lang, i = Number(s.dataset.i);
    pronShow(x.p.id, lang, i);
    if (!audioOf(x.p, lang, state.accent)) { msg(`אין עדיין הקלטה ב${langName(lang)} בהגייה ה${accentName(state.accent)}ת (בקרוב)`); return; }
    // "משפט": this sentence only; "פסוק" / "מאמר": from this sentence on ("משולב": from the Zohar's sentence of the pair)
    startPara(x.idx, { at: { lang, i }, exact: true });
    return;
  }
  const h = e.target.closest('.za-ptitle');
  if (h && byId[h.dataset.pid]) startPara(byId[h.dataset.pid].idx);
});

// ---------- highlighting & scrolling ----------
function clearActive() { if (activeEl) activeEl.classList.remove('za-on'); activeEl = null; }
function setActive(elx) {
  if (elx === activeEl) return;
  clearActive();
  activeEl = elx;
  if (!elx) return;
  elx.classList.add('za-on');
  scrollToBand(elx);
  const isTitle = elx.classList.contains('title');
  if (!isTitle) {
    lastSent = { pid: elx.dataset.id, lang: elx.dataset.lang, i: Number(elx.dataset.i) };
    if (playing) rememberPlace(lastSent.pid, lastSent.lang, lastSent.i);
  }
  pronShow(elx.dataset.id, elx.dataset.lang || 'he', isTitle ? 'title' : Number(elx.dataset.i));
  updateUi();
}
function scrollToBand(elx) {
  // keep the element inside the visible band: under the header (when it is stuck to the top), and above the player bar
  // on a phone (on a wide screen the player is a strip at the side and hides nothing)
  const r = elx.getBoundingClientRect();
  const tp = document.querySelector('.topbar'), tb = document.querySelector('.toolbar'), tr = tb && tb.getBoundingClientRect();      // the page's own bars
  const top = Math.max(0, tp ? tp.getBoundingClientRect().bottom : 0, tr && tr.top < 60 ? tr.bottom : 0) + 10;
  const bottom = window.innerHeight - 10 - zaSheetH();
  if (r.top >= top && r.bottom <= bottom) return;
  const target = r.height > bottom - top ? window.scrollY + r.top - top : window.scrollY + r.top - (top + (bottom - top) / 2) + r.height / 2;
  window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
}
function tick() {
  rafId = 0;
  if (!cur || cur.k < 0 || !cur.items[cur.k]) return;
  const it = cur.items[cur.k];
  if (segmentDone()) return;
  if (!waitNext) {
    const ss = it.a.timings.sentences;
    if (it.seg != null) setActive(sentEl(it.x.p.id, it.lang, ss[it.seg].i));
    else {
      const t = audio.currentTime;
      let pick = ss[it.from];
      for (let j = it.from; j <= it.to; j++) if (ss[j].start <= t + 0.02) pick = ss[j];
      setActive(pick ? sentEl(it.x.p.id, it.lang, pick.i) : null);
    }
    el('bar').style.width = audio.duration ? (100 * audio.currentTime / audio.duration) + '%' : '0';
  }
  if (playing) scheduleTick();
}
function scheduleTick() { if (!rafId) rafId = requestAnimationFrame(tick); }
// a tab in the background / a phone with the screen off: no animation frames there, so the mark (and with it the place
// for "המשך מאיפה שעצרתי") follows the audio's own clock
audio.addEventListener('timeupdate', () => { if (document.hidden && playing) { if (rafId) cancelAnimationFrame(rafId); tick(); } });

// ---------- ui ----------
const NAV = { article: ['המאמר הקודם', 'המאמר הבא'], one: ['הפסוק הקודם', 'הפסוק הבא'], sentence: ['המשפט הקודם', 'המשפט הבא'] };
function msg(t) { el('playerMsg').textContent = t || ''; }
function whereText(x, s) {
  return `${x.a.title_display ? x.a.title_display.split(':')[0] : x.a.title} · פסוק ${x.p.letter}` + (s ? ` · ${langName(s.lang)}, משפט ${s.i + 1}` : '');
}
function updateUi() {
  el('zaBtn').classList.toggle('za-playing', playing); el('zaBtn').title = playing ? 'עצירה' : 'להשמיע את הטקסט שבעמוד';
  el('playBtn').textContent = playing ? '⏸' : '▶'; el('playBtn').title = playing ? 'עצירה' : 'הפעלה';
  const nav = NAV[state.mode] || NAV.one;
  el('prevBtn').title = nav[0]; el('nextBtn').title = nav[1];      // the narrow panel: short words, the full name as a tip
  const idx = currentIdx(), x = PARAS[idx];
  const s = lastSent && x && lastSent.pid === x.p.id ? lastSent : null;
  el('now').innerHTML = x ? `<b>${esc1(x.a.title_display || x.a.title)}</b><br><span class="sep"> · </span>פסוק <b>${esc1(x.p.letter)}</b>${s ? ` · ${langName(s.lang)} · משפט ${s.i + 1}` : ''}${playing ? '' : ' · מושהה'}` : 'מוכן';
  if (!playing) el('bar').style.width = audio.duration ? (100 * audio.currentTime / audio.duration) + '%' : '0';
  const L = prog.last, lx = L && byId[L.para];
  el('resumeBtn').disabled = !lx;
  el('resumeWhere').textContent = lx ? whereText(lx, L) : 'עוד לא שמעת כלום';
}

function pronShow() {}                                       // (the pronunciation panel of the development site is not in this page)

// ---------- "דוגמה 2": the one "🔊 שמע" button, the panel that folds, and the little that the saved page needs ----------
let zaOpened = false;                                        // the panel was opened in this visit (the first press on the button)
const zaPhone = () => window.matchMedia('(max-width: 760px)').matches;
function zaSheetH() { const p = el('zaPanel'); return (!p.hidden && zaPhone()) ? p.offsetHeight : 0; }      // a phone: the panel is a strip at the bottom
// The panel sits in the empty margin to the left of the page's text. Only when the margin is too narrow for it, the text
// moves aside by exactly what is missing (and comes back when the panel is folded). On a phone the panel opens from the
// bottom (up to a third of the screen) and the page gets that much room at its end, so the text scrolls above it.
function zaFit() {
  const wrap = document.querySelector('.wrap'), p = el('zaPanel'), root = document.documentElement;
  if (wrap) { wrap.style.position = ''; wrap.style.left = ''; }
  document.body.style.paddingBottom = ''; root.style.setProperty('--za-sheet', '0px');
  document.body.classList.toggle('za-sheet-open', !p.hidden && zaPhone());
  if (p.hidden || !wrap) return;
  if (zaPhone()) {
    const h = p.offsetHeight, own = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    root.style.setProperty('--za-sheet', h + 'px'); document.body.style.paddingBottom = (own + h + 8) + 'px';
    return;
  }
  const edge = (document.querySelector('.toolbar') || wrap).getBoundingClientRect().left;      // where the page's own content begins
  const need = Math.ceil(p.getBoundingClientRect().right + 8 - edge);
  if (need > 0) { wrap.style.position = 'relative'; wrap.style.left = need + 'px'; }
}
function zaLayout() {
  el('zaPanel').hidden = !!state.folded;                      // 29.11 night: open from the first moment, unless the listener folded it
  el('zaStrip').hidden = !state.folded;
  el('zaHint').hidden = !!state.hintSeen || zaOpened || !state.folded;      // (the open panel says the same thing itself)
  if (!el('zaPanel').hidden) fitSettings(); else listenMenu(false);
  zaFit();
}
el('zaMore').addEventListener('toggle', zaFit);
window.addEventListener('resize', zaFit);
// one press = two things: start to read (from the top of the page's text, by the chosen settings), and open the panel
// (unless the listener folded it). While it reads the button is ⏸, and another press goes on.
el('zaBtn').addEventListener('click', () => {
  if (playing) pause();
  else if (cur || waitNext || lastSent) play();
  else startPara(0);
  zaOpened = true; state.hintSeen = true; save(); zaLayout(); updateUi();
});
el('zaFold').addEventListener('click', () => { state.folded = true; save(); zaLayout(); });
el('zaStrip').addEventListener('click', () => { state.folded = false; save(); zaLayout(); });
content.addEventListener('click', () => { if (!zaOpened && playing) { zaOpened = true; zaLayout(); } }, false);
// the saved page has no scripts of the site: the article menu and its arrows only scroll, and "#" links do nothing
document.addEventListener('click', e => { const a = e.target.closest('a[href="#"]'); if (a) e.preventDefault(); });
(() => {
  const sel = document.getElementById('selMaamar'), prev = document.getElementById('mPrev'), next = document.getElementById('mNext');
  if (!sel) return;
  const go = k => {
    k = Math.max(0, Math.min(sel.options.length - 1, k)); sel.selectedIndex = k;
    const h = document.getElementById('m-' + (k + 1)); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (prev) prev.disabled = k === 0; if (next) next.disabled = k === sel.options.length - 1;
  };
  sel.addEventListener('change', () => go(sel.selectedIndex));
  if (prev) prev.addEventListener('click', () => go(sel.selectedIndex - 1));
  if (next) next.addEventListener('click', () => go(sel.selectedIndex + 1));
})();
window.addEventListener('resize', () => {
  if (!zaMount()) return;
  activeEl = null; updateMarks();
  if (state.para && byId[state.para]) { const pe = paraEl(state.para); if (pe) pe.classList.add('za-cur'); }
  if (lastSent) { const e = sentEl(lastSent.pid, lastSent.lang, lastSent.i); if (e) { e.classList.add('za-on'); activeEl = e; } }
});

// ---------- start ----------
zaMount();
refreshControls();
applySpeed();
if (state.para && byId[state.para]) markCurrent(byId[state.para].idx);
updateMarks();
zaLayout();
updateUi();
setTimeout(() => { if (isNarrow()) el('zaHint').hidden = true; }, 12000);      // a phone has no free margin: the small note goes away by itself
{ const h = document.getElementById('m-1'); if (h && !location.hash) h.scrollIntoView(); }      // the original page opens on the article's heading
window.__site = { state, audio, PARAS, get cur() { return cur; }, get playing() { return playing; }, get lastGapMs() { return lastGapMs; }, get prog() { return prog; },
  get lastSent() { return lastSent; }, paraItems, gapOf, startPara, play, pause, jump };
})();
