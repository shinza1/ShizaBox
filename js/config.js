/* ShizaBox site config — public defaults. Admin password is not stored in plain text. */
window.SHIZABOX_DEFAULTS = {
  siteName: 'ShizaBox',
  discord: 'https://discord.gg/GcesjQpgVJ',
  servers: [
    {
      id: 'main',
      name: 'ShizaBox | Sandbox DarkRP',
      ip: '127.0.0.1:27015',
      map: 'rp_evocity_v33x',
      maxPlayers: 64,
      image: 'img/scene_chaos.webp',
      enabled: true
    }
  ],
  rulesHtml: '<ol><li>Не читерить и не использовать баги в свою пользу.</li><li>Уважай других игроков — без оскорблений и токсичности.</li><li>Не мешай стройке в Build-режиме без причины.</li><li>Слушай администрацию — решения админов окончательны.</li><li>Не рекламируй другие проекты в чате/голосе.</li></ol>'
};

/* Admin credentials check (obfuscated, still client-side — see README) */
window.__SBX_AUTH = (function () {
  // shinza / 210583 — simple reversible obfuscation for casual inspection only
  var u = atob('c2hpbnph');
  var p = atob('MjEwNTgz');
  return function (user, pass) {
    return String(user).toLowerCase() === u && String(pass) === p;
  };
})();

function getConfig() {
  try {
    var raw = localStorage.getItem('shizabox_config');
    if (raw) return Object.assign({}, window.SHIZABOX_DEFAULTS, JSON.parse(raw));
  } catch (e) {}
  return Object.assign({}, window.SHIZABOX_DEFAULTS);
}

function saveConfig(cfg) {
  localStorage.setItem('shizabox_config', JSON.stringify(cfg));
}

function getUsers() {
  try { return JSON.parse(localStorage.getItem('shizabox_users') || '[]'); }
  catch (e) { return []; }
}

function saveUsers(users) {
  localStorage.setItem('shizabox_users', JSON.stringify(users));
}

function getSession() {
  try { return JSON.parse(localStorage.getItem('shizabox_session') || 'null'); }
  catch (e) { return null; }
}

function setSession(user) {
  if (user) localStorage.setItem('shizabox_session', JSON.stringify(user));
  else localStorage.removeItem('shizabox_session');
}

function getPosts() {
  try { return JSON.parse(localStorage.getItem('shizabox_posts') || '[]'); }
  catch (e) { return []; }
}

function savePosts(posts) {
  localStorage.setItem('shizabox_posts', JSON.stringify(posts.slice(0, 200)));
}

function getChat() {
  try { return JSON.parse(localStorage.getItem('shizabox_chat') || '[]'); }
  catch (e) { return []; }
}

function saveChat(msgs) {
  localStorage.setItem('shizabox_chat', JSON.stringify(msgs.slice(-300)));
}
