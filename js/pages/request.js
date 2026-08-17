/** LifeLine — blood request form + compatibility matching. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const groupSelect = document.getElementById('reqBloodGroup');
  const hospitalSelect = document.getElementById('reqHospital');
  const resultsEl = document.getElementById('matchResults');

  BLOOD_GROUPS.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = g;
    groupSelect.appendChild(opt);
  });
  DB.getAll('hospitals').forEach(h => {
    const opt = document.createElement('option');
    opt.value = h.id;
    opt.textContent = `${h.name} (${h.area})`;
    hospitalSelect.appendChild(opt);
  });

  document.getElementById('requestForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const request = {
      patientName: fd.get('patientName').trim(),
      phone: fd.get('phone').trim(),
      bloodGroup: fd.get('bloodGroup'),
      units: parseInt(fd.get('units'), 10),
      hospitalId: fd.get('hospitalId'),
      urgency: fd.get('urgency'),
      notes: fd.get('notes').trim(),
      status: 'open',
    };
    const saved = DB.insert('requests', request);

    // If critical urgency, also raise an SOS automatically
    if (request.urgency === 'critical') {
      DB.insert('sos', {
        name: request.patientName,
        phone: request.phone,
        bloodGroup: request.bloodGroup,
        units: request.units,
        hospitalId: request.hospitalId,
        status: 'active',
      });
    }

    showMatches(saved);
    e.target.reset();
  });

  /** Show compatible donors + hospitals with stock for a request. */
  function showMatches(request) {
    const hospital = DB.findById('hospitals', request.hospitalId);
    const donors = Compatibility.rankDonors(DB.getAll('donors'), request.bloodGroup)
      .filter(d => DonorLogic.isEligible(d).eligible);

    // Hospitals (other than requested) with the group in stock — for transfer options
    const now = new Date();
    const stocked = DB.getAll('hospitals')
      .filter(h => h.id !== request.hospitalId)
      .map(h => ({
        h,
        units: hospitalInventory(h.id)
          .filter(u => u.bloodGroup === request.bloodGroup && u.status === 'available' && new Date(u.expiryDate) > now)
          .reduce((s, u) => s + u.units, 0),
      }))
      .filter(x => x.units > 0)
      .sort((a, b) => b.units - a.units);

    resultsEl.innerHTML = `
      <h3>For ${esc(request.patientName)} (${esc(request.bloodGroup)}, ${Number(request.units)} unit${request.units > 1 ? 's' : ''})
        at ${esc(hospital ? hospital.name : '—')}</h3>
      <p>Compatible donor groups: <strong>${Compatibility.canReceiveFrom[request.bloodGroup].map(esc).join(', ')}</strong></p>

      <h4>🩸 Matched eligible donors (${donors.length})</h4>
      ${donors.length ? donors.slice(0, 8).map(d => `
        <p>${esc(d.name)} · ${esc(d.bloodGroup)} · ${esc(d.area)} ·
          <a href="https://wa.me/91${esc(d.phone)}?text=${encodeURIComponent(`LifeLine: ${request.bloodGroup} blood needed at ${hospital ? hospital.name : 'a Mumbai hospital'}. Can you help?`)}"
             target="_blank" rel="noopener">📲 WhatsApp</a></p>`).join('')
        : '<p class="muted">No eligible matched donors found.</p>'}

      <h4>🏥 Hospitals with ${esc(request.bloodGroup)} in stock</h4>
      ${stocked.length ? stocked.map(x => `
        <p>${esc(x.h.name)} (${esc(x.h.area)}) — ${Number(x.units)} units ·
          <a target="_blank" rel="noopener" href="${MapUtil.directionsUrl(x.h.lat, x.h.lng)}">🗺️ Directions</a></p>`).join('')
        : '<p class="muted">No hospital currently has this group. Raise an SOS!</p>'}
    `;
  }
});
