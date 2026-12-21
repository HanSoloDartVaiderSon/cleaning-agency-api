/* ===== Клининг Сервис — мобильное приложение (PWA) ===== */

const DB_KEY = 'cleaning_app_db_v1';
const SESSION_KEY = 'cleaning_app_session';

/* Учётная запись демо */
const DEMO_USER = { username: 'admin', password: 'admin123', name: 'Администратор', role: 'admin' };
const CLIENT_USER = { username: 'client', password: 'client123', name: 'Иванов Иван', role: 'client' };

/* Демо-данные (тарифы, заказы, сотрудники) */
const seed = {
  tariffs: [
    { id: 1, name: 'Стандарт', perM2: 90, min: 1500, desc: 'Влажная уборка, пыль, полы, санузел', icon: '🧹' },
    { id: 2, name: 'Генеральная', perM2: 150, min: 3000, desc: 'Глубокая очистка всех поверхностей, техника, стёкла', icon: '✨' },
    { id: 3, name: 'После ремонта', perM2: 220, min: 5000, desc: 'Удаление строительной пыли, пятен, финишная полировка', icon: '🛠️' },
    { id: 4, name: 'Мойка окон', perM2: 120, min: 800, desc: 'Окна, подоконники, рамы с обеих сторон', icon: '🪟' },
    { id: 5, name: 'Поддерживающая', perM2: 60, min: 1000, desc: 'Еженедельная уборка офиса или квартиры', icon: '🗓️' }
  ],
  staff: [
    { id: 1, name: 'Мария Петрова', role: 'Старший клинер', rating: 4.9, orders: 214 },
    { id: 2, name: 'Алексей Кузнецов', role: 'Клинер', rating: 4.7, orders: 168 },
    { id: 3, name: 'Дарья Смирнова', role: 'Клинер', rating: 5.0, orders: 251 },
    { id: 4, name: 'Сергей Орлов', role: 'Клинер (окна)', rating: 4.8, orders: 132 }
  ],
  orders: [
    { id: 101, client: 'Иванов Иван', tariff: 'Генеральная', area: 48, price: 7200, status: 'В работе', date: 'Сегодня 10:00', staff: 'Дарья Смирнова' },
    { id: 102, client: 'Петрова Анна', tariff: 'Стандарт', area: 35, price: 3150, status: 'Завершён', date: 'Вчера 12:00', staff: 'Мария Петрова' },
    { id: 103, client: 'Сидоров Дмитрий', tariff: 'Мойка окон', area: 20, price: 2400, status: 'Ожидает', date: 'Завтра 09:00', staff: 'Сергей Орлов' },
    { id: 104, client: 'Козлова Ольга', tariff: 'Поддерживающая', area: 52, price: 3120, status: 'Завершён', date: 'Пн 11:00', staff: 'Алексей Кузнецов' }
  ]
};

let db = loadDB();
let user = null;

/* ---------- Хранилище ---------- */
function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.tariffs && d.orders) return d;
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(seed));
}
function saveDB() {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

/* ---------- Утилиты ---------- */
function $(sel) { return document.querySelector(sel); }
function money(n) { return n.toLocaleString('ru-RU') + ' ₽'; }
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 2200);
}

/* ---------- Навигация по экранам ---------- */
let currentScreen = 'splash';
function showScreen(name) {
  currentScreen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
}

/* ---------- Экран загрузки ---------- */
setTimeout(() => {
  if (sessionStorage.getItem(SESSION_KEY)) {
    user = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    enterApp(user);
  } else {
    showScreen('login');
  }
}, 900);

/* ---------- Логин ---------- */
const loginForm = $('#login-form');
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const u = $('#login-username').value.trim();
  const p = $('#login-password').value;
  const err = $('#login-error');
  if (u === DEMO_USER.username && p === DEMO_USER.password) {
    err.classList.add('hidden');
    user = { ...DEMO_USER };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    enterApp(user);
  } else if (u === CLIENT_USER.username && p === CLIENT_USER.password) {
    err.classList.add('hidden');
    user = { ...CLIENT_USER };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    enterApp(user);
  } else {
    err.textContent = 'Неверный логин или пароль';
    err.classList.remove('hidden');
  }
});

$('#btn-demo').addEventListener('click', () => {
  user = { ...DEMO_USER };
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  enterApp(user);
});

/* ---------- Вход в приложение ---------- */
function enterApp(u) {
  $('#user-name').textContent = u.name;
  $('#user-role').textContent = u.role === 'admin' ? 'Администратор' : 'Клиент';
  $('#user-avatar').textContent = u.name.charAt(0).toUpperCase();
  showScreen('app');
  switchTab('tariffs');
}

$('#btn-logout').addEventListener('click', () => {
  sessionStorage.removeItem(SESSION_KEY);
  showScreen('login');
});

/* ---------- Вкладки ---------- */
let activeTab = 'tariffs';
function switchTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  const fab = $('#fab');
  fab.classList.toggle('hidden', tab !== 'orders');
  renderPage();
}

document.querySelectorAll('.tab').forEach(t => {
  t.addEventListener('click', () => switchTab(t.dataset.tab));
});

/* ---------- Рендер страниц ---------- */
function renderPage() {
  const c = $('#page-container');
  if (activeTab === 'tariffs') c.innerHTML = renderTariffs();
  else if (activeTab === 'orders') c.innerHTML = renderOrders();
  else if (activeTab === 'staff') c.innerHTML = renderStaff();
  else if (activeTab === 'reports') c.innerHTML = renderReports();
}

/* ---------- Тарифы ---------- */
function renderTariffs() {
  let html = `<div class="page-title">Тарифы и цены</div>`;
  db.tariffs.forEach(t => {
    html += `
      <div class="card">
        <div class="row">
          <h3>${t.icon} ${t.name}</h3>
          <span class="price">${t.perM2} ₽/м²</span>
        </div>
        <p class="muted small">${t.desc}</p>
        <div class="row mt"><span class="tag">Мин. заказ: ${money(t.min)}</span>
        <button class="btn primary" style="padding:8px 14px;font-size:14px" onclick="openOrderForm('${t.name}',${t.perM2},${t.min})">Заказать</button></div>
      </div>`;
  });
  return html;
}

/* ---------- Заказы ---------- */
function renderOrders() {
  let html = `<div class="page-title">Мои заказы</div>`;
  if (db.orders.length === 0) {
    html += `<div class="card"><p class="muted">Заказов пока нет. Нажмите «+», чтобы создать заказ.</p></div>`;
  }
  db.orders.forEach(o => {
    html += `
      <div class="list-item">
        <div class="row"><b>${o.tariff}</b><span class="badge ${badgeClass(o.status)}">${o.status}</span></div>
        <div class="mt small muted">${o.date} · ${o.area} м²</div>
        <div class="row mt"><span class="tag">${o.staff || '—'}</span><span class="price">${money(o.price)}</span></div>
      </div>`;
  });
  return html;
}
function badgeClass(s) {
  if (s === 'Завершён') return 'green';
  if (s === 'В работе') return 'blue';
  if (s === 'Ожидает') return 'amber';
  if (s === 'Отменён') return 'red';
  return 'gray';
}

/* ---------- Сотрудники ---------- */
function renderStaff() {
  let html = `<div class="page-title">Сотрудники</div>`;
  db.staff.forEach(s => {
    html += `
      <div class="list-item">
        <div class="row"><b>${s.name}</b><span class="badge blue">★ ${s.rating}</span></div>
        <div class="row mt"><span class="tag">${s.role}</span><span class="tag">${s.orders} заказов</span></div>
      </div>`;
  });
  return html;
}

/* ---------- Отчёты ---------- */
function renderReports() {
  const done = db.orders.filter(o => o.status === 'Завершён');
  const revenue = done.reduce((s, o) => s + o.price, 0);
  const total = db.orders.length;
  const avg = total ? Math.round(db.orders.reduce((s, o) => s + o.area, 0) / total) : 0;
  const inWork = db.orders.filter(o => o.status === 'В работе').length;

  const byTariff = {};
  db.orders.forEach(o => { byTariff[o.tariff] = (byTariff[o.tariff] || 0) + 1; });

  let html = `<div class="page-title">Отчёты</div>
    <div class="row" style="gap:12px">
      <div class="card" style="flex:1;text-align:center"><div class="price">${money(revenue)}</div><div class="tag">Выручка</div></div>
      <div class="card" style="flex:1;text-align:center"><div class="price">${total}</div><div class="tag">Заказов</div></div>
    </div>
    <div class="row" style="gap:12px">
      <div class="card" style="flex:1;text-align:center"><div class="price">${inWork}</div><div class="tag">В работе</div></div>
      <div class="card" style="flex:1;text-align:center"><div class="price">${avg} м²</div><div class="tag">Ср. площадь</div></div>
    </div>
    <div class="card"><h3>По тарифам</h3>`;
  for (const [k, v] of Object.entries(byTariff)) {
    html += `<div class="row" style="margin:6px 0"><span>${k}</span><span class="badge blue">${v}</span></div>`;
  }
  html += `</div>`;
  return html;
}

/* ---------- Форма заказа (FAB) ---------- */
$('#fab').addEventListener('click', () => openOrderSheet());

function openOrderSheet() {
  const sheet = $('#fab-sheet');
  const tariffOptions = db.tariffs.map(t => `<option value="${t.name}~${t.perM2}~${t.min}">${t.name} — ${t.perM2} ₽/м²</option>`).join('');
  sheet.innerHTML = `
    <div class="row"><h3>Новый заказ</h3><button class="iconbtn" style="color:#000" onclick="closeOrderSheet()">✕</button></div>
    <label class="field"><span>Имя клиента</span><input id="of-client" type="text" value="${user && user.role !== 'admin' ? user.name : ''}" placeholder="Имя клиента" /></label>
    <label class="field"><span>Тариф</span><select id="of-tariff">${tariffOptions}</select></label>
    <label class="field"><span>Площадь, м²</span><input id="of-area" type="number" min="1" value="30" /></label>
    <div class="row" style="margin:4px 0"><span class="tag">Итого (мин. заказ)</span><span class="price" id="of-total">—</span></div>
    <button class="btn primary block" onclick="submitOrder()">Создать заказ</button>`;

  const sel = $('#of-tariff'), area = $('#of-area');
  const calc = () => {
    const [name, per, min] = sel.value.split('~');
    let total = Math.max(parseFloat(area.value || 0) * parseFloat(per), parseFloat(min));
    $('#of-total').textContent = money(total);
  };
  sel.addEventListener('change', calc);
  area.addEventListener('input', calc);
  $('#of-total').textContent = money(2600);

  closeFabSheet();
  sheet.classList.remove('hidden');
  const dim = dimOverlay(() => closeOrderSheet());
  sheet.after(dim);
}

window.closeOrderSheet = function () {
  $('#fab-sheet').classList.add('hidden');
  $('.dim')?.remove();
};

window.openOrderForm = function (name, per, min) {
  const modal = $('#modal');
  modal.classList.remove('hidden');
  $('#modal-content').innerHTML = `
    <h3>${name} — заказ</h3>
    <label class="field"><span>Имя клиента</span><input id="mo-client" type="text" value="${user && user.role !== 'admin' ? user.name : ''}" /></label>
    <label class="field"><span>Площадь, м²</span><input id="mo-area" type="number" min="1" value="30" /></label>
    <div class="row" style="margin:4px 0"><span class="tag">Итого</span><span class="price" id="mo-total">${money(min)}</span></div>
    <div class="row" style="margin-top:16px">
      <button class="btn ghost" onclick="closeModal()">Отмена</button>
      <button class="btn primary" onclick="submitOrderFrom('${name}',${per},${min})">Создать</button>
    </div>`;
  const a = $('#mo-area');
  const recalc = () => { const t = Math.max(parseFloat(a.value || 0) * per, min); $('#mo-total').textContent = money(t); };
  a.addEventListener('input', recalc);
};

window.closeModal = function () {
  $('#modal').classList.add('hidden');
};

window.submitOrderFrom = function (name, per, min) {
  const client = $('#mo-client').value.trim();
  const area = parseFloat($('#mo-area').value);
  addOrder(client, name, area, per, min);
  closeModal();
};

function addOrder(client, tariff, area, per, min) {
  if (!client) { toast('Укажите имя клиента'); return; }
  if (!area || area <= 0) { toast('Укажите площадь'); return; }
  const price = Math.max(area * per, min);
  const staffId = db.staff[Math.floor(Math.random() * db.staff.length)];
  const id = Date.now();
  db.orders.unshift({
    id, client, tariff, area, price,
    status: 'Ожидает',
    date: 'Сегодня, сейчас',
    staff: staffId.name
  });
  saveDB();
  renderPage();
  toast(`Заказ «${tariff}» создан — ${money(price)}`);
}

window.submitOrder = function () {
  const client = $('#of-client').value.trim();
  const [name, per, min] = $('#of-tariff').value.split('~');
  const area = parseFloat($('#of-area').value);
  addOrder(client, name, area, parseFloat(per), parseFloat(min));
  closeOrderSheet();
};

function openFab() {
  const sheet = $('#fab-sheet');
  sheet.classList.remove('hidden');
}

function closeFabSheet() {
  // sheet открывается в openOrderSheet
}

function dimOverlay(onClick) {
  $('#fab-sheet').classList.remove('hidden');
  const d = document.createElement('div');
  d.className = 'dim';
  d.addEventListener('click', onClick);
  return d;
}

/* ---------- клик по затемнению закрывает sheet ---------- */
document.addEventListener('click', (e) => {
  if (e.target.classList && e.target.classList.contains('dim')) {
    e.target.remove();
    $('#fab-sheet').classList.add('hidden');
  }
});

/* ---------- Регистрация Service Worker (PWA) ---------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* Первичный рендер при показе приложения */
renderPage();