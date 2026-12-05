'use strict';
const { KINDS, build, total } = Core;
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const COLORS = { prepare: '#9A7424', work: '#618E5B', rest: '#46707E', setrest: '#9C5B45', cooldown: '#75607A' };

/* ---------- Iconos (dibujo propio) ---------- */
const P = {
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  prev: '<path d="M6 5v14M19 5l-10 7 10 7z" fill="currentColor"/>', next: '<path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4l3 2"/>',
  loop: '<path d="M4 11V8h15l-3-3M20 13v3H5l3 3"/>',
  sets: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 4v4h-4M12 8v4l3 2"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="M12 8l-1 6 4 3 1 5M11 14l-3 8M12 8l-4 3v3M12 9l3 3h3"/>',
  dumbbell: '<path d="M6 6l12 12M3 9l6-6M2 6l4-4M15 21l6-6M18 22l4-4"/>',
  stretch: '<circle cx="12" cy="4" r="2"/><path d="M3 9h18M12 9v6M12 15l-3 7M12 15l3 7"/>',
  chair: '<path d="M7 11V4h10v7M4 11v6h16v-6M4 14h16M7 17v3M17 17v3"/>',
  sofa: '<path d="M5 11V6h14v5M3 11v7h18v-7h-3v3H6v-3zM6 18v2M18 18v2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M5 18l5-5 3 3 3-3 3 3"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>'
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

/* ---------- Estado ---------- */
const FACTORY = { type: 'simple', prepare: 0, work: 0, rest: 0, cycles: 1, sets: 1, setRest: 0, cooldown: 0,
  workDesc: '', restDesc: '', workImg: '', restImg: '' };
const SETTINGS = { customByDefault: false, mmss: false, skipLastRest: true, skipRestBeforeSetRest: true,
  sound: true, countdown: 3, voice: false, vibrate: true,
  keepAwake: true, pauseOnHide: false, advance: 0, rate: 0, showList: true, tapAction: 'ask' };
const KEY = 'halo-timer-v1';
const clone = o => JSON.parse(JSON.stringify(o));

/* Valida datos guardados o importados: nunca se confía en su forma. */
const int = (v, min, max, d) => Number.isFinite(+v) ? Math.min(max, Math.max(min, Math.round(+v))) : d;
const str = v => typeof v === 'string' ? v.slice(0, 200) : '';
const imgId = v => typeof v === 'string' && /^[a-z0-9]{1,30}$/.test(v) ? v : '';
const RANGE = { prepare: [0, 5999], work: [0, 5999], rest: [0, 5999], cycles: [1, 99], sets: [1, 99], setRest: [0, 5999], cooldown: [0, 5999] };
function cleanWorkout(w) {
  w = w || {};
  const base = { id: imgId(w.id), name: str(w.name), notes: typeof w.notes === 'string' ? w.notes.slice(0, 2000) : '' };
  if (w.type === 'custom') {
    return { ...base, type: 'custom', intervals: (Array.isArray(w.intervals) ? w.intervals : []).slice(0, 500).map(i => ({
      kind: Object.hasOwn(KINDS, i?.kind) ? i.kind : 'work', secs: int(i?.secs, 0, 5999, 0),
      name: str(i?.name), desc: str(i?.desc), img: imgId(i?.img) })) };
  }
  const out = { ...base, type: 'simple' };
  for (const k in RANGE) out[k] = int(w[k], ...RANGE[k], FACTORY[k]);
  out.workDesc = str(w.workDesc); out.restDesc = str(w.restDesc);
  out.workImg = imgId(w.workImg); out.restImg = imgId(w.restImg);
  return out;
}
function cleanSettings(s) {
  const out = { ...SETTINGS };
  for (const k in SETTINGS) if (typeof s?.[k] === typeof SETTINGS[k]) out[k] = s[k];
  out.countdown = int(out.countdown, 0, 10, 3);
  if (![0, 44100, 48000].includes(out.rate)) out.rate = 0;
  if (!['ask', 'start', 'edit'].includes(out.tapAction)) out.tapAction = 'ask';
  return out;
}

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
const S = {
  settings: cleanSettings(saved.settings),
  defaults: cleanWorkout(saved.defaults2 || FACTORY),
  draft: cleanWorkout(saved.defaults2 || FACTORY),
  workouts: (Array.isArray(saved.workouts) ? saved.workouts : []).map(cleanWorkout),
  tab: 'timer'
};
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ settings: S.settings, defaults2: S.defaults, workouts: S.workouts }));
  } catch (e) { toast('No se pudo guardar: almacenamiento lleno o bloqueado.'); }
}

/* ---------- Imágenes (IndexedDB) ---------- */
const IMG = {};
const db = new Promise((ok, ko) => {
  const r = indexedDB.open('halo-images', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('img');
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const safeData = v => typeof v === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
async function putImage(data) {
  const id = uid(); IMG[id] = data;
  try { (await db).transaction('img', 'readwrite').objectStore('img').put(data, id); } catch (e) { toast('La imagen no se podrá conservar.'); }
  return id;
}
async function loadImages() {
  try {
    const store = (await db).transaction('img').objectStore('img');
    await new Promise(ok => {
      const r = store.openCursor();
      r.onsuccess = () => { const c = r.result; if (!c) return ok(); IMG[c.key] = c.value; c.continue(); };
      r.onerror = ok;
    });
  } catch (e) {}
}
function pickFile(accept, cb) {
  const f = document.createElement('input');
  f.type = 'file'; f.accept = accept;
  f.onchange = () => f.files[0] && cb(f.files[0]);
  f.click();
}
function readImage(file, cb) {
  const fr = new FileReader();
  if (file.type === 'image/gif') {
    if (file.size > 4e6) return toast('El GIF supera los 4 MB.');
    fr.onload = () => putImage(fr.result).then(cb);
  } else {
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 900 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = im.width * k; c.height = im.height * k;
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        putImage(c.toDataURL('image/jpeg', .85)).then(cb);
      };
      im.onerror = () => toast('No se pudo leer la imagen.');
      im.src = fr.result;
    };
  }
  fr.readAsDataURL(file);
}

/* ---------- Formato ---------- */
const clock = s => {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60, z = n => String(n).padStart(2, '0');
  return (h ? h + ':' : '') + z(m) + ':' + z(x);
};
/* Durante el entrenamiento: sin cero a la izquierda en los minutos (1:07). */
const noZero = t => t.replace(/^0(?=\d:)/, '');
const val = s => S.settings.mmss ? [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':') : String(s);
const dur = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
const count = n => `${n} ${n === 1 ? 'intervalo' : 'intervalos'}`;
const summary = w => { const q = build(w, S.settings); return `${clock(total(q))} • ${count(q.length)}${w.sets > 1 ? ` • ${w.sets} series` : ''}`; };
const label = i => i.name || KINDS[i.kind];
/* ---------- Diálogos ---------- */
let onClose = null;
function sheet(title, html, bind) {
  const o = $('#overlay');
  o.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="head"><span>${esc(title)}</span>
    <button data-x aria-label="Cerrar">${icon('close')}</button></div><div class="body">${html}</div></div>`;
  o.hidden = false; o.classList.remove('top');
  $('[data-x]', o).onclick = closeSheet;
  bind && bind($('.body', o));
}
function closeSheet() { $('#overlay').hidden = true; const f = onClose; onClose = null; f && f(); }
function menu(title, items) {
  sheet(title, items.map((it, n) => `<button class="btn ${it[2] || ''}" data-n="${n}">${esc(it[0])}</button>`).join(''), b => {
    b.onclick = e => { const t = e.target.closest('[data-n]'); if (t) { closeSheet(); items[t.dataset.n][1](); } };
  });
}
function ask(title, value, ok) {
  sheet(title, `<form><input class="name" value="${esc(value)}" maxlength="80" aria-label="${esc(title)}"><button class="btn">Aceptar</button></form>`, b => {
    const i = $('input', b); i.focus(); i.select();
    $('form', b).onsubmit = e => { e.preventDefault(); closeSheet(); ok(i.value.trim()); };
  });
}
let toastT;
function toast(msg) {
  let t = $('#toast');
  if (!t) {
    t = document.body.appendChild(document.createElement('div')); t.id = 'toast'; t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;left:16px;right:16px;bottom:100px;z-index:30;background:#233521;color:#fff;padding:12px;border-radius:12px;text-align:center';
  }
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600);
}

/* ---------- Pantalla principal ---------- */
function stepper(key, value, isTime, label_) {
  return `<div class="step"><button class="round" data-step="${key}" data-d="-1" aria-label="Restar ${label_}">${icon('minus')}</button>
    <button class="val" data-type="${key}" aria-label="${label_}: ${value}">${isTime ? val(value) : value}</button>
    <button class="round" data-step="${key}" data-d="1" aria-label="Sumar ${label_}">${icon('plus')}</button></div>`;
}
function imgButton(key, id) {
  return `<button class="imgbtn" data-img="${key}" aria-label="Imagen">${IMG[id] ? `<img class="thumb" src="${IMG[id]}" alt="">` : icon('image')}</button>`;
}
function simpleHTML(w) {
  const row = (key, title, icons, isTime = true, descKey, imgKey) => `<section class="row"><div class="ico">${icons.map(icon).join('')}</div>
    <div><h2>${title}</h2>${descKey ? `<input class="desc" data-desc="${descKey}" value="${esc(w[descKey])}" placeholder="Añadir descripción" maxlength="200">` : ''}
    ${stepper(key, w[key], isTime, title)}</div></section>`;
  return row('prepare', 'Preparación', ['walk']) +
    row('work', 'Trabajo', ['dumbbell', 'timer'], true, 'workDesc', 'workImg') +
    row('rest', 'Descanso', ['stretch', 'timer'], true, 'restDesc', 'restImg') +
    row('cycles', 'Ciclos (trabajo y descanso)', ['loop'], false) +
    row('sets', 'Series (repetir todo)', ['sets'], false) +
    row('setRest', 'Descanso entre series', ['chair']) +
    row('cooldown', 'Enfriamiento', ['sofa']);
}
function customHTML(w) {
  return w.intervals.map((it, n) => `<section class="ci" style="--c:${COLORS[it.kind]}" data-n="${n}">
    <div class="top"><b>${n + 1}.</b><select data-f="kind" aria-label="Tipo">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}"${k === it.kind ? ' selected' : ''}>${v}</option>`).join('')}</select>
    <button data-a="up" aria-label="Subir">${icon('up')}</button><button data-a="down" aria-label="Bajar">${icon('down')}</button>
    <button data-a="more" aria-label="Más opciones">${icon('more')}</button></div>
    <input type="text" data-f="name" value="${esc(it.name)}" placeholder="Nombre (opcional)" maxlength="80">
    <input type="text" data-f="desc" value="${esc(it.desc)}" placeholder="Añadir descripción" maxlength="200">
    ${stepper('i' + n, it.secs, true, 'segundos')}</section>`).join('') +
    '<button class="btn alt" data-a="add">Añadir intervalo</button>';
}
function listHTML() {
  if (!S.workouts.length) return `<div class="empty">Aún no tienes entrenamientos guardados.<br>Pulsa <b>+</b> para crear el primero.</div>`;
  return S.workouts.map((w, n) => `<div class="wcard"><button class="grow" data-open="${n}"><b>${esc(w.name || 'Sin nombre')}</b>${details(w)}</button>
    <button class="circle" data-play="${n}" aria-label="Empezar">${icon('play')}</button>
    <button class="circle" data-more="${n}" aria-label="Opciones">${icon('more')}</button></div>`).join('');
}
function details(w) {
  const q = build(w, S.settings), lines = [];
  if (w.type === 'simple') {
    for (const [k, t] of [['prepare', 'Preparación'], ['work', 'Trabajo'], ['rest', 'Descanso']]) if (w[k]) lines.push(`${t}: ${dur(w[k])}`);
    lines.push(`Ciclos: ${w.cycles}`);
    if (w.sets > 1) lines.push(`Series: ${w.sets}`);
    if (w.setRest && w.sets > 1) lines.push(`Descanso entre series: ${dur(w.setRest)}`);
    if (w.cooldown) lines.push(`Enfriamiento: ${dur(w.cooldown)}`);
  }
  lines.push(`Total: ${dur(total(q))} • ${count(q.length)}`);
  return lines.map(l => `<span>${l}</span>`).join('');
}
function render() {
  const keep = $('main')?.scrollTop || 0;
  const w = S.draft, timer = S.tab === 'timer';
  $('#view').innerHTML = `<header><div class="bar">
    <div class="side"><button id="settings" aria-label="Ajustes">${icon('gear')}</button></div>
    <div class="seg"><button data-tab="timer" class="${timer ? 'on' : ''}" aria-label="Temporizador">${icon('timer')}</button>
    <button data-tab="list" class="${timer ? '' : 'on'}" aria-label="Entrenamientos">${icon('list')}</button></div>
    <div class="side r">${timer ? `<button id="preview" aria-label="Vista previa">${icon('eye')}</button>` : ''}<button id="add" aria-label="Nuevo o guardar">${icon('plus')}</button></div>
    </div><div class="sum" id="sum">${timer ? summary(w) : 'Entrenamientos'}</div></header>
    <main><div class="col">${!timer ? listHTML() :
      (w.id ? `<div class="card"><button class="grow" data-rename><b>${esc(w.name || 'Sin nombre')}</b><small>Toca para cambiar el nombre</small></button></div>` : '') +
      (w.type === 'custom' ? customHTML(w) : simpleHTML(w))}</div></main>
    ${timer ? `<footer><button class="reset" id="reset" aria-label="Valores predeterminados">${icon('reset')}</button><button class="start" id="start">EMPEZAR</button></footer>` : ''}`;
  $('main').scrollTop = keep;
}
/* Guarda el borrador y, si procede de un entrenamiento guardado, lo actualiza. */
function changed(redraw = true) {
  const n = S.workouts.findIndex(x => x.id && x.id === S.draft.id);
  if (n >= 0) S.workouts[n] = clone(S.draft);
  persist();
  if (redraw) render(); else $('#sum').textContent = summary(S.draft);
}
function bump(key, d) {
  const w = S.draft;
  let v;
  if (w.type === 'custom') {
    const it = w.intervals[+key.slice(1)];
    v = it.secs = int(it.secs + d, 0, 5999, 0);
  } else v = w[key] = int(w[key] + d, ...RANGE[key], 0);
  const b = $(`[data-type="${key}"]`);
  b.textContent = (key === 'cycles' || key === 'sets') ? v : val(v);
  changed(false);
}
function typeValue(key) {
  const w = S.draft, custom = w.type === 'custom';
  const cur = custom ? w.intervals[+key.slice(1)].secs : w[key];
  const isTime = key !== 'cycles' && key !== 'sets';
  const field = (id, text, v) => `<label>${text}<input id="${id}" class="name" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="${v}"></label>`;
  sheet(isTime ? 'Tiempo' : 'Cantidad',
    `<form><div class="fields">${isTime ? field('fm', 'Minutos', Math.floor(cur / 60)) + field('fs', 'Segundos', cur % 60) : field('fs', 'Número', cur)}</div><button class="btn">Aceptar</button></form>`,
    b => {
      const m = $('#fm', b), s = $('#fs', b);
      s.focus(); /* síncrono: así el iPhone abre el teclado */
      $('form', b).onsubmit = e => {
        e.preventDefault(); closeSheet();
        if (!s.value && !m?.value) return;
        const v = (parseInt(m?.value, 10) || 0) * 60 + (parseInt(s.value, 10) || 0);
        bump(key, v - cur);
      };
    });
  $('#overlay').classList.add('top');
}
function chooseImage(get, set) {
  const pick = () => pickFile('image/*', f => readImage(f, id => { set(id); changed(); }));
  if (!get()) return pick();
  menu('Imagen', [['Cambiar imagen', pick], ['Quitar imagen', () => { set(''); changed(); }, 'danger']]);
}

/* Pulsación mantenida en + y − */
let holdT, held = false;
const stopHold = () => clearTimeout(holdT);
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-step]'); if (!b) return;
  held = false; stopHold();
  let n = 0;
  const rep = () => { held = true; bump(b.dataset.step, +b.dataset.d * (++n > 15 ? 5 : 1)); holdT = setTimeout(rep, 110); };
  holdT = setTimeout(rep, 450);
});
['pointerup', 'pointercancel', 'scroll'].forEach(t => document.addEventListener(t, stopHold, true));
document.addEventListener('pointerout', e => { if (e.target.closest?.('[data-step]')) stopHold(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-step]')) e.preventDefault(); });

$('#app').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset, w = S.draft;
  if (d.step) { if (!held || e.detail === 0) bump(d.step, +d.d); held = false; return; }
  if (d.type) return typeValue(d.type);
  if (d.tab) { S.tab = d.tab; $('main').scrollTop = 0; return render(); }
  if (d.img) return chooseImage(() => w[d.img], id => w[d.img] = id);
  if (d.open) return openWorkout(+d.open);
  if (d.play) return startTimer(S.workouts[+d.play]);
  if (d.rename !== undefined) return ask('Nombre', w.name, v => { w.name = v || w.name; changed(); });
  if (d.more) return workoutMenu(+d.more);
  if (t.id === 'settings') return showSettings();
  if (t.id === 'preview') return showPreview(w);
  if (t.id === 'add') return addMenu();
  if (t.id === 'start') return startTimer(w);
  if (t.id === 'reset') return menu('¿Restaurar los valores predeterminados?', [['Restaurar', () => { S.draft = clone(S.defaults); changed(); }], ['Cancelar', () => {}, 'alt']]);
  if (d.a === 'add') { const last = w.intervals.at(-1); w.intervals.push({ kind: last?.kind === 'work' ? 'rest' : 'work', secs: 0, name: '', desc: '', img: '' }); return changed(); }
  const card = t.closest('.ci'); if (!card) return;
  const n = +card.dataset.n, a = w.intervals;
  const swap = m => { if (m >= 0 && m < a.length) { [a[n], a[m]] = [a[m], a[n]]; changed(); } };
  if (d.a === 'up') swap(n - 1);
  if (d.a === 'down') swap(n + 1);
  if (d.a === 'img') chooseImage(() => a[n].img, id => a[n].img = id);
  if (d.a === 'more') menu(`Intervalo ${n + 1}`, [
    ['Duplicar', () => { a.splice(n + 1, 0, clone(a[n])); changed(); }],
    ['Eliminar', () => { a.splice(n, 1); changed(); }, 'danger']]);
});
$('#app').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.desc) { S.draft[t.dataset.desc] = t.value; changed(false); }
  if (t.dataset.f) {
    S.draft.intervals[+t.closest('.ci').dataset.n][t.dataset.f] = t.value;
    changed(t.dataset.f === 'kind');
  }
});

/* ---------- Entrenamientos ---------- */
function toCustom(w) {
  return { type: 'custom', id: w.id, name: w.name, notes: w.notes, intervals: build(w, S.settings).map(({ kind, secs, name, desc, img }) => ({ kind, secs, name, desc, img })) };
}
function saveDraft(w) {
  ask('Nombre del entrenamiento', w.name || `Entrenamiento ${S.workouts.length + 1}`, typed => {
    const name = typed || 'Sin nombre', same = x => x.name.trim().toLowerCase() === name.toLowerCase();
    const n = S.workouts.findIndex(same);
    const store = () => {
      S.draft = { ...clone(w), id: n < 0 ? uid() : S.workouts[n].id || uid(), name };
      if (n < 0) S.workouts.push(clone(S.draft)); else S.workouts[n] = clone(S.draft);
      persist(); render(); toast('Entrenamiento guardado');
    };
    if (n < 0) return store();
    menu(`Ya existe «${S.workouts[n].name}»`, [['Sobrescribir', store, 'danger'], ['Cancelar', () => {}, 'alt']]);
  });
}
function newWorkout(custom) {
  const base = { ...clone(S.defaults), id: '', name: '' };
  S.tab = 'timer';
  S.draft = custom ? toCustom(base) : base;
  persist(); render();
}
function addMenu() {
  const items = [
    ['Nuevo temporizador sencillo', () => newWorkout(false)],
    ['Nuevo con intervalos personalizados', () => newWorkout(true)],
    ['Importar desde archivo', importData, 'alt']];
  if (S.settings.customByDefault) [items[0], items[1]] = [items[1], items[0]];
  if (S.tab === 'timer') {
    items.unshift([S.draft.id ? 'Guardar como copia' : 'Guardar este entrenamiento', () => saveDraft(S.draft)]);
    if (S.draft.type === 'simple') items.push(['Personalizar estos intervalos', () => { S.draft = toCustom(S.draft); persist(); render(); }, 'alt']);
  }
  menu('Entrenamiento', items);
}
function editWorkout(n) { S.draft = clone(S.workouts[n]); S.tab = 'timer'; persist(); render(); $('main').scrollTop = 0; }
function openWorkout(n) {
  const a = S.settings.tapAction, w = S.workouts[n];
  if (a === 'start') return startTimer(w);
  if (a === 'edit') return editWorkout(n);
  menu(w.name, [['Empezar', () => startTimer(w)], ['Editar', () => editWorkout(n), 'alt']]);
}
function workoutMenu(n) {
  const w = S.workouts[n], a = S.workouts;
  menu(w.name, [
    ['Editar', () => editWorkout(n), 'alt'],
    ['Vista previa', () => showPreview(w), 'alt'],
    ['Notas', () => editNotes(w), 'alt'],
    ['Copiar', () => { a.splice(n + 1, 0, { ...clone(w), id: uid(), name: w.name + ' (copia)' }); persist(); render(); }, 'alt'],
    ['Eliminar', () => menu(`¿Eliminar «${w.name}»?`, [['Eliminar', () => {
      a.splice(n, 1); if (S.draft.id === w.id) S.draft.id = ''; persist(); render(); }, 'danger'], ['Cancelar', () => {}, 'alt']]), 'danger'],
    ['Cancelar', () => {}]]);
}
function editNotes(w) {
  sheet('Notas', `<textarea class="name" rows="8" maxlength="2000" aria-label="Notas">${esc(w.notes)}</textarea><button class="btn">Guardar</button>`, b => {
    $('.btn', b).onclick = () => {
      w.notes = $('textarea', b).value; if (S.draft.id === w.id) S.draft.notes = w.notes;
      persist(); closeSheet();
    };
  });
  $('#overlay').classList.add('top');
}
const imagesOf = w => w.type === 'custom' ? w.intervals.map(i => i.img) : [w.workImg, w.restImg];
async function exportData(list) {
  const images = {};
  list.flatMap(imagesOf).forEach(id => { if (IMG[id]) images[id] = IMG[id]; });
  const file = new File([JSON.stringify({ app: 'halo-timer', version: 1, workouts: list, images })], 'halo-entrenamientos.json', { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importData() {
  pickFile('.json,application/json', async f => {
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== 'halo-timer' || !Array.isArray(data.workouts)) throw 0;
      const map = {};
      for (const [old, v] of Object.entries(data.images || {})) if (safeData(v)) map[old] = await putImage(v);
      for (const raw of data.workouts) {
        const w = cleanWorkout(raw); w.id = uid();
        if (w.type === 'custom') w.intervals.forEach(i => i.img = map[i.img] || '');
        else { w.workImg = map[w.workImg] || ''; w.restImg = map[w.restImg] || ''; }
        S.workouts.push(w);
      }
      S.tab = 'list'; persist(); render(); toast('Importado');
    } catch (e) { toast('El archivo no es una copia válida de HALO.'); }
  });
}

/* ---------- Vista previa ---------- */
function showPreview(w) {
  const q = build(w, S.settings), all = total(q);
  let html = `<div class="pv"><div style="margin-top:12px"><b>Total: ${dur(all)} • ${count(q.length)}</b>`;
  for (const k in KINDS) {
    const f = q.filter(i => i.kind === k);
    if (f.length) html += `<br>${KINDS[k]}: ${dur(total(f))} • ${count(f.length)}`;
  }
  html += '</div>';
  let left = all, mark = '';
  q.forEach((i, n) => {
    const m = i.cycle ? `${i.set}-${i.cycle}` : '';
    if (m && m !== mark && i.kind !== 'setrest' && i.kind !== 'cooldown') {
      html += `<p>${w.sets > 1 ? `Serie ${i.set} · ` : ''}Ciclo ${i.cycle}</p>`; mark = m;
    }
    html += `<p style="--c:${COLORS[i.kind]}">${n + 1}. ${esc(label(i))}: ${val(i.secs)} • ${clock(left)}</p>`;
    left -= i.secs;
  });
  html += '<p>Final • 00:00</p></div>';
  if (w.type === 'simple') html += '<p class="note">Para configurar cada intervalo por separado: botón + → «Personalizar estos intervalos».</p>';
  sheet('Vista previa', html);
}

/* ---------- Ajustes ---------- */
function showSettings() {
  const s = S.settings;
  const chk = (k, text) => `<label class="opt"><span>${text}</span><input type="checkbox" data-k="${k}"${s[k] ? ' checked' : ''}></label>`;
  const sel = (k, text, opts) => `<label class="opt"><span>${text}</span><select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(s[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const group = (t, c) => `<div class="group">${t}</div><div class="list">${c}</div>`;
  onClose = render;
  sheet('Ajustes',
    group('Temporizador',
      '<button class="opt" style="width:100%" data-do="defaults"><span>Valores predeterminados</span><span>›</span></button>' +
      chk('customByDefault', 'Usar intervalos personalizados por defecto') + chk('mmss', 'Tiempo en minutos y segundos') +
      chk('skipLastRest', 'Omitir el último descanso antes del final') +
      chk('skipRestBeforeSetRest', 'Omitir el último descanso de la serie antes del descanso entre series') +
      '') +
    group('Llamadas y entrenamientos',
      chk('pauseOnHide', 'Pausar en llamada o al salir de la app') +
      sel('tapAction', 'Acción al tocar un entrenamiento', [['ask', 'Preguntar'], ['start', 'Empezar'], ['edit', 'Editar']])) +
    group('Pantalla', chk('keepAwake', 'Mantener la pantalla encendida')) +
    group('Sonido y avisos',
      chk('sound', 'Sonidos') + sel('advance', 'Adelantar sonido (TV)', [[0, 'No'], [250, '0,25 s'], [500, '0,5 s'], [1000, '1 s'], [1500, '1,5 s'], [2000, '2 s']]) + sel('countdown', 'Cuenta atrás sonora', [[0, 'No'], [3, '3 s'], [5, '5 s'], [10, '10 s']]) +
      sel('rate', 'Frecuencia de audio (TV)', [[0, 'Automática'], [44100, '44,1 kHz'], [48000, '48 kHz']]) +
      '<button class="opt" style="width:100%" data-do="test"><span>Probar sonidos</span><span>▶</span></button>' +
      chk('voice', 'Indicaciones de voz') + (navigator.vibrate ? chk('vibrate', 'Vibración') : '')) +
    group('Pantalla del temporizador', chk('showList', 'Mostrar la lista de intervalos')) +
    group('Copia de seguridad',
      '<button class="opt" style="width:100%" data-do="export"><span>Exportar mis entrenamientos</span><span>›</span></button>' +
      '<button class="opt" style="width:100%" data-do="import"><span>Importar</span><span>›</span></button>') +
    '<p class="note">Mantén la app en pantalla durante el entrenamiento: el móvil detiene los sonidos de las apps web en segundo plano o con la pantalla bloqueada. Al volver, el tiempo estará al día.</p>',
    b => {
      b.onchange = e => {
        const k = e.target.dataset.k; if (!k) return;
        s[k] = e.target.type === 'checkbox' ? e.target.checked : ['countdown', 'advance', 'rate'].includes(k) ? +e.target.value : e.target.value;
        persist();
      };
      b.onclick = e => {
        const a = e.target.closest('[data-do]')?.dataset.do; if (!a) return;
        if (a === 'test') {
          unlockAudio(true);
          ['tick', 'work', 'rest', 'finish'].forEach((n, k) => SOUNDS[n](out, ac.currentTime + .3 + k * 2));
          return;
        }
        closeSheet();
        if (a === 'export') S.workouts.length ? exportData(S.workouts) : toast('No hay entrenamientos guardados.');
        if (a === 'import') importData();
        if (a === 'defaults') menu('Valores predeterminados', [
          ['Usar el temporizador actual', () => {
            if (S.draft.type !== 'simple') return toast('Solo con un temporizador sencillo.');
            S.defaults = { ...clone(S.draft), id: '', name: '' }; persist(); toast('Guardado como predeterminado');
          }],
          ['Volver a los de fábrica', () => { S.defaults = cleanWorkout(FACTORY); persist(); toast('Restaurados'); }, 'alt']]);
      };
    });
}

/* ---------- Sonido, voz, vibración ---------- */
let ac, bus, out;
/* fresh: crea un motor de audio nuevo, que adopta la salida actual (altavoz o tele). */
function unlockAudio(fresh) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    if (ac && (fresh || ac.state === 'closed')) { cancelSounds(); ac.onstatechange = null; ac.close().catch(() => {}); ac = null; }
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const opts = { latencyHint: 'playback' }; /* búfer amplio: menos cortes al duplicar pantalla */
      if (S.settings.rate) opts.sampleRate = S.settings.rate;
      ac = new Ctx(opts);
      /* limitador: evita la saturación cuando se solapan sonidos */
      const limit = ac.createDynamicsCompressor();
      limit.threshold.value = -10; limit.knee.value = 6; limit.ratio.value = 20; limit.attack.value = .003; limit.release.value = .2;
      out = ac.createGain(); out.gain.value = .75;
      out.connect(limit).connect(ac.destination);
      ac.onstatechange = () => ac.state === 'running' && schedule();
    }
    if (ac.state !== 'running') ac.resume();
  } catch (e) {}
}
/* Sonidos sintetizados con Web Audio: sin archivos ni reproductor multimedia. */
function tone(out, t, freq, length, vol, type = 'sine', decay = false, trill = 0) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .008);
  if (!decay) g.gain.setValueAtTime(vol, t + length - .04);
  g.gain.exponentialRampToValueAtTime(.0001, t + length);
  if (trill) {
    const l = ac.createOscillator(), d = ac.createGain();
    l.frequency.value = trill; d.gain.value = 110;
    l.connect(d).connect(o.frequency); l.start(t); l.stop(t + length);
  }
  o.connect(g).connect(out); o.start(t); o.stop(t + length);
}
const whistle = (out, t, len) => [2250, 2420].forEach(f => tone(out, t, f, len, .22, 'triangle', false, 34));
const bell = (out, t) => [0, .28].forEach(d =>
  [[620, .4], [1240, .2], [1675, .25], [2480, .12], [3350, .08]].forEach(([f, v]) => tone(out, t + d, f, 1.4, v * .5, 'sine', true)));
const SOUNDS = {
  tick: (o, t) => tone(o, t, 1000, .18, .6),
  prepare: (o, t) => tone(o, t, 880, .35, .5),
  work: (o, t) => whistle(o, t, .8),
  rest: bell, setrest: bell, cooldown: bell,
  finish: (o, t) => { whistle(o, t, .4); whistle(o, t + .6, 1.3); }
};
function play(name) { if (S.settings.sound && ac) SOUNDS[name](out, ac.currentTime + .08); }
/* Los avisos futuros se programan en el reloj de audio (precisos aunque el navegador frene el código). */
function cancelSounds() { bus?.disconnect(); bus = null; }
function schedule() {
  cancelSounds();
  if (!T || T.done || T.paused || !ac) return;
  bus = ac.createGain(); bus.connect(out);
  T.queued = T.i; T.queuedEnd = T.end;
  fill();
}
function fill() {
  if (!bus || !S.settings.sound) return;
  const now = Date.now();
  while (T.queued < T.q.length && T.queuedEnd - now < 600000) {
    const at = (ms, name) => {
      const t = ac.currentTime + (ms - now - S.settings.advance) / 1000;
      if (t > ac.currentTime) SOUNDS[name](bus, t);
    };
    for (let k = 1; k <= S.settings.countdown; k++) if (k < T.q[T.queued].secs) at(T.queuedEnd - k * 1000, 'tick');
    const next = T.q[++T.queued];
    at(T.queuedEnd, next ? next.kind : 'finish');
    if (next) T.queuedEnd += next.secs * 1000;
  }
}
function say(text) {
  if (!S.settings.voice || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES';
  speechSynthesis.speak(u);
}
const buzz = p => S.settings.vibrate && navigator.vibrate?.(p);

/* ---------- Temporizador ---------- */
let T = null, wake = null;
async function keepAwake() {
  if (!S.settings.keepAwake || !navigator.wakeLock || !T || T.done || wake) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (!T || T.done) return lock.release();
    wake = lock; lock.addEventListener('release', () => { if (wake === lock) wake = null; });
  } catch (e) {}
}
const releaseWake = () => { wake?.release().catch(() => {}); wake = null; };

function startTimer(w) {
  const q = build(w, S.settings);
  if (!q.length) return toast('Pon algún tiempo antes de empezar.');
  if (T) endTimer();
  unlockAudio(true);
  T = { w: clone(w), q, all: total(q), i: 0, left: q[0].secs * 1000, end: Date.now() + q[0].secs * 1000, paused: false, done: false, last: null };
  $('#app').inert = true; document.body.classList.add('timing');
  $('#timer').hidden = false;
  if (!IOS) history.pushState({ timer: true }, '');
  drawTimer(); announce(true); schedule(); keepAwake();
  T.int = setInterval(tick, 100);
}
/* Muñeco propio: levanta HALO (trabajo), lo sostiene (preparación) o se sienta encima (descansos). */
const LOGO_PATHS = '<path d="M732 232H888L855 466H1063L1097 232H1253L1179 753H1022L1056 518H847L814 753H658Z"/><path d="M1383 232H1748C1790 232 1821 268 1815 310L1752 753H1596L1629 518H1420L1387 753H1231L1294 310C1300 268 1340 232 1383 232ZM1493 284C1471 284 1451 302 1448 323L1428 466H1637L1657 323C1660 301 1645 284 1623 284Z"/><path d="M651 805H806L745 1234C742 1256 757 1274 779 1274H1104L1097 1326H655C612 1326 581 1290 587 1248Z"/><path d="M1301 805H1666C1709 805 1739 841 1733 883L1681 1248C1675 1290 1635 1326 1592 1326H1227C1184 1326 1154 1290 1160 1248L1212 883C1218 841 1258 805 1301 805ZM1410 857C1388 857 1369 875 1366 896L1318 1235C1315 1256 1330 1274 1351 1274H1483C1505 1274 1524 1256 1527 1235L1575 896C1578 875 1563 857 1542 857Z"/>';
const logoSvg = attrs => `<svg ${attrs} viewBox="581 232 1240 1094" fill="#618E5B" fill-rule="evenodd">${LOGO_PATHS}</svg>`;
function mascot(kind, paused) {
  const box = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#E9E3D2" stroke="#3F613B" stroke-width="3.5"/>${logoSvg(`x="${x + 6}" y="${y + 5}" width="${w - 12}" height="${h - 10}"`)}`;
  const limb = (d, extra = '') => `<path d="${d}" fill="none" stroke="#618E5B" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">${extra}</path>`;
  const body = (head, top, h) => `<circle cx="60" cy="${head}" r="12"/><rect x="46" y="${top}" width="28" height="${h}" rx="7"/>`;
  const bell = `<path d="M45 118V96Q45 87 54 87H66Q75 87 75 96V118" fill="none" stroke="#3F613B" stroke-width="7"/>
        <path d="M46 147C36 140 33 128 38 118C42 111 50 108 60 108S78 111 82 118C87 128 84 140 74 147Z" fill="#E9E3D2" stroke="#3F613B" stroke-width="4" stroke-linejoin="round"/>
        ${logoSvg('x="47" y="117" width="26" height="23"')}`;
  let art;
  if (kind === 'work') {
    const anim = (attr, a, b) => paused ? '' : `<animate attributeName="${attr}" values="${a};${b};${a}" dur="1.3s" repeatCount="indefinite"/>`;
    const arm = (low, high) => limb(low, anim('d', low, high));
    art = body(32, 48, 52) + limb('M51 98L38 147') + limb('M69 98L82 147') +
      `<g>${paused ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;0 -32;0 0" dur="1.3s" repeatCount="indefinite"/>'}
        ${bell}</g>` +
      arm('M49 57L34 74L45 93', 'M49 57L28 62L45 61') + arm('M71 57L86 74L75 93', 'M71 57L92 62L75 61');
  } else if (kind === 'prepare') {
    art = body(22, 38, 46) + limb('M50 81L20 147') + limb('M70 81L100 147') +
      limb('M49 47L31 68L29 94') + limb('M71 47L89 68L91 94') + bell;
  } else {
    art = box(18, 100, 54, 50) + '<circle cx="44" cy="36" r="12"/>' +
      '<rect x="32" y="52" width="24" height="48" rx="9"/>' +
      limb('M46 93H92V145H102') + limb('M46 62L60 80L80 86');
  }
  return `<svg class="mascot" viewBox="14 0 96 154" preserveAspectRatio="xMidYMax meet" fill="#618E5B" aria-hidden="true">${art}</svg>`;
}
function drawTimer() {
  const el = $('#timer'), i = T.q[T.i];
  el.className = (S.settings.showList ? '' : 'nolist') + (IMG[i.img] ? '' : ' has-mascot');
  el.style.setProperty('--c', COLORS[i.kind]);
  const simple = T.w.type === 'simple';
  const big = !simple ? `${T.i + 1}/${T.q.length}`
    : (T.w.sets > 1 ? `${i.set}/${T.w.sets} • ` : '') + `${i.cycle}/${T.w.cycles}`;
  const extra = (i.desc ? `<div>${esc(i.desc)}</div>` : '') + (IMG[i.img] ? `<img src="${IMG[i.img]}" alt="">` : '');
  el.innerHTML = `<div class="thead"><button data-t="exit" aria-label="Salir">${icon('back')}</button>
      <div class="title" id="remain"></div>
      <button data-t="pause" aria-label="${T.paused ? 'Continuar' : 'Pausar'}">${icon(T.paused ? 'play' : 'pause')}</button></div>
    <div class="count${extra ? ' has-extra' : ''}"><div class="phase">${esc(label(i))}</div><div class="prog" aria-hidden="true"><i class="next" id="pn"></i><i id="pd"></i></div><div class="numwrap"><div class="num" id="num" role="timer"></div></div>${IMG[i.img] ? '' : mascot(i.kind, T.paused)}${extra ? `<div class="extra">${extra}</div>` : ''}</div>
    ${IMG[i.img] ? '' : `<div class="side-mascot">${mascot(i.kind, T.paused)}</div>`}
    <div class="ilist">${T.q.map((x, n) => `<div data-j="${n}" class="${n === T.i ? 'on' : ''}">${n + 1}. ${esc(label(x))}: ${noZero(val(x.secs))}</div>`).join('')}<div data-j="${T.q.length}">Final</div></div>
    <div class="ctl"><button data-t="prev" aria-label="Anterior">${icon('prev')}</button>
      <div class="cyc">${big}</div>
      <button data-t="next" aria-label="Siguiente">${icon('next')}</button></div>`;
  if (T.prog) $('.prog', el).replaceWith(T.prog); else T.prog = $('.prog', el);
  const list = $('.ilist', el), on = $('.ilist .on', el);
  list.scrollTop = on.offsetTop;
  paint();
}
/* Coloca el muñeco entre el borde izquierdo y el reloj/contador, desde la altura del reloj hasta abajo. */
function placeMascot() {
  const box = $('.side-mascot'), num = $('#num'), cyc = $('.cyc');
  if (!box || !num || !cyc) return;
  const text = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  const base = $('#timer').getBoundingClientRect(), n = text(num), c = text(cyc);
  const prog = $('.count .prog').getBoundingClientRect();
  /* línea de base de los números del contador */
  const prev = $('.ctl [data-t=prev]'), shown = prev && getComputedStyle(prev).visibility !== 'hidden';
  /* en tabletas el botón «anterior» sigue visible: el muñeco queda por encima */
  const floor = shown ? prev.getBoundingClientRect().top - base.top - 4
    : c.bottom - base.top - parseFloat(getComputedStyle(cyc).fontSize) * .14;
  /* Mismo tamaño y sitio en todas las fases: a la derecha de la isla dinámica y sin tocar el reloj. */
  const safe = parseFloat(getComputedStyle($('#timer')).paddingLeft) || 0;
  const w = base.height * .355 * 96 / 154;
  /* El muñeco de pie tiene la cabeza centrada: se mueve a la izquierda para que no llegue a los números.
     Sus brazos y piernas quedan por debajo de la isla. */
  const standing = ['work', 'prepare'].includes(T.q[T.i].kind);
  const left = Math.max(Math.max(safe - 5, 8) - (standing ? w * 14 / 96 : 0), 2);
  box.style.left = left + 'px';
  box.style.width = w + 'px';
  box.style.height = w * 154 / 96 + 'px';
  box.style.top = 'auto';
  box.style.bottom = base.height - floor + 'px';
}
window.addEventListener('resize', () => T && !T.done && setTimeout(placeMascot, 60));
function paint() {
  const i = T.q[T.i], sec = Math.ceil(T.left / 1000);
  const after = total(T.q.slice(T.i + 1));
  const num = $('#num');
  const text = sec >= 60 ? noZero(clock(sec)) : String(sec).padStart(2, '0');
  num.textContent = text; num.classList.toggle('long', text.length > 2);
  placeMascot();
  $('#remain').textContent = noZero(clock(after + sec));
  const pct = 100 * (T.all - after - T.left / 1000) / T.all;
  $('#pd').style.width = pct + '%';
  $('#pn').style.width = 100 * (T.all - after) / T.all + '%';
  return i;
}
function announce(withSound) {
  const i = T.q[T.i];
  T.last = null;
  if (withSound) play(i.kind);
  buzz(i.kind === 'work' ? [300, 100, 300] : 300);
  say(`${label(i)}. ${i.desc || ''}`);
}
function tick() {
  if (!T || T.paused || T.done) return;
  const now = Date.now();
  let moved = false;
  while (now >= T.end) {
    if (T.i === T.q.length - 1) return finish(true);
    T.i++; T.end += T.q[T.i].secs * 1000; moved = true;
  }
  T.left = T.end - now;
  if (moved) { drawTimer(); announce(); fill(); return; }
  paint(); fill();
  const sec = Math.ceil(T.left / 1000);
  if (sec <= S.settings.countdown && sec < T.q[T.i].secs && sec !== T.last) { T.last = sec; buzz(80); }
}
function jump(i) {
  if (i >= T.q.length) { if (!T.done) finish(); return; }
  if (T.done) { T.done = false; T.paused = false; T.int = setInterval(tick, 100); keepAwake(); }
  T.i = Math.max(0, i);
  T.left = T.q[T.i].secs * 1000; T.end = Date.now() + T.left;
  drawTimer(); announce(false); schedule();
}
function setPaused(p) {
  if (!T || T.done || T.paused === p) return;
  if (p) { T.left = Math.max(1, T.end - Date.now()); releaseWake(); }
  else { T.end = Date.now() + T.left; unlockAudio(true); keepAwake(); }
  T.paused = p; drawTimer(); schedule();
}
function finish(natural) {
  if (!natural) cancelSounds();
  T.done = true; clearInterval(T.int); releaseWake();
  buzz([400, 150, 400, 150, 600]); say('Entrenamiento terminado');
  const el = $('#timer');
  el.classList.add('finished');
  $('.count', el).innerHTML = '' + logoSvg('class="biglogo" role="img" aria-label="HALO"') + '<div class="completed">ENTRENAMIENTO<br>COMPLETADO</div>';
  $('.ilist .on', el)?.classList.remove('on');
  setTimeout(() => { if (!T || T.done) ac?.suspend(); }, 4000);
}
function endTimer() {
  if (!T) return;
  clearInterval(T.int); cancelSounds(); releaseWake(); window.speechSynthesis?.cancel();
  T = null; onClose = null; ac?.suspend();
  $('#timer').hidden = true; $('#overlay').hidden = true; $('#app').inert = false; document.body.classList.remove('timing');
  realignSoon();
}
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let leaving = false;
function leave() {
  leaving = true;
  if (history.state?.timer) history.back(); else endTimer();
}
function confirmExit() {
  if (!$('#overlay').hidden) return;
  const was = T.paused; setPaused(true);
  onClose = () => setPaused(was);
  menu('¿Salir del entrenamiento?', [['Salir', leave, 'danger'], ['Seguir', () => {}, 'alt']]);
}
/* El botón «atrás» del móvil pide confirmación en vez de cortar el entrenamiento. */
window.addEventListener('popstate', () => {
  if (T && !T.done && !leaving) { history.pushState({ timer: true }, ''); return confirmExit(); }
  leaving = false; endTimer();
});
$('#timer').addEventListener('click', e => {
  unlockAudio();
  const j = e.target.closest('[data-j]'); if (j) return jump(+j.dataset.j);
  const a = e.target.closest('[data-t]')?.dataset.t; if (!a) return;
  if (a === 'pause') setPaused(!T.paused);
  if (a === 'prev') jump(T.q[T.i].secs * 1000 - T.left > 2000 ? T.i : T.i - 1);
  if (a === 'next') jump(T.i + 1);
  if (a === 'exit') T.done ? leave() : confirmExit();
});
document.addEventListener('visibilitychange', () => {
  if (!T) return;
  if (document.hidden) { if (S.settings.pauseOnHide) setPaused(true); }
  else { unlockAudio(); keepAwake(); tick(); schedule(); }
});
document.body.insertAdjacentHTML('beforeend', '<div id="rotate"><img src="logo-claro.svg" alt="HALO"><p>Gira el iPhone a vertical para configurar</p></div>');
function realign() {
  if (document.activeElement?.matches('input,textarea')) return;
  window.scrollTo(0, 0); document.documentElement.scrollTop = document.body.scrollTop = 0;
}
function realignSoon() { [0, 100, 350, 700].forEach(ms => setTimeout(realign, ms)); }
['resize', 'orientationchange', 'scroll', 'pageshow'].forEach(e => window.addEventListener(e, realignSoon));
window.visualViewport?.addEventListener('resize', realignSoon);
document.addEventListener('focusout', realignSoon);
window.matchMedia('(orientation: portrait)').addEventListener('change', () => {
  document.activeElement?.blur(); realignSoon();
  /* fuerza a WebKit a recalcular las zonas táctiles */
  setTimeout(() => { document.body.style.transform = 'translateZ(0)'; void document.body.offsetHeight; realign();
    requestAnimationFrame(() => { document.body.style.transform = ''; }); }, 400);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#overlay').hidden) closeSheet();
});

history.replaceState(null, '');
$('#app').innerHTML = '<div class="brandbar"><img class="brand" src="logo.svg" alt="HALO"></div><div id="view"></div>';
render();
loadImages().then(render);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
