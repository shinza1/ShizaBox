(function () {
  const cfg = getConfig();

  // Apply dynamic links
  const discordLinks = document.querySelectorAll('#link-discord');
  discordLinks.forEach(a => {
    a.href = cfg.discord || '#';
  });

  // Rules content
  const rulesEl = document.getElementById('rules-content');
  if (rulesEl && cfg.rulesHtml) {
    rulesEl.innerHTML = cfg.rulesHtml;
  }

  // Servers
  const list = document.getElementById('servers-list');
  if (list) {
    const servers = (cfg.servers || []).filter(s => s.enabled !== false);
    if (!servers.length) {
      list.innerHTML = '<p style="color:var(--muted)">Серверы пока не добавлены.</p>';
    } else {
      list.innerHTML = servers.map(s => `
        <div class="server-card">
          <div class="server-card-img">
            <img src="${s.image || 'img/scene_chaos.webp'}" alt="${escapeHtml(s.name)}" />
          </div>
          <div class="server-card-body">
            <div class="server-status">Онлайн</div>
            <h3>${escapeHtml(s.name)}</h3>
            <div class="server-meta">${escapeHtml(s.map || '')} · до ${s.maxPlayers || 64} игроков</div>
            <div class="server-actions">
              <a class="btn btn-primary" href="steam://connect/${escapeHtml(s.ip)}">Подключиться</a>
              <button class="btn btn-ghost" data-copy="${escapeHtml(s.ip)}">Копировать IP</button>
            </div>
          </div>
        </div>
      `).join('');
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

  // Play buttons → first server
  const firstIp = (cfg.servers && cfg.servers[0] && cfg.servers[0].ip) || '127.0.0.1:27015';
  ['btn-play', 'btn-play-bottom'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.href = 'steam://connect/' + firstIp;
  });

  // Auth UI
  const modal = document.getElementById('modal-auth');
  const btnLogin = document.getElementById('btn-login');
  const btnRegister = document.getElementById('btn-register');
  const btnAdmin = document.getElementById('btn-admin');

  function openModal(tab) {
    if (!modal) return;
    modal.classList.add('open');
    switchTab(tab || 'login');
  }
  function closeModal() {
    if (modal) modal.classList.remove('open');
  }

  function switchTab(name) {
    modal.querySelectorAll('.tab').forEach(t => {
      t.classList.toggle('active', t.dataset.tab === name);
    });
    document.getElementById('form-login').style.display = name === 'login' ? 'block' : 'none';
    document.getElementById('form-register').style.display = name === 'register' ? 'block' : 'none';
  }

  if (btnLogin) btnLogin.addEventListener('click', () => openModal('login'));
  if (btnRegister) btnRegister.addEventListener('click', () => openModal('register'));
  modal?.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModal));
  modal?.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  modal?.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => switchTab(t.dataset.tab));
  });

  // Register
  document.getElementById('form-register')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    const password2 = String(fd.get('password2') || '');
    const msg = document.getElementById('register-msg');

    if (password !== password2) {
      msg.className = 'form-msg error';
      msg.textContent = 'Пароли не совпадают';
      return;
    }
    if (username.length < 3) {
      msg.className = 'form-msg error';
      msg.textContent = 'Ник слишком короткий';
      return;
    }

    const users = getUsers();
    if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      msg.className = 'form-msg error';
      msg.textContent = 'Такой ник уже занят';
      return;
    }
    // Block registering as admin name
    if (username.toLowerCase() === (cfg.admin?.username || 'shinza').toLowerCase()) {
      msg.className = 'form-msg error';
      msg.textContent = 'Этот ник зарезервирован';
      return;
    }

    users.push({ username, password, createdAt: Date.now() });
    saveUsers(users);
    setSession({ username, role: 'user' });
    msg.className = 'form-msg ok';
    msg.textContent = 'Аккаунт создан!';
    updateAuthUI();
    setTimeout(closeModal, 800);
  });

  // Login
  document.getElementById('form-login')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const username = String(fd.get('username') || '').trim();
    const password = String(fd.get('password') || '');
    const msg = document.getElementById('login-msg');

    // Admin check
    if (
      username.toLowerCase() === (cfg.admin?.username || 'shinza').toLowerCase() &&
      password === (cfg.admin?.password || '210583')
    ) {
      setSession({ username, role: 'admin' });
      msg.className = 'form-msg ok';
      msg.textContent = 'Вход как админ';
      updateAuthUI();
      setTimeout(() => { closeModal(); location.href = 'admin/index.html'; }, 600);
      return;
    }

    const users = getUsers();
    const found = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (!found) {
      msg.className = 'form-msg error';
      msg.textContent = 'Неверный ник или пароль';
      return;
    }
    setSession({ username: found.username, role: 'user' });
    msg.className = 'form-msg ok';
    msg.textContent = 'Успешный вход';
    updateAuthUI();
    setTimeout(closeModal, 600);
  });

  function updateAuthUI() {
    const session = getSession();
    if (!btnLogin || !btnRegister) return;
    if (session) {
      btnLogin.textContent = session.username;
      btnLogin.onclick = () => {
        if (confirm('Выйти из аккаунта?')) {
          setSession(null);
          updateAuthUI();
        }
      };
      btnRegister.style.display = 'none';
      if (btnAdmin) btnAdmin.style.display = session.role === 'admin' ? 'inline-flex' : 'none';
    } else {
      btnLogin.textContent = 'Войти';
      btnLogin.onclick = () => openModal('login');
      btnRegister.style.display = '';
      if (btnAdmin) btnAdmin.style.display = 'none';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  updateAuthUI();
})();
