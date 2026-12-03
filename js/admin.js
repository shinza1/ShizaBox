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
    panelView.style.display = 'grid';
    loadForm();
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
      setTimeout(showPanel, 400);
    } else {
      msg.className = 'form-msg error';
      msg.textContent = 'Неверный логин или пароль';
    }
  });

  document.getElementById('admin-logout')?.addEventListener('click', e => {
    e.preventDefault();
    setSession(null);
    showLogin();
  });

  // Sections
  document.querySelectorAll('.admin-nav a[data-section]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const sec = a.dataset.section;
      document.querySelectorAll('.admin-nav a[data-section]').forEach(x => x.classList.remove('active'));
      a.classList.add('active');
      document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
      const el = document.getElementById('sec-' + sec);
      if (el) el.style.display = 'block';
      const titles = { links: 'Ссылки', servers: 'Серверы', rules: 'Правила', users: 'Пользователи' };
      document.getElementById('section-title').textContent = titles[sec] || '';
      if (sec === 'users') renderUsers();
    });
  });

  function loadForm() {
    const c = getConfig();
    document.getElementById('cfg-discord').value = c.discord || '';
    document.getElementById('cfg-sitename').value = c.siteName || 'ShizaBox';
    document.getElementById('cfg-rules').value = c.rulesHtml || '';

    const s = (c.servers && c.servers[0]) || {};
    document.getElementById('srv-name').value = s.name || '';
    document.getElementById('srv-ip').value = s.ip || '';
    document.getElementById('srv-map').value = s.map || '';
    document.getElementById('srv-max').value = s.maxPlayers || 64;
    document.getElementById('srv-img').value = s.image || 'img/scene_chaos.webp';
  }

  function flash(id, text, ok) {
    const el = document.getElementById(id);
    if (!el) return;
    el.className = 'form-msg ' + (ok ? 'ok' : 'error');
    el.textContent = text;
    setTimeout(() => { el.textContent = ''; }, 2500);
  }

  document.getElementById('save-links')?.addEventListener('click', () => {
    const c = getConfig();
    c.discord = document.getElementById('cfg-discord').value.trim();
    c.siteName = document.getElementById('cfg-sitename').value.trim() || 'ShizaBox';
    saveConfig(c);
    flash('msg-links', 'Сохранено', true);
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
      enabled: true
    }];
    saveConfig(c);
    flash('msg-servers', 'Сервер сохранён', true);
  });

  document.getElementById('save-rules')?.addEventListener('click', () => {
    const c = getConfig();
    c.rulesHtml = document.getElementById('cfg-rules').value;
    saveConfig(c);
    flash('msg-rules', 'Правила сохранены', true);
  });

  function renderUsers() {
    const box = document.getElementById('users-list');
    const users = getUsers();
    if (!users.length) {
      box.innerHTML = '<p>Пока никто не регистрировался.</p>';
      return;
    }
    box.innerHTML = '<ul style="list-style:none;padding:0">' + users.map(u =>
      `<li style="padding:8px 0;border-bottom:1px solid var(--border)">
        <strong style="color:var(--text)">${escapeHtml(u.username)}</strong>
        <span style="font-size:0.85rem"> · ${new Date(u.createdAt).toLocaleString('ru')}</span>
      </li>`
    ).join('') + '</ul>';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
})();
