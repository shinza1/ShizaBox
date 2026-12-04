(function () {
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function timeStr(ts) {
    try {
      return new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function avHTML(name, avatar) {
    var ch = (name || '?').charAt(0).toUpperCase();
    if (avatar) {
      return '<div class="post-av"><img src="' + esc(avatar) + '" alt="" onerror="this.remove();this.parentNode.textContent=\'' + ch + '\'"></div>';
    }
    return '<div class="post-av">' + esc(ch) + '</div>';
  }

  function render() {
    var box = $('posts-list');
    if (!box) return;
    var posts = getPosts().slice().reverse();
    if (!posts.length) {
      box.innerHTML = '<div class="kit-empty">Пока нет постов. Напиши первый!</div>';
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

  render();

  if ($('post-send')) {
    $('post-send').onclick = function () {
      var session = getSession();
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
      render();
    };
  }

  // show admin nav
  var s = getSession();
  if (s && s.admin && $('nav-admin')) $('nav-admin').style.display = '';
})();
