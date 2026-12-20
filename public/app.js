(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
};

/* =====================================================
   CONFIGURACIÓN (edita aquí lo básico)
   ===================================================== */
const CONFIG = {
  target: 20,                         // invitados aproximados
  eventDate: '2026-12-25T09:00:00',   // para la cuenta regresiva
  shareText: '🎄 ¡Estás invitado a la Navidad en casa de la familia Paredes Torrez! Viernes 25 de diciembre desde las 9:00. Confirma aquí:',
  ideas: ['Galletas', 'Chocolates', 'Caramelos', 'Gomitas', 'Chicles', 'Paletas', 'Bombones', 'Turrones'],
};

/* =====================================================
   MASCOTAS (fotos reales)
   ===================================================== */
const PETS = {
  leya: { n: 'Leya', ring: '#ffd36b' }, mia: { n: 'Mia', ring: '#f4a9b6' },
  tibu: { n: 'Tibu', ring: '#7be08f' }, wiked: { n: 'Wiked', ring: '#ff8a7a' },
};
const SFX = { dog: ['ladrido1', 'ladrido2', 'ladrido3', 'ladrido4'], cat: ['maullido1', 'maullido2', 'maullido3'] };
const WORDS = {
  dog: { one: ['¡Guau!', '¡Guau guau!', '¡Guau!'], face: '😅', long: ['¡Feliz Navidad! …digo: ¡Guau!', '¡Guau! ¿Ya hay galletas?', 'Guau… no fui yo', '¡Guau! Quiero mi golosina', '¡Feliz Navidad! Guau… ¡Guau!'] },
  cat: { one: ['¡Miau!', '¡Miau!', 'Miaaau'], face: '😼', long: ['¡Feliz Navidad! …digo: ¡Miau!', 'Miau… bájenme del árbol', 'Prrr… ¡Miau!', '¡Miau! Esto es mío'] },
};
let lastSfx = null;
function playSfx(kind) {
  const list = SFX[kind]; let n; do { n = list[Math.floor(Math.random() * list.length)]; } while (n === lastSfx && list.length > 1); lastSfx = n;
  const au = new Audio(encodeURI(`audio/${n}.mp3`)); au.volume = 0.9; au.play().catch(() => {});
}
function petVoice(key, el, taps) {
  const kind = key === 'mia' ? 'cat' : 'dog', W = WORDS[kind];
  playSfx(kind);
  el.classList.remove('tap'); void el.offsetWidth; el.classList.add('tap');
  const long = taps >= 3 && Math.random() < 0.4;
  const txt = long ? W.long[Math.floor(Math.random() * W.long.length)] : W.one[Math.floor(Math.random() * W.one.length)];
  const face = ['😅', '😰', '😓', '😅'][Math.floor(Math.random() * 4)];
  el.querySelectorAll('.thought').forEach((n) => n.remove());
  const b = document.createElement('span'); b.className = 'thought'; b.textContent = `${txt} ${long || Math.random() < 0.5 ? face : W.face}`;
  el.appendChild(b); setTimeout(() => b.remove(), 3300);
}

function mountPets() {
  $$('[data-ph]').forEach((el) => {
    const k = el.dataset.ph, p = PETS[k], mood = el.dataset.mood || 'breathe';
    el.classList.add('ph', 'm-' + mood);
    el.style.setProperty('--ring', p.ring);
    let h = `<span class="bow"></span><div class="ring"><div class="pic"><img src="img/${k}.webp" alt="${p.n}" loading="lazy" draggable="false"></div></div>`;
    if (!el.dataset.notag) h += `<span class="tag">${p.n}</span>`;
    if (mood === 'bark' || mood === 'purr') h += `${mood === 'bark' ? '<span class="bubble">¡Guau!</span>' : ''}<div class="hearts"><i>❤</i><i>💛</i><i>❤</i></div>`;
    if (mood === 'sleep') h += '<div class="zzz"><i>z</i><i>z</i><i>Z</i></div>';
    el.innerHTML = h;
    let taps = 0;
    el.addEventListener('click', () => {
      taps++; petVoice(k, el, taps);
      for (let i = 0; i < 5; i++) {
        const b = document.createElement('span');
        b.className = 'burst'; b.textContent = ['❤', '💛', '🧡', '✨', '🐾'][i];
        b.style.cssText = `left:${25 + Math.random() * 50}%;top:15%;--dx:${(Math.random() - 0.5) * 100}px;animation-delay:${i * 0.08}s`;
        el.appendChild(b); setTimeout(() => b.remove(), 1600);
      }
    });
  });
}

/* =====================================================
   NIEVE
   ===================================================== */
function initSnow() {
  const cv = $('#snow'), cx = cv.getContext('2d');
  let W, H, flakes = [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => {
    W = cv.width = innerWidth; H = cv.height = innerHeight;
    const n = Math.round(Math.min(170, W / 8)) * (reduce ? 0.3 : 1);
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.3 + 0.6, s: Math.random() * 0.8 + 0.35, d: Math.random() * 6.28 }));
  };
  size(); addEventListener('resize', size);
  (function tick() {
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flakes) {
      f.y += f.s; f.d += 0.012; f.x += Math.sin(f.d) * 0.45;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.283); cx.fill();
    }
    requestAnimationFrame(tick);
  })();
}

/* =====================================================
   MÚSICA (caja de música sintetizada)
   ===================================================== */
const Music = (() => {
  let ac, master, on = false, timer;
  const F = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
  const tune = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]];
  function note(f, t, d) {
    [[1, 'triangle', 0.16], [2.003, 'sine', 0.05]].forEach(([m, type, v]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.7);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.8);
    });
  }
  function loop() {
    if (!on) return;
    let t = ac.currentTime + 0.1;
    tune.forEach(([n, b]) => { note(F[n], t, b * 0.3); t += b * 0.3; });
    timer = setTimeout(loop, (t - ac.currentTime + 2.5) * 1000);
  }
  const btn = () => $('#music');
  // Tu propia música: pon el archivo en public/audio/ y cambia el nombre aquí.
  const FILE = 'audio/musica.mp3';
  let el = null, fileOk = null;                      // fileOk: null = sin probar, true/false
  function synth(onNow) {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
    } catch { return; }
    clearTimeout(timer);
    if (onNow) loop();
  }
  return {
    // al salir de la app / cambiar de pestaña: se detiene y vuelve a empezar al regresar
    halt() { clearTimeout(timer); if (el) { el.pause(); el.currentTime = 0; } if (ac && ac.state === 'running') ac.suspend().catch(() => {}); },
    get on() { return on; },
    toggle(force) {
      on = force ?? !on;
      btn().classList.toggle('off', !on);
      if (!on) { clearTimeout(timer); el && el.pause(); return; }
      if (fileOk === false) return synth(true);
      if (!el) {
        el = new Audio(FILE); el.loop = true; el.volume = 0.6;
        el.addEventListener('error', () => { fileOk = false; if (on) synth(true); }, { once: true });
      }
      el.play().then(() => { fileOk = true; }).catch(() => { /* si el archivo no existe, el evento 'error' activa la melodía de respaldo */ });
    },
  };
})();

/* =====================================================
   INTRO: la luz recorre la sala → destello en la estrella → sobre
   ===================================================== */
const state = { skipped: false, done: false };

async function runIntro() {
  $('#start').classList.add('out');
  setTimeout(() => ($('#start').hidden = true), 800);
  const cap = $('#caption');
  cap.textContent = '✨ Se encienden las luces…'; cap.classList.add('on');
  Room.start({
    flash() { cap.textContent = '⭐ ¡Feliz Navidad!'; },
    done() { cap.classList.remove('on'); if (!state.skipped) showEnvelope(); },
  });
}

function showEnvelope() {
  const env = $('#envelope');
  const [sx, sy] = Room.toScreen(Math.random() < 0.5 ? 'nativity' : 'tree');   // sale del pesebre o del árbol
  env.style.setProperty('--fx', `${sx - innerWidth / 2}px`);
  env.style.setProperty('--fy', `${sy - innerHeight / 2}px`);
  env.hidden = false;
  void env.offsetWidth;
  env.classList.add('fly');
  env.addEventListener('animationend', () => { env.classList.remove('fly'); env.classList.add('landed'); }, { once: true });
}

async function openEnvelope() {
  const env = $('#envelope');
  if (!env.classList.contains('landed') || env.classList.contains('open')) return;
  env.classList.add('open');
  await sleep(4200);
  env.classList.add('gone');
  await sleep(500);
  reveal();
}

function reveal() {
  if (state.done) return;
  state.done = true;
  Room.skip();
  $('#caption').classList.remove('on');
  $('#envelope').hidden = true; $('#start').hidden = true;
  document.body.classList.remove('intro-on');
  const page = $('#page');
  page.hidden = false; $('#dock').hidden = false; $('#closeInv').hidden = false;
  requestAnimationFrame(() => page.classList.add('show'));
  scrollTo(0, 0);
  initReveal(); initDock();
}

function scoldSound() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)(), t = ac.currentTime;
    [[330, 0], [262, 0.22], [196, 0.48]].forEach(([f, d]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + d); o.frequency.linearRampToValueAtTime(f * 0.8, t + d + 0.17);
      const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 900; fl.Q.value = 1.2;
      g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.22, t + d + 0.03); g.gain.linearRampToValueAtTime(0, t + d + 0.2);
      o.connect(fl); fl.connect(g); g.connect(ac.destination); o.start(t + d); o.stop(t + d + 0.25);
    });
    setTimeout(() => ac.close(), 1500);
  } catch { /* sin audio */ }
}
function initRoomEvents() {
  const cap = $('#scold');
  Room.onEvent = (ev) => {
    if (ev !== 'scold') return;
    cap.textContent = ['¡MIA! ¡Bájate del árbol! 😠', '¡Mia, no, no, no! 😠', '¡Ey! ¡Ese árbol no es para gatos! 😠'][Math.floor(Math.random() * 3)];
    cap.classList.add('on'); scoldSound(); setTimeout(() => playSfx('cat'), 450); setTimeout(() => cap.classList.remove('on'), 2600);
  };
}
function closeInvite() {
  $('#page').classList.remove('show'); $('#page').hidden = true; $('#dock').hidden = true; $('#closeInv').hidden = true;
  document.body.classList.add('room-only'); $('#reopen').hidden = false; scrollTo(0, 0);
}
function openInvite() {
  document.body.classList.remove('room-only'); $('#reopen').hidden = true;
  $('#page').hidden = false; $('#dock').hidden = false; $('#closeInv').hidden = false;
  requestAnimationFrame(() => $('#page').classList.add('show'));
}

function initReveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$('.reveal').forEach((el) => io.observe(el));
}
function initDock() {
  const links = $$('#dock a');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.dataset.t === e.target.id));
  }), { rootMargin: '-40% 0px -50% 0px' });
  ['inicio', 'confirmar', 'invitados', 'programa', 'juego'].forEach((id) => io.observe($('#' + id)));
}

/* =====================================================
   CRONOGRAMA (botones desplegables)
   ===================================================== */
function initTimeline() {
  $$('.slot').forEach((b) => b.addEventListener('click', () => {
    const li = b.parentElement, open = !li.classList.contains('open');
    $$('.timeline li.open').forEach((x) => { x.classList.remove('open'); $('.slot', x).setAttribute('aria-expanded', 'false'); });
    if (open) { li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
  }));
}

/* =====================================================
   CONFIRMACIONES (API en línea + respaldo local)
   ===================================================== */
const API = '/api/rsvp';
let guests = [], mine = store.get('paredes:mine', []), offline = false;

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '')
  .split(/\s+/).filter(Boolean).map((w) => w.replace(/s$/, '')).join(' ');
const same = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || (x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x)))); };
const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const myEntry = (id) => mine.find((m) => m.id === id);

async function loadGuests() {
  try {
    const r = await fetch(API, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    guests = (await r.json()).guests; offline = false;
  } catch {
    offline = true; guests = store.get('paredes:local', []);
  }
  renderGuests();
}

function renderGuests() {
  const n = guests.length, T = CONFIG.target;
  $('#bar').style.width = Math.min(100, (n / T) * 100) + '%';
  $('#count').textContent = n === 0 ? `Aún no hay confirmados (somos ~${T})` : `${n} ${n === 1 ? 'confirmado' : 'confirmados'} de ~${T} 🎉`;
  $('#emptyMsg').hidden = n > 0;

  const ul = $('#guestList');
  const known = new Set($$('li', ul).map((li) => li.dataset.id));
  ul.textContent = '';
  guests.forEach((g, i) => {
    const li = document.createElement('li');
    li.dataset.id = g.id;
    if (known.has(g.id)) li.style.animation = 'none';
    else li.style.animationDelay = Math.min(i * 0.05, 0.5) + 's';
    const av = document.createElement('div'); av.className = 'av'; av.textContent = g.name.trim()[0]?.toUpperCase() || '🎄';
    av.style.setProperty('--c', `hsl(${hue(g.name)} 55% 42%)`);
    const main = document.createElement('div'); main.className = 'g-main';
    const nm = document.createElement('div'); nm.className = 'g-name'; nm.textContent = g.name;
    const it = document.createElement('div'); it.className = 'g-item'; it.textContent = '🍬 ' + g.item;
    main.append(nm, it); li.append(av, main);
    if (myEntry(g.id)) {
      const del = document.createElement('button'); del.className = 'g-del'; del.type = 'button'; del.textContent = 'Quitar';
      del.addEventListener('click', () => removeGuest(g.id));
      li.append(del);
    }
    ul.append(li);
  });

  // lo que ya se lleva
  const counts = new Map();
  guests.forEach((g) => { const k = norm(g.item); const c = counts.get(k) || { label: g.item, n: 0 }; c.n++; counts.set(k, c); });
  const taken = $('#taken');
  taken.hidden = n === 0;
  taken.textContent = '';
  if (n) {
    const t = document.createElement('b'); t.textContent = 'Ya se llevan:'; taken.append(t);
    counts.forEach((c) => { const s = document.createElement('span'); s.textContent = c.n > 1 ? `${c.label} ×${c.n}` : c.label; taken.append(s); });
  }
  renderChips(); checkDup();
}

function renderChips() {
  const box = $('#chips'); box.textContent = '';
  CONFIG.ideas.forEach((idea) => {
    const c = guests.filter((g) => same(g.item, idea)).length;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (c ? ' taken' : ''); b.textContent = idea;
    if (c) { const s = document.createElement('small'); s.textContent = `ya ${c === 1 ? 'hay 1' : 'hay ' + c}`; b.append(s); }
    b.addEventListener('click', () => { $('#item').value = idea; checkDup(); $('#item').focus(); });
    box.append(b);
  });
}

function checkDup() {
  const v = $('#item').value.trim(), hint = $('#dupHint');
  const hit = v && guests.find((g) => same(g.item, v));
  hint.hidden = !hit;
  if (hit) hint.textContent = `💡 ${hit.name} ya va a traer “${hit.item}”. Puedes elegir otra golosina para que haya más variedad (¡o igual enviarlo!).`;
}

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('on'), 3600);
}

async function submitRsvp(e) {
  e.preventDefault();
  const name = $('#name').value.trim(), item = $('#item').value.trim();
  if (!name || !item) return;
  const btn = $('#sendBtn'); btn.disabled = true; btn.textContent = 'Enviando…';
  const token = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, '');
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, item, token }) });
    if (r.status === 409) { toast('La lista ya está completa 😅'); throw 0; }
    if (!r.ok) throw new Error(r.status);
    const { guest } = await r.json();
    mine.push({ id: guest.id, token }); store.set('paredes:mine', mine);
    offline = false;
  } catch (err) {
    if (err === 0) { btn.disabled = false; btn.textContent = '¡Confirmo mi asistencia! 🎄'; return; }
    offline = true;
    const g = { id: 'l' + Date.now(), name, item, ts: Date.now() };
    const local = store.get('paredes:local', []); local.push(g); store.set('paredes:local', local);
    mine.push({ id: g.id, token, local: true }); store.set('paredes:mine', mine);
  }
  $('#offlineNote').hidden = !offline;
  $('#rsvpForm').reset(); $('#dupHint').hidden = true;
  btn.disabled = false; btn.textContent = '¡Confirmo mi asistencia! 🎄';
  toast(`¡Listo, ${name}! Te esperamos 🎅🎄`);
  confetti();
  await loadGuests();
  $('#invitados').scrollIntoView({ behavior: 'smooth' });
}

async function removeGuest(id) {
  const m = myEntry(id);
  if (!m || !confirm('¿Quitar tu confirmación?')) return;
  if (m.local) {
    store.set('paredes:local', store.get('paredes:local', []).filter((g) => g.id !== id));
  } else {
    try { await fetch(`${API}?id=${encodeURIComponent(id)}&token=${encodeURIComponent(m.token)}`, { method: 'DELETE' }); }
    catch { toast('No se pudo quitar, intenta de nuevo'); return; }
  }
  mine = mine.filter((x) => x.id !== id); store.set('paredes:mine', mine);
  await loadGuests();
}

function confetti() {
  const icons = ['🎄', '⭐', '🍬', '❄️', '🎁', '💛', '🔔'];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    s.textContent = icons[i % icons.length];
    s.style.cssText = `position:fixed;left:${Math.random() * 100}vw;top:-30px;font-size:${16 + Math.random() * 18}px;z-index:60;pointer-events:none;transition:transform ${2 + Math.random() * 1.5}s ease-in,opacity 3.5s;`;
    document.body.append(s);
    requestAnimationFrame(() => { s.style.transform = `translate(${(Math.random() - 0.5) * 160}px,${innerHeight + 60}px) rotate(${Math.random() * 540}deg)`; s.style.opacity = 0; });
    setTimeout(() => s.remove(), 4200);
  }
}

/* =====================================================
   VARIOS
   ===================================================== */
function initCountdown() {
  const ms = new Date(CONFIG.eventDate) - Date.now();
  const d = Math.ceil(ms / 864e5);
  $('#countdown').textContent = ms <= -864e5 ? '¡Gracias por celebrar con nosotros! 💛' : ms <= 0 ? '🎉 ¡Es hoy! ¡Feliz Navidad!' : d === 1 ? '⏳ ¡Es mañana!' : `⏳ Faltan ${d} días`;
}

/* =====================================================
   INICIO
   ===================================================== */
function init() {
  mountPets();
  initSnow();
  initTimeline();
  initCountdown();

  const btn = $('#startBtn');
  const ok = () => { btn.disabled = false; btn.textContent = '✨ Encender las luces'; };
  Room.init($('#room'), ok);
  setTimeout(() => { if (btn.disabled) ok(); }, 6000);

  btn.addEventListener('click', () => { Music.toggle(true); runIntro(); });
  $('#skip').addEventListener('click', () => { state.skipped = true; $('#start').hidden = true; reveal(); });
  $('#music').addEventListener('click', () => Music.toggle());
  let wasOn = false;
  const away = () => { if (Music.on) wasOn = true; Music.halt(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else if (wasOn) { wasOn = false; Music.toggle(true); } });
  addEventListener('pagehide', away);
  addEventListener('pageshow', () => { if (wasOn) { wasOn = false; Music.toggle(true); } });
  $('#music').classList.add('off');
  $('#closeInv').addEventListener('click', closeInvite);
  $('#reopen').addEventListener('click', openInvite);
  initRoomEvents();
  const env = $('#envelope');
  env.addEventListener('click', openEnvelope);
  env.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); } });

  $('#rsvpForm').addEventListener('submit', submitRsvp);
  $('#item').addEventListener('input', checkDup);
  loadGuests();
  setInterval(() => { if (!document.hidden) loadGuests(); }, 25000);
}
init();
})();
