(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function tryLogin(u, p) {
    u = String(u || '').trim().toLowerCase();
    p = String(p || '');
    // direct check + function
    if (u === 'shinza' && p === '210583') return true;
    if (typeof window.__SBX_AUTH === 'function' && window.__SBX_AUTH(u, p)) return true;
    return false;
  }

  function enterPanel() {
    setSession({ name: 'shinza', avatar: '', admin: true });
    $('gate').classList.add('hidden');
    $('panel').style.display = 'flex';
    boot();
  }

  var session = getSession();
  if (session && session.admin) {
    $('gate').classList.add('hidden');
    $('panel').style.display = 'flex';
    boot();
  }

  function doGateLogin() {
    var u = ($('gate-user').value || '').trim();
    var p = $('gate-pass').value || '';
    if (tryLogin(u, p)) {
      enterPanel();
    } else {
      $('gate-msg').textContent = 'Неверный логин или пароль';
      $('gate-msg').className = 'form-msg err';
    }
  }

  $('gate-go').onclick = doGateLogin;
  ['gate-user', 'gate-pass'].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); doGateLogin(); }
    });
  });

  function boot() {
    var cfg = getConfig();

    document.querySelectorAll('.admin-nav button').forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll('.admin-nav button').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        ['dash', 'links', 'servers', 'rules', 'users', 'content'].forEach(function (id) {
          var el = $('sec-' + id);
          if (el) el.style.display = btn.getAttribute('data-sec') === id ? '' : 'none';
        });
        if (btn.getAttribute('data-sec') === 'content') renderContent();
        if (btn.getAttribute('data-sec') === 'users') renderUsers();
        if (btn.getAttribute('data-sec') === 'dash') renderDash();
      };
    });

    $('cfg-discord').value = cfg.discord || '';
    $('cfg-name').value = cfg.siteName || 'ShizaBox';
    $('cfg-rules').value = cfg.rulesHtml || '';
    renderServerEditor(cfg.servers || []);
    renderDash();
    renderUsers();
    renderContent();

    $('save-links').onclick = function () {
      cfg = getConfig();
      cfg.discord = $('cfg-discord').value.trim();
      cfg.siteName = $('cfg-name').value.trim() || 'ShizaBox';
      saveConfig(cfg);
      $('msg-links').textContent = 'Сохранено';
      $('msg-links').className = 'form-msg ok';
    };

    $('save-rules').onclick = function () {
      cfg = getConfig();
      cfg.rulesHtml = $('cfg-rules').value;
      saveConfig(cfg);
      $('msg-rules').textContent = 'Сохранено';
      $('msg-rules').className = 'form-msg ok';
    };

    $('add-server').onclick = function () {
      var html = serverRowHtml({
        id: 's' + Date.now().toString(36),
        name: 'Новый сервер',
        ip: '127.0.0.1:27015',
        map: 'gm_construct',
        maxPlayers: 64,
        image: 'img/scene_chaos.webp',
        enabled: true
      });
      $('servers-editor').insertAdjacentHTML('beforeend', html);
      bindServerRemoves();
    };

    $('save-servers').onclick = function () {
      var servers = [];
      document.querySelectorAll('#servers-editor .server-row').forEach(function (row) {
        servers.push({
          id: row.querySelector('[data-f=id]').value || ('s' + Date.now()),
          name: row.querySelector('[data-f=name]').value,
          ip: row.querySelector('[data-f=ip]').value,
          map: row.querySelector('[data-f=map]').value,
          maxPlayers: parseInt(row.querySelector('[data-f=max]').value, 10) || 64,
          image: row.querySelector('[data-f=image]').value || 'img/scene_chaos.webp',
          enabled: row.querySelector('[data-f=enabled]').checked
        });
      });
      cfg = getConfig();
      cfg.servers = servers;
      saveConfig(cfg);
      $('msg-servers').textContent = 'Серверы сохранены';
      $('msg-servers').className = 'form-msg ok';
    };

    if ($('clear-posts')) {
      $('clear-posts').onclick = function () {
        if (confirm('Удалить все посты?')) { savePosts([]); renderDash(); renderContent(); }
      };
    }
    if ($('clear-chat')) {
      $('clear-chat').onclick = function () {
        if (confirm('Очистить чат?')) { saveChat([]); renderDash(); renderContent(); }
      };
    }
  }

  function serverRowHtml(s) {
    return '<div class="server-row">' +
      '<input type="hidden" data-f="id" value="' + esc(s.id || '') + '" />' +
      '<div class="field"><label>Название</label><input data-f="name" value="' + esc(s.name || '') + '" /></div>' +
      '<div class="field"><label>IP:PORT</label><input data-f="ip" value="' + esc(s.ip || '') + '" /></div>' +
      '<div class="field"><label>Карта</label><input data-f="map" value="' + esc(s.map || '') + '" /></div>' +
      '<div class="field"><label>Слоты</label><input data-f="max" type="number" value="' + (s.maxPlayers || 64) + '" /></div>' +
      '<div class="field full"><label>Картинка (путь)</label><input data-f="image" value="' + esc(s.image || '') + '" /></div>' +
      '<div class="full" style="display:flex;justify-content:space-between;align-items:center">' +
      '<label style="font-size:0.85rem;color:var(--muted)"><input type="checkbox" data-f="enabled" ' + (s.enabled !== false ? 'checked' : '') + ' /> Включён</label>' +
      '<button type="button" class="btn btn-danger btn-sm rm-server">Удалить</button>' +
      '</div></div>';
  }

  function renderServerEditor(servers) {
    $('servers-editor').innerHTML = (servers || []).map(serverRowHtml).join('');
    bindServerRemoves();
  }

  function bindServerRemoves() {
    document.querySelectorAll('.rm-server').forEach(function (btn) {
      btn.onclick = function () { btn.closest('.server-row').remove(); };
    });
  }

  function renderDash() {
    $('st-users').textContent = getUsers().length;
    $('st-posts').textContent = getPosts().length;
    $('st-chat').textContent = getChat().length;
  }

  function renderUsers() {
    var users = getUsers();
    if (!users.length) {
      $('users-list').innerHTML = '<p style="color:var(--muted)">Пока нет зарегистрированных</p>';
      return;
    }
    $('users-list').innerHTML = users.map(function (u) {
      return '<div class="user-row"><span><strong>' + esc(u.name) + '</strong></span>' +
        '<span style="color:var(--muted);font-size:0.8rem">' + new Date(u.ts || 0).toLocaleString('ru-RU') + '</span></div>';
    }).join('');
  }

  function renderContent() {
    var posts = getPosts().slice().reverse().slice(0, 30);
    $('admin-posts').innerHTML = posts.length
      ? posts.map(function (p) {
          return '<div class="user-row"><div><strong>' + esc(p.author) + '</strong>: ' + esc(p.text).slice(0, 120) + '</div></div>';
        }).join('')
      : '<p style="color:var(--muted)">Нет постов</p>';

    var chat = getChat().slice().reverse().slice(0, 40);
    $('admin-chat').innerHTML = chat.length
      ? chat.map(function (m) {
          return '<div class="user-row"><div><strong>' + esc(m.author) + '</strong>: ' + esc(m.text).slice(0, 120) + '</div></div>';
        }).join('')
      : '<p style="color:var(--muted)">Чат пуст</p>';
  }
})();
