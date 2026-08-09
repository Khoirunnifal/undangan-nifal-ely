/**
 * invitation.js — Wedding Invitation Logic
 * Nifal & Ely — 3 April 2027
 */

/* ─── Init ─────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initCoverScreen();
  initPetals();
  populateFromDB();
  initCountdown();
  initRSVP();
  loadMessages();
  initScrollReveal();
  initScrollSpy();
  initRSVPOptions();
});

/* ─── Cover Screen ──────────────────────────────────────────────── */
function initCoverScreen() {
  // Read guest name from URL ?to=NamaTamu
  const params  = new URLSearchParams(window.location.search);
  const guestName = params.get('to') || params.get('nama') || '';

  if (guestName) {
    document.getElementById('cover-guest-name').textContent = decodeURIComponent(guestName);
    // Pre-fill RSVP name
    setTimeout(() => {
      const nameInput = document.getElementById('rsvp-name');
      if (nameInput) nameInput.value = decodeURIComponent(guestName);
    }, 100);
  }

  document.getElementById('btn-open-invitation').addEventListener('click', openInvitation);
}

function openInvitation() {
  const cover = document.getElementById('cover-screen');
  const main  = document.getElementById('main-content');
  const nav   = document.getElementById('bottom-nav');

  cover.classList.add('hidden');
  main.classList.add('visible');
  nav.classList.add('visible');

  // Trigger reveal for first visible section
  setTimeout(() => {
    document.querySelectorAll('.reveal').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight) el.classList.add('visible');
    });
  }, 100);
}

/* ─── Floating Petals ───────────────────────────────────────────── */
function initPetals() {
  const container = document.getElementById('petals-container');
  const colors    = ['#C9A96E','#E8D5B0','#F5E6D3','#A0784A','#FFFFFF'];

  for (let i = 0; i < 18; i++) {
    const petal = document.createElement('div');
    petal.className = 'petal';
    petal.style.cssText = `
      left: ${Math.random() * 100}%;
      width: ${Math.random() * 8 + 4}px;
      height: ${Math.random() * 8 + 4}px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration: ${Math.random() * 6 + 5}s;
      animation-delay: ${Math.random() * 6}s;
      border-radius: ${Math.random() > 0.5 ? '50% 0 50% 0' : '50%'};
      opacity: ${Math.random() * 0.6 + 0.2};
    `;
    container.appendChild(petal);
  }
}

/* ─── Populate Content from DB ──────────────────────────────────── */
function populateFromDB() {
  const cfg = DB.getConfig();

  // Hero: names already hardcoded in HTML, but CMS can override
  // Profile
  setEl('groom-name',     cfg.groom?.name     || 'Nifal');
  setEl('groom-fullname', cfg.groom?.fullName  || 'Khoirunnifal, S.Kom');
  setEl('groom-parents',  `Putra dari:<br>${cfg.groom?.father || 'Bapak Ahmad'} &amp; ${cfg.groom?.mother || 'Ibu Siti'}`);

  setEl('bride-name',     cfg.bride?.name     || 'Ely');
  setEl('bride-fullname', cfg.bride?.fullName  || 'Ely Rahmawati, S.Pd');
  setEl('bride-parents',  `Putri dari:<br>${cfg.bride?.father || 'Bapak Wahyu'} &amp; ${cfg.bride?.mother || 'Ibu Dewi'}`);

  setEl('love-story-text', cfg.loveStory || '');

  // Schedule — Akad
  if (cfg.akad) {
    setEl('akad-time',    `${cfg.akad.time} — ${cfg.akad.endTime} WIB`);
    setEl('akad-venue',   cfg.akad.venue);
    setEl('akad-address', cfg.akad.address);
    const akadMapsBtn = document.getElementById('akad-maps-btn');
    if (akadMapsBtn && cfg.akad.mapsUrl) akadMapsBtn.href = cfg.akad.mapsUrl;
  }

  // Schedule — Resepsi
  if (cfg.resepsi) {
    setEl('resepsi-time',    `${cfg.resepsi.time} — ${cfg.resepsi.endTime} WIB`);
    setEl('resepsi-venue',   cfg.resepsi.venue);
    setEl('resepsi-address', cfg.resepsi.address);
    const resepsiMapsBtn = document.getElementById('resepsi-maps-btn');
    if (resepsiMapsBtn && cfg.resepsi.mapsUrl) resepsiMapsBtn.href = cfg.resepsi.mapsUrl;
  }

  // Gift
  if (cfg.gift) {
    setEl('gift-bank',   cfg.gift.bankName);
    setEl('gift-number', cfg.gift.accountNumber);
    setEl('gift-name',   `a.n. ${cfg.gift.accountName}`);
    setEl('qris-note',   cfg.gift.qrisNote || 'Scan QRIS untuk transfer digital');
  }
}

function setEl(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

/* ─── Countdown Timer ───────────────────────────────────────────── */
function initCountdown() {
  const targetDate = new Date('2027-04-03T08:00:00+07:00').getTime();

  function update() {
    const now  = Date.now();
    const diff = targetDate - now;

    if (diff <= 0) {
      setEl('cd-days',    '00');
      setEl('cd-hours',   '00');
      setEl('cd-minutes', '00');
      setEl('cd-seconds', '00');
      return;
    }

    const days    = Math.floor(diff / 86400000);
    const hours   = Math.floor((diff % 86400000) / 3600000);
    const minutes = Math.floor((diff % 3600000)  / 60000);
    const seconds = Math.floor((diff % 60000)    / 1000);

    setEl('cd-days',    String(days).padStart(3, '0'));
    setEl('cd-hours',   String(hours).padStart(2, '0'));
    setEl('cd-minutes', String(minutes).padStart(2, '0'));
    setEl('cd-seconds', String(seconds).padStart(2, '0'));
  }

  update();
  setInterval(update, 1000);
}

/* ─── RSVP Radio Options ────────────────────────────────────────── */
function initRSVPOptions() {
  const optHadir = document.getElementById('opt-hadir');
  const optTidak = document.getElementById('opt-tidak');
  const radios   = document.querySelectorAll('input[name="rsvp-status"]');

  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      optHadir.classList.toggle('selected-hadir', radio.value === 'hadir' && radio.checked);
      optTidak.classList.toggle('selected-tidak', radio.value === 'tidak' && radio.checked);
    });
  });
}

/* ─── RSVP Form ─────────────────────────────────────────────────── */
function initRSVP() {
  const form = document.getElementById('rsvp-form');
  form.addEventListener('submit', handleRSVP);
}

function handleRSVP(e) {
  e.preventDefault();

  const name    = document.getElementById('rsvp-name').value.trim();
  const status  = document.querySelector('input[name="rsvp-status"]:checked')?.value;
  const count   = parseInt(document.getElementById('rsvp-count').value, 10) || 1;
  const message = document.getElementById('rsvp-message').value.trim();

  if (!name) { showToast('⚠️ Mohon isi nama Anda.'); return; }
  if (!status) { showToast('⚠️ Mohon pilih konfirmasi kehadiran.'); return; }

  const guest = { name, rsvp: status, count: status === 'hadir' ? count : 0, message };
  DB.addGuest(guest);

  // Reset form
  document.getElementById('rsvp-form').reset();
  document.getElementById('opt-hadir').classList.remove('selected-hadir');
  document.getElementById('opt-tidak').classList.remove('selected-tidak');

  loadMessages();
  showToast(status === 'hadir' ? '🎉 Terima kasih! Sampai jumpa di hari istimewa kami!' : '🙏 Terima kasih atas pesannya!');
  launchConfetti();

  // Scroll to messages
  setTimeout(() => {
    document.querySelector('.messages-feed')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 400);
}

/* ─── Messages Feed ─────────────────────────────────────────────── */
function loadMessages() {
  const feed   = document.getElementById('messages-feed');
  const guests = DB.getGuests().filter(g => g.message).reverse();

  if (!guests.length) {
    feed.innerHTML = `<p style="color:var(--text-light);font-size:0.88rem;text-align:center;padding:1.5rem 0;">
      Jadilah yang pertama memberikan ucapan! 💛
    </p>`;
    return;
  }

  feed.innerHTML = guests.slice(0, 20).map(g => {
    const statusLabel = g.rsvp === 'hadir' ? 'Hadir' : g.rsvp === 'tidak' ? 'Berhalangan' : 'Belum Konfirmasi';
    const statusClass = g.rsvp === 'hadir' ? 'hadir' : g.rsvp === 'tidak' ? 'tidak' : 'belum';
    const time = g.createdAt ? new Date(g.createdAt).toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' }) : '';
    return `
      <div class="message-card">
        <div>
          <span class="msg-name">${escHtml(g.name)}</span>
          <span class="msg-status ${statusClass}">${statusLabel}</span>
          ${g.rsvp === 'hadir' && g.count ? `<span style="font-size:0.72rem;color:var(--text-light);margin-left:4px;">(${g.count} orang)</span>` : ''}
        </div>
        ${g.message ? `<p class="msg-text">"${escHtml(g.message)}"</p>` : ''}
        ${time ? `<p class="msg-time">📅 ${time}</p>` : ''}
      </div>
    `;
  }).join('');
}

/* ─── Confetti ──────────────────────────────────────────────────── */
function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = ['#C9A96E','#E8D5B0','#F5E6D3','#A0784A','#FFFFFF','#FFD700'];
  const pieces = Array.from({ length: 100 }, () => ({
    x: Math.random() * canvas.width,
    y: -20,
    w: Math.random() * 10 + 4,
    h: Math.random() * 6 + 3,
    color: colors[Math.floor(Math.random() * colors.length)],
    vx: (Math.random() - 0.5) * 4,
    vy: Math.random() * 3 + 2,
    rot: Math.random() * 360,
    rSpeed: (Math.random() - 0.5) * 6,
  }));

  let frame;
  let elapsed = 0;
  const maxFrames = 120;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - elapsed / maxFrames);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.rSpeed;
    });
    elapsed++;
    if (elapsed < maxFrames) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  cancelAnimationFrame(frame);
  elapsed = 0;
  draw();
}

/* ─── Toast ─────────────────────────────────────────────────────── */
function showToast(msg, duration = 3000) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), duration);
}

/* ─── Copy Rekening ──────────────────────────────────────────────── */
function copyRekening() {
  const number = document.getElementById('gift-number').textContent;
  navigator.clipboard.writeText(number).then(() => {
    const btn = document.getElementById('btn-copy-rekening');
    btn.textContent = '✅ Tersalin!';
    btn.classList.add('copied');
    showToast('✅ Nomor rekening berhasil disalin!');
    setTimeout(() => {
      btn.innerHTML = '📋 Salin';
      btn.classList.remove('copied');
    }, 2500);
  }).catch(() => {
    // Fallback for older browsers
    const el = document.createElement('textarea');
    el.value = number;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    showToast('✅ Nomor rekening berhasil disalin!');
  });
}

/* ─── Add to Calendar ────────────────────────────────────────────── */
function addToCalendar(event) {
  const cfg  = DB.getConfig();
  const data = event === 'akad' ? cfg.akad : cfg.resepsi;
  const name = event === 'akad' ? 'Akad Nikah Nifal & Ely' : 'Resepsi Pernikahan Nifal & Ely';

  const startDate = (data?.date || '2027-04-03').replace(/-/g, '');
  const startTime = (data?.time || '08:00').replace(':', '') + '00';
  const endTime   = (data?.endTime || '10:00').replace(':', '') + '00';
  const location  = encodeURIComponent(data?.address || 'Tangerang Selatan');
  const title     = encodeURIComponent(name);

  const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startDate}T${startTime}/${startDate}T${endTime}&location=${location}`;
  window.open(url, '_blank');
}

/* ─── Navigation ─────────────────────────────────────────────────── */
function navTo(sectionId) {
  document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  updateActiveNav(sectionId);
}

function updateActiveNav(activeId) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.target === activeId);
  });
}

/* ─── Scroll Spy ─────────────────────────────────────────────────── */
function initScrollSpy() {
  const sections = ['sec-home', 'sec-profile', 'sec-jadwal', 'sec-rsvp', 'sec-gift'];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) updateActiveNav(entry.target.id);
    });
  }, { threshold: 0.35 });

  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });

  // Keyboard nav support
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('keypress', e => {
      if (e.key === 'Enter' || e.key === ' ') navTo(item.dataset.target);
    });
  });
}

/* ─── Scroll Reveal ──────────────────────────────────────────────── */
function initScrollReveal() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
}

/* ─── Helpers ────────────────────────────────────────────────────── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
