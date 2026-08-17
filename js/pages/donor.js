/** LifeLine — donor registration + dashboard (eligibility, badges, history). */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const isRegisterPage = !!document.getElementById('donorForm');

  if (isRegisterPage) initRegisterPage();
  else initDashboardPage();

  /* ---------------- Registration page ---------------- */
  function initRegisterPage() {
    const groupSelect = document.getElementById('donorBloodGroup');
    BLOOD_GROUPS.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g;
      opt.textContent = g;
      groupSelect.appendChild(opt);
    });

    document.getElementById('donorForm').addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const donor = {
        name: fd.get('name').trim(),
        phone: fd.get('phone').trim(),
        bloodGroup: fd.get('bloodGroup'),
        dob: fd.get('dob'),
        gender: fd.get('gender'),
        area: fd.get('area').trim(),
        lastDonation: fd.get('lastDonation') || null,
        consent: true,
        whatsappAlerts: fd.get('whatsappAlerts') === 'on',
        donationCount: 0,
        interestedCamps: [],
      };

      if (DB.getAll('donors').some(d => d.phone === donor.phone)) {
        alert('This phone number is already registered.');
        return;
      }

      const saved = DB.insert('donors', donor);
      DonorSession.set(saved.id);

      // Device push opt-in: ask permission now so camp alerts arrive instantly
      if (fd.get('deviceAlerts') === 'on' && typeof Notify !== 'undefined') {
        Notify.enable().then(ok => DB.update('donors', saved.id, { notifyDevice: ok }));
      }

      const elig = DonorLogic.isEligible(saved);
      document.getElementById('donorResult').innerHTML = `
        <div class="panel success-panel">
          <h2>🎉 Welcome, ${esc(saved.name)}!</h2>
          <p>${elig.eligible
            ? 'You are <strong>eligible to donate right now</strong>. Check the camps page to find your nearest camp!'
            : esc(elig.reason)}</p>
          ${saved.whatsappAlerts ? '<p class="muted">📲 WhatsApp alerts are ON — organizers can notify you when a new camp opens in ' + esc(saved.area) + '.</p>' : ''}
          <a class="btn btn-primary" href="donor-dashboard.html">Go to My Dashboard</a>
          <a class="btn btn-outline" href="camps.html">🏕️ Find a Camp</a>
        </div>`;
    });
  }

  /* ---------------- Dashboard page ---------------- */
  function initDashboardPage() {
    const donor = DonorSession.get();
    const eligEl = document.getElementById('eligibilityCard');

    if (!donor) {
      eligEl.innerHTML = `<p>You are not registered yet.
        <a class="btn btn-primary" href="donor-register.html">Register as Donor</a></p>`;
      return;
    }

    const elig = DonorLogic.isEligible(donor);
    const history = DB.getAll('donations').filter(d => d.donorId === donor.id);
    const badges = DonorLogic.badges(donor.donationCount || history.length);

    eligEl.innerHTML = `
      <h2>Hi ${esc(donor.name)} (${esc(donor.bloodGroup)})</h2>
      <p class="elig-status ${elig.eligible ? 'ok' : 'wait'}">
        ${elig.eligible ? '✅ You are ELIGIBLE to donate now' : '⏳ ' + esc(elig.reason)}</p>
      <p class="muted">Your blood group ${esc(donor.bloodGroup)} can save patients with:
        <strong>${Compatibility.canDonateTo(donor.bloodGroup).map(esc).join(', ')}</strong></p>
      <p>
        <button class="btn ${donor.notifyDevice ? 'btn-outline' : 'btn-primary'}" id="deviceAlertBtn">
          ${donor.notifyDevice ? '🔔 Device alerts: ON' : '🔔 Enable instant device alerts'}</button>
      </p>`;

    document.getElementById('deviceAlertBtn')?.addEventListener('click', async e => {
      if (donor.notifyDevice) return;
      const ok = typeof Notify !== 'undefined' && await Notify.enable();
      DB.update('donors', donor.id, { notifyDevice: ok });
      e.target.textContent = ok ? '🔔 Device alerts: ON' : '❌ Alerts blocked by browser';
      e.target.classList.replace('btn-primary', 'btn-outline');
      if (ok) Notify.push('LifeLine', 'Instant camp alerts enabled. You\'ll hear about new camps first!');
    });

    document.getElementById('badgeList').innerHTML = badges.length
      ? badges.map(b => `<span class="badge-item">${b.icon} ${esc(b.name)}</span>`).join(' ')
      : '<p class="muted">Donate once to earn your first badge!</p>';

    document.getElementById('historyList').innerHTML = history.length
      ? history.map(d => `<p>🩸 ${esc(fmtDate(d.date))} — ${esc(d.campName || 'Hospital')} (${Number(d.units)} unit${d.units > 1 ? 's' : ''})</p>`).join('')
      : '<p class="muted">No donations yet — find a camp and start saving lives!</p>';

    document.getElementById('compatibleList').innerHTML =
      Compatibility.canDonateTo(donor.bloodGroup)
        .map(g => `<span class="tag">${esc(g)}</span>`).join(' ');
  }
});
