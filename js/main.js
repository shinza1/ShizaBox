/**
 * ShizaBox site
 * Подставь IP своего сервера ниже.
 */

const SERVERS = [
  {
    id: 'main',
    name: 'ShizaBox #1',
    tagline: 'Sandbox DarkRP · PvP / Build / Admin',
    ip: '127.0.0.1:27015', // ← ЗАМЕНИ на IP:PORT сервера
    max: 128,
    // online: null = попробуем query (если настроишь API), иначе 0
  },
];

function connect(ip) {
  // steam connect protocol
  window.location.href = 'steam://connect/' + ip;
}

function renderServers() {
  const list = document.getElementById('server-list');
  if (!list) return;

  list.innerHTML = SERVERS.map((s) => {
    const online = typeof s.online === 'number' ? s.online : 0;
    const pct = Math.min(100, Math.round((online / s.max) * 100));
    return `
      <div class="server-row" data-id="${s.id}">
        <div>
          <h3>${escapeHtml(s.name)}</h3>
          <div class="meta">${escapeHtml(s.tagline)} · ${escapeHtml(s.ip)}</div>
        </div>
        <div class="players">${online} / ${s.max}</div>
        <button class="btn btn-primary" type="button" data-connect="${escapeHtml(s.ip)}">Играть</button>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-connect]').forEach((btn) => {
    btn.addEventListener('click', () => connect(btn.getAttribute('data-connect')));
  });

  // hero
  const main = SERVERS[0];
  if (main) {
    const online = typeof main.online === 'number' ? main.online : 0;
    const slots = document.getElementById('hero-slots');
    const stat = document.getElementById('stat-online');
    if (slots) slots.textContent = `${online} / ${main.max}`;
    if (stat) stat.textContent = String(online);
    const bar = document.querySelector('.server-preview .bar span');
    if (bar) bar.style.width = Math.min(100, Math.round((online / main.max) * 100)) + '%';
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

document.getElementById('connect-main')?.addEventListener('click', () => {
  if (SERVERS[0]) connect(SERVERS[0].ip);
});

document.getElementById('burger')?.addEventListener('click', () => {
  document.querySelector('.nav')?.classList.toggle('open');
});

renderServers();
