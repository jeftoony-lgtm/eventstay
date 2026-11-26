// ===================================================
//  EventStay Passport — shared script (index + passport)
// ===================================================

// ----- Event data (fictional, for the project) -----
const EVENTS = [
  { id: 7, name: 'BTS: Encore ARIRANG Tour 2027', type: 'concert', date: '2027-04-17', venue: 'Seoul · Stadium TBC',
    img: 'assets/encore-concert.jpg', slots: [20, 20, 20, 20] },
  { id: 1, name: 'K-Pop Night Live', type: 'concert', date: '2026-12-12', venue: 'Seoul Arena · 25 min by subway',
    img: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800&q=80', slots: [12, 20, 20, 16] },
  { id: 2, name: 'Hongdae Indie Winter Fest', type: 'festival', date: '2026-12-19', venue: 'Hongdae streets · 5 min walk',
    img: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80', slots: [20, 9, 20, 4] },
  { id: 4, name: 'New Year Countdown Concert', type: 'concert', date: '2026-12-31', venue: 'Seoul Plaza · 20 min by subway',
    img: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800&q=80', slots: [20, 20, 18, 20] },
  { id: 5, name: 'Seoul Street Dance Festival', type: 'festival', date: '2027-02-14', venue: 'Hongik Univ. Park · 3 min walk',
    img: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&q=80', slots: [6, 14, 20, 11] },
  { id: 6, name: 'Debut Showcase & Hi-Touch', type: 'fanmeeting', date: '2027-03-06', venue: 'Blue Square · 35 min by subway',
    img: 'https://images.unsplash.com/photo-1534237710431-e2fc698436d0?w=800&q=80', slots: [3, 10, 15, 20] },
];
const SLOT_LABELS = ['08–11 h', '11–15 h', '15–19 h', '23 h +'];
const SLOT_CAP = 20; // capacity per time slot, to avoid overloading staff
const TYPE_LABEL = { concert: 'Concert', festival: 'Festival', fanmeeting: 'Fan meeting' };
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const PKG_PCT = 0.12; // package price increase (within the 10–15% range)

const isSoldOut = ev => ev.slots.every(taken => taken >= SLOT_CAP);
const won = n => '₩' + Math.round(n).toLocaleString('en-US');
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const fmtDate = iso => { const d = new Date(iso + 'T12:00:00'); return `${MONTHS[d.getMonth()].charAt(0) + MONTHS[d.getMonth()].slice(1).toLowerCase()} ${d.getDate()}, ${d.getFullYear()}`; };

// ----- Toast -----
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-show'), 3600);
}

// ----- Header / mobile menu -----
window.addEventListener('scroll', () => $('#header').classList.toggle('is-scrolled', scrollY > 10));
$('#burger').addEventListener('click', () => $('#nav').classList.toggle('is-open'));
$$('#nav a').forEach(a => a.addEventListener('click', () => $('#nav').classList.remove('is-open')));

// ----- Passport storage (localStorage) -----
const STORE = 'eventstay-passport-v2';
const getPassport = () => JSON.parse(localStorage.getItem(STORE) || '{"name":"","stamps":[]}');
const savePassport = p => localStorage.setItem(STORE, JSON.stringify(p));
function tierOf(n) {
  if (n >= 5) return { name: 'VIP Fan', reward: 'a complimentary night on your next EventStay', next: null };
  if (n >= 3) return { name: 'Super Fan', reward: 'a room upgrade (subject to availability)', next: 5 - n };
  if (n >= 1) return { name: 'Fan', reward: 'a welcome drink at the Rooftop Bar', next: 3 - n };
  return { name: '—', reward: null, next: 1 };
}

// ===================================================
//  Booking modal (injected so both pages share it)
// ===================================================
document.body.insertAdjacentHTML('beforeend', `
<div class="modal" id="bookingModal" aria-hidden="true">
  <div class="modal__backdrop" data-close></div>
  <div class="modal__box" role="dialog" aria-labelledby="modalTitle">
    <button class="modal__close" data-close aria-label="Close">×</button>
    <h3 id="modalTitle">Book your EventStay</h3>
    <form id="bookingForm">
      <div class="form-grid">
        <label>Name<input type="text" id="bName" required placeholder="Your name" /></label>
        <label>Email<input type="email" id="bEmail" required placeholder="you@email.com" /></label>
        <label>Event<select id="bEvent">${EVENTS.map(e => `<option value="${e.id}" ${isSoldOut(e) ? 'disabled' : ''}>${e.name} — ${isSoldOut(e) ? 'SOLD OUT' : fmtDate(e.date)}</option>`).join('')}</select></label>
        <label>Room
          <select id="bRoom">
            <option data-price="180000">Standard Double</option>
            <option data-price="210000">Superior Twin</option>
            <option data-price="260000">Family / Group Room</option>
            <option data-price="380000">Corner Suite</option>
          </select>
        </label>
        <label>Nights<input type="number" id="bNights" value="2" min="1" max="7" /></label>
        <label>Rooms<input type="number" id="bRooms" value="1" min="1" max="10" /></label>
        <label>Arrival time slot<select id="bSlot"></select></label>
        <label class="check check--box"><input type="checkbox" id="bPkg" checked /> <span>Include EventStay package</span></label>
      </div>
      <div class="summary" id="summary"></div>
      <button type="submit" class="btn btn--dark btn--block">Confirm booking</button>
    </form>
  </div>
</div>`);

const modal = $('#bookingModal');

function fillSlots() {
  const ev = EVENTS.find(x => x.id == $('#bEvent').value);
  const names = ['08:00 – 11:00 (early check-in)', '11:00 – 15:00', '15:00 – 19:00', 'After the event (23:00+)'];
  $('#bSlot').innerHTML = ev.slots.map((taken, i) => {
    const left = SLOT_CAP - taken;
    return `<option ${left <= 0 ? 'disabled' : ''}>${names[i]} — ${left <= 0 ? 'FULL' : left + ' left'}</option>`;
  }).join('');
  const firstFree = [...$('#bSlot').options].find(o => !o.disabled);
  if (firstFree) firstFree.selected = true;
}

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
    <div><span>${opt.text} × ${nights} night(s) × ${rooms} room(s)</span><span>${won(base)}</span></div>
    ${pkg ? `<div><span>EventStay package (+${PKG_PCT * 100}%)</span><span>${won(pkg)}</span></div>` : ''}
    ${group ? `<div><span>Group discount (3+ rooms, −5%)</span><span>−${won(group)}</span></div>` : ''}
    <div class="total"><span>Total</span><span>${won(total)}</span></div>
    ${pkg ? `<ul>
      <li>Early check-in / late check-out by time slot</li>
      <li>Breakfast to go in sustainable packaging</li>
      <li>Overnight luggage storage</li>
      <li>Event guide and collectible card</li>
      <li>+1 stamp in your EventStay Passport</li>
    </ul>` : ''}`;
}

function openBooking(opts = {}) {
  if (opts.event) $('#bEvent').value = opts.event;
  if (opts.room) [...$('#bRoom').options].forEach(o => { if (o.text === opts.room) o.selected = true; });
  const p = getPassport();
  if (p.name) $('#bName').value = p.name;
  if ($('#eventstayToggle')) $('#bPkg').checked = $('#eventstayToggle').checked;
  fillSlots();
  updateSummary();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
}
function closeBooking() { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden', 'true'); }

document.addEventListener('click', e => {
  const t = e.target.closest('[data-open-booking]');
  const wl = e.target.closest('[data-waitlist]');
  if (wl) {
    e.preventDefault();
    const ev = EVENTS.find(x => x.id == wl.dataset.waitlist);
    toast(`"${ev.name}" is fully booked 💜 You're on the waitlist, we'll email you if a room opens up.`);
    return;
  }
  if (t) {
    e.preventDefault();
    const ev = EVENTS.find(x => x.id == t.dataset.event);
    if (ev && isSoldOut(ev)) { toast(`"${ev.name}" is fully booked 💜 You're on the waitlist, we'll email you if a room opens up.`); return; }
    openBooking({ event: t.dataset.event, room: t.dataset.room });
  }
  if (e.target.closest('[data-close]')) closeBooking();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeBooking(); });
['#bRoom', '#bNights', '#bRooms', '#bPkg'].forEach(s => $(s).addEventListener('input', updateSummary));
$('#bEvent').addEventListener('change', fillSlots);

$('#bookingForm').addEventListener('submit', e => {
  e.preventDefault();
  const p = getPassport();
  p.name = $('#bName').value.trim();
  const ev = EVENTS.find(x => x.id == $('#bEvent').value);
  const withPkg = $('#bPkg').checked;
  let msg;
  if (withPkg && p.stamps.length < 5) {
    const before = tierOf(p.stamps.length).name;
    p.stamps.push({ event: ev.name, date: ev.date });
    const after = tierOf(p.stamps.length);
    msg = after.name !== before
      ? `Booking confirmed, ${p.name}! 🎉 You reached ${after.name}: ${after.reward}.`
      : `Booking confirmed, ${p.name}! You earned a stamp for "${ev.name}" 🎟️`;
  } else if (withPkg) {
    msg = `Booking confirmed, ${p.name}! Your Passport is complete — enjoy your VIP rewards.`;
  } else {
    msg = `Booking confirmed, ${p.name}! Add EventStay next time to collect stamps.`;
  }
  savePassport(p);
  closeBooking();
  toast(msg);
  renderPassportAll();
});

// ===================================================
//  Passport rendering (works on any page that has the elements)
// ===================================================
function renderPassportAll() {
  const p = getPassport();
  const n = p.stamps.length;
  const tier = tierOf(n);
  const stampsHtml = (cls = '') => Array.from({ length: 5 }, (_, i) =>
    i < n ? `<div class="stamp is-on ${cls}" title="${p.stamps[i].event}">★</div>` : `<div class="stamp ${cls}">${i + 1}</div>`
  ).join('');

  if ($('#miniStamps')) $('#miniStamps').innerHTML = stampsHtml();

  if ($('#stamps')) {
    $('#passportName').textContent = p.name || 'Guest';
    $('#stamps').innerHTML = stampsHtml();
    $('#passportLevel').textContent = tier.name;
    $('#passportHint').textContent = n === 0
      ? 'Book an EventStay to earn your first stamp.'
      : tier.next
        ? `Active reward: ${tier.reward}. ${tier.next} more stamp(s) to the next tier.`
        : `Active reward: ${tier.reward}. Passport complete!`;
  }

  if ($('#progressBar')) $('#progressBar').style.width = (n / 5) * 100 + '%';

  if ($('#history')) {
    $('#history').innerHTML = n
      ? p.stamps.map((s, i) => `<li><span class="history__num">${i + 1}</span><div><b>${s.event}</b><small>${fmtDate(s.date)}</small></div><span>★</span></li>`).join('')
      : '<li class="history__empty">No stamps yet. Your EventStays will appear here.</li>';
  }
}
renderPassportAll();

if ($('#resetPassport')) $('#resetPassport').addEventListener('click', () => {
  localStorage.removeItem(STORE);
  renderPassportAll();
  if ($('#announceBox')) $('#announceBox').innerHTML = '<p class="muted" style="text-align:center;margin-top:120px">Press "Simulate a new announcement" 📣</p>';
  toast('Passport demo reset');
});

// ----- New event announcement demo (the loyalty cycle) -----
let announceIdx = 0;
if ($('#simulateBtn')) $('#simulateBtn').addEventListener('click', () => {
  const p = getPassport();
  const n = p.stamps.length;
  const tier = tierOf(n);
  const stamped = p.stamps.map(s => s.event);
  const open = EVENTS.filter(e => !isSoldOut(e));
  const pool = open.filter(e => !stamped.includes(e.name));
  const list = pool.length ? pool : open;
  const ev = list[announceIdx++ % list.length];
  const name = p.name || 'there';
  const benefit = n === 0
    ? `Book this event with EventStay and get your <b>first Passport stamp</b> plus a welcome drink at the Rooftop Bar.`
    : `You have <b>${n} stamp${n > 1 ? 's' : ''}</b> and you're a <b>${tier.name}</b>. Your reward waiting for you: <b>${tier.reward}</b>.` +
      (tier.next ? ` Book this event and you'll be ${tier.next === 1 ? 'only 1 stamp' : tier.next + ' stamps'} away from the next tier!` : '');
  $('#announceBox').innerHTML = `
    <div class="notif">
      <div class="notif__app"><span class="logo__l7 logo__l7--xs">L7</span> EventStay Passport · now</div>
      <img src="${ev.img}" alt="${ev.name}" />
      <p class="notif__tag">📣 New event announced</p>
      <h4>${ev.name}</h4>
      <p class="notif__meta">${fmtDate(ev.date)} · ${ev.venue}</p>
      <p>Hi ${name}! ${benefit}</p>
      <div class="notif__stamps">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>
      <button class="btn btn--dark btn--block btn--sm" data-open-booking data-event="${ev.id}">Book directly & earn a stamp</button>
    </div>`;
});

// ----- FAQ: only one open at a time -----
$$('.faq details').forEach(d => d.addEventListener('toggle', () => {
  if (d.open) $$('.faq details').forEach(o => { if (o !== d) o.open = false; });
}));

// ===================================================
//  Home page only
// ===================================================
// Hero slider
const slides = $$('.hero__slide');
if (slides.length) {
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
}

// Booking bar dates
if ($('#searchForm')) {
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
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const nights = Math.max(1, Math.round((new Date($('#checkout').value) - new Date($('#checkin').value)) / 86400000));
    $('#bNights').value = nights;
    $('#bRooms').value = $('#rooms').value;
    openBooking();
  });
}

// Events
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
        <span>${full ? 'Full' : left + ' left'}</span>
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
        ${isSoldOut(ev)
          ? `<button class="btn btn--soldout" data-waitlist="${ev.id}">Sold out · Join waitlist</button>`
          : `<button class="btn btn--dark" data-open-booking data-event="${ev.id}">Book EventStay</button>`}
      </div>`;
    grid.appendChild(el);
  });
  observeReveal();
}
if ($('#eventsGrid')) {
  $$('#eventFilters .chip').forEach(c => c.addEventListener('click', () => {
    $$('#eventFilters .chip').forEach(x => x.classList.remove('is-active'));
    c.classList.add('is-active');
    renderEvents(c.dataset.filter);
  }));
}

// Business model tabs
$$('.tab').forEach(t => t.addEventListener('click', () => {
  $$('.tab').forEach(x => x.classList.remove('is-active'));
  $$('.tab-panel').forEach(x => x.classList.remove('is-active'));
  t.classList.add('is-active');
  $('#tab-' + t.dataset.tab).classList.add('is-active');
}));

// Viability calculator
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
if ($('#cBase')) {
  ['#cBase', '#cNights', '#cRooms', '#cPct', '#cOta'].forEach(s => $(s).addEventListener('input', calc));
  calc();
}

// ----- Newsletter -----
$('#newsletter').addEventListener('submit', e => {
  e.preventDefault();
  e.target.reset();
  toast("You're in! We'll let you know about new events and your Passport benefits.");
});

// ----- Scroll reveal -----
let io;
function observeReveal() {
  if (!io) io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$('.reveal:not(.is-visible)').forEach(el => io.observe(el));
}
$$('.section-head, .feature, .card, .offer, .step, .tier, .tier-col, .how__step, .about__grid > *, .split > *, .gallery figure, .faq details')
  .forEach(el => el.classList.add('reveal'));
if ($('#eventsGrid')) renderEvents(); else observeReveal();
