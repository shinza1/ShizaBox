(function () {
  const cfg = getConfig();

  function showView(name) {
    document.querySelectorAll('.kit-view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    document.querySelectorAll('.kit-item[data-view]').forEach(b => {
      b.classList.toggle('active', b.dataset.view === name);
    });
    location.hash = name;
    if (name === 'feed') renderFeed();
    if (name === 'support') renderMyTickets();
  }

  document.querySelectorAll('.kit-item[data-view]').forEach(b => {
    b.addEventListener('click', () => showView(b.dataset.view));
  });

  const hash = (location.hash || '#feed').replace('#', '');
  showView(hash === 'support' ? 'support' : 'feed');

  // Auth modal
  const modal = document.getElementById('modal-auth');
  function openAuth(tab) {
    modal.classList.add('open');
    switchTab(tab || 'login');
  }
  function closeAuth() { modal.classList.remove('open'); }
  function switchTab(name) {
    modal.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    document.getElementById('form-login').style.display = name === 'login' ? 'block' : 'none';
    document.getElementById('form-register').style.display = name === 'register' ? 'block' : 'none';
  }
  modal?.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeAuth));
  modal?.addEventListener('click', e => { if (e.target === modal) closeAuth(); });
  modal?.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));
  document.getElementById('kit-login')?.addEventListener('click', () => openAuth('login'));
  document.getElementById('support-login-btn')?.addEventListener('click', () => openAuth('login'));

  document.getElementById('form-register')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    const password2 = String(fd.get('password2') || '');
    const msg = document.getElementById('register-msg');
    if (password !== password2) { msg.className = 'form-msg error'; msg.textContent = 'Пароли не совпадают'; return; }
    if (username.length < 3) { msg.className = 'form-msg error'; msg.textContent = 'Короткий ник'; return; }
    const users = getUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      msg.className = 'form-msg error'; msg.textContent = 'Ник занят'; return;
    }
    if (username.toLowerCase() === (cfg.admin?.username || 'shinza').toLowerCase()) {
      msg.className = 'form-msg error'; msg.textContent = 'Ник зарезервирован'; return;
    }
    users.push({ username, password, createdAt: Date.now() });
    saveUsers(users);
    setSession({ username, role: 'user' });
    msg.className = 'form-msg ok'; msg.textContent = 'Готово';
    updateAuthUI();
    setTimeout(closeAuth, 500);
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
      msg.className = 'form-msg ok'; msg.textContent = 'Админ';
      updateAuthUI();
      setTimeout(closeAuth, 400);
      return;
    }
    const found = getUsers().find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (!found) { msg.className = 'form-msg error'; msg.textContent = 'Неверный ник или пароль'; return; }
    setSession({ username: found.username, role: 'user' });
    msg.className = 'form-msg ok'; msg.textContent = 'Ок';
    updateAuthUI();
    setTimeout(closeAuth, 400);
  });

  function updateAuthUI() {
    const session = getSession();
    const userEl = document.getElementById('kit-user');
    const loginBtn = document.getElementById('kit-login');
    const adminLink = document.getElementById('kit-admin');
    const compose = document.getElementById('feed-compose');
    const needLogin = document.getElementById('support-need-login');
    const supportApp = document.getElementById('support-app');

    if (session) {
      if (userEl) userEl.textContent = session.username + (session.role === 'admin' ? ' · админ' : '');
      if (loginBtn) {
        loginBtn.textContent = 'Выйти';
        loginBtn.onclick = () => { setSession(null); updateAuthUI(); };
      }
      if (adminLink) adminLink.style.display = session.role === 'admin' ? 'flex' : 'none';
      if (compose) compose.style.display = 'block';
      if (needLogin) needLogin.style.display = 'none';
      if (supportApp) supportApp.style.display = 'block';
    } else {
      if (userEl) userEl.textContent = 'Гость';
      if (loginBtn) {
        loginBtn.textContent = 'Войти';
        loginBtn.onclick = () => openAuth('login');
      }
      if (adminLink) adminLink.style.display = 'none';
      if (compose) compose.style.display = 'none';
      if (needLogin) needLogin.style.display = 'block';
      if (supportApp) supportApp.style.display = 'none';
    }
    renderFeed();
    renderMyTickets();
  }

  function renderFeed() {
    const el = document.getElementById('feed-list');
    const empty = document.getElementById('feed-empty');
    if (!el) return;
    const q = (document.getElementById('feed-search')?.value || '').toLowerCase().trim();
    let posts = getPosts().slice().sort((a, b) => b.ts - a.ts);
    if (q) posts = posts.filter(p => p.text.toLowerCase().includes(q) || p.author.toLowerCase().includes(q));
    if (!posts.length) {
      el.innerHTML = '';
      if (empty) empty.style.display = 'block';
      return;
    }
    if (empty) empty.style.display = 'none';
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

  document.getElementById('feed-search')?.addEventListener('input', renderFeed);
  document.getElementById('feed-submit')?.addEventListener('click', () => {
    const session = getSession();
    if (!session) return openAuth('login');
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
        </div>
      `).join('');
      const replyBox = session.role === 'admin' ? `
        <div class="ticket-reply-form">
          <textarea data-tid="${t.id}" rows="2" placeholder="Ответ..."></textarea>
          <button class="btn btn-primary btn-sm" type="button" data-reply="${t.id}">Ответить</button>
        </div>` : '';
      return `
        <div class="ticket-card">
          <div class="ticket-top">
            <strong>${escapeHtml(t.subject)}</strong>
            <span class="ticket-status ${t.status}">${t.status === 'open' ? 'Открыто' : 'Закрыто'}</span>
          </div>
          <div class="post-time">${escapeHtml(t.user)} · ${new Date(t.createdAt).toLocaleString('ru-RU')}</div>
          <p class="ticket-body">${escapeHtml(t.body)}</p>
          ${replies}${replyBox}
        </div>`;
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
    if (!session) return openAuth('login');
    const fd = new FormData(e.target);
    const subject = String(fd.get('subject') || '').trim();
    const body = String(fd.get('body') || '').trim();
    const msg = document.getElementById('support-msg');
    if (!subject || !body) return;
    const tickets = getTickets();
    tickets.push({
      id: uid(), user: session.username, subject, body,
      status: 'open', replies: [], createdAt: Date.now(), updatedAt: Date.now()
    });
    saveTickets(tickets);
    e.target.reset();
    msg.className = 'form-msg ok';
    msg.textContent = 'Отправлено';
    renderMyTickets();
  });

  updateAuthUI();
})();
