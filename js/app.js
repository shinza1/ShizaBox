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
      return new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function avHTML(name, avatar, sizeClass) {
    var ch = (name || '?').charAt(0).toUpperCase();
    if (avatar) {
      return '<div class="' + (sizeClass || 'post-av') + '"><img src="' + esc(avatar) + '" alt="" onerror="this.parentNode.textContent=\'' + ch + '\'"></div>';
    }
    return '<div class="' + (sizeClass || 'post-av') + '">' + esc(ch) + '</div>';
  }

  /* config */
  document.querySelectorAll('#link-discord').forEach(function (a) {
    a.href = cfg.discord || '#';
  });
  if ($('rules-content')) $('rules-content').innerHTML = cfg.rulesHtml || '';

  /* servers */
  function renderServers() {
    var list = $('servers-list');
    if (!list) return;
    var servers = (cfg.servers || []).filter(function (s) { return s.enabled !== false; });
    if (!servers.length) {
      list.innerHTML = '<p class="empty-hint">Серверы не добавлены. Настрой в админке.</p>';
      return;
    }
    list.innerHTML = servers.map(function (s) {
      return '<div class="server-card">' +
        '<img src="' + esc(s.image || 'img/scene_chaos.webp') + '" alt="" loading="lazy" onerror="this.style.display=\'none\'" />' +
        '<div class="server-body"><h3>' + esc(s.name) + '</h3>' +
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

  function mainConnect(e) {
    if (e) e.preventDefault();
    var s = (cfg.servers || []).find(function (x) { return x.enabled !== false; });
    if (s && s.ip) location.href = 'steam://connect/' + s.ip;
  }
  if ($('btn-play')) $('btn-play').onclick = mainConnect;
  if ($('btn-play-2')) $('btn-play-2').onclick = mainConnect;

  /* auth UI */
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
        var av = $('user-av');
        if (session.avatar) {
          av.innerHTML = '<img src="' + esc(session.avatar) + '" alt="" onerror="this.remove();this.parentNode.textContent=\'' + esc(session.name.charAt(0).toUpperCase()) + '\'">';
        } else {
          av.textContent = (session.name || '?').charAt(0).toUpperCase();
        }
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
  function openModal(id) { var m = $(id); if (m) m.classList.add('open'); }
  function closeModal(id) { var m = $(id); if (m) m.classList.remove('open'); }
  document.querySelectorAll('.modal-overlay').forEach(function (ov) {
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('open'); });
  });
  if ($('btn-login')) $('btn-login').onclick = function () { openModal('modal-login'); };
  if ($('btn-register')) $('btn-register').onclick = function () { openModal('modal-register'); };
  if ($('switch-reg')) $('switch-reg').onclick = function () { closeModal('modal-login'); openModal('modal-register'); };
  if ($('switch-login')) $('switch-login').onclick = function () { closeModal('modal-register'); openModal('modal-login'); };

  /* click nick → profile */
  if ($('user-chip')) {
    $('user-chip').onclick = function () {
      session = getSession();
      if (!session || !session.name) return;
      $('prof-name').value = session.name || '';
      $('prof-avatar').value = session.avatar || '';
      $('prof-file').value = '';
      updateProfPreview(session.name, session.avatar);
      openModal('modal-profile');
    };
  }

  function updateProfPreview(name, avatar) {
    var letter = $('prof-av-preview');
    var img = $('prof-av-img');
    if (avatar) {
      letter.style.display = 'none';
      img.style.display = 'block';
      img.src = avatar;
    } else {
      letter.style.display = 'flex';
      letter.textContent = (name || '?').charAt(0).toUpperCase();
      img.style.display = 'none';
      img.removeAttribute('src');
    }
  }

  if ($('prof-avatar')) {
    $('prof-avatar').addEventListener('input', function () {
      updateProfPreview($('prof-name').value, $('prof-avatar').value.trim());
    });
  }
  if ($('prof-name')) {
    $('prof-name').addEventListener('input', function () {
      if (!$('prof-avatar').value.trim()) updateProfPreview($('prof-name').value, '');
    });
  }
  if ($('prof-file')) {
    $('prof-file').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      if (f.size > 800000) { toast($('msg-profile'), 'Файл слишком большой (макс ~800КБ)'); return; }
      var reader = new FileReader();
      reader.onload = function () {
        $('prof-avatar').value = reader.result;
        updateProfPreview($('prof-name').value, reader.result);
      };
      reader.readAsDataURL(f);
    });
  }

  if ($('save-profile')) {
    $('save-profile').onclick = function () {
      session = getSession();
      if (!session) return;
      var newName = ($('prof-name').value || '').trim();
      var newAv = ($('prof-avatar').value || '').trim();
      var msg = $('msg-profile');
      if (newName.length < 3) return toast(msg, 'Ник минимум 3 символа');
      if (newName.toLowerCase() === 'shinza' && !session.admin) return toast(msg, 'Ник зарезервирован');

      // update users list if not admin
      if (!session.admin) {
        var users = getUsers();
        var me = users.find(function (u) { return u.name === session.name; });
        if (me) {
          // check nick taken
          if (newName.toLowerCase() !== session.name.toLowerCase()) {
            if (users.some(function (u) { return u.name.toLowerCase() === newName.toLowerCase(); })) {
              return toast(msg, 'Ник уже занят');
            }
          }
          me.name = newName;
          me.avatar = newAv || '';
          saveUsers(users);
        }
      }

      session.name = newName;
      session.avatar = newAv || '';
      setSession(session);
      toast(msg, 'Сохранено', true);
      refreshAuthUI();
      setTimeout(function () { closeModal('modal-profile'); }, 500);
    };
  }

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
      if (name.toLowerCase() === 'shinza') return toast(msg, 'Ник зарезервирован');
      var users = getUsers();
      if (users.some(function (u) { return u.name.toLowerCase() === name.toLowerCase(); })) {
        return toast(msg, 'Такой ник уже занят');
      }
      users.push({ name: name, pass: p1, avatar: '', ts: Date.now() });
      saveUsers(users);
      setSession({ name: name, avatar: '', admin: false });
      toast(msg, 'Аккаунт создан', true);
      setTimeout(function () { closeModal('modal-register'); refreshAuthUI(); }, 500);
    };
  }

  /* login — plain admin check */
  if ($('do-login')) {
    $('do-login').onclick = function () {
      var name = ($('login-user').value || '').trim();
      var pass = $('login-pass').value || '';
      var msg = $('msg-login');
      if (!name || !pass) return toast(msg, 'Заполни поля');

      if (typeof window.__SBX_AUTH === 'function' && window.__SBX_AUTH(name, pass)) {
        setSession({ name: 'shinza', avatar: '', admin: true });
        toast(msg, 'Вход как админ', true);
        setTimeout(function () { closeModal('modal-login'); refreshAuthUI(); }, 400);
        return;
      }

      var users = getUsers();
      var found = users.find(function (u) {
        return u.name.toLowerCase() === name.toLowerCase() && u.pass === pass;
      });
      if (!found) return toast(msg, 'Неверный ник или пароль');
      setSession({ name: found.name, avatar: found.avatar || '', admin: false });
      toast(msg, 'Успешный вход', true);
      setTimeout(function () { closeModal('modal-login'); refreshAuthUI(); }, 400);
    };
  }

  /* windows */
  function openWin(id) { var w = $(id); if (w) w.classList.add('open'); }
  function closeWin(id) { var w = $(id); if (w) w.classList.remove('open'); }
  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.onclick = function () { closeWin(btn.getAttribute('data-close')); };
  });
  document.querySelectorAll('.win-overlay').forEach(function (ov) {
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('open'); });
  });

  function openPosts() { renderPosts(); openWin('win-posts'); }
  function openChat() { renderChat(); openWin('win-chat'); }
  if ($('btn-open-posts')) $('btn-open-posts').onclick = openPosts;
  if ($('btn-open-posts-2')) $('btn-open-posts-2').onclick = openPosts;
  if ($('btn-open-chat')) $('btn-open-chat').onclick = openChat;
  if ($('btn-open-chat-2')) $('btn-open-chat-2').onclick = openChat;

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
        '<div class="post-head">' + avHTML(p.author, p.avatar) +
        '<div><div class="post-name">' + esc(p.author) + '</div>' +
        '<div class="post-time">' + esc(timeStr(p.ts)) + '</div></div></div>' +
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
      posts.push({
        id: Date.now().toString(36),
        author: session.name,
        avatar: session.avatar || '',
        text: text,
        ts: Date.now()
      });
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
        '<div class="chat-meta">' + esc(m.author) + '</div>' +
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

  /* gallery */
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
})();
