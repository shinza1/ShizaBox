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

  function render() {
    var box = $('chat-list');
    if (!box) return;
    var msgs = getChat();
    var session = getSession();
    var me = session && session.name;
    if (!msgs.length) {
      box.innerHTML = '<div class="kit-empty">Чат пуст. Напиши первое сообщение!</div>';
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

  function send() {
    var session = getSession();
    if (!session || !session.name) return alert('Сначала войди в аккаунт');
    var text = ($('chat-input').value || '').trim();
    if (!text) return;
    var msgs = getChat();
    msgs.push({ author: session.name, text: text, ts: Date.now() });
    saveChat(msgs);
    $('chat-input').value = '';
    render();
  }

  render();
  if ($('chat-send')) $('chat-send').onclick = send;
  if ($('chat-input')) {
    $('chat-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); send(); }
    });
  }

  var s = getSession();
  if (s && s.admin && $('nav-admin')) $('nav-admin').style.display = '';
})();
