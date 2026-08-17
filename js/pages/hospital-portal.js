/** LifeLine — hospital portal: incoming requests, transfers, own inventory. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  // Demo: act as the first hospital (in production, hospitals log in)
  const hospitals = DB.getAll('hospitals');
  const me = hospitals[0];

  const groupSelect = document.getElementById('transferGroup');
  const toSelect = document.getElementById('transferTo');
  BLOOD_GROUPS.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = g;
    groupSelect.appendChild(opt);
  });
  hospitals.filter(h => h.id !== me.id).forEach(h => {
    const opt = document.createElement('option');
    opt.value = h.id;
    opt.textContent = `${h.name} (${h.area})`;
    toSelect.appendChild(opt);
  });

  function renderRequests() {
    RequestQueue.render(document.getElementById('incomingRequests'));
  }

  function renderInventory() {
    const now = new Date();
    const rows = hospitalInventory(me.id).filter(u => u.status === 'available');
    document.getElementById('myInventory').innerHTML = `
      <p class="muted">Showing: ${esc(me.name)} (${esc(me.area)})</p>
      <table class="inv-table"><tr><th>Group</th><th>Units</th><th>Expires</th></tr>
      ${BLOOD_GROUPS.map(g => {
        const units = rows.filter(u => u.bloodGroup === g && new Date(u.expiryDate) > now)
          .reduce((s, u) => s + u.units, 0);
        const soonest = rows.filter(u => u.bloodGroup === g && new Date(u.expiryDate) > now)
          .map(u => u.expiryDate).sort()[0];
        return `<tr><td>${esc(g)}</td><td>${Number(units)}</td>
          <td>${soonest ? esc(fmtDate(soonest)) : '—'}</td></tr>`;
      }).join('')}</table>`;
  }

  function renderTransfers() {
    const transfers = DB.getAll('transfers');
    document.getElementById('transferList').innerHTML = transfers.length
      ? transfers.map(t => {
          const to = DB.findById('hospitals', t.toHospitalId);
          return `<p>🔁 ${esc(t.bloodGroup)} × ${Number(t.units)} → ${esc(to ? to.name : '—')}
            <span class="tag tag-muted">${esc(t.status)}</span></p>`;
        }).join('')
      : '';
  }

  document.getElementById('transferForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    DB.insert('transfers', {
      fromHospitalId: me.id,
      toHospitalId: fd.get('toHospitalId'),
      bloodGroup: fd.get('bloodGroup'),
      units: parseInt(fd.get('units'), 10),
      status: 'pending',
    });
    alert('Transfer request sent to the network admin for approval.');
    e.target.reset();
    renderTransfers();
  });

  renderRequests();
  renderInventory();
  renderTransfers();
});
