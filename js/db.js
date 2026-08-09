/**
 * db.js — Wedding Website Data Layer
 * Semua data disimpan di localStorage
 */

const DB = {
  KEYS: {
    CONFIG: 'wedding_config',
    GUESTS: 'wedding_guests',
    BUDGET: 'wedding_budget',
    ADMIN:  'wedding_admin',
    SESSION:'wedding_session',
  },

  // ─── Default Config ───────────────────────────────────────────────────────
  defaultConfig() {
    return {
      groom: {
        name: 'Nifal',
        fullName: 'Khoirunnifal, S.Kom',
        father: 'Bapak Ahmad',
        mother: 'Ibu Siti',
        bio: 'Putra pertama dari pasangan Bapak Ahmad & Ibu Siti, yang tumbuh dengan penuh kasih dan harapan.',
      },
      bride: {
        name: 'Ely',
        fullName: 'Ely Rahmawati, S.Pd',
        father: 'Bapak Wahyu',
        mother: 'Ibu Dewi',
        bio: 'Putri pertama dari pasangan Bapak Wahyu & Ibu Dewi, sosok yang penuh kelembutan dan kehangatan.',
      },
      loveStory: 'Perjalanan cinta kami dimulai dari sebuah pertemuan tak terduga yang terasa seperti takdir. Setiap hari yang kami lalui bersama adalah halaman baru dari kisah yang indah ini.',
      akad: {
        date: '2027-04-03',
        time: '08:00',
        endTime: '10:00',
        venue: 'Masjid Al-Hikmah',
        address: 'Jl. Raya Serpong No. 1, Tangerang Selatan',
        mapsUrl: 'https://maps.google.com',
      },
      resepsi: {
        date: '2027-04-03',
        time: '11:00',
        endTime: '15:00',
        venue: 'Gedung Serbaguna Serpong',
        address: 'Jl. Raya Serpong No. 10, Tangerang Selatan',
        mapsUrl: 'https://maps.google.com',
      },
      gift: {
        bankName: 'BCA',
        accountNumber: '1234567890',
        accountName: 'Khoirunnifal',
        qrisNote: 'Scan QRIS untuk transfer digital',
      },
      heroQuote: 'Dua jiwa yang bersatu dalam ikatan suci',
      weddingDate: '2027-04-03',
    };
  },

  // ─── Admin Default ────────────────────────────────────────────────────────
  defaultAdmin() {
    return {
      username: 'admin',
      password: 'nifal&ely2027', // plain text for simplicity (no server)
      totalBudget: 50000000,
    };
  },

  // ─── Initialize DB ────────────────────────────────────────────────────────
  init() {
    if (!localStorage.getItem(this.KEYS.CONFIG)) {
      localStorage.setItem(this.KEYS.CONFIG, JSON.stringify(this.defaultConfig()));
    }
    if (!localStorage.getItem(this.KEYS.GUESTS)) {
      localStorage.setItem(this.KEYS.GUESTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(this.KEYS.BUDGET)) {
      localStorage.setItem(this.KEYS.BUDGET, JSON.stringify({ totalBudget: 50000000, items: [] }));
    }
    if (!localStorage.getItem(this.KEYS.ADMIN)) {
      localStorage.setItem(this.KEYS.ADMIN, JSON.stringify(this.defaultAdmin()));
    }
  },

  // ─── Config ───────────────────────────────────────────────────────────────
  getConfig()        { return JSON.parse(localStorage.getItem(this.KEYS.CONFIG)) || this.defaultConfig(); },
  saveConfig(data)   { localStorage.setItem(this.KEYS.CONFIG, JSON.stringify(data)); },

  // ─── Guests ───────────────────────────────────────────────────────────────
  getGuests()        { return JSON.parse(localStorage.getItem(this.KEYS.GUESTS)) || []; },
  saveGuests(data)   { localStorage.setItem(this.KEYS.GUESTS, JSON.stringify(data)); },

  addGuest(guest) {
    const guests = this.getGuests();
    const existing = guests.find(g => g.name.toLowerCase() === guest.name.toLowerCase());
    if (existing) {
      Object.assign(existing, guest, { updatedAt: new Date().toISOString() });
    } else {
      guests.push({ ...guest, id: Date.now(), createdAt: new Date().toISOString() });
    }
    this.saveGuests(guests);
  },

  deleteGuest(id) {
    const guests = this.getGuests().filter(g => g.id !== id);
    this.saveGuests(guests);
  },

  // ─── Budget ───────────────────────────────────────────────────────────────
  getBudget()        { return JSON.parse(localStorage.getItem(this.KEYS.BUDGET)) || { totalBudget: 50000000, items: [] }; },
  saveBudget(data)   { localStorage.setItem(this.KEYS.BUDGET, JSON.stringify(data)); },

  addBudgetItem(item) {
    const budget = this.getBudget();
    budget.items.push({ ...item, id: Date.now(), createdAt: new Date().toISOString() });
    this.saveBudget(budget);
  },

  updateBudgetItem(id, updates) {
    const budget = this.getBudget();
    const idx = budget.items.findIndex(i => i.id === id);
    if (idx > -1) budget.items[idx] = { ...budget.items[idx], ...updates };
    this.saveBudget(budget);
  },

  deleteBudgetItem(id) {
    const budget = this.getBudget();
    budget.items = budget.items.filter(i => i.id !== id);
    this.saveBudget(budget);
  },

  // ─── Admin / Auth ─────────────────────────────────────────────────────────
  getAdmin()         { return JSON.parse(localStorage.getItem(this.KEYS.ADMIN)) || this.defaultAdmin(); },
  saveAdmin(data)    { localStorage.setItem(this.KEYS.ADMIN, JSON.stringify(data)); },

  login(username, password) {
    const admin = this.getAdmin();
    if (admin.username === username && admin.password === password) {
      const token = btoa(username + ':' + Date.now());
      sessionStorage.setItem(this.KEYS.SESSION, token);
      return true;
    }
    return false;
  },

  isLoggedIn() {
    return !!sessionStorage.getItem(this.KEYS.SESSION);
  },

  logout() {
    sessionStorage.removeItem(this.KEYS.SESSION);
  },

  changePassword(oldPass, newPass) {
    const admin = this.getAdmin();
    if (admin.password === oldPass) {
      admin.password = newPass;
      this.saveAdmin(admin);
      return true;
    }
    return false;
  },

  // ─── Helpers ──────────────────────────────────────────────────────────────
  formatRupiah(num) {
    return 'Rp ' + Number(num).toLocaleString('id-ID');
  },

  formatDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  },
};

// Auto-init
DB.init();
