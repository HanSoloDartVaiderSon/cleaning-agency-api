/* ============================================================
   Клининг Сервис — мобильное приложение (офлайн, без сервера)
   Версия 1.1.0
   ============================================================ */
(function () {
  'use strict';

  var DB_KEY = 'cleaning_app_db_v2';
  var SESSION_KEY = 'cleaning_app_session_v2';
  var VERSION = '1.1.0';

  var USERS = {
    admin: { username: 'admin', password: 'admin123', name: 'Администратор', role: 'admin' },
    client: { username: 'client', password: 'client123', name: 'Иванов Иван', role: 'client' }
  };

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(Number(n) || 0)) + ' ₽';
  }
  function dateStr(ts) {
    try {
      return new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return '—'; }
  }
  function badge(status) {
    var cls = status === 'Завершён' ? 'green' : status === 'В работе' ? 'blue' :
      status === 'Ожидает' ? 'amber' : status === 'Отменён' ? 'red' : 'gray';
    return '<span class="badge ' + cls + '">' + esc(status) + '</span>';
  }

  /* ---------- Демо-данные ---------- */
  function seedData() {
    var H = 3600000, D = 86400000, now = Date.now();
    function o(id, client, tariff, area, per, min, status, ago, staff) {
      return {
        id: id, client: client, tariff: tariff, area: area,
        price: Math.max(area * per, min), status: status,
        createdAt: now - ago, staff: staff || ''
      };
    }
    return {
      tariffs: [
        { id: 1, name: 'Стандарт', perM2: 90, min: 1500, desc: 'Влажная уборка: пыль, полы, санузел', icon: '🧹' },
        { id: 2, name: 'Генеральная', perM2: 150, min: 3000, desc: 'Глубокая очистка поверхностей, техники и стёкол', icon: '✨' },
        { id: 3, name: 'После ремонта', perM2: 220, min: 5000, desc: 'Строительная пыль, пятна, финишная полировка', icon: '🛠️' },
        { id: 4, name: 'Мойка окон', perM2: 120, min: 800, desc: 'Окна, подоконники, рамы с двух сторон', icon: '🪟' },
        { id: 5, name: 'Поддерживающая', perM2: 60, min: 1000, desc: 'Регулярная уборка офиса или квартиры', icon: '🗓️' }
      ],
      staff: [
        { id: 1, name: 'Мария Петрова', role: 'Старший клинер', rating: 4.9, orders: 214 },
        { id: 2, name: 'Алексей Кузнецов', role: 'Клинер', rating: 4.7, orders: 168 },
        { id: 3, name: 'Дарья Смирнова', role: 'Клинер', rating: 5.0, orders: 251 },
        { id: 4, name: 'Сергей Орлов', role: 'Клинер (окна)', rating: 4.8, orders: 132 }
      ],
      orders: [
        o(101, 'Иванов Иван', 'Генеральная', 48, 150, 3000, 'В работе', 2 * H, 'Дарья Смирнова'),
        o(102, 'Петрова Анна', 'Стандарт', 35, 90, 1500, 'Завершён', 1 * D, 'Мария Петрова'),
        o(103, 'Сидоров Дмитрий', 'Мойка окон', 20, 120, 800, 'Ожидает', 3 * H, 'Сергей Орлов'),
        o(104, 'Козлова Ольга', 'Поддерживающая', 52, 60, 1000, 'Завершён', 2 * D, 'Алексей Кузнецов'),
        o(105, 'Иванов Иван', 'После ремонта', 64, 220, 5000, 'Завершён', 4 * D, 'Дарья Смирнова'),
        o(106, 'Николаев Павел', 'Стандарт', 28, 90, 1500, 'Отменён', 5 * D, ''),
        o(107, 'Орлова Марина', 'Мойка окон', 32, 120, 800, 'В работе', 6 * H, 'Сергей Орлов'),
        o(108, 'Васильев Игорь', 'Генеральная', 70, 150, 3000, 'Завершён', 6 * D, 'Мария Петрова')
      ]
    };
  }

  function loadDB() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && Array.isArray(d.tariffs) && Array.isArray(d.orders) && Array.isArray(d.staff)) return d;
      }
    } catch (e) {}
    var fresh = seedData();
    try { localStorage.setItem(DB_KEY, JSON.stringify(fresh)); } catch (e) {}
    return fresh;
  }
  function saveDB() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); }
    catch (e) { toast('Не удалось сохранить данные'); }
  }

  var db = loadDB();
  var user = null;
  var activeTab = 'tariffs';
  var orderFilter = 'all';
  var searchQuery = '';
  var editingId = null;
  var pendingConfirm = null;
  var currentCalc = { per: 0, min: 0 };
  var toastTimer = null;

  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2600);
  }

  /* ---------- Экраны ---------- */
  function showScreen(name) {
    $$('.screen').forEach(function (s) { s.classList.remove('active'); });
    var el = document.getElementById('screen-' + name);
    if (el) el.classList.add('active');
  }
  function enterApp(u) {
    user = u;
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(u)); } catch (e) {}
    $('#user-name').textContent = u.name;
    $('#user-role').textContent = u.role === 'admin' ? 'Администратор' : 'Клиент';
    $('#user-avatar').textContent = (u.name.trim().charAt(0) || '?').toUpperCase();
    showScreen('app');
    switchTab('tariffs');
  }
  function switchTab(tab) {
    activeTab = tab;
    $$('.tab').forEach(function (t) { t.classList.toggle('active', t.dataset.tab === tab); });
    var fab = $('#fab');
    if (fab) fab.classList.toggle('hidden', tab !== 'orders');
    renderPage();
  }
  function renderPage() {
    var c = $('#page-container');
    var html = activeTab === 'tariffs' ? viewTariffs() :
      activeTab === 'orders' ? viewOrders() :
      activeTab === 'staff' ? viewStaff() :
      activeTab === 'reports' ? viewReports() : viewSettings();
    c.innerHTML = html;
    c.scrollTop = 0;
    if (activeTab === 'orders') updateOrderVisibility();
  }

  /* ---------- Тарифы ---------- */
  function viewTariffs() {
    var h = '<div class="page-title">Тарифы и цены</div>' +
      '<p class="page-sub">Выберите услугу — стоимость можно рассчитать заранее</p>';
    db.tariffs.forEach(function (t) {
      h += '<div class="card tariff">' +
        '<div class="row"><h3>' + esc(t.icon) + ' ' + esc(t.name) + '</h3>' +
        '<span class="price">' + t.perM2 + ' ₽/м²</span></div>' +
        '<p class="muted small">' + esc(t.desc) + '</p>' +
        '<div class="row mt"><span class="tag">Мин. заказ: ' + money(t.min) + '</span>' +
        '<div class="btn-row">' +
        '<button class="btn ghost sm" data-action="calc" data-id="' + t.id + '">Рассчитать</button>' +
        '<button class="btn primary sm" data-action="order-for" data-id="' + t.id + '">Заказать</button>' +
        '</div></div></div>';
    });
    return h;
  }

  /* ---------- Заказы ---------- */
  function visibleOrders() {
    var list = db.orders.slice();
    if (user && user.role === 'client') {
      list = list.filter(function (o) { return o.client === user.name; });
    }
    return list;
  }
  function viewOrders() {
    var h = '<div class="page-title">' + (user && user.role === 'client' ? 'Мои заказы' : 'Заказы') + '</div>';
    h += '<div class="filter-row">' +
      '<button class="filter-chip active" data-action="filter" data-filter="all">Все</button>' +
      '<button class="filter-chip" data-action="filter" data-filter="active">Активные</button>' +
      '<button class="filter-chip" data-action="filter" data-filter="done">Завершённые</button>' +
      '<button class="filter-chip" data-action="filter" data-filter="cancelled">Отменённые</button>' +
      '</div>';
    h += '<label class="search"><span>🔍</span><input id="order-search" type="search" placeholder="Поиск по клиенту, тарифу, сотруднику" value="' + esc(searchQuery) + '"></label>';

    var list = visibleOrders();
    h += '<div id="order-list">';
    if (!list.length) {
      h += '<div class="card empty"><p class="muted">Заказов пока нет. Нажмите «+», чтобы создать заказ.</p></div>';
    }
    list.forEach(function (o) {
      var hay = [o.client, o.tariff, o.staff, o.status].join(' ').toLowerCase();
      h += '<div class="list-item order-item" data-action="order-detail" data-id="' + o.id +
        '" data-status="' + esc(o.status) + '" data-search="' + esc(hay) + '">' +
        '<div class="row"><b>' + esc(o.tariff) + '</b>' + badge(o.status) + '</div>' +
        '<div class="muted small mt">№' + o.id + ' · ' + dateStr(o.createdAt) + ' · ' + o.area + ' м²</div>' +
        '<div class="muted small">' + esc(o.client) + '</div>' +
        '<div class="row mt"><span class="tag">' + esc(o.staff || 'Сотрудник не назначен') + '</span>' +
        '<span class="price">' + money(o.price) + '</span></div></div>';
    });
    h += '</div>';
    h += '<div id="orders-empty" class="card empty hidden"><p class="muted">Ничего не найдено. Измените фильтр или запрос.</p></div>';
    return h;
  }
  function updateOrderVisibility() {
    $$('#order-list .order-item').forEach(function (el) {
      var st = el.dataset.status || '';
      var okFilter = orderFilter === 'all' ||
        (orderFilter === 'active' && (st === 'Ожидает' || st === 'В работе')) ||
        (orderFilter === 'done' && st === 'Завершён') ||
        (orderFilter === 'cancelled' && st === 'Отменён');
      var hay = el.dataset.search || '';
      var okSearch = !searchQuery || hay.indexOf(searchQuery) !== -1;
      el.classList.toggle('hidden', !(okFilter && okSearch));
    });
    var empty = $('#orders-empty');
    if (empty) {
      var any = $$('#order-list .order-item:not(.hidden)').length > 0;
      empty.classList.toggle('hidden', any);
    }
  }

  /* ---------- Сотрудники ---------- */
  function viewStaff() {
    var h = '<div class="page-title">Сотрудники</div>' +
      '<p class="page-sub">Команда клинингового агентства</p>';
    db.staff.forEach(function (s) {
      h += '<div class="list-item staff-item">' +
        '<div class="row"><div class="staff-name"><div class="staff-avatar">' + esc(s.name.charAt(0)) + '</div>' +
        '<div><b>' + esc(s.name) + '</b><div class="muted small">' + esc(s.role) + '</div></div></div>' +
        '<span class="badge blue">★ ' + s.rating + '</span></div>' +
        '<div class="row mt"><span class="tag">Выполнено заказов</span><b>' + s.orders + '</b></div></div>';
    });
    return h;
  }

  /* ---------- Отчёты ---------- */
  function viewReports() {
    var all = db.orders;
    var done = all.filter(function (o) { return o.status === 'Завершён'; });
    var inWork = all.filter(function (o) { return o.status === 'В работе'; }).length;
    var revenue = done.reduce(function (s, o) { return s + o.price; }, 0);
    var avgCheck = done.length ? Math.round(revenue / done.length) : 0;
    var avgArea = all.length ? Math.round(all.reduce(function (s, o) { return s + o.area; }, 0) / all.length) : 0;
    var progress = all.length ? Math.round(done.length / all.length * 100) : 0;

    var h = '<div class="page-title">Отчёты</div>';
    h += '<div class="metrics">' +
      '<div class="metric"><div class="metric-value">' + money(revenue) + '</div><div class="tag">Выручка</div></div>' +
      '<div class="metric"><div class="metric-value">' + all.length + '</div><div class="tag">Всего заказов</div></div>' +
      '<div class="metric"><div class="metric-value">' + inWork + '</div><div class="tag">В работе</div></div>' +
      '<div class="metric"><div class="metric-value">' + money(avgCheck) + '</div><div class="tag">Средний чек</div></div>' +
      '</div>';
    h += '<div class="card"><h3>Выполнение заказов</h3>' +
      '<div class="progress"><div class="progress-fill" style="width:' + progress + '%"></div></div>' +
      '<p class="muted small">' + done.length + ' из ' + all.length + ' заказов завершено (' + progress + '%) · средняя площадь ' + avgArea + ' м²</p></div>';

    var by = {};
    all.forEach(function (o) { by[o.tariff] = (by[o.tariff] || 0) + 1; });
    var keys = Object.keys(by);
    var max = 1;
    keys.forEach(function (k) { if (by[k] > max) max = by[k]; });
    h += '<div class="card"><h3>Заказы по тарифам</h3>';
    if (!keys.length) h += '<p class="muted small">Нет данных</p>';
    keys.forEach(function (k) {
      h += '<div class="bar-row"><span class="bar-label">' + esc(k) + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + Math.round(by[k] / max * 100) + '%"></div></div>' +
        '<b>' + by[k] + '</b></div>';
    });
    h += '</div>';
    return h;
  }

  /* ---------- Настройки ---------- */
  function viewSettings() {
    return '<div class="page-title">Настройки</div>' +
      '<div class="card"><h3>Профиль</h3>' +
      '<div class="row"><div><b>' + esc(user ? user.name : '') + '</b>' +
      '<div class="muted small">' + (user && user.role === 'admin' ? 'Администратор' : 'Клиент') + '</div></div>' +
      '<span class="badge blue">' + esc(user ? user.username : '') + '</span></div></div>' +
      '<div class="card"><h3>Данные</h3>' +
      '<p class="muted small">Все данные хранятся на устройстве и работают без интернета.</p>' +
      '<button class="btn ghost block" data-action="export">Экспорт данных (JSON)</button>' +
      '<button class="btn ghost block" data-action="clear-orders">Удалить все заказы</button>' +
      '<button class="btn ghost block" data-action="reset-data">Восстановить демо-данные</button></div>' +
      '<div class="card"><h3>О приложении</h3>' +
      '<p class="muted small">Клининг Сервис · версия ' + VERSION + '</p>' +
      '<p class="muted small">Услуги, заказы, сотрудники и отчёты — в одном приложении.</p></div>' +
      '<button class="btn danger block" data-action="logout">Выйти из приложения</button>';
  }

  /* ---------- Модальные окна ---------- */
  function openModal(html) {
    $('#modal-content').innerHTML = html;
    $('#modal').classList.remove('hidden');
  }
  function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modal-content').innerHTML = '';
    editingId = null;
    pendingConfirm = null;
  }
  function confirmBox(msg, onYes) {
    pendingConfirm = onYes;
    openModal('<h3>Подтвердите действие</h3><p>' + esc(msg) + '</p>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="close-modal">Отмена</button>' +
      '<button class="btn danger" data-action="confirm-yes">Да, продолжить</button></div>');
  }

  function openOrderForm(tariffId, orderId) {
    editingId = orderId || null;
    var o = orderId ? db.orders.filter(function (x) { return x.id === orderId; })[0] : null;
    var client = o ? o.client : (user && user.role !== 'admin' ? user.name : '');
    var tariffName = o ? o.tariff : (tariffId ? db.tariffs.filter(function (t) { return t.id === tariffId; })[0].name : db.tariffs[0].name);
    var area = o ? o.area : 40;
    var staffName = o ? o.staff : '';

    var tariffOpts = db.tariffs.map(function (t) {
      return '<option value="' + esc(t.name) + '|' + t.perM2 + '|' + t.min + '"' +
        (t.name === tariffName ? ' selected' : '') + '>' + esc(t.name) + ' — ' + t.perM2 + ' ₽/м²</option>';
    }).join('');
    var staffOpts = '<option value="">Не назначен</option>' + db.staff.map(function (s) {
      return '<option value="' + esc(s.name) + '"' + (s.name === staffName ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');

    openModal('<h3>' + (o ? 'Изменить заказ' : 'Новый заказ') + '</h3>' +
      '<label class="field"><span>Клиент</span><input id="of-client" type="text" value="' + esc(client) + '" placeholder="Имя клиента"></label>' +
      '<label class="field"><span>Тариф</span><select id="of-tariff">' + tariffOpts + '</select></label>' +
      '<label class="field"><span>Площадь, м²</span><input id="of-area" type="number" min="1" step="1" value="' + area + '"></label>' +
      '<label class="field"><span>Сотрудник</span><select id="of-staff">' + staffOpts + '</select></label>' +
      '<div class="summary"><span>Итого к оплате</span><b id="of-total">—</b></div>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="close-modal">Отмена</button>' +
      '<button class="btn primary" data-action="submit-order">' + (o ? 'Сохранить' : 'Создать заказ') + '</button></div>');
    recalcOrderTotal();
  }
  function recalcOrderTotal() {
    var sel = $('#of-tariff'), area = $('#of-area'), out = $('#of-total');
    if (!sel || !area || !out) return;
    var p = sel.value.split('|');
    var per = parseFloat(p[1]) || 0, min = parseFloat(p[2]) || 0;
    out.textContent = money(Math.max((parseFloat(area.value) || 0) * per, min));
  }
  function submitOrder() {
    var client = $('#of-client').value.trim();
    var p = $('#of-tariff').value.split('|');
    var tariff = p[0], per = parseFloat(p[1]) || 0, min = parseFloat(p[2]) || 0;
    var area = parseFloat($('#of-area').value);
    var staff = $('#of-staff').value;
    if (!client) { toast('Укажите имя клиента'); return; }
    if (!(area > 0)) { toast('Укажите площадь больше нуля'); return; }
    var price = Math.max(area * per, min);

    if (editingId) {
      var o = db.orders.filter(function (x) { return x.id === editingId; })[0];
      if (o) { o.client = client; o.tariff = tariff; o.area = area; o.price = price; o.staff = staff; }
      toast('Заказ обновлён');
    } else {
      db.orders.unshift({
        id: Date.now(), client: client, tariff: tariff, area: area, price: price,
        status: 'Ожидает', createdAt: Date.now(), staff: staff
      });
      toast('Заказ «' + tariff + '» создан — ' + money(price));
    }
    saveDB(); closeModal(); renderPage();
  }

  function openOrderDetail(id) {
    var o = db.orders.filter(function (x) { return x.id === id; })[0];
    if (!o) return;
    var h = '<h3>Заказ №' + o.id + '</h3>' +
      '<div class="detail-row"><span>Клиент</span><b>' + esc(o.client) + '</b></div>' +
      '<div class="detail-row"><span>Тариф</span><b>' + esc(o.tariff) + '</b></div>' +
      '<div class="detail-row"><span>Площадь</span><b>' + o.area + ' м²</b></div>' +
      '<div class="detail-row"><span>Стоимость</span><b class="price">' + money(o.price) + '</b></div>' +
      '<div class="detail-row"><span>Сотрудник</span><b>' + esc(o.staff || 'Не назначен') + '</b></div>' +
      '<div class="detail-row"><span>Создан</span><b>' + dateStr(o.createdAt) + '</b></div>' +
      '<div class="detail-row"><span>Статус</span>' + badge(o.status) + '</div>' +
      '<div class="status-block"><span class="tag">Изменить статус</span><div class="status-btns">';
    ['Ожидает', 'В работе', 'Завершён', 'Отменён'].forEach(function (s) {
      h += '<button class="status-btn' + (o.status === s ? ' current' : '') +
        '" data-action="set-status" data-id="' + o.id + '" data-status="' + s + '">' + esc(s) + '</button>';
    });
    h += '</div></div><div class="modal-actions">' +
      '<button class="btn ghost" data-action="delete-order" data-id="' + o.id + '">Удалить</button>' +
      '<button class="btn primary" data-action="edit-order" data-id="' + o.id + '">Изменить</button>' +
      '<button class="btn ghost" data-action="close-modal">Закрыть</button></div>';
    openModal(h);
  }
  function setStatus(id, status) {
    var o = db.orders.filter(function (x) { return x.id === id; })[0];
    if (!o) return;
    o.status = status;
    saveDB(); closeModal(); renderPage();
    toast('Статус изменён: ' + status);
  }
  function deleteOrder(id) {
    confirmBox('Удалить заказ №' + id + '?', function () {
      db.orders = db.orders.filter(function (x) { return x.id !== id; });
      saveDB(); renderPage(); toast('Заказ удалён');
    });
  }

  function openCalculator(id) {
    var t = db.tariffs.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    currentCalc = { per: t.perM2, min: t.min };
    openModal('<h3>Расчёт: ' + esc(t.name) + '</h3>' +
      '<label class="field"><span>Площадь, м²</span><input id="calc-area" type="number" min="1" step="1" value="50"></label>' +
      '<div class="summary"><span>Стоимость</span><b id="calc-total">—</b></div>' +
      '<p class="muted small">' + t.perM2 + ' ₽/м² · минимальный заказ ' + money(t.min) + '</p>' +
      '<div class="modal-actions"><button class="btn ghost" data-action="close-modal">Закрыть</button>' +
      '<button class="btn primary" data-action="calc-order" data-id="' + t.id + '">Оформить заказ</button></div>');
    recalcCalc();
  }
  function recalcCalc() {
    var a = $('#calc-area'), out = $('#calc-total');
    if (!a || !out) return;
    out.textContent = money(Math.max((parseFloat(a.value) || 0) * currentCalc.per, currentCalc.min));
  }
  function exportData() {
    try {
      var blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'cleaning-agency-data.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('Данные экспортированы');
    } catch (e) { toast('Экспорт недоступен в этом режиме'); }
  }

  /* ---------- События ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.id === 'modal') { closeModal(); return; }
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var a = el.dataset.action;
    var id = parseInt(el.dataset.id, 10);
    switch (a) {
      case 'tab': switchTab(el.dataset.tab); break;
      case 'login-demo': enterApp({ username: 'admin', password: 'admin123', name: 'Администратор', role: 'admin' }); break;
      case 'logout':
        try { localStorage.removeItem(SESSION_KEY); } catch (err) {}
        user = null; showScreen('login'); break;
      case 'new-order': openOrderForm(); break;
      case 'order-for': openOrderForm(id); break;
      case 'calc': openCalculator(id); break;
      case 'calc-order': closeModal(); openOrderForm(id); break;
      case 'close-modal': closeModal(); break;
      case 'submit-order': submitOrder(); break;
      case 'order-detail': openOrderDetail(id); break;
      case 'edit-order': openOrderForm(null, id); break;
      case 'delete-order': deleteOrder(id); break;
      case 'set-status': setStatus(id, el.dataset.status); break;
      case 'filter':
        orderFilter = el.dataset.filter;
        $$('.filter-chip').forEach(function (c) { c.classList.toggle('active', c.dataset.filter === orderFilter); });
        updateOrderVisibility(); break;
      case 'confirm-yes':
        var fn = pendingConfirm; pendingConfirm = null; closeModal(); if (fn) fn(); break;
      case 'export': exportData(); break;
      case 'clear-orders':
        confirmBox('Удалить все заказы из приложения?', function () {
          db.orders = []; saveDB(); renderPage(); toast('Все заказы удалены');
        }); break;
      case 'reset-data':
        confirmBox('Восстановить демо-данные? Текущие изменения будут потеряны.', function () {
          db = seedData(); saveDB(); renderPage(); toast('Демо-данные восстановлены');
        }); break;
    }
  });

  function onValueChange(e) {
    if (e.target.id === 'order-search') {
      searchQuery = (e.target.value || '').trim().toLowerCase();
      updateOrderVisibility();
    } else if (e.target.id === 'of-area' || e.target.id === 'of-tariff') {
      recalcOrderTotal();
    } else if (e.target.id === 'calc-area') {
      recalcCalc();
    }
  }
  document.addEventListener('input', onValueChange);
  document.addEventListener('change', onValueChange);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var u = $('#login-username').value.trim().toLowerCase();
    var p = $('#login-password').value;
    var err = $('#login-error');
    var found = USERS[u];
    if (found && found.password === p) {
      err.classList.add('hidden');
      enterApp({ username: found.username, password: found.password, name: found.name, role: found.role });
    } else {
      err.textContent = 'Неверный логин или пароль. Демо: admin / admin123';
      err.classList.remove('hidden');
    }
  });

  /* Кнопка «Назад» в Android */
  /* Скрытие подсказки «что куда ведёт» */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action="hide-hint"]');
    if (el) {
      var h = document.getElementById('nav-hint');
      if (h) h.classList.add('hidden');
      var sc = document.getElementById('screen-app');
      if (sc) sc.classList.remove('has-hint');
    }
  });

  window.handleBack = function () {
    if (!$('#modal').classList.contains('hidden')) { closeModal(); return true; }
    if (activeTab !== 'tariffs') { switchTab('tariffs'); return true; }
    return false;
  };

  /* Офлайн-кэш (PWA). На file:// и в APK регистрация просто не сработает — это нормально. */
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  /* Подсказка «что куда ведёт» видна по умолчанию */
  (function () {
    var sc = document.getElementById('screen-app');
    if (sc) sc.classList.add('has-hint');
  })();

  /* Запуск */
  setTimeout(function () {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) {}
    if (saved && saved.username) enterApp(saved); else showScreen('login');
  }, 700);

  renderPage();
})();
