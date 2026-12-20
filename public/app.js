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
  shareText: '🎄 ¡Estás invitado a la Navidad en casa de la familia Paredes! Viernes 25 de diciembre desde las 9:00. Confirma aquí:',
  ideas: ['Galletas', 'Chocolates', 'Caramelos', 'Gomitas', 'Chicles', 'Paletas', 'Bombones', 'Turrones'],
};

/* =====================================================
   ÁRBOL, GUIRNALDA Y LUCES
   ===================================================== */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const COLORS = ['#ffd36b', '#ff4d4d', '#ffb04a', '#fff3d0', '#6fd8ff', '#7be08f'];

function buildTree() {
  const r = rng(2025);
  const tier = (ay, by, hw, c1, c2) =>
    `<path d="M200 ${ay} L${200 - hw} ${by} Q${200 - hw / 2} ${by + 18} 200 ${by} Q${200 + hw / 2} ${by + 18} ${200 + hw} ${by}Z" fill="url(#${c1})" stroke="${c2}" stroke-width="2"/>`;
  let s = `<svg viewBox="0 0 400 520" aria-hidden="true"><defs>
    <linearGradient id="gr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f8a4a"/><stop offset="1" stop-color="#14502a"/></linearGradient>
    <radialGradient id="orb" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="currentColor"/><stop offset="1" stop-color="#400"/></radialGradient>
    ${COLORS.map((c, i) => `<radialGradient id="hg${i}"><stop offset="0" stop-color="${c}" stop-opacity=".95"/><stop offset=".4" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')}
  </defs>`;
  // base: alfombra y regalos
  s += `<ellipse cx="200" cy="486" rx="185" ry="26" fill="#a3212a"/><ellipse cx="200" cy="486" rx="150" ry="19" fill="none" stroke="#f5d27a" stroke-width="3" stroke-dasharray="8 6"/>`;
  s += `<rect x="185" y="428" width="30" height="46" fill="#5a3a1e"/>`;
  s += tier(180, 430, 148, 'gr1', '#0f3d20') + tier(105, 300, 110, 'gr1', '#0f3d20') + tier(40, 190, 80, 'gr1', '#0f3d20');
  // cintas doradas
  s += `<g fill="none" stroke="#f5d27a" stroke-width="7" stroke-linecap="round" opacity=".9">
    <path d="M85 400 Q200 352 315 400"/><path d="M118 286 Q200 252 284 286"/><path d="M152 178 Q200 158 250 178"/></g>`;
  // bolas
  const balls = [[150, 330, '#c8323a'], [255, 340, '#ffcf5a'], [200, 392, '#c8323a'], [120, 410, '#ffcf5a'], [285, 412, '#c8323a'], [175, 245, '#ffcf5a'], [232, 232, '#c8323a'], [200, 150, '#c8323a'], [210, 100, '#ffcf5a'], [160, 372, '#ffcf5a'], [248, 380, '#ff8a3a']];
  balls.forEach(([x, y, c]) => { s += `<circle cx="${x}" cy="${y}" r="9" fill="${c}" style="color:${c}"/><circle cx="${x - 3}" cy="${y - 3}" r="2.5" fill="#fff" opacity=".7"/>`; });
  // lazos
  const bow = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0 L-17 -9 L-17 9Z M0 0 L17 -9 L17 9Z" fill="#d6283a"/><circle r="4" fill="#9a1620"/></g>`;
  s += bow(200, 44) + bow(140, 306) + bow(262, 296) + bow(165, 190);
  // regalos
  const gift = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="3"/><rect x="${x + w / 2 - 3}" y="${y}" width="6" height="${h}" fill="#ffe08a"/><rect x="${x}" y="${y + h / 2 - 3}" width="${w}" height="6" fill="#ffe08a"/>`;
  s += gift(52, 448, 52, 38, '#2f6fb0') + gift(100, 458, 38, 28, '#c8323a') + gift(268, 452, 56, 36, '#2f8a4a') + gift(320, 462, 36, 26, '#e0a52a');
  // luces (60)
  for (let i = 0; i < 60; i++) {
    const y = 78 + r() * 350;
    const hw = 0.36 * (y - 40);
    const x = 200 + (r() * 2 - 1) * hw * 0.88;
    const ci = Math.floor(r() * COLORS.length);
    s += `<g class="tb" style="--c:${COLORS[ci]};--d:${(r() * 2).toFixed(2)}s"><circle class="halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="url(#hg${ci})"/><circle class="core" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8"/></g>`;
  }
  // estrella
  s += `<polygon class="t-star" points="200,0 207,19 228,20 211,32 217,52 200,40 183,52 189,32 172,20 193,19" fill="#ffe9a8" stroke="#f0b400" stroke-width="2"/>`;
  return s + '</svg>';
}

function buildGarland() {
  const g = $('#garland');
  const F = 4, N = 7;
  for (let k = 0; k < F; k++) {
    const fest = document.createElement('div');
    fest.className = 'fest';
    for (let i = 0; i < N; i++) {
      const f = (i + 0.5) / N;
      const y = 44 * Math.sqrt(1 - (2 * f - 1) ** 2) - 2;
      const b = document.createElement('i');
      b.className = 'gb';
      b.style.cssText = `left:${(f * 100).toFixed(1)}%;top:${y.toFixed(1)}px;--c:${COLORS[(i + k * 2) % COLORS.length]};--d:${((i * 0.37 + k * 0.2) % 2).toFixed(2)}s`;
      fest.appendChild(b);
    }
    g.appendChild(fest);
  }
}

/* =====================================================
   MASCOTAS (SVG)
   ===================================================== */
const DOGS = {
  dog1: { fur: '#e9a24f', light: '#fff0d4', ear: '#c47a2c', bow: true },
  dog2: { fur: '#f3b867', light: '#fff5e0', ear: '#d98f3b', bow: true },
  dog3: { fur: '#2d2521', light: '#4b3e37', ear: '#17110e', bow: false },
};
function dogSvg({ fur, light, ear, bow }) {
  return `<svg viewBox="0 0 120 134" aria-hidden="true">
  <g class="tail"><path d="M88 112 C112 106 118 80 104 68 C102 82 98 92 84 100Z" fill="${fur}"/></g>
  <ellipse cx="60" cy="110" rx="33" ry="21" fill="${fur}"/>
  <ellipse cx="60" cy="108" rx="20" ry="16" fill="${light}"/>
  <ellipse cx="43" cy="127" rx="12" ry="7" fill="${light}"/><ellipse cx="77" cy="127" rx="12" ry="7" fill="${light}"/>
  <path d="M40 88 Q60 102 80 88 L79 95 Q60 109 41 95Z" fill="#c1272d"/>
  <circle cx="60" cy="103" r="5" fill="#f5c542" stroke="#b8860b" stroke-width="1.2"/>
  <g class="head">
    <g class="ear l"><ellipse cx="29" cy="60" rx="13" ry="25" fill="${ear}" transform="rotate(12 29 60)"/></g>
    <g class="ear r"><ellipse cx="91" cy="60" rx="13" ry="25" fill="${ear}" transform="rotate(-12 91 60)"/></g>
    <circle cx="60" cy="54" r="31" fill="${fur}"/>
    <circle cx="36" cy="38" r="9" fill="${fur}"/><circle cx="84" cy="38" r="9" fill="${fur}"/><circle cx="60" cy="25" r="10" fill="${fur}"/>
    <path d="M53 27 Q60 52 67 27Z" fill="${light}" opacity=".9"/>
    <ellipse cx="60" cy="65" rx="19" ry="15" fill="${light}"/>
    <g class="eyes"><circle cx="47" cy="52" r="4.3" fill="#1b1210"/><circle cx="73" cy="52" r="4.3" fill="#1b1210"/><circle cx="48.4" cy="50.6" r="1.4" fill="#fff"/><circle cx="74.4" cy="50.6" r="1.4" fill="#fff"/></g>
    <ellipse cx="60" cy="60" rx="5.4" ry="3.8" fill="#1b1210"/>
    <path d="M60 63.5 V67 M60 67 Q54 72 49 68 M60 67 Q66 72 71 68" stroke="#1b1210" stroke-width="1.7" fill="none" stroke-linecap="round"/>
    <g class="tongue"><path d="M54.5 69 Q60 88 65.5 69 Q60 71 54.5 69Z" fill="#f08aa0"/></g>
    ${bow ? '<path d="M50 16 L60 24 L50 32Z M70 16 L60 24 L70 32Z" fill="#d6283a"/><circle cx="60" cy="24" r="3.6" fill="#9a1620"/>' : ''}
  </g></svg>`;
}
function catSvg() {
  return `<svg viewBox="0 0 140 130" aria-hidden="true">
  <g class="ctail"><path d="M100 114 C138 116 140 74 120 66" stroke="#26262b" stroke-width="13" fill="none" stroke-linecap="round"/></g>
  <ellipse cx="68" cy="102" rx="35" ry="26" fill="#fdfdfb"/>
  <ellipse cx="50" cy="124" rx="13" ry="7" fill="#fff"/><ellipse cx="86" cy="124" rx="13" ry="7" fill="#fff"/>
  <path d="M45 82 Q68 94 91 82 L90 88 Q68 101 46 88Z" fill="#c1272d"/><circle cx="68" cy="97" r="4.5" fill="#f5c542" stroke="#b8860b"/>
  <g class="head">
    <g class="cear cat-ear-l"><path d="M42 38 L40 10 L62 28Z" fill="#a8764a"/><path d="M45 33 L45 17 L56 27Z" fill="#f4a9b6"/></g>
    <g class="cear cat-ear-r"><path d="M94 38 L96 10 L74 28Z" fill="#a8764a"/><path d="M91 33 L91 17 L80 27Z" fill="#f4a9b6"/></g>
    <circle cx="68" cy="52" r="29" fill="#c79566"/>
    <path d="M68 25 V38 M58 27 L60 38 M78 27 L76 38" stroke="#5a3a22" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M40 50 H49 M40 58 L49 56 M96 50 H87 M96 58 L87 56" stroke="#5a3a22" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="68" cy="64" rx="15" ry="11.5" fill="#fffdf8"/>
    <g class="cat-eyes-open eyes">
      <ellipse cx="56" cy="50" rx="5.2" ry="5.6" fill="#8fd16a"/><ellipse cx="80" cy="50" rx="5.2" ry="5.6" fill="#8fd16a"/>
      <ellipse cx="56" cy="50" rx="1.7" ry="4.6" fill="#161616"/><ellipse cx="80" cy="50" rx="1.7" ry="4.6" fill="#161616"/>
      <circle cx="57.4" cy="48" r="1.3" fill="#fff"/><circle cx="81.4" cy="48" r="1.3" fill="#fff"/>
    </g>
    <g class="cat-eyes-closed"><path d="M50 51 Q56 56 62 51 M74 51 Q80 56 86 51" stroke="#3a2a1a" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>
    <path d="M64.5 58 H71.5 L68 62.5Z" fill="#f08aa0"/>
    <path d="M68 62.5 V66 M68 66 Q63 70 59 66 M68 66 Q73 70 77 66" stroke="#6a4a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <path d="M52 64 L32 60 M52 67 L33 70 M84 64 L104 60 M84 67 L103 70" stroke="#e6ddd0" stroke-width="1.2" stroke-linecap="round"/>
  </g></svg>`;
}

function mountPets() {
  $$('[data-pet]').forEach((el) => {
    const kind = el.dataset.pet, mood = el.dataset.mood || 'idle';
    el.classList.add('m-' + mood);
    let html = kind === 'cat' ? catSvg() : dogSvg(DOGS[kind]);
    if (mood === 'bark') html += '<span class="bubble">¡Guau!</span><div class="hearts"><i>❤</i><i>💛</i><i>❤</i></div>';
    if (mood === 'sleep') html += '<div class="zzz"><i>z</i><i>z</i><i>Z</i></div>';
    el.innerHTML = html;
    el.addEventListener('click', (e) => {
      const rect = el.getBoundingClientRect();
      for (let i = 0; i < 5; i++) {
        const h = document.createElement('span');
        h.className = 'burst';
        h.textContent = ['❤', '💛', '🧡', '✨'][i % 4];
        h.style.cssText = `left:${30 + Math.random() * 40}%;top:10%;--dx:${(Math.random() - 0.5) * 90}px;animation-delay:${i * 0.08}s`;
        el.appendChild(h);
        setTimeout(() => h.remove(), 1500);
      }
      void rect; void e;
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
  setInterval(() => { $('#hSnow').textContent = flakes.length + Math.round((Math.random() - 0.5) * 14); }, 900);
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
  return {
    toggle(force) {
      try {
        if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination); }
        if (ac.state === 'suspended') ac.resume();
      } catch { return; }
      on = force ?? !on;
      clearTimeout(timer);
      btn().textContent = on ? '🔔' : '🔕';
      if (on) loop();
    },
  };
})();

/* =====================================================
   INTRO: luces → sobre → invitación
   ===================================================== */
const state = { skipped: false, done: false };
let bulbs = [], lit = 0, order = [];

function setLit(n) {
  while (lit < n && lit < bulbs.length) bulbs[order[lit++]].classList.add('on');
  $('#hBulbs').textContent = lit;
  $('#scene').style.setProperty('--glow', (lit / 88).toFixed(2));
}

async function runIntro() {
  $('#start').classList.add('out');
  setTimeout(() => ($('#start').hidden = true), 800);
  $('.t-star').classList.add('on');
  const waves = [15, 24, 33, 43, 52, 69, 79, 88];
  for (let i = 0; i < waves.length; i++) {
    if (state.skipped) return;
    setLit(waves[i]);
    if (i === 1) $('#nativity').classList.add('on');
    if (i === 3) $('#curtain').classList.add('on');
    await sleep(i === 0 ? 1000 : 780);
  }
  await sleep(600);
  if (!state.skipped) showEnvelope();
}

function showEnvelope() {
  const env = $('#envelope');
  const src = Math.random() < 0.5 ? $('#nativity') : $('#tree');
  const r = src.getBoundingClientRect();
  env.style.setProperty('--fx', `${r.left + r.width / 2 - innerWidth / 2}px`);
  env.style.setProperty('--fy', `${r.top + r.height * 0.6 - innerHeight / 2}px`);
  env.hidden = false;
  void env.offsetWidth;
  env.classList.add('fly');
  env.addEventListener('animationend', () => { env.classList.remove('fly'); env.classList.add('landed'); }, { once: true });
}

async function openEnvelope() {
  const env = $('#envelope');
  if (!env.classList.contains('landed') || env.classList.contains('open')) return;
  env.classList.add('open');
  await sleep(1700);
  env.classList.add('gone');
  await sleep(500);
  reveal();
}

function reveal() {
  if (state.done) return;
  state.done = true;
  setLit(88);
  $('#nativity').classList.add('on'); $('#curtain').classList.add('on'); $('.t-star').classList.add('on');
  $('#envelope').hidden = true; $('#start').hidden = true;
  document.body.classList.remove('intro-on');
  const page = $('#page');
  page.hidden = false; $('#dock').hidden = false;
  requestAnimationFrame(() => page.classList.add('show'));
  scrollTo(0, 0);
  initReveal(); initDock();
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
function initShare() {
  $('#share').href = 'https://wa.me/?text=' + encodeURIComponent(`${CONFIG.shareText} ${location.origin}${location.pathname}`);
}

/* =====================================================
   INICIO
   ===================================================== */
function init() {
  $('#tree').innerHTML = buildTree();
  buildGarland();
  mountPets();
  initSnow();
  initTimeline();
  initCountdown();
  initShare();

  bulbs = [...$$('#tree .tb'), ...$$('#garland .gb')];
  const r = rng(7);
  order = bulbs.map((_, i) => i).sort(() => r() - 0.5);

  $('#startBtn').addEventListener('click', () => { Music.toggle(true); runIntro(); });
  $('#skip').addEventListener('click', () => { state.skipped = true; $('#start').hidden = true; reveal(); });
  $('#music').addEventListener('click', () => Music.toggle());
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
