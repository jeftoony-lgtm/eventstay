// ===== Datos de eventos (ficticios para el proyecto) =====
const EVENTS = [
  { id: 1, name: 'K-Pop Night Live', type: 'concierto', date: '2026-12-12', venue: 'Seoul Arena · 25 min en metro',
    img: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&q=80', slots: [12, 20, 20, 16] },
  { id: 2, name: 'Hongdae Indie Winter Fest', type: 'festival', date: '2026-12-19', venue: 'Calles de Hongdae · 5 min a pie',
    img: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80', slots: [20, 9, 20, 4] },
  { id: 3, name: 'Star Day Fan Meeting', type: 'fanmeeting', date: '2027-01-09', venue: 'Olympic Hall · 40 min en metro',
    img: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&q=80', slots: [20, 20, 20, 20] },
  { id: 4, name: 'New Year Countdown Concert', type: 'concierto', date: '2026-12-31', venue: 'Seoul Plaza · 20 min en metro',
    img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80', slots: [20, 20, 18, 20] },
  { id: 5, name: 'Seoul Street Dance Festival', type: 'festival', date: '2027-02-14', venue: 'Hongik Univ. Park · 3 min a pie',
    img: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&q=80', slots: [6, 14, 20, 11] },
  { id: 6, name: 'Debut Showcase & Hi-Touch', type: 'fanmeeting', date: '2027-03-06', venue: 'Blue Square · 35 min en metro',
    img: 'https://images.unsplash.com/photo-1534237710431-e2fc698436d0?w=800&q=80', slots: [3, 10, 15, 20] },
];
const SLOT_LABELS = ['08–11 h', '11–15 h', '15–19 h', '23 h +'];
const SLOT_CAP = 20; // cupo por franja para no sobrecargar al personal
const TYPE_LABEL = { concierto: 'Concierto', festival: 'Festival', fanmeeting: 'Fan meeting' };
const MONTHS = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];

const won = n => '₩' + Math.round(n).toLocaleString('es-CL');
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// ===== Toast =====
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-show'), 3200);
}
$$('[data-toast]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast(a.dataset.toast); }));

// ===== Header / menú móvil =====
window.addEventListener('scroll', () => $('#header').classList.toggle('is-scrolled', scrollY > 10));
$('#burger').addEventListener('click', () => $('#nav').classList.toggle('is-open'));
$$('#nav a').forEach(a => a.addEventListener('click', () => $('#nav').classList.remove('is-open')));

// ===== Hero slider =====
const slides = $$('.hero__slide');
const dots = $('#heroDots');
let current = 0;
slides.forEach((_, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Slide ' + (i + 1));
  b.addEventListener('click', () => goTo(i));
  dots.appendChild(b);
});
function goTo(i) {
  slides[current].classList.remove('is-active');
  dots.children[current].classList.remove('is-active');
  current = i;
  slides[current].classList.add('is-active');
  dots.children[current].classList.add('is-active');
}
goTo(0);
setInterval(() => goTo((current + 1) % slides.length), 6000);

// ===== Fechas por defecto =====
const today = new Date();
const iso = d => d.toISOString().slice(0, 10);
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
$('#checkin').value = iso(plus(today, 14));
$('#checkout').value = iso(plus(today, 16));
$('#checkin').min = iso(today);
$('#checkin').addEventListener('change', () => {
  $('#checkout').min = $('#checkin').value;
  if ($('#checkout').value <= $('#checkin').value) $('#checkout').value = iso(plus(new Date($('#checkin').value), 1));
});

// ===== Eventos =====
function renderEvents(filter = 'all') {
  const grid = $('#eventsGrid');
  grid.innerHTML = '';
  EVENTS.filter(e => filter === 'all' || e.type === filter).forEach(ev => {
    const d = new Date(ev.date + 'T12:00:00');
    const slotsHtml = ev.slots.map((taken, i) => {
      const left = SLOT_CAP - taken;
      const full = left <= 0;
      return `<div class="slot ${full ? 'is-full' : ''}">
        <span>${SLOT_LABELS[i]}</span>
        <span class="slot__bar"><i style="width:${(taken / SLOT_CAP) * 100}%"></i></span>
        <span>${full ? 'Agotado' : left + ' libres'}</span>
      </div>`;
    }).join('');
    const el = document.createElement('article');
    el.className = 'event reveal';
    el.innerHTML = `
      <div class="event__img">
        <img src="${ev.img}" alt="${ev.name}" loading="lazy" />
        <div class="event__date"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()]} ${d.getFullYear()}</small></div>
        <span class="event__type">${TYPE_LABEL[ev.type]}</span>
      </div>
      <div class="event__body">
        <h3>${ev.name}</h3>
        <p>📍 ${ev.venue}</p>
        <div class="slots">${slotsHtml}</div>
        <button class="btn btn--dark" data-open-booking data-event="${ev.id}">Reservar EventStay</button>
      </div>`;
    grid.appendChild(el);
  });
  observeReveal();
}
$$('#eventFilters .chip').forEach(c => c.addEventListener('click', () => {
  $$('#eventFilters .chip').forEach(x => x.classList.remove('is-active'));
  c.classList.add('is-active');
  renderEvents(c.dataset.filter);
}));
renderEvents();

// Opciones de evento en el modal
$('#bEvent').innerHTML = EVENTS.map(e => `<option value="${e.id}">${e.name} — ${e.date.split('-').reverse().join('/')}</option>`).join('');

// ===== Passport (se guarda en localStorage) =====
const STORE = 'eventstay-passport';
const getPassport = () => JSON.parse(localStorage.getItem(STORE) || '{"name":"","stamps":[]}');
const savePassport = p => localStorage.setItem(STORE, JSON.stringify(p));

function renderPassport() {
  const p = getPassport();
  const n = p.stamps.length;
  $('#passportName').textContent = p.name || 'Huésped invitado';
  $('#stamps').innerHTML = Array.from({ length: 5 }, (_, i) =>
    i < n ? `<div class="stamp is-on" title="${p.stamps[i]}">★</div>` : `<div class="stamp">${i + 1}</div>`
  ).join('');
  let level = '—', hint = 'Reserva un EventStay para obtener tu primer sello.';
  if (n >= 5) { level = 'VIP Fan'; hint = '¡Desbloqueaste una noche de cortesía en tu próximo EventStay!'; }
  else if (n >= 3) { level = 'Super Fan'; hint = `Upgrade de habitación activo. Te faltan ${5 - n} sello(s) para VIP Fan.`; }
  else if (n >= 1) { level = 'Fan'; hint = `Bebida de bienvenida activa. Te faltan ${3 - n} sello(s) para Super Fan.`; }
  $('#passportLevel').textContent = level;
  $('#passportHint').textContent = hint;
}
$('#resetPassport').addEventListener('click', () => { localStorage.removeItem(STORE); renderPassport(); toast('Passport reiniciado'); });
renderPassport();

// ===== Modal de reserva =====
const modal = $('#bookingModal');
function openBooking(opts = {}) {
  if (opts.event) $('#bEvent').value = opts.event;
  if (opts.room) [...$('#bRoom').options].forEach(o => { if (o.text === opts.room) o.selected = true; });
  const p = getPassport();
  if (p.name) $('#bName').value = p.name;
  $('#bPkg').checked = $('#eventstayToggle').checked;
  updateSummary();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}
function closeBooking() { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-open-booking]');
  if (t) { e.preventDefault(); openBooking({ event: t.dataset.event, room: t.dataset.room }); }
  if (e.target.closest('[data-close]')) closeBooking();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBooking(); });

$('#searchForm').addEventListener('submit', e => {
  e.preventDefault();
  const nights = Math.max(1, Math.round((new Date($('#checkout').value) - new Date($('#checkin').value)) / 86400000));
  $('#bNights').value = nights;
  $('#bRooms').value = $('#rooms').value;
  openBooking();
});

const PKG_PCT = 0.12; // incremento del paquete (dentro del rango 10–15 %)
function updateSummary() {
  const opt = $('#bRoom').selectedOptions[0];
  const price = +opt.dataset.price;
  const nights = Math.max(1, +$('#bNights').value || 1);
  const rooms = Math.max(1, +$('#bRooms').value || 1);
  const base = price * nights * rooms;
  const pkg = $('#bPkg').checked ? base * PKG_PCT : 0;
  const group = rooms >= 3 ? (base + pkg) * 0.05 : 0;
  const total = base + pkg - group;
  $('#summary').innerHTML = `
    <div><span>${opt.text} × ${nights} noche(s) × ${rooms} hab.</span><span>${won(base)}</span></div>
    ${pkg ? `<div><span>Paquete EventStay (+${PKG_PCT * 100}%)</span><span>${won(pkg)}</span></div>` : ''}
    ${group ? `<div><span>Descuento grupal (3+ hab., −5%)</span><span>−${won(group)}</span></div>` : ''}
    <div class="total"><span>Total</span><span>${won(total)}</span></div>
    ${pkg ? `<ul>
      <li>Early check-in / late check-out según franja</li>
      <li>Desayuno para llevar en envase sostenible</li>
      <li>Custodia nocturna de equipaje</li>
      <li>Guía del evento y tarjeta coleccionable</li>
      <li>+1 sello en tu EventStay Passport</li>
    </ul>` : ''}`;
}
['#bRoom', '#bNights', '#bRooms', '#bPkg'].forEach(s => $(s).addEventListener('input', updateSummary));

$('#bookingForm').addEventListener('submit', e => {
  e.preventDefault();
  const p = getPassport();
  p.name = $('#bName').value.trim();
  const ev = EVENTS.find(x => x.id == $('#bEvent').value);
  if ($('#bPkg').checked && p.stamps.length < 5) p.stamps.push(ev.name);
  savePassport(p);
  renderPassport();
  closeBooking();
  toast($('#bPkg').checked
    ? `¡Reserva confirmada, ${p.name}! Ganaste un sello por "${ev.name}" 🎟️`
    : `¡Reserva confirmada, ${p.name}! Agrega EventStay la próxima vez para sumar sellos.`);
  if ($('#bPkg').checked) setTimeout(() => $('#passport').scrollIntoView({ behavior: 'smooth' }), 600);
});

// ===== Pestañas del modelo de negocio =====
$$('.tab').forEach(t => t.addEventListener('click', () => {
  $$('.tab').forEach(x => x.classList.remove('is-active'));
  $$('.tab-panel').forEach(x => x.classList.remove('is-active'));
  t.classList.add('is-active');
  $('#tab-' + t.dataset.tab).classList.add('is-active');
}));

// ===== Calculadora de viabilidad =====
function calc() {
  const base = (+$('#cBase').value || 0) * (+$('#cNights').value || 1) * (+$('#cRooms').value || 1);
  const pct = +$('#cPct').value / 100;
  const ota = (+$('#cOta').value || 0) / 100;
  const pkg = base * (1 + pct);
  const extra = pkg - base;
  const otaSaving = pkg * ota;
  $('#cPctLabel').textContent = Math.round(pct * 100) + '%';
  $('#oBase').textContent = won(base);
  $('#oPkg').textContent = won(pkg);
  $('#oExtra').textContent = won(extra);
  $('#oOta').textContent = won(otaSaving);
  $('#oTotal').textContent = won(extra + otaSaving);
}
['#cBase', '#cNights', '#cRooms', '#cPct', '#cOta'].forEach(s => $(s).addEventListener('input', calc));
calc();

// ===== Newsletter =====
$('#newsletter').addEventListener('submit', e => {
  e.preventDefault();
  e.target.reset();
  toast('¡Listo! Te avisaremos del próximo evento y de los beneficios de tu Passport.');
});

// ===== Animación al hacer scroll =====
let io;
function observeReveal() {
  if (!io) io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$('.reveal:not(.is-visible)').forEach(el => io.observe(el));
}
$$('.section-head, .feature, .card, .offer, .step, .tier, .about__grid > *, .split > *, .gallery figure').forEach(el => el.classList.add('reveal'));
observeReveal();
