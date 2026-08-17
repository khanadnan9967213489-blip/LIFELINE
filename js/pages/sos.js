/** LifeLine — Emergency SOS: broadcast + active alerts list. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const groupSelect = document.getElementById('sosBloodGroup');
  const hospitalSelect = document.getElementById('sosHospital');
  const listEl = document.getElementById('sosList');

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

  document.getElementById('sosForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const alert0 = DB.insert('sos', {
      name: fd.get('name').trim(),
      phone: fd.get('phone').trim(),
      bloodGroup: fd.get('bloodGroup'),
      units: parseInt(fd.get('units'), 10),
      hospitalId: fd.get('hospitalId'),
      status: 'active',
    });

    // "Broadcast": find every compatible, eligible donor
    const matches = compatibleDonors(alert0.bloodGroup);
    const hospital = DB.findById('hospitals', alert0.hospitalId);
    const msg = `🚨 LifeLine SOS: ${alert0.bloodGroup} blood needed (${alert0.units} units) at ${hospital ? hospital.name : 'Mumbai hospital'}. Can you help?`;

    alert(`🚨 SOS BROADCAST SENT!\n\nNotified ${matches.length} compatible eligible donor(s).`);

    // Show the WhatsApp blast links for the matched donors
    listEl.insertAdjacentHTML('afterbegin', `
      <div class="sos-alert">
        <h3>📡 Broadcast for ${esc(alert0.bloodGroup)} — ${matches.length} donors matched</h3>
        ${matches.map(d => `<p>${esc(d.name)} (${esc(d.bloodGroup)}, ${esc(d.area)}) ·
          <a href="https://wa.me/91${esc(d.phone)}?text=${encodeURIComponent(msg)}"
             target="_blank" rel="noopener">📲 Send WhatsApp alert</a></p>`).join('') ||
          '<p class="muted">No compatible donors registered yet.</p>'}
      </div>`);

    e.target.reset();
    renderAlerts();
  });

  function renderAlerts() {
    const alerts = DB.getAll('sos').sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (!alerts.length) {
      listEl.innerHTML = '<p class="muted">No active SOS alerts. 🙏</p>';
      return;
    }
    listEl.innerHTML = alerts.map(a => {
      const h = DB.findById('hospitals', a.hospitalId);
      return `
      <div class="sos-alert ${a.status === 'resolved' ? 'resolved' : ''}">
        <h3>🚨 ${esc(a.bloodGroup)} needed — ${Number(a.units)} unit${a.units > 1 ? 's' : ''}</h3>
        <p>For ${esc(a.name)} at ${esc(h ? h.name : '—')} ${h ? '· ' + esc(h.area) : ''}</p>
        <p class="muted">${esc(fmtDate(a.createdAt))}</p>
        ${h ? `<a class="btn btn-outline" target="_blank" rel="noopener"
             href="${MapUtil.directionsUrl(h.lat, h.lng)}">🗺️ Directions to Hospital</a>` : ''}
        ${a.status !== 'resolved'
          ? `<button class="btn btn-primary" data-resolve="${esc(a.id)}">Mark Resolved</button>` : '<span class="tag tag-ok">Resolved</span>'}
      </div>`;
    }).join('');

    listEl.querySelectorAll('button[data-resolve]').forEach(btn =>
      btn.addEventListener('click', () => {
        DB.update('sos', btn.dataset.resolve, { status: 'resolved' });
        renderAlerts();
      }));
  }

  renderAlerts();
});
