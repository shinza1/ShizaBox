window.SHIZABOX_DEFAULTS = {
  siteName: 'ShizaBox',
  tagline: 'Свободный sandbox на базе DarkRP. Строй, сражайся, летай — без лишних ограничений.',
  discord: 'https://discord.gg/GcesjQpgVJ',
  rulesUrl: '#rules',
  heroImage: 'img/scene_epic.webp',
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
  rulesHtml: `<ol>
    <li>Не читерить и не использовать баги в свою пользу.</li>
    <li>Уважай других игроков — без оскорблений и токсичности.</li>
    <li>Не мешай стройке в Build-режиме без причины.</li>
    <li>Слушай администрацию — решения админов окончательны.</li>
    <li>Не рекламируй другие проекты.</li>
  </ol>`,
  admin: { username: 'shinza', password: '210583' }
};

function getConfig() {
  try {
    const raw = localStorage.getItem('shizabox_config');
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...window.SHIZABOX_DEFAULTS, ...parsed, admin: window.SHIZABOX_DEFAULTS.admin };
    }
  } catch (e) {}
  return { ...window.SHIZABOX_DEFAULTS };
}

function saveConfig(cfg) {
  const toSave = { ...cfg };
  delete toSave.admin;
  localStorage.setItem('shizabox_config', JSON.stringify(toSave));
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
  localStorage.setItem('shizabox_posts', JSON.stringify(posts));
}

function getTickets() {
  try { return JSON.parse(localStorage.getItem('shizabox_tickets') || '[]'); }
  catch (e) { return []; }
}
function saveTickets(tickets) {
  localStorage.setItem('shizabox_tickets', JSON.stringify(tickets));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
