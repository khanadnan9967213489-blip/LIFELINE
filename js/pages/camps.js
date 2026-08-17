/** LifeLine — blood camp finder: list, filter, nearest camp, directions. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const camps = DB.getAll('camps').sort((a, b) => a.date.localeCompare(b.date));
  const areaFilter = document.getElementById('areaFilter');
  const searchInput = document.getElementById('campSearch');
  const listEl = document.getElementById('campList');
  let userLoc = null;

  // Populate area filter from camp data
  [...new Set(camps.map(c => c.area))].forEach(area => {
    const opt = document.createElement('option');
    opt.value = area;
    opt.textContent = area;
    areaFilter.appendChild(opt);
  });

  function render(sortedCamps) {
    const area = areaFilter.value;
    const q = searchInput.value.trim().toLowerCase();
    const filtered = sortedCamps.filter(c =>
      (area === 'all' || c.area === area) &&
      (!q || (c.name + c.venue + c.organizer + c.area).toLowerCase().includes(q))
    );

    if (!filtered.length) {
      listEl.innerHTML = '<p class="muted">No camps match your filters.</p>';
      return;
    }

    listEl.innerHTML = filtered.map(c => {
      const days = daysBetween(new Date().toISOString().slice(0, 10), c.date);
      const dist = userLoc
        ? `${MapUtil.distanceKm(userLoc.lat, userLoc.lng, c.lat, c.lng).toFixed(1)} km away`
        : '';
      const interested = DB.getAll('donors').filter(d => (d.interestedCamps || []).includes(c.id)).length;
      return `
      <div class="camp-card">
        <div class="camp-date"><span class="day">${new Date(c.date).getDate()}</span>
          <span class="month">${esc(new Date(c.date).toLocaleString('en-IN', { month: 'short' }))}</span></div>
        <div class="camp-info">
          <h3>${esc(c.name)}</h3>
          <p>📍 ${esc(c.venue)}, ${esc(c.area)} ${dist ? '· 📏 ' + esc(dist) : ''}</p>
          <p>🕐 ${esc(c.time)} · ${esc(c.organizer)}</p>
          <p class="badge-row"><span class="tag">${days === 0 ? 'TODAY' : days === 1 ? 'TOMORROW' : esc(days) + ' days away'}</span>
            <span class="tag tag-muted">${interested} interested</span></p>
        </div>
        <div class="camp-actions">
          <a class="btn btn-outline" target="_blank" rel="noopener"
             href="${MapUtil.directionsUrl(c.lat, c.lng)}">🗺️ Directions</a>
          <button class="btn btn-primary" data-camp="${esc(c.id)}">I'm Interested</button>
        </div>
      </div>`;
    }).join('');

    listEl.querySelectorAll('button[data-camp]').forEach(btn =>
      btn.addEventListener('click', () => registerInterest(btn.dataset.camp, btn)));
  }

  function registerInterest(campId, btn) {
    const donor = DonorSession.get();
    if (!donor) {
      alert('Please register as a donor first — it takes 30 seconds!');
      window.location.href = 'donor-register.html';
      return;
    }
    const camps0 = DB.getAll('camps');
    const camp = camps0.find(c => c.id === campId);
    if (camp) {
      camp.interested = camp.interested || [];
      if (!camp.interested.includes(donor.id)) camp.interested.push(donor.id);
      DB.setAll('camps', camps0);
    }
    const interestedCamps = donor.interestedCamps || [];
    if (!interestedCamps.includes(campId)) {
      interestedCamps.push(campId);
      DB.update('donors', donor.id, { interestedCamps });
    }
    btn.textContent = '✅ Registered';
    btn.disabled = true;
    render(camps);
  }

  // "Nearest camp" — uses browser geolocation, falls back to city center
  document.getElementById('nearestBtn').addEventListener('click', async () => {
    userLoc = await MapUtil.getLocation() || { lat: 19.0760, lng: 72.8777 };
    const sorted = [...camps].sort((a, b) =>
      MapUtil.distanceKm(userLoc.lat, userLoc.lng, a.lat, a.lng) -
      MapUtil.distanceKm(userLoc.lat, userLoc.lng, b.lat, b.lng));
    render(sorted);
  });

  areaFilter.addEventListener('change', () => render(camps));
  searchInput.addEventListener('input', () => render(camps));

  render(camps);
});
