/**
 * admin.js — Admin Dashboard Logic
 * Nifal & Ely Wedding Dashboard
 */

/* ═══════════════════════════════════════════════════════════════════
   INIT
   ═══════════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  if (DB.isLoggedIn()) {
    showDashboard();
  } else {
    showLoginPage();
  }
  initLogin();
});

/* ═══════════════════════════════════════════════════════════════════
   AUTH
   ═══════════════════════════════════════════════════════════════════ */
function initLogin() {
  const form = document.getElementById('login-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl  = document.getElementById('login-error');

    if (DB.login(username, password)) {
      errorEl.classList.remove('show');
      showDashboard();
    } else {
      errorEl.classList.add('show');
      document.getElementById('login-password').value = '';
    }
  });
}

function showLoginPage() {
  document.getElementById('login-page').style.display    = 'flex';
  document.getElementById('dashboard-page').classList.remove('visible');
}

function showDashboard() {
  document.getElementById('login-page').style.display = 'none';
  document.getElementById('dashboard-page').classList.add('visible');
  initDashboard();
}

function handleLogout() {
  if (confirm('Apakah Anda yakin ingin keluar?')) {
    DB.logout();
    showLoginPage();
    adminToast('👋 Berhasil keluar dari dashboard.', 'success');
  }
}

/* ═══════════════════════════════════════════════════════════════════
   DASHBOARD CORE
   ═══════════════════════════════════════════════════════════════════ */
let currentPanel = 'overview';

function initDashboard() {
  showPanel('overview');
  initHeaderCountdown();
  initKeyboardNav();
  initChangePassword();
}

function showPanel(panelId) {
  currentPanel = panelId;

  // Update sidebar
  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.classList.toggle('active', item.dataset.panel === panelId);
  });

  // Update panels
  document.querySelectorAll('.dash-panel').forEach(p => p.classList.remove('active'));
  const panel = document.getElementById('panel-' + panelId);
  if (panel) panel.classList.add('active');

  // Update header title
  const titles = { overview: '📊 Dasbor Utama', budget: '💰 Manajemen Anggaran', guests: '👥 Tamu & RSVP', cms: '✏️ Edit Undangan', settings: '⚙️ Pengaturan Akun' };
  document.getElementById('dash-page-title').textContent = titles[panelId] || '';

  // Load panel data
  switch (panelId) {
    case 'overview': renderOverview(); break;
    case 'budget':   renderBudgetPanel(); break;
    case 'guests':   renderGuestTable(); break;
    case 'cms':      loadCMSForm(); break;
  }

  closeSidebar();
}

/* ─── Header Countdown ───────────────────────────────────────────── */
function initHeaderCountdown() {
  const el = document.getElementById('header-countdown-mini');
  function update() {
    const diff = new Date('2027-04-03T08:00:00+07:00').getTime() - Date.now();
    if (diff <= 0) { el.textContent = '🎉 Hari H Telah Tiba!'; return; }
    const days = Math.floor(diff / 86400000);
    el.textContent = `⏳ ${days} hari lagi`;
  }
  update();
  setInterval(update, 60000);
}

/* ─── Sidebar Toggle (Mobile) ────────────────────────────────────── */
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('mobile-open');
  document.getElementById('sidebar-overlay').classList.toggle('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('mobile-open');
  document.getElementById('sidebar-overlay').classList.remove('show');
}

/* ─── Keyboard Navigation ────────────────────────────────────────── */
function initKeyboardNav() {
  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.addEventListener('keypress', e => {
      if (e.key === 'Enter') showPanel(item.dataset.panel);
    });
  });
}

/* ═══════════════════════════════════════════════════════════════════
   OVERVIEW PANEL
   ═══════════════════════════════════════════════════════════════════ */
function renderOverview() {
  const guests = DB.getGuests();
  const budget = DB.getBudget();

  // Countdown
  const diff = new Date('2027-04-03T08:00:00+07:00').getTime() - Date.now();
  const days = Math.max(0, Math.floor(diff / 86400000));
  document.getElementById('stat-days').textContent = days;

  // Guest stats
  const hadir = guests.filter(g => g.rsvp === 'hadir');
  document.getElementById('stat-total-guests').textContent = guests.length;
  document.getElementById('stat-hadir').textContent = hadir.length;

  // Budget
  const spent = budget.items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const remain = budget.totalBudget - spent;
  document.getElementById('stat-budget-remain').textContent = formatRp(remain);

  // Pie chart
  drawBudgetPie();

  // RSVP summary bars
  renderRSVPBars();

  // Recent RSVP table
  renderRecentRSVP();
}

function drawBudgetPie() {
  const canvas = document.getElementById('budget-pie');
  if (!canvas) return;
  const ctx    = canvas.getContext('2d');
  const budget = DB.getBudget();

  const categoryMap = {};
  budget.items.forEach(item => {
    if (!categoryMap[item.category]) categoryMap[item.category] = 0;
    categoryMap[item.category] += Number(item.amount) || 0;
  });

  const spent = budget.items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const remaining = Math.max(0, budget.totalBudget - spent);

  const colors = ['#C9A96E','#A0784A','#8B6F47','#6B5B45','#E8D5B0','#F0E4CE','#D4A76A','#B8855A'];
  const labels = Object.keys(categoryMap);
  const values = Object.values(categoryMap);
  if (remaining > 0) { labels.push('Sisa Anggaran'); values.push(remaining); }

  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) { ctx.clearRect(0, 0, 200, 200); return; }

  ctx.clearRect(0, 0, 200, 200);
  let startAngle = -Math.PI / 2;
  const cx = 100, cy = 100, r = 80, innerR = 48;

  values.forEach((val, i) => {
    const slice = (val / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = i === values.length - 1 && remaining > 0 ? '#E5DDD4' : colors[i % colors.length];
    ctx.fill();
    startAngle += slice;
  });

  // Inner hole
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, 2 * Math.PI);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Center text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2D2016';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText(formatRp(spent), cx, cy - 4);
  ctx.font = '10px Inter, sans-serif';
  ctx.fillStyle = '#6B5B45';
  ctx.fillText('Terpakai', cx, cy + 12);

  // Legend
  const legend = document.getElementById('budget-legend');
  legend.innerHTML = labels.map((l, i) => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${i === labels.length - 1 && remaining > 0 ? '#E5DDD4' : colors[i % colors.length]};"></div>
      <span class="legend-label">${l}</span>
      <span class="legend-val">${formatRp(values[i])}</span>
    </div>
  `).join('');

  // Overview totals
  document.getElementById('overview-total-budget').textContent = formatRp(budget.totalBudget);
  document.getElementById('overview-used-budget').textContent  = formatRp(spent);
}

function renderRSVPBars() {
  const guests = DB.getGuests();
  const total  = guests.length || 1;
  const hadir  = guests.filter(g => g.rsvp === 'hadir').length;
  const tidak  = guests.filter(g => g.rsvp === 'tidak').length;
  const belum  = guests.filter(g => !g.rsvp || g.rsvp === 'belum').length;

  document.getElementById('rsvp-summary-bars').innerHTML = [
    { label: '✅ Hadir',       val: hadir, color: '#22c55e' },
    { label: '❌ Berhalangan', val: tidak, color: '#ef4444' },
    { label: '⏳ Belum',       val: belum, color: '#f59e0b' },
  ].map(({ label, val, color }) => `
    <div class="progress-wrap">
      <div class="progress-header">
        <span class="progress-label">${label}</span>
        <span class="progress-val">${val} tamu (${Math.round(val / total * 100)}%)</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${Math.round(val / total * 100)}%;background:${color};"></div>
      </div>
    </div>
  `).join('');
}

function renderRecentRSVP() {
  const guests = DB.getGuests().slice().reverse().slice(0, 5);
  const tbody  = document.getElementById('recent-rsvp-body');
  if (!guests.length) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-light);padding:1.5rem;">Belum ada data RSVP</td></tr>';
    return;
  }
  tbody.innerHTML = guests.map(g => `
    <tr>
      <td><strong>${escHtml(g.name)}</strong></td>
      <td>${statusBadge(g.rsvp)}</td>
      <td>${g.count || 0}</td>
      <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:italic;color:var(--text-light);">
        ${g.message ? `"${escHtml(g.message)}"` : '-'}
      </td>
    </tr>
  `).join('');
}

/* ═══════════════════════════════════════════════════════════════════
   BUDGET PANEL
   ═══════════════════════════════════════════════════════════════════ */
function renderBudgetPanel() {
  const budget = DB.getBudget();
  document.getElementById('total-budget-input').value = budget.totalBudget || 50000000;
  renderBudgetTable();
  renderBudgetProgress();
  initBudgetSearch();
  initBudgetForm();
}

function initBudgetForm() {
  const form = document.getElementById('budget-form');
  if (form._initialized) return;
  form._initialized = true;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const vendor   = document.getElementById('bf-vendor').value.trim();
    const category = document.getElementById('bf-category').value;
    const amount   = parseFloat(document.getElementById('bf-amount').value);
    const paid     = document.getElementById('bf-paid').value === 'true';
    const note     = document.getElementById('bf-note').value.trim();

    if (!vendor || isNaN(amount) || amount <= 0) { adminToast('⚠️ Mohon isi nama vendor dan jumlah biaya.', 'error'); return; }

    DB.addBudgetItem({ vendor, category, amount, paid, note });
    form.reset();
    renderBudgetTable();
    renderBudgetProgress();
    adminToast('✅ Pengeluaran berhasil ditambahkan!', 'success');
  });
}

function saveTotalBudget() {
  const val = parseFloat(document.getElementById('total-budget-input').value);
  if (isNaN(val) || val <= 0) { adminToast('⚠️ Masukkan jumlah yang valid.', 'error'); return; }
  const budget = DB.getBudget();
  budget.totalBudget = val;
  DB.saveBudget(budget);
  adminToast('✅ Total anggaran tersimpan!', 'success');
  renderBudgetProgress();
}

function renderBudgetTable(filter = '') {
  const budget = DB.getBudget();
  const tbody  = document.getElementById('budget-table-body');
  let items    = budget.items;

  if (filter) items = items.filter(i => i.vendor.toLowerCase().includes(filter.toLowerCase()) || i.category.toLowerCase().includes(filter.toLowerCase()));

  if (!items.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-light);padding:1.5rem;">Belum ada data pengeluaran</td></tr>';
    document.getElementById('budget-total-spend').textContent = formatRp(0);
    return;
  }

  const total = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  document.getElementById('budget-total-spend').textContent = formatRp(total);

  tbody.innerHTML = items.slice().reverse().map(item => `
    <tr>
      <td><strong>${escHtml(item.vendor)}</strong></td>
      <td><span class="badge badge-blue">${escHtml(item.category)}</span></td>
      <td style="font-weight:700;">${formatRp(item.amount)}</td>
      <td>${item.paid ? '<span class="badge badge-green">✅ Lunas</span>' : '<span class="badge badge-yellow">⏳ Belum</span>'}</td>
      <td style="color:var(--text-light);font-size:0.82rem;">${escHtml(item.note || '-')}</td>
      <td>
        <div style="display:flex;gap:0.4rem;">
          <button class="btn btn-outline btn-sm" onclick="togglePaid(${item.id})" title="${item.paid ? 'Tandai Belum Lunas' : 'Tandai Lunas'}">
            ${item.paid ? '↩' : '✅'}
          </button>
          <button class="btn btn-danger btn-sm" onclick="deleteBudgetItem(${item.id})">🗑️</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderBudgetProgress() {
  const budget = DB.getBudget();
  const categoryMap = {};
  budget.items.forEach(i => {
    if (!categoryMap[i.category]) categoryMap[i.category] = 0;
    categoryMap[i.category] += Number(i.amount) || 0;
  });

  const container = document.getElementById('budget-progress');
  if (!Object.keys(categoryMap).length) {
    container.innerHTML = '<p style="color:var(--text-light);font-size:0.85rem;">Belum ada pengeluaran.</p>';
    return;
  }

  const total = budget.totalBudget || 1;
  container.innerHTML = Object.entries(categoryMap).map(([cat, val]) => `
    <div class="progress-wrap">
      <div class="progress-header">
        <span class="progress-label">${cat}</span>
        <span class="progress-val">${formatRp(val)} (${Math.min(100, Math.round(val / total * 100))}%)</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" style="width:${Math.min(100, Math.round(val / total * 100))}%;"></div>
      </div>
    </div>
  `).join('');
}

function togglePaid(id) {
  const budget = DB.getBudget();
  const item   = budget.items.find(i => i.id === id);
  if (item) {
    item.paid = !item.paid;
    DB.saveBudget(budget);
    renderBudgetTable(document.getElementById('budget-search').value);
    adminToast(`${item.paid ? '✅ Ditandai lunas!' : '⏳ Ditandai belum lunas.'}`, 'success');
  }
}

function deleteBudgetItem(id) {
  if (!confirm('Hapus item pengeluaran ini?')) return;
  DB.deleteBudgetItem(id);
  renderBudgetTable(document.getElementById('budget-search').value);
  renderBudgetProgress();
  adminToast('🗑️ Item dihapus.', 'success');
}

function initBudgetSearch() {
  const input = document.getElementById('budget-search');
  if (input._initialized) return;
  input._initialized = true;
  input.addEventListener('input', () => renderBudgetTable(input.value));
}

function exportBudgetCSV() {
  const items  = DB.getBudget().items;
  const header = ['Vendor,Kategori,Jumlah,Status,Catatan,Tanggal'];
  const rows   = items.map(i => [
    `"${i.vendor}"`, `"${i.category}"`, i.amount,
    i.paid ? 'Lunas' : 'Belum Lunas',
    `"${i.note || ''}"`,
    i.createdAt ? new Date(i.createdAt).toLocaleDateString('id-ID') : ''
  ].join(','));
  downloadCSV([...header, ...rows].join('\n'), 'anggaran-nifal-ely.csv');
}

/* ═══════════════════════════════════════════════════════════════════
   GUESTS PANEL
   ═══════════════════════════════════════════════════════════════════ */
function switchGuestTab(tab) {
  document.getElementById('tab-link').style.display = tab === 'link' ? 'block' : 'none';
  document.getElementById('tab-list').style.display = tab === 'list' ? 'block' : 'none';
  document.getElementById('tab-link-btn').classList.toggle('active', tab === 'link');
  document.getElementById('tab-list-btn').classList.toggle('active', tab === 'list');
  if (tab === 'list') renderGuestTable();
}

let generatedLink = '';

function generateLink() {
  const name = document.getElementById('guest-link-name').value.trim();
  if (!name) { adminToast('⚠️ Masukkan nama tamu terlebih dahulu.', 'error'); return; }

  const encodedName = encodeURIComponent(name);
  const baseUrl     = window.location.href.replace('admin.html', 'index.html');
  generatedLink     = `${baseUrl}?to=${encodedName}`;

  document.getElementById('link-output').textContent = generatedLink;
  document.getElementById('link-output').classList.add('show');
  document.getElementById('link-actions').style.display = 'flex';

  // WhatsApp
  const waMsg   = encodeURIComponent(`Assalamualaikum ${name},\n\nKami mengundang Anda untuk hadir di pernikahan kami:\n\n💍 Nifal & Ely\n📅 3 April 2027\n\nBerikut link undangan digital Anda:\n${generatedLink}\n\nMohon konfirmasi kehadiran melalui link tersebut. 🙏`);
  document.getElementById('link-wa-btn').href = `https://wa.me/?text=${waMsg}`;
}

function copyGeneratedLink() {
  navigator.clipboard.writeText(generatedLink).then(() => {
    adminToast('✅ Link berhasil disalin!', 'success');
  }).catch(() => {
    const el = document.createElement('textarea');
    el.value = generatedLink;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
    adminToast('✅ Link berhasil disalin!', 'success');
  });
}

function openGeneratedLink() {
  if (generatedLink) window.open(generatedLink, '_blank');
}

function renderGuestTable() {
  const filter = (document.getElementById('guest-search')?.value || '').toLowerCase();
  let guests   = DB.getGuests();
  if (filter) guests = guests.filter(g => g.name.toLowerCase().includes(filter));

  const all    = DB.getGuests();
  const hadir  = all.filter(g => g.rsvp === 'hadir');
  const tidak  = all.filter(g => g.rsvp === 'tidak');
  const belum  = all.filter(g => !g.rsvp || g.rsvp === 'belum');
  const totalPeople = hadir.reduce((s, g) => s + (g.count || 1), 0);

  document.getElementById('guest-stat-hadir').textContent = `✅ Hadir: ${hadir.length}`;
  document.getElementById('guest-stat-tidak').textContent = `❌ Tidak: ${tidak.length}`;
  document.getElementById('guest-stat-belum').textContent = `⏳ Belum: ${belum.length}`;
  document.getElementById('guest-stat-total').textContent = `👥 Total: ${all.length} tamu (${totalPeople} orang hadir)`;

  const tbody = document.getElementById('guest-table-body');
  if (!guests.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-light);padding:1.5rem;">Belum ada data tamu</td></tr>';
    return;
  }

  tbody.innerHTML = guests.slice().reverse().map((g, i) => `
    <tr>
      <td style="color:var(--text-light);">${i + 1}</td>
      <td><strong>${escHtml(g.name)}</strong></td>
      <td>${statusBadge(g.rsvp)}</td>
      <td>${g.rsvp === 'hadir' ? g.count || 1 : '-'}</td>
      <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-light);font-style:italic;font-size:0.82rem;">
        ${g.message ? `"${escHtml(g.message)}"` : '-'}
      </td>
      <td style="font-size:0.78rem;color:var(--text-light);">${g.createdAt ? new Date(g.createdAt).toLocaleDateString('id-ID') : '-'}</td>
      <td>
        <button class="btn btn-danger btn-sm" onclick="deleteGuest(${g.id})">🗑️</button>
      </td>
    </tr>
  `).join('');
}

function deleteGuest(id) {
  if (!confirm('Hapus data tamu ini?')) return;
  DB.deleteGuest(id);
  renderGuestTable();
  adminToast('🗑️ Data tamu dihapus.', 'success');
}

function exportGuestCSV() {
  const guests = DB.getGuests();
  const header = ['Nama,Status,Jumlah,Ucapan,Tanggal'];
  const rows   = guests.map(g => [
    `"${g.name}"`, g.rsvp || 'belum', g.count || 0,
    `"${g.message || ''}"`,
    g.createdAt ? new Date(g.createdAt).toLocaleDateString('id-ID') : ''
  ].join(','));
  downloadCSV([...header, ...rows].join('\n'), 'tamu-nifal-ely.csv');
}

/* ═══════════════════════════════════════════════════════════════════
   CMS PANEL
   ═══════════════════════════════════════════════════════════════════ */
function loadCMSForm() {
  const cfg = DB.getConfig();

  // Groom
  setField('cms-groom-name',   cfg.groom?.name     || '');
  setField('cms-groom-full',   cfg.groom?.fullName  || '');
  setField('cms-groom-father', cfg.groom?.father    || '');
  setField('cms-groom-mother', cfg.groom?.mother    || '');

  // Bride
  setField('cms-bride-name',   cfg.bride?.name     || '');
  setField('cms-bride-full',   cfg.bride?.fullName  || '');
  setField('cms-bride-father', cfg.bride?.father    || '');
  setField('cms-bride-mother', cfg.bride?.mother    || '');

  // Love story
  setField('cms-love-story', cfg.loveStory || '');

  // Akad
  if (cfg.akad) {
    setField('cms-akad-date',    cfg.akad.date    || '');
    setField('cms-akad-time',    cfg.akad.time    || '');
    setField('cms-akad-end',     cfg.akad.endTime || '');
    setField('cms-akad-venue',   cfg.akad.venue   || '');
    setField('cms-akad-address', cfg.akad.address || '');
    setField('cms-akad-maps',    cfg.akad.mapsUrl || '');
  }

  // Resepsi
  if (cfg.resepsi) {
    setField('cms-resepsi-date',    cfg.resepsi.date    || '');
    setField('cms-resepsi-time',    cfg.resepsi.time    || '');
    setField('cms-resepsi-end',     cfg.resepsi.endTime || '');
    setField('cms-resepsi-venue',   cfg.resepsi.venue   || '');
    setField('cms-resepsi-address', cfg.resepsi.address || '');
    setField('cms-resepsi-maps',    cfg.resepsi.mapsUrl || '');
  }

  // Gift
  if (cfg.gift) {
    setField('cms-bank',         cfg.gift.bankName      || '');
    setField('cms-account-num',  cfg.gift.accountNumber || '');
    setField('cms-account-name', cfg.gift.accountName   || '');
    setField('cms-qris-note',    cfg.gift.qrisNote      || '');
  }
}

function saveCMS() {
  const cfg = DB.getConfig();

  cfg.groom = {
    ...cfg.groom,
    name:     getField('cms-groom-name'),
    fullName: getField('cms-groom-full'),
    father:   getField('cms-groom-father'),
    mother:   getField('cms-groom-mother'),
  };
  cfg.bride = {
    ...cfg.bride,
    name:     getField('cms-bride-name'),
    fullName: getField('cms-bride-full'),
    father:   getField('cms-bride-father'),
    mother:   getField('cms-bride-mother'),
  };
  cfg.loveStory = getField('cms-love-story');

  cfg.akad = {
    date:    getField('cms-akad-date'),
    time:    getField('cms-akad-time'),
    endTime: getField('cms-akad-end'),
    venue:   getField('cms-akad-venue'),
    address: getField('cms-akad-address'),
    mapsUrl: getField('cms-akad-maps'),
  };
  cfg.resepsi = {
    date:    getField('cms-resepsi-date'),
    time:    getField('cms-resepsi-time'),
    endTime: getField('cms-resepsi-end'),
    venue:   getField('cms-resepsi-venue'),
    address: getField('cms-resepsi-address'),
    mapsUrl: getField('cms-resepsi-maps'),
  };
  cfg.gift = {
    bankName:      getField('cms-bank'),
    accountNumber: getField('cms-account-num'),
    accountName:   getField('cms-account-name'),
    qrisNote:      getField('cms-qris-note'),
  };

  DB.saveConfig(cfg);
  adminToast('✅ Semua perubahan berhasil disimpan!', 'success');
}

/* ═══════════════════════════════════════════════════════════════════
   SETTINGS PANEL
   ═══════════════════════════════════════════════════════════════════ */
function initChangePassword() {
  const form = document.getElementById('change-pass-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const oldPass  = document.getElementById('old-password').value;
    const newPass  = document.getElementById('new-password').value;
    const confPass = document.getElementById('confirm-password').value;

    if (newPass.length < 6) { adminToast('⚠️ Password baru minimal 6 karakter.', 'error'); return; }
    if (newPass !== confPass) { adminToast('⚠️ Konfirmasi password tidak cocok.', 'error'); return; }

    if (DB.changePassword(oldPass, newPass)) {
      form.reset();
      adminToast('🔑 Password berhasil diubah!', 'success');
    } else {
      adminToast('❌ Password lama salah.', 'error');
    }
  });
}

function confirmResetGuests() {
  if (confirm('⚠️ PERHATIAN: Hapus SEMUA data RSVP tamu? Tindakan ini tidak dapat dibatalkan!')) {
    DB.saveGuests([]);
    adminToast('🗑️ Semua data RSVP dihapus.', 'success');
    renderGuestTable();
  }
}

function confirmResetBudget() {
  if (confirm('⚠️ PERHATIAN: Hapus SEMUA data anggaran? Tindakan ini tidak dapat dibatalkan!')) {
    DB.saveBudget({ totalBudget: 50000000, items: [] });
    adminToast('🗑️ Semua data anggaran dihapus.', 'success');
    renderBudgetPanel();
  }
}

/* ═══════════════════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════════════════ */
function adminToast(msg, type = 'info') {
  const container = document.getElementById('admin-toast');
  const toast     = document.createElement('div');
  toast.className = `toast-msg ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function statusBadge(rsvp) {
  if (rsvp === 'hadir') return '<span class="badge badge-green">✅ Hadir</span>';
  if (rsvp === 'tidak') return '<span class="badge badge-red">❌ Berhalangan</span>';
  return '<span class="badge badge-yellow">⏳ Belum</span>';
}

function formatRp(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function setField(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

function getField(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function downloadCSV(content, filename) {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}
