/** LifeLine — find blood: hospital stock by blood group + Google Maps directions. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const groupFilter = document.getElementById('bloodGroupFilter');
  const searchInput = document.getElementById('hospitalSearch');
  const listEl = document.getElementById('hospitalList');
  let userLoc = null;

  BLOOD_GROUPS.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = g;
    groupFilter.appendChild(opt);
  });

  /** Available units of group g at a hospital (non-expired only). */
  function stockAt(hospitalId, group) {
    const now = new Date();
    return hospitalInventory(hospitalId)
      .filter(u => u.bloodGroup === group && u.status === 'available' && new Date(u.expiryDate) > now)
      .reduce((s, u) => s + u.units, 0);
  }

  function totalStockAt(hospitalId) {
    const now = new Date();
    return hospitalInventory(hospitalId)
      .filter(u => u.status === 'available' && new Date(u.expiryDate) > now)
      .reduce((s, u) => s + u.units, 0);
  }

  function stockBadge(units) {
    if (units >= 5) return `<span class="tag tag-ok">${units} units</span>`;
    if (units >= 1) return `<span class="tag tag-warn">${units} unit${units > 1 ? 's' : ''} (low)</span>`;
    return '<span class="tag tag-out">Out of stock</span>';
  }

  function render(hospitals) {
    const group = groupFilter.value;
    const q = searchInput.value.trim().toLowerCase();
    const filtered = hospitals.filter(h =>
      !q || (h.name + h.area).toLowerCase().includes(q));

    if (!filtered.length) {
      listEl.innerHTML = '<p class="muted">No hospitals match your search.</p>';
      return;
    }

    listEl.innerHTML = filtered.map(h => {
      const units = group === 'all' ? totalStockAt(h.id) : stockAt(h.id, group);
      const dist = userLoc
        ? `<p class="muted">📏 ${MapUtil.distanceKm(userLoc.lat, userLoc.lng, h.lat, h.lng).toFixed(1)} km away</p>`
        : '';
      const groupLabel = group === 'all' ? 'All groups' : group;
      return `
      <div class="hospital-card ${units === 0 ? 'card-dim' : ''}">
        <div class="hospital-info">
          <h3>${esc(h.name)}</h3>
          <p>📍 ${esc(h.area)}, Mumbai · 📞 ${esc(h.phone)}</p>
          ${dist}
          <p class="badge-row">${stockBadge(units)} <span class="tag tag-muted">${esc(groupLabel)}</span></p>
        </div>
        <div class="camp-actions">
          <a class="btn btn-primary" target="_blank" rel="noopener"
             href="${MapUtil.directionsUrl(h.lat, h.lng)}">🗺️ Get Directions</a>
          <a class="btn btn-outline" href="tel:${esc(h.phone)}">📞 Call</a>
        </div>
      </div>`;
    }).join('');
  }

  // Sort by distance from user (falls back to Mumbai center)
  document.getElementById('nearbyHospBtn').addEventListener('click', async () => {
    userLoc = await MapUtil.getLocation() || { lat: 19.0760, lng: 72.8777 };
    const sorted = [...DB.getAll('hospitals')].sort((a, b) =>
      MapUtil.distanceKm(userLoc.lat, userLoc.lng, a.lat, a.lng) -
      MapUtil.distanceKm(userLoc.lat, userLoc.lng, b.lat, b.lng));
    render(sorted);
  });

  groupFilter.addEventListener('change', () => render(DB.getAll('hospitals')));
  searchInput.addEventListener('input', () => render(DB.getAll('hospitals')));

  render(DB.getAll('hospitals'));
});
