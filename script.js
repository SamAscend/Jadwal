// script.js — versi baru untuk struktur JSON {"day","Status"}

const DEFAULT_JSON = 'schedule.json';
const STORAGE_KEY = 'phone_schedule_v2';

// DOM references
const scheduleList = document.getElementById('scheduleList');
const nextCallLabel = document.getElementById('nextCallLabel');
const countdownEl = document.getElementById('countdown');
const quoteBox = document.getElementById('quoteBox');
const addOpenBtn = document.getElementById('addOpenBtn');
const modal = document.getElementById('modal');
const modalForm = document.getElementById('modalForm');
const dayInput = document.getElementById('dayInput');
const statusInput = document.getElementById('statusInput');
const cancelBtn = document.getElementById('cancelBtn');
const importBtn = document.getElementById('importBtn');
const themeToggle = document.getElementById('themeToggle');
const musicToggle = document.getElementById('musicToggle');
const bgMusic = document.getElementById('bgMusic');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');

let schedule = [];
let editingId = null;
let countdownTimer = null;

// quotes lucu & romantis
const QUOTES = [
  "Walau terpisah jarak, suara kamu jadi rumahku.",
  "Beberapa menit bicara denganmu, bisa menyulap hari biasa jadi istimewa.",
  "Kita atur waktu agar rindu tak menggila. 📞❤️",
  "Suaramu adalah lagu favoritku setiap malam.",
  "Janji kita: telepon setia di jam yang kita sepakati."
];

const uid = () => 'id' + Math.random().toString(36).slice(2, 9);

// Load schedule
async function loadSchedule() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      schedule = JSON.parse(raw);
      renderSchedule();
      startCountdown();
      return;
    } catch (e) {
      console.warn("Parse error, resetting...");
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  try {
    const res = await fetch(DEFAULT_JSON);
    const data = await res.json();
    schedule = data.schedule.map(s => ({ ...s, id: s.id || uid() }));
  } catch {
    // fallback default
    schedule = [
      { id: uid(), day: "Senin", Status: "Call" },
      { id: uid(), day: "Selasa", Status: "Empty" },
      { id: uid(), day: "Rabu", Status: "Call" },
      { id: uid(), day: "Kamis", Status: "Empty" },
      { id: uid(), day: "Jumat", Status: "Call" },
      { id: uid(), day: "Sabtu", Status: "Call" },
      { id: uid(), day: "Minggu", Status: "Empty" },
    ];
  }
  saveToStorage();
  renderSchedule();
  startCountdown();
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(schedule));
}

function renderSchedule(filterText = '') {
  scheduleList.innerHTML = '';
  const filtered = schedule.filter(it => {
    if (!filterText) return true;
    const ft = filterText.toLowerCase();
    return (it.day || '').toLowerCase().includes(ft) ||
           (it.Status || '').toLowerCase().includes(ft);
  });

  if (filtered.length === 0) {
    scheduleList.innerHTML = `<div class="text-gray-400 italic text-sm">Belum ada jadwal ditemukan</div>`;
    return;
  }

  filtered.forEach(it => {
    const el = document.createElement('div');
    el.className = `p-3 rounded-xl border transition-all hover:border-white/20 cursor-pointer mb-2 ${
      it.Status === "Call" ? "bg-green-700/20" : "bg-gray-800/40"
    }`;
    el.innerHTML = `
      <div class="flex justify-between items-center">
        <div>
          <div class="text-lg font-semibold">${it.day}</div>
          <div class="text-sm ${it.Status === "Call" ? "text-green-400" : "text-gray-400"}">${it.Status}</div>
        </div>
        <div class="flex gap-2">
          <button data-id="${it.id}" class="editBtn text-xs px-2 py-1 border rounded-md">Edit</button>
          <button data-id="${it.id}" class="delBtn text-xs px-2 py-1 border rounded-md">Hapus</button>
        </div>
      </div>
    `;
    scheduleList.appendChild(el);
  });

  // Button events
  document.querySelectorAll('.editBtn').forEach(b => {
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      openEdit(ev.currentTarget.dataset.id);
    });
  });

  document.querySelectorAll('.delBtn').forEach(b => {
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      const id = ev.currentTarget.dataset.id;
      if (confirm("Yakin mau hapus jadwal ini?")) {
        schedule = schedule.filter(s => s.id !== id);
        saveToStorage();
        renderSchedule(searchInput.value.trim());
      }
    });
  });
}

// Modal logic
addOpenBtn.addEventListener('click', () => openAdd());
cancelBtn.addEventListener('click', e => {
  e.preventDefault();
  hideModal();
});

modalForm.addEventListener('submit', e => {
  e.preventDefault();
  const day = dayInput.value.trim();
  const Status = statusInput.value.trim();
  if (!day || !Status) return alert("Isi semua field dulu ya ❤️");

  if (editingId) {
    schedule = schedule.map(s => s.id === editingId ? { ...s, day, Status } : s);
  } else {
    schedule.push({ id: uid(), day, Status });
  }
  saveToStorage();
  renderSchedule(searchInput.value.trim());
  hideModal();
});

function openAdd() {
  editingId = null;
  dayInput.value = '';
  statusInput.value = '';
  showModal();
}

function openEdit(id) {
  const it = schedule.find(s => s.id === id);
  if (!it) return;
  editingId = id;
  dayInput.value = it.day;
  statusInput.value = it.Status;
  showModal();
}

function showModal() {
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
}
function hideModal() {
  modal.classList.add('hidden');
  modal.style.display = 'none';
}

// Search
searchBtn.addEventListener('click', () => renderSchedule(searchInput.value.trim()));
searchInput.addEventListener('keyup', e => {
  if (e.key === 'Enter') renderSchedule(searchInput.value.trim());
});

// Reset default
importBtn.addEventListener('click', () => {
  if (!confirm('Kembalikan ke default?')) return;
  localStorage.removeItem(STORAGE_KEY);
  loadSchedule();
});

// Countdown (simbolik, cuma tampil “next Call day”)
function startCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 3000);
}

function updateCountdown() {
  const upcoming = schedule.find(s => s.Status === "Call");
  nextCallLabel.textContent = upcoming
    ? `Next Call: ${upcoming.day}`
    : "Belum ada jadwal Call minggu ini ❤️";

  const randQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
  quoteBox.textContent = randQuote;

  const now = new Date();
  countdownEl.textContent = now.toLocaleTimeString('id-ID');
}

// Theme toggle
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light');
});

// Music toggle
musicToggle.addEventListener('click', () => {
  if (bgMusic.paused) {
    bgMusic.play().catch(() => {});
    musicToggle.textContent = "⏸ Music";
  } else {
    bgMusic.pause();
    musicToggle.textContent = "🎵 Music";
  }
});

// Init
loadSchedule();
quoteBox.textContent = QUOTES[Math.floor(Math.random() * QUOTES.length)];
