(function () {
  'use strict';
  var cfg = getConfig();
  var session = getSession();

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function toast(el, msg, ok) {
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'form-msg ' + (ok ? 'ok' : 'err');
  }
  function timeStr(ts) {
    try {
      var d = new Date(ts);
      return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  /* ----- apply config ----- */
  document.querySelectorAll('#link-discord').forEach(function (a) {
    a.href = cfg.discord || '#';
  });
  var rulesEl = $('rules-content');
  if (rulesEl) rulesEl.innerHTML = cfg.rulesHtml || '';

  /* servers */
  function renderServers() {
    var list = $('servers-list');
    if (!list) return;
    var servers = (cfg.servers || []).filter(function (s) { return s.enabled !== false; });
    if (!servers.length) {
      list.innerHTML = '<p class="empty-hint">Серверы пока не добавлены. Настрой в админ-панели.</p>';
      return;
    }
    list.innerHTML = servers.map(function (s) {
      return '<div class="server-card">' +
        '<img src="' + esc(s.image || 'img/scene_chaos.webp') + '" alt="" loading="lazy" onerror="this.style.display=\'none\'" />' +
        '<div class="server-body">' +
        '<h3>' + esc(s.name) + '</h3>' +
        '<div class="server-meta">' + esc(s.map || '') + ' · ' + esc(s.ip) + ' · max ' + (s.maxPlayers || 64) + '</div>' +
        '<div class="server-actions">' +
        '<a class="btn btn-primary btn-sm" href="steam://connect/' + esc(s.ip) + '">Играть</a>' +
        '<button class="btn btn-ghost btn-sm" data-copy="' + esc(s.ip) + '">Копировать IP</button>' +
        '</div></div></div>';
    }).join('');
    list.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.onclick = function () {
        var ip = btn.getAttribute('data-copy');
        if (navigator.clipboard) navigator.clipboard.writeText(ip).catch(function () {});
        btn.textContent = 'Скопировано';
        setTimeout(function () { btn.textContent = 'Копировать IP'; }, 1200);
      };
    });
  }
  renderServers();

  /* play buttons */
  function mainConnect(e) {
    if (e) e.preventDefault();
    var s = (cfg.servers || []).find(function (x) { return x.enabled !== false; });
    if (s && s.ip) location.href = 'steam://connect/' + s.ip;
  }
  if ($('btn-play')) $('btn-play').onclick = mainConnect;
  if ($('btn-play-2')) $('btn-play-2').onclick = mainConnect;

  /* ----- session UI ----- */
  function refreshAuthUI() {
    session = getSession();
    var logged = !!(session && session.name);
    var isAdmin = !!(session && session.admin);
    $('btn-login').style.display = logged ? 'none' : '';
    $('btn-register').style.display = logged ? 'none' : '';
    $('btn-logout').style.display = logged ? '' : 'none';
    var chip = $('user-chip');
    if (chip) {
      chip.classList.toggle('show', logged);
      if (logged) {
        $('user-name').textContent = session.name;
        $('user-av').textContent = (session.name || '?').charAt(0).toUpperCase();
      }
    }
    var adm = $('btn-admin');
    if (adm) adm.classList.toggle('show', isAdmin);
  }
  refreshAuthUI();

  if ($('btn-logout')) {
    $('btn-logout').onclick = function () {
      setSession(null);
      refreshAuthUI();
    };
  }

  /* modals */
  function openModal(id) {
    var m = $(id);
    if (m) m.classList.add('open');
  }
  function closeModal(id) {
    var m = $(id);
    if (m) m.classList.remove('open');
  }
  document.querySelectorAll('.modal-overlay').forEach(function (ov) {
    ov.addEventListener('click', function (e) {
      if (e.target === ov) ov.classList.remove('open');
    });
  });
  if ($('btn-login')) $('btn-login').onclick = function () { openModal('modal-login'); };
  if ($('btn-register')) $('btn-register').onclick = function () { openModal('modal-register'); };
  if ($('switch-reg')) $('switch-reg').onclick = function () { closeModal('modal-login'); openModal('modal-register'); };
  if ($('switch-login')) $('switch-login').onclick = function () { closeModal('modal-register'); openModal('modal-login'); };

  /* register */
  if ($('do-register')) {
    $('do-register').onclick = function () {
      var name = ($('reg-user').value || '').trim();
      var p1 = $('reg-pass').value || '';
      var p2 = $('reg-pass2').value || '';
      var msg = $('msg-reg');
      if (name.length < 3) return toast(msg, 'Ник минимум 3 символа');
      if (p1.length < 4) return toast(msg, 'Пароль минимум 4 символа');
      if (p1 !== p2) return toast(msg, 'Пароли не совпадают');
      var users = getUsers();
      if (users.some(function (u) { return u.name.toLowerCase() === name.toLowerCase(); })) {
        return toast(msg, 'Такой ник уже занят');
      }
      // admin name reserved
      if (name.toLowerCase() === 'shinza') return toast(msg, 'Этот ник зарезервирован');
      users.push({ name: name, pass: p1, ts: Date.now() });
      saveUsers(users);
      setSession({ name: name, admin: false });
      toast(msg, 'Аккаунт создан', true);
      setTimeout(function () { closeModal('modal-register'); refreshAuthUI(); }, 600);
    };
  }

  /* login */
  if ($('do-login')) {
    $('do-login').onclick = function () {
      var name = ($('login-user').value || '').trim();
      var pass = $('login-pass').value || '';
      var msg = $('msg-login');
      if (!name || !pass) return toast(msg, 'Заполни поля');

      // admin
      if (window.__SBX_AUTH && window.__SBX_AUTH(name, pass)) {
        setSession({ name: 'shinza', admin: true });
        toast(msg, 'Вход как админ', true);
        setTimeout(function () { closeModal('modal-login'); refreshAuthUI(); }, 500);
        return;
      }

      var users = getUsers();
      var found = users.find(function (u) {
        return u.name.toLowerCase() === name.toLowerCase() && u.pass === pass;
      });
      if (!found) return toast(msg, 'Неверный ник или пароль');
      setSession({ name: found.name, admin: false });
      toast(msg, 'Успешный вход', true);
      setTimeout(function () { closeModal('modal-login'); refreshAuthUI(); }, 500);
    };
  }

  /* ----- windows ----- */
  function openWin(id) {
    var w = $(id);
    if (w) w.classList.add('open');
  }
  function closeWin(id) {
    var w = $(id);
    if (w) w.classList.remove('open');
  }
  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.onclick = function () { closeWin(btn.getAttribute('data-close')); };
  });
  document.querySelectorAll('.win-overlay').forEach(function (ov) {
    ov.addEventListener('click', function (e) {
      if (e.target === ov) ov.classList.remove('open');
    });
  });
  if ($('btn-open-posts')) $('btn-open-posts').onclick = function () { renderPosts(); openWin('win-posts'); };
  if ($('btn-open-chat')) $('btn-open-chat').onclick = function () { renderChat(); openWin('win-chat'); };

  /* posts */
  function renderPosts() {
    var box = $('posts-list');
    if (!box) return;
    var posts = getPosts().slice().reverse();
    if (!posts.length) {
      box.innerHTML = '<div class="empty-hint">Пока нет постов. Напиши первый!</div>';
      return;
    }
    box.innerHTML = posts.map(function (p) {
      return '<div class="post">' +
        '<div class="post-head"><div class="post-av">' + esc((p.author || '?').charAt(0).toUpperCase()) + '</div>' +
        '<div><div class="post-name">' + esc(p.author) + '</div><div class="post-time">' + esc(timeStr(p.ts)) + '</div></div></div>' +
        '<div class="post-text">' + esc(p.text) + '</div></div>';
    }).join('');
  }
  if ($('post-send')) {
    $('post-send').onclick = function () {
      session = getSession();
      if (!session || !session.name) return alert('Сначала войди в аккаунт');
      var text = ($('post-input').value || '').trim();
      if (!text) return;
      var posts = getPosts();
      posts.push({ id: Date.now().toString(36), author: session.name, text: text, ts: Date.now() });
      savePosts(posts);
      $('post-input').value = '';
      renderPosts();
    };
  }

  /* chat */
  function renderChat() {
    var box = $('chat-list');
    if (!box) return;
    var msgs = getChat();
    session = getSession();
    var me = session && session.name;
    if (!msgs.length) {
      box.innerHTML = '<div class="empty-hint">Чат пуст. Напиши первое сообщение!</div>';
      return;
    }
    box.innerHTML = msgs.map(function (m) {
      var mine = me && m.author === me;
      return '<div class="chat-msg ' + (mine ? 'me' : 'other') + '">' +
        (mine ? '' : '<div class="chat-meta">' + esc(m.author) + '</div>') +
        esc(m.text) +
        '<span class="chat-time">' + esc(timeStr(m.ts)) + '</span></div>';
    }).join('');
    box.scrollTop = box.scrollHeight;
  }
  function sendChat() {
    session = getSession();
    if (!session || !session.name) return alert('Сначала войди в аккаунт');
    var text = ($('chat-input').value || '').trim();
    if (!text) return;
    var msgs = getChat();
    msgs.push({ author: session.name, text: text, ts: Date.now() });
    saveChat(msgs);
    $('chat-input').value = '';
    renderChat();
  }
  if ($('chat-send')) $('chat-send').onclick = sendChat;
  if ($('chat-input')) {
    $('chat-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendChat(); }
    });
  }

  /* gallery lightbox */
  var lb = $('lightbox');
  var lbImg = $('lightbox-img');
  document.querySelectorAll('.gallery-grid img').forEach(function (img) {
    img.onclick = function () {
      if (!lb || !lbImg) return;
      lbImg.src = img.getAttribute('data-full') || img.src;
      lb.classList.add('open');
    };
  });
  if (lb) lb.onclick = function () { lb.classList.remove('open'); };

  /* weak source protection (cosmetic only) */
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'F12') e.preventDefault();
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) e.preventDefault();
    if (e.ctrlKey && (e.key === 'u' || e.key === 'U')) e.preventDefault();
  });
})();
