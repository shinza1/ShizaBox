(function () {
  const cfg = getConfig();
  const loginView = document.getElementById('login-view');
  const panelView = document.getElementById('panel-view');

  function isAdminSession() {
    const s = getSession();
    return s && s.role === 'admin';
  }

  function showPanel() {
    loginView.style.display = 'none';
    panelView.style.display = 'block';
    loadForm();
    renderDashboard();
    renderTickets();
    renderPosts();
    renderUsers();
  }

  function showLogin() {
    loginView.style.display = 'flex';
    panelView.style.display = 'none';
  }

  if (isAdminSession()) showPanel();
  else showLogin();

  document.getElementById('admin-login-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    const msg = document.getElementById('admin-login-msg');
    if (
      username.toLowerCase() === (cfg.admin.username || 'shinza').toLowerCase() &&
      password === (cfg.admin.password || '210583')
    ) {
      setSession({ username: cfg.admin.username, role: 'admin' });
      msg.className = 'form-msg ok';
      msg.textContent = 'Успешно';
      setTimeout(showPanel, 250);
    } else {
      msg.className = 'form-msg error';
      msg.textContent = 'Неверный логин или пароль';
    }
  });

  document.getElementById('admin-logout')?.addEventListener('click', () => {
    setSession(null);
    showLogin();
  });

  const titles = {
    dashboard: ['Обзор', 'Статистика сайта'],
    general: ['Ссылки', 'Discord, название, слоган'],
    servers: ['Серверы', 'IP и включение на сайте'],
    rules: ['Правила', 'Текст правил на сайте'],
    tickets: ['Техподдержка', 'Ответы игрокам'],
    posts: ['Посты', 'Модерация ленты'],
    users: ['Пользователи', 'Список аккаунтов']
  };

  function showSection(sec) {
    document.querySelectorAll('#admin-top-nav button').forEach(b => {
      b.classList.toggle('active', b.dataset.section === sec);
    });
    document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
    const el = document.getElementById('sec-' + sec);
    if (el) el.style.display = 'block';
    const t = titles[sec] || ['', ''];
    document.getElementById('section-title').textContent = t[0];
    document.getElementById('section-sub').textContent = t[1];
    if (sec === 'tickets') renderTickets();
    if (sec === 'posts') renderPosts();
    if (sec === 'users') renderUsers();
    if (sec === 'dashboard') renderDashboard();
  }

  document.querySelectorAll('#admin-top-nav button').forEach(b => {
    b.addEventListener('click', () => showSection(b.dataset.section));
  });
  document.querySelectorAll('[data-jump]').forEach(b => {
    b.addEventListener('click', () => showSection(b.dataset.jump));
  });

  function updateEnabledLabel() {
    const on = document.getElementById('srv-enabled')?.checked;
    const lab = document.getElementById('srv-enabled-label');
    if (lab) lab.textContent = on ? 'Включён на сайте' : 'Выключен (скрыт)';
  }

  function loadForm() {
    const c = getConfig();
    document.getElementById('cfg-sitename').value = c.siteName || 'ShizaBox';
    document.getElementById('cfg-tagline').value = c.tagline || '';
    document.getElementById('cfg-discord').value = c.discord || '';
    document.getElementById('cfg-hero').value = c.heroImage || 'img/scene_epic.webp';
    document.getElementById('cfg-rules').value = c.rulesHtml || '';
    const s = (c.servers && c.servers[0]) || {};
    document.getElementById('srv-name').value = s.name || '';
    document.getElementById('srv-ip').value = s.ip || '';
    document.getElementById('srv-map').value = s.map || '';
    document.getElementById('srv-max').value = s.maxPlayers || 64;
    document.getElementById('srv-img').value = s.image || 'img/scene_chaos.webp';
    document.getElementById('srv-enabled').checked = s.enabled !== false;
    updateEnabledLabel();
  }

  document.getElementById('srv-enabled')?.addEventListener('change', updateEnabledLabel);

  function flash(id, text, ok) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'form-msg ' + (ok ? 'ok' : 'error');
    el.textContent = text;
    setTimeout(() => { el.textContent = ''; }, 2500);
  }

  function renderDashboard() {
    const c = getConfig();
    const s = (c.servers && c.servers[0]) || {};
    document.getElementById('stat-users').textContent = getUsers().length;
    document.getElementById('stat-tickets').textContent = getTickets().filter(t => t.status === 'open').length;
    document.getElementById('stat-posts').textContent = getPosts().length;
    document.getElementById('stat-server').textContent = s.enabled === false ? 'Выкл' : 'Вкл';
  }

  document.getElementById('save-general')?.addEventListener('click', () => {
    const c = getConfig();
    c.siteName = document.getElementById('cfg-sitename').value.trim() || 'ShizaBox';
    c.tagline = document.getElementById('cfg-tagline').value.trim();
    c.discord = document.getElementById('cfg-discord').value.trim();
    c.heroImage = document.getElementById('cfg-hero').value.trim() || 'img/scene_epic.webp';
    saveConfig(c);
    flash('msg-general', 'Сохранено', true);
  });

  document.getElementById('save-servers')?.addEventListener('click', () => {
    const c = getConfig();
    c.servers = [{
      id: 'main',
      name: document.getElementById('srv-name').value.trim() || 'ShizaBox',
      ip: document.getElementById('srv-ip').value.trim() || '127.0.0.1:27015',
      map: document.getElementById('srv-map').value.trim(),
      maxPlayers: parseInt(document.getElementById('srv-max').value, 10) || 64,
      image: document.getElementById('srv-img').value.trim() || 'img/scene_chaos.webp',
      enabled: document.getElementById('srv-enabled').checked
    }];
    saveConfig(c);
    flash('msg-servers', document.getElementById('srv-enabled').checked ? 'Сохранено · сервер виден на сайте' : 'Сохранено · сервер скрыт', true);
    renderDashboard();
  });

  document.getElementById('save-rules')?.addEventListener('click', () => {
    const c = getConfig();
    c.rulesHtml = document.getElementById('cfg-rules').value;
    saveConfig(c);
    flash('msg-rules', 'Правила сохранены', true);
  });

  function renderTickets() {
    const el = document.getElementById('admin-tickets');
    const badge = document.getElementById('ticket-badge');
    if (!el) return;
    const tickets = getTickets().slice().sort((a, b) => b.updatedAt - a.updatedAt);
    const openCount = tickets.filter(t => t.status === 'open').length;
    if (badge) {
      badge.style.display = openCount ? 'inline-block' : 'none';
      badge.textContent = openCount;
    }
    if (!tickets.length) {
      el.innerHTML = '<p style="color:var(--muted)">Обращений нет</p>';
      return;
    }
    el.innerHTML = tickets.map(t => {
      const replies = (t.replies || []).map(r => `
        <div class="ticket-reply ${r.byAdmin ? 'admin' : 'user'}">
          <strong>${escapeHtml(r.author)}${r.byAdmin ? ' · админ' : ''}</strong>
          <p>${escapeHtml(r.text)}</p>
        </div>
      `).join('');
      return `
        <div class="ticket-card">
          <div class="ticket-top">
            <strong>${escapeHtml(t.subject)}</strong>
            <span class="ticket-status ${t.status}">${t.status === 'open' ? 'Открыто' : 'Закрыто'}</span>
          </div>
          <div class="post-time">${escapeHtml(t.user)} · ${new Date(t.createdAt).toLocaleString('ru-RU')}</div>
          <p class="ticket-body">${escapeHtml(t.body)}</p>
          ${replies}
          <div class="ticket-reply-form">
            <textarea data-tid="${t.id}" rows="2" placeholder="Ответ игроку..."></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
              <button class="btn btn-primary btn-sm" type="button" data-reply="${t.id}">Ответить</button>
              <button class="btn btn-ghost btn-sm" type="button" data-close="${t.id}">Закрыть</button>
              <button class="btn btn-ghost btn-sm" type="button" data-del="${t.id}">Удалить</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    el.querySelectorAll('[data-reply]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.reply;
        const ta = el.querySelector(`textarea[data-tid="${id}"]`);
        const text = (ta?.value || '').trim();
        if (!text) return;
        const tickets = getTickets();
        const t = tickets.find(x => x.id === id);
        if (!t) return;
        const session = getSession();
        t.replies = t.replies || [];
        t.replies.push({ author: session?.username || 'shinza', text, byAdmin: true, ts: Date.now() });
        t.updatedAt = Date.now();
        saveTickets(tickets);
        renderTickets();
        renderDashboard();
      });
    });
    el.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tickets = getTickets();
        const t = tickets.find(x => x.id === btn.dataset.close);
        if (t) { t.status = 'closed'; t.updatedAt = Date.now(); saveTickets(tickets); renderTickets(); renderDashboard(); }
      });
    });
    el.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Удалить обращение?')) return;
        saveTickets(getTickets().filter(x => x.id !== btn.dataset.del));
        renderTickets();
        renderDashboard();
      });
    });
  }

  function renderPosts() {
    const el = document.getElementById('admin-posts');
    if (!el) return;
    const posts = getPosts().slice().sort((a, b) => b.ts - a.ts);
    if (!posts.length) { el.innerHTML = '<p style="color:var(--muted)">Постов нет</p>'; return; }
    el.innerHTML = posts.map(p => `
      <div class="ticket-card">
        <strong>${escapeHtml(p.author)}</strong>
        <span class="post-time">${new Date(p.ts).toLocaleString('ru-RU')}</span>
        <p>${escapeHtml(p.text)}</p>
        <button class="btn btn-ghost btn-sm" data-delpost="${p.id}">Удалить</button>
      </div>
    `).join('');
    el.querySelectorAll('[data-delpost]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Удалить пост?')) return;
        savePosts(getPosts().filter(p => p.id !== btn.dataset.delpost));
        renderPosts();
        renderDashboard();
      });
    });
  }

  function renderUsers() {
    const el = document.getElementById('users-list');
    if (!el) return;
    const users = getUsers();
    if (!users.length) { el.innerHTML = '<p style="color:var(--muted)">Пока никто не регистрировался</p>'; return; }
    el.innerHTML = users.map(u =>
      `<div class="user-row"><span>${escapeHtml(u.username)}</span><span class="post-time">${new Date(u.createdAt || 0).toLocaleDateString('ru-RU')}</span></div>`
    ).join('');
  }
})();
