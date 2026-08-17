/** LifeLine — admin dashboard: live inventory board, expiry tracking, SOS, camps. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const inventory = DB.getAll('inventory').filter(u => u.status === 'available');
  const now = new Date();
  const valid = inventory.filter(u => new Date(u.expiryDate) > now);
  const donors = DB.getAll('donors');
  const sosActive = DB.getAll('sos').filter(a => a.status === 'active');

  // Top-line stats
  document.getElementById('adminStats').innerHTML = [
    { label: 'Total Units', value: valid.reduce((s, u) => s + u.units, 0) },
    { label: 'Donors', value: donors.length },
    { label: 'Active SOS', value: sosActive.length },
    { label: 'Open Requests', value: DB.getAll('requests').filter(r => r.status === 'open').length },
  ].map(s => `<div class="stat"><span class="stat-num">${Number(s.value)}</span>
      <span class="stat-label">${esc(s.label)}</span></div>`).join('');

  // Inventory board by blood group
  document.getElementById('inventoryBoard').innerHTML = BLOOD_GROUPS.map(g => {
    const units = valid.filter(u => u.bloodGroup === g).reduce((s, u) => s + u.units, 0);
    const level = units >= 20 ? 'ok' : units >= 10 ? 'warn' : 'crit';
    return `<div class="board-cell ${level}">
      <span class="group">${esc(g)}</span><span class="units">${Number(units)} units</span>
      <div class="bar"><div style="width:${Math.min(100, units * 3)}%"></div></div></div>`;
  }).join('');

  // Expiring within 7 days — prevent waste
  const expiring = valid
    .map(u => ({ ...u, daysLeft: daysBetween(now.toISOString(), u.expiryDate) }))
    .filter(u => u.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  document.getElementById('expiryBoard').innerHTML = expiring.length
    ? expiring.map(u => {
        const h = DB.findById('hospitals', u.hospitalId);
        return `<p class="${u.daysLeft <= 2 ? 'text-danger' : ''}">⏳ ${esc(u.bloodGroup)} × ${Number(u.units)}
          at ${esc(h ? h.name : '—')} — expires in <strong>${Number(u.daysLeft)} day${u.daysLeft === 1 ? '' : 's'}</strong>
          ${u.source ? '<span class="tag tag-muted">' + esc(u.source) + '</span>' : ''}</p>`;
      }).join('')
    : '<p class="muted">Nothing expiring in the next 7 days. ✅</p>';

  // SOS alerts
  RequestQueue.render(document.getElementById('adminRequests'));

  document.getElementById('adminSosList').innerHTML = sosActive.length
    ? sosActive.map(a => {
        const h = DB.findById('hospitals', a.hospitalId);
        const matches = compatibleDonors(a.bloodGroup).length;
        return `<p>🚨 <strong>${esc(a.bloodGroup)}</strong> × ${Number(a.units)} for ${esc(a.name)}
          at ${esc(h ? h.name : '—')} — ${Number(matches)} compatible donor(s) available</p>`;
      }).join('')
    : '<p class="muted">No active SOS alerts. 🙏</p>';

  // Camp performance
  document.getElementById('campPerformance').innerHTML = DB.getAll('camps')
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(c => {
      const collected = DB.getAll('donations')
        .filter(d => d.campId === c.id && d.screening === 'yes')
        .reduce((s, d) => s + d.units, 0);
      const interested = (c.interested || []).length;
      return `<p>🏕️ ${esc(c.name)} (${esc(c.area)}, ${esc(fmtDate(c.date))}) —
        ${Number(interested)} interested · ${Number(collected)} units collected</p>`;
    }).join('');

  // Database mode indicator + demo reset
  const dbMode = document.getElementById('dbMode');
  const markLive = label => {
    if (!dbMode) return;
    dbMode.textContent = label;
    dbMode.classList.replace('tag-muted', 'tag-ok');
  };
  if (window.LIFELINE_MYSQL) markLive('DB: 🐬 MySQL (live)');
  else if (window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey) markLive('DB: ☁️ Firebase (live)');
  window.addEventListener('lifeline:dbmode', e =>
    markLive(e.detail === 'mysql' ? 'DB: 🐬 MySQL (live)' : 'DB: ☁️ Firebase (live)'));
  document.getElementById('resetDbBtn')?.addEventListener('click', () => {
    if (confirm('Reset ALL data back to the demo seed? This clears donors, requests, SOS alerts and added camps.')) {
      DB.reset();
      window.location.reload();
    }
  });
});
