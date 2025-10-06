// script.js
// Main interactive logic: load schedule, render, localStorage, countdown, modal, search, music, theme

const DEFAULT_JSON = 'schedule.json';
const STORAGE_KEY = 'phone_schedule_v1';

// DOM refs
const scheduleList = document.getElementById('scheduleList');
const nextCallLabel = document.getElementById('nextCallLabel');
const countdownEl = document.getElementById('countdown');
const quoteBox = document.getElementById('quoteBox');
const addOpenBtn = document.getElementById('addOpenBtn');
const modal = document.getElementById('modal');
const modalForm = document.getElementById('modalForm');
const dayInput = document.getElementById('dayInput');
const timeInput = document.getElementById('timeInput');
const noteInput = document.getElementById('noteInput');
const cancelBtn = document.getElementById('cancelBtn');
const importBtn = document.getElementById('importBtn');
const themeToggle = document.getElementById('themeToggle');
const musicToggle = document.getElementById('musicToggle');
const bgMusic = document.getElementById('bgMusic');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');

let schedule = []; // in-memory
let editingId = null;
let countdownTimer = null;

// small pool of romantic quotes
const QUOTES = [
  "Walau terpisah jarak, suara kamu jadi rumahku.",
  "Beberapa menit bicara denganmu, bisa menyulap hari biasa jadi istimewa.",
  "Kita atur waktu agar rindu tak menggila. 📞❤️",
  "Suaramu adalah lagu favoritku setiap malam.",
  "Janji kita: telepon setia di jam yang kita sepakati."
];

// utils
const uid = () => 'id' + Math.random().toString(36).slice(2,9);

function humanizeNext(nextItem) {
  if (!nextItem) return 'Belum ada jadwal aktif';
  return `${nextItem.day} • ${nextItem.time} — ${nextItem.note || ''}`;
}

// load schedule: try localStorage, otherwise fetch default JSON
async function loadSchedule() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      schedule = JSON.parse(raw);
      renderSchedule();
      startCountdown();
      return;
    } catch(e) {
      console.warn('LocalStorage parse error', e);
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  // fallback: fetch schedule.json
  try {
    const resp = await fetch(DEFAULT_JSON);
    if (!resp.ok) throw new Error('fetch fail');
    const data = await resp.json();
    schedule = data.schedule.map(s => ({ ...s, id: s.id || uid() }));
  } catch (err) {
    // fallback hard-coded defaults if fetch fails (file:// case)
    schedule = [
      { id: uid(), day: "Senin", time: "20:00", note: "Ngobrol santai sebelum tidur ❤️" },
      { id: uid(), day: "Rabu", time: "21:30", note: "Curhat dan tukar cerita hari ini 😘" },
      { id: uid(), day: "Sabtu", time: "19:00", note: "Video call sambil makan bareng 🍽️" }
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
  const items = schedule.slice().sort(sortByDayThenTime);

  const filtered = items.filter(it => {
    if (!filterText) return true;
    const ft = filterText.toLowerCase();
    return (it.day || '').toLowerCase().includes(ft) ||
           (it.note || '').toLowerCase().includes(ft) ||
           (it.time || '').toLowerCase().includes(ft);
  });

  if (filtered.length === 0) {
    scheduleList.innerHTML = `<div class="text-sm text-gray-400 italic">Belum ada jadwal — tambahkan yuk!</div>`;
    return;
  }

  filtered.forEach(it => {
    const el = document.createElement('div');
    el.className = 'p-3 rounded-xl border border-white/6 hover:border-white/20 transition cursor-pointer card glow-hover';
    el.innerHTML = `
      <div class="flex items-start justify-between">
        <div>
          <div class="text-md font-semibold">${it.day} — <span class="text-sm font-mono">${it.time}</span></div>
          <div class="text-sm text-gray-300 mt-1">${it.note || ''}</div>
        </div>
        <div class="flex flex-col items-end gap-2">
          <button data-id="${it.id}" class="editBtn text-xs px-2 py-1 rounded-md border border-white/6">Edit</button>
          <button data-id="${it.id}" class="delBtn text-xs px-2 py-1 rounded-md border border-white/6">Hapus</button>
        </div>
      </div>
    `;
    scheduleList.appendChild(el);
  });

  // attach events
  document.querySelectorAll('.editBtn').forEach(b => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = ev.currentTarget.dataset.id;
      openEdit(id);
    });
  });
  document.querySelectorAll('.delBtn').forEach(b => {
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = ev.currentTarget.dataset.id;
      if (confirm('Hapus jadwal ini?')) {
        schedule = schedule.filter(s => s.id !== id);
        saveToStorage();
        renderSchedule(searchInput.value.trim());
        startCountdown();
      }
    });
  });

  // clicking area to edit
  document.querySelectorAll('#scheduleList > div').forEach((div, idx) => {
    div.addEventListener('click', () => {
      const it = filtered[idx];
      openEdit(it.id);
    });
  });
}

// sort helper: days order & time
const DAY_ORDER = ['senin','selasa','rabu','kamis','jumat','sabtu','minggu'];
function sortByDayThenTime(a,b) {
  const da = DAY_ORDER.indexOf((a.day||'').toLowerCase());
  const db = DAY_ORDER.indexOf((b.day||'').toLowerCase());
  if (da !== db) return da - db;
  return (a.time || '').localeCompare(b.time || '');
}

// modal open / save
addOpenBtn.addEventListener('click', () => openAdd());
function openAdd() {
  editingId = null;
  dayInput.value = '';
  timeInput.value = '';
  noteInput.value = '';
  showModal();
}
function openEdit(id) {
  const it = schedule.find(s => s.id === id);
  if (!it) return;
  editingId = id;
  dayInput.value = it.day;
  timeInput.value = it.time;
  noteInput.value = it.note || '';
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

cancelBtn.addEventListener('click', (e) => {
  e.preventDefault();
  hideModal();
});

modalForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const day = dayInput.value.trim();
  const time = timeInput.value;
  const note = noteInput.value.trim();
  if (!day || !time) {
    alert('Isi hari dan waktu dulu ya.');
    return;
  }
  if (editingId) {
    schedule = schedule.map(s => s.id === editingId ? { ...s, day, time, note } : s);
  } else {
    schedule.push({ id: uid(), day, time, note });
  }
  saveToStorage();
  renderSchedule(searchInput.value.trim());
  hideModal();
  startCountdown();
});

// reset/import default: clear localStorage and reload default JSON
importBtn.addEventListener('click', () => {
  if (!confirm('Reset ke jadwal default? Semua perubahan akan hilang.')) return;
  localStorage.removeItem(STORAGE_KEY);
  loadSchedule();
});

// search
searchBtn.addEventListener('click', () => {
  renderSchedule(searchInput.value.trim());
});
searchInput.addEventListener('keyup', (e) => {
  if (e.key === 'Enter') renderSchedule(searchInput.value.trim());
});

// countdown logic: find next upcoming schedule from "now"
// interpretation: next occurrence of a scheduled day/time in the coming 7 days
function startCountdown() {
  if (countdownTimer) clearInterval(countdownTimer);
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);
}
function updateCountdown() {
  const now = new Date();
  // build next occurrences for each schedule item within next 14 days
  const upcoming = [];

  schedule.forEach(item => {
    const dayIndex = DAY_ORDER.indexOf((item.day||'').toLowerCase());
    if (dayIndex < 0) return;
    for (let add=0; add<14; add++) {
      const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      candidate.setDate(candidate.getDate() + add);
      if (candidate.getDay() === ((dayIndex + 1) % 7)) { // JS: Sunday=0 Monday=1 ...
        // set time
        const [hh,mm] = (item.time || '00:00').split(':').map(n => parseInt(n,10));
        candidate.setHours(hh, mm, 0, 0);
        if (candidate > now) {
          upcoming.push({ when: candidate, item });
          break;
        }
      }
    }
  });

  if (upcoming.length === 0) {
    nextCallLabel.textContent = 'Belum ada panggilan terjadwal';
    countdownEl.textContent = '--:--:--';
    quoteBox.textContent = QUOTES[Math.floor(Math.random()*QUOTES.length)];
    return;
  }

  upcoming.sort((a,b) => a.when - b.when);
  const next = upcoming[0];
  nextCallLabel.textContent = humanizeNext(next.item);

  const diff = next.when - now;
  const hh = Math.floor(diff/3600000);
  const mm = Math.floor((diff%3600000)/60000);
  const ss = Math.floor((diff%60000)/1000);
  countdownEl.textContent = `${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`;

  // show a quote related to the upcoming item occasionally
  if (Math.random() < 0.02) quoteBox.textContent = QUOTES[Math.floor(Math.random()*QUOTES.length)];
}

// theme toggle
themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light');
});

// music toggle
musicToggle.addEventListener('click', () => {
  if (bgMusic.paused) {
    bgMusic.play().catch(()=>{}); // may be blocked until user interaction
    musicToggle.textContent = '⏸ Music';
  } else {
    bgMusic.pause();
    musicToggle.textContent = '🎵 Music';
  }
});

// initial stuff
loadSchedule();

// show random quote
quoteBox.textContent = QUOTES[Math.floor(Math.random()*QUOTES.length)];
