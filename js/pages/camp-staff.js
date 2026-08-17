/** LifeLine — camp staff portal: register walk-in donors/patients at a camp. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const loginForm = document.getElementById('staffLoginForm');
  const regForm = document.getElementById('staffRegForm');
  const campSelect = document.getElementById('staffCamp');
  const groupSelect = document.getElementById('staffBloodGroup');
  const statsEl = document.getElementById('staffStats');
  let session = null;

  DB.getAll('camps').forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = `${c.name} — ${c.area} (${fmtDate(c.date)})`;
    campSelect.appendChild(opt);
  });
  BLOOD_GROUPS.forEach(g => {
    const opt = document.createElement('option');
    opt.value = g;
    opt.textContent = g;
    groupSelect.appendChild(opt);
  });

  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    session = { staffId: fd.get('staffId').trim(), campId: fd.get('campId') };
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');
    updateStats();
  });

  regForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const camp = DB.findById('camps', session.campId);
    const entry = {
      name: fd.get('name').trim(),
      phone: fd.get('phone').trim(),
      bloodGroup: fd.get('bloodGroup'),
      age: parseInt(fd.get('age'), 10),
      units: parseInt(fd.get('units'), 10),
      screening: fd.get('screening'),
      campId: camp.id,
      campName: camp.name,
      staffId: session.staffId,
      date: new Date().toISOString(),
    };

    // Register as a patient/donor record (camp registration updates the DB)
    const existing = DB.getAll('donors').find(d => d.phone === entry.phone);
    if (existing) {
      DB.update('donors', existing.id, {
        lastDonation: entry.screening === 'yes' ? entry.date.slice(0, 10) : existing.lastDonation,
        donationCount: entry.screening === 'yes' ? (existing.donationCount || 0) + entry.units : existing.donationCount,
      });
      entry.donorId = existing.id;
    } else {
      const donor = DB.insert('donors', {
        name: entry.name, phone: entry.phone, bloodGroup: entry.bloodGroup,
        dob: '', gender: '', area: camp.area, consent: true,
        lastDonation: entry.screening === 'yes' ? entry.date.slice(0, 10) : null,
        donationCount: entry.screening === 'yes' ? entry.units : 0,
        interestedCamps: [],
      });
      entry.donorId = donor.id;
    }
    DB.insert('donations', entry);

    // Passed screening -> collected units go into the nearest hospital's inventory
    if (entry.screening === 'yes') {
      const hostHospital = nearestHospital(camp.lat, camp.lng);
      if (hostHospital) {
        const expiry = new Date();
        expiry.setDate(expiry.getDate() + CONFIG.bloodShelfLifeDays);
        DB.insert('inventory', {
          hospitalId: hostHospital.id,
          bloodGroup: entry.bloodGroup,
          units: entry.units,
          status: 'available',
          collectedOn: entry.date,
          expiryDate: expiry.toISOString(),
          source: `Camp: ${camp.name}`,
        });
      }
      alert(`✅ ${entry.name} registered. ${entry.units} unit(s) of ${entry.bloodGroup} added to ${hostHospital ? hostHospital.name : 'the network'} inventory.`);
    } else {
      alert(`Record saved — ${entry.name} was not eligible at screening (no inventory added).`);
    }

    e.target.reset();
    updateStats();
  });

  function nearestHospital(lat, lng) {
    return [...DB.getAll('hospitals')].sort((a, b) =>
      MapUtil.distanceKm(lat, lng, a.lat, a.lng) -
      MapUtil.distanceKm(lat, lng, b.lat, b.lng))[0];
  }

  function updateStats() {
    const today = new Date().toISOString().slice(0, 10);
    const count = DB.getAll('donations').filter(d =>
      d.campId === session.campId && d.date.startsWith(today)).length;
    statsEl.textContent = `Registered at this camp today: ${count}`;
  }
});
