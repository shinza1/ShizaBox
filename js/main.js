(function () {
  const cfg = getConfig();

  ['link-discord', 'link-discord-hero'].forEach(id => {
    const a = document.getElementById(id);
    if (a) a.href = cfg.discord || '#';
  });

  const rulesEl = document.getElementById('rules-content');
  if (rulesEl && cfg.rulesHtml) rulesEl.innerHTML = cfg.rulesHtml;

  // Servers: always show, Online/Offline by enabled flag
  const list = document.getElementById('servers-list');
  if (list) {
    const servers = cfg.servers || [];
    if (!servers.length) {
      list.innerHTML = '<p style="color:var(--muted)">Серверы пока не добавлены.</p>';
    } else {
      list.innerHTML = servers.map(s => {
        const on = s.enabled !== false;
        return `
        <div class="server-card ${on ? '' : 'is-offline'}">
          <div class="server-card-img">
            <img src="${escapeHtml(s.image || 'img/scene_chaos.webp')}" alt="" />
          </div>
          <div class="server-card-body">
            <div class="server-status ${on ? 'on' : 'off'}">${on ? 'Онлайн' : 'Оффлайн'}</div>
            <h3>${escapeHtml(s.name)}</h3>
            <div class="server-meta">${escapeHtml(s.map || '')} · до ${s.maxPlayers || 64} игроков</div>
            <div class="server-actions">
              ${on
                ? `<a class="btn btn-primary" href="steam://connect/${escapeHtml(s.ip)}">Подключиться</a>
                   <button class="btn btn-ghost" type="button" data-copy="${escapeHtml(s.ip)}">Копировать IP</button>`
                : `<button class="btn btn-ghost" type="button" disabled>Сервер выключен</button>
                   <button class="btn btn-ghost" type="button" data-copy="${escapeHtml(s.ip)}">Копировать IP</button>`
              }
            </div>
          </div>
        </div>`;
      }).join('');
    }
    list.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        navigator.clipboard.writeText(btn.dataset.copy).then(() => {
          const t = btn.textContent;
          btn.textContent = 'Скопировано!';
          setTimeout(() => btn.textContent = t, 1500);
        });
      });
    });
  }

  const firstEnabled = (cfg.servers || []).find(s => s.enabled !== false);
  const firstIp = (firstEnabled && firstEnabled.ip) || '127.0.0.1:27015';
  ['btn-play', 'btn-play-bottom'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (firstEnabled) el.href = 'steam://connect/' + firstIp;
      else {
        el.href = '#servers';
        el.addEventListener('click', e => {
          e.preventDefault();
          alert('Сервер временно выключен.');
        });
      }
    }
  });

  // Modals helpers
  function openOverlay(id) {
    document.getElementById(id)?.classList.add('open');
  }
  function closeOverlay(el) {
    el?.classList.remove('open');
  }

  document.querySelectorAll('.modal-overlay').forEach(ov => {
    ov.addEventListener('click', e => {
      if (e.target === ov) closeOverlay(ov);
    });
    ov.querySelectorAll('[data-close]').forEach(b => {
      b.addEventListener('click', () => closeOverlay(ov));
    });
  });

  function openApp(hash) {
    const url = 'app.html#' + hash;
    const w = window.open(url, 'shizabox_app', 'width=1200,height=800,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');
    if (!w || w.closed || typeof w.closed === 'undefined') {
      // popup blocked → same tab
      location.href = url;
    } else {
      try { w.focus(); } catch (e) {}
    }
  }
  document.getElementById('btn-open-feed')?.addEventListener('click', () => openApp('feed'));
  document.getElementById('btn-open-support')?.addEventListener('click', () => openApp('support'));

  // Mobile nav
  const nav = document.getElementById('main-nav');
  const burger = document.getElementById('burger');
  const backdrop = document.getElementById('nav-backdrop');
  function closeNav() {
    nav?.classList.remove('open');
    backdrop?.classList.remove('open');
  }
  burger?.addEventListener('click', () => {
    nav?.classList.toggle('open');
    backdrop?.classList.toggle('open');
  });
  backdrop?.addEventListener('click', closeNav);
  nav?.querySelectorAll('a,button').forEach(el => el.addEventListener('click', closeNav));

  // Auth
  const modal = document.getElementById('modal-auth');
  const btnLogin = document.getElementById('btn-login');
  const btnRegister = document.getElementById('btn-register');
  const btnAdmin = document.getElementById('btn-admin');

  function openModal(tab) {
    openOverlay('modal-auth');
    switchTab(tab || 'login');
  }
  function switchTab(name) {
    modal.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    document.getElementById('form-login').style.display = name === 'login' ? 'block' : 'none';
    document.getElementById('form-register').style.display = name === 'register' ? 'block' : 'none';
  }

  btnLogin?.addEventListener('click', () => openModal('login'));
  btnRegister?.addEventListener('click', () => openModal('register'));
  document.getElementById('support-login-btn')?.addEventListener('click', () => openModal('login'));
  modal?.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

  document.getElementById('form-register')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    const password2 = String(fd.get('password2') || '');
    const msg = document.getElementById('register-msg');
    if (password !== password2) { msg.className = 'form-msg error'; msg.textContent = 'Пароли не совпадают'; return; }
    if (username.length < 3) { msg.className = 'form-msg error'; msg.textContent = 'Ник слишком короткий'; return; }
    const users = getUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      msg.className = 'form-msg error'; msg.textContent = 'Такой ник уже занят'; return;
    }
    if (username.toLowerCase() === (cfg.admin?.username || 'shinza').toLowerCase()) {
      msg.className = 'form-msg error'; msg.textContent = 'Этот ник зарезервирован'; return;
    }
    users.push({ username, password, createdAt: Date.now() });
    saveUsers(users);
    setSession({ username, role: 'user' });
    msg.className = 'form-msg ok'; msg.textContent = 'Аккаунт создан!';
    updateAuthUI();
    setTimeout(() => closeOverlay(modal), 600);
  });

  document.getElementById('form-login')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    const msg = document.getElementById('login-msg');
    if (
      username.toLowerCase() === (cfg.admin?.username || 'shinza').toLowerCase() &&
      password === (cfg.admin?.password || '210583')
    ) {
      setSession({ username, role: 'admin' });
      msg.className = 'form-msg ok'; msg.textContent = 'Вход как админ';
      updateAuthUI();
      setTimeout(() => closeOverlay(modal), 400);
      return;
    }
    const users = getUsers();
    const found = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (!found) { msg.className = 'form-msg error'; msg.textContent = 'Неверный ник или пароль'; return; }
    setSession({ username: found.username, role: 'user' });
    msg.className = 'form-msg ok'; msg.textContent = 'Успешный вход';
    updateAuthUI();
    setTimeout(() => closeOverlay(modal), 400);
  });

  function updateAuthUI() {
    const session = getSession();
    const compose = document.getElementById('feed-compose');
    const needLogin = document.getElementById('support-need-login');
    const supportApp = document.getElementById('support-app');

    if (session) {
      if (btnLogin) {
        btnLogin.textContent = session.username;
        btnLogin.onclick = () => {
          if (confirm('Выйти из аккаунта?')) {
            setSession(null);
            updateAuthUI();
          }
        };
      }
      if (btnRegister) btnRegister.style.display = 'none';
      if (btnAdmin) btnAdmin.style.display = session.role === 'admin' ? 'inline-flex' : 'none';
      if (compose) compose.style.display = 'block';
      if (needLogin) needLogin.style.display = 'none';
      if (supportApp) supportApp.style.display = 'block';
    } else {
      if (btnLogin) {
        btnLogin.textContent = 'Войти';
        btnLogin.onclick = () => openModal('login');
      }
      if (btnRegister) btnRegister.style.display = '';
      if (btnAdmin) btnAdmin.style.display = 'none';
      if (compose) compose.style.display = 'none';
      if (needLogin) needLogin.style.display = 'block';
      if (supportApp) supportApp.style.display = 'none';
    }
    renderFeed();
    renderMyTickets();
  }

  function renderFeed() {
    const el = document.getElementById('feed-list');
    if (!el) return;
    const posts = getPosts().slice().sort((a, b) => b.ts - a.ts);
    if (!posts.length) {
      el.innerHTML = '<p class="empty-hint">Пока нет постов.</p>';
      return;
    }
    el.innerHTML = posts.map(p => `
      <article class="post-card">
        <div class="post-head">
          <img src="img/emotes/poggers.gif" class="post-avatar" alt="" />
          <div>
            <strong>${escapeHtml(p.author)}</strong>
            <span class="post-time">${new Date(p.ts).toLocaleString('ru-RU')}</span>
          </div>
        </div>
        <div class="post-body">${escapeHtml(p.text)}</div>
      </article>
    `).join('');
  }

  document.getElementById('feed-submit')?.addEventListener('click', () => {
    const session = getSession();
    if (!session) return openModal('login');
    const ta = document.getElementById('feed-text');
    const text = (ta?.value || '').trim();
    if (!text) return;
    const posts = getPosts();
    posts.push({ id: uid(), author: session.username, text, ts: Date.now() });
    savePosts(posts);
    ta.value = '';
    renderFeed();
  });

  function renderMyTickets() {
    const el = document.getElementById('support-tickets');
    if (!el) return;
    const session = getSession();
    if (!session) { el.innerHTML = ''; return; }
    const tickets = getTickets()
      .filter(t => session.role === 'admin' || t.user === session.username)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    if (!tickets.length) {
      el.innerHTML = '<p class="empty-hint">Обращений пока нет.</p>';
      return;
    }
    el.innerHTML = tickets.map(t => {
      const replies = (t.replies || []).map(r => `
        <div class="ticket-reply ${r.byAdmin ? 'admin' : 'user'}">
          <strong>${escapeHtml(r.author)}${r.byAdmin ? ' · админ' : ''}</strong>
          <p>${escapeHtml(r.text)}</p>
          <span class="post-time">${new Date(r.ts).toLocaleString('ru-RU')}</span>
        </div>
      `).join('');
      const replyBox = session.role === 'admin' ? `
        <div class="ticket-reply-form">
          <textarea data-tid="${t.id}" rows="2" placeholder="Ответ админа..."></textarea>
          <button class="btn btn-primary btn-sm" type="button" data-reply="${t.id}">Ответить</button>
        </div>
      ` : '';
      return `
        <div class="ticket-card">
          <div class="ticket-top">
            <strong>${escapeHtml(t.subject)}</strong>
            <span class="ticket-status ${t.status}">${t.status === 'open' ? 'Открыто' : 'Закрыто'}</span>
          </div>
          <div class="post-time">${escapeHtml(t.user)} · ${new Date(t.createdAt).toLocaleString('ru-RU')}</div>
          <p class="ticket-body">${escapeHtml(t.body)}</p>
          ${replies}
          ${replyBox}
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
        t.replies = t.replies || [];
        t.replies.push({ author: session.username, text, byAdmin: true, ts: Date.now() });
        t.updatedAt = Date.now();
        saveTickets(tickets);
        renderMyTickets();
      });
    });
  }

  document.getElementById('support-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const session = getSession();
    if (!session) return openModal('login');
    const fd = new FormData(e.target);
    const subject = String(fd.get('subject') || '').trim();
    const body = String(fd.get('body') || '').trim();
    const msg = document.getElementById('support-msg');
    if (!subject || !body) return;
    const tickets = getTickets();
    tickets.push({
      id: uid(),
      user: session.username,
      subject,
      body,
      status: 'open',
      replies: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    });
    saveTickets(tickets);
    e.target.reset();
    msg.className = 'form-msg ok';
    msg.textContent = 'Обращение отправлено.';
    renderMyTickets();
  });

  updateAuthUI();
})();
