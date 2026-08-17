/** LifeLine — home page logic (split hero, ticker, bento features, camp spotlight). */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const donors = DB.getAll('donors');
  const camps = DB.getAll('camps');
  const hospitals = DB.getAll('hospitals');
  const liveUnits = DB.getAll('inventory')
    .filter(u => u.status === 'available' && new Date(u.expiryDate) > new Date())
    .reduce((s, u) => s + u.units, 0);

  // Chip + floating live figures
  const chipUnits = document.getElementById('chipUnits');
  const ctaDonors = document.getElementById('ctaDonors');
  if (chipUnits) chipUnits.textContent = liveUnits;
  if (ctaDonors) ctaDonors.textContent = donors.length;
  const floatStock = document.getElementById('floatStock');
  if (floatStock) floatStock.textContent = totalUnits('O+');

  // Animated counters (data-count targets)
  const counts = { donors: donors.length, units: liveUnits, hospitals: hospitals.length };
  document.querySelectorAll('[data-count]').forEach(el => {
    el.dataset.target = counts[el.dataset.count] || 0;
  });

  // Live availability ticker (duplicated for seamless loop)
  const ticker = document.getElementById('ticker');
  if (ticker) {
    const items = BLOOD_GROUPS.map(g => {
      const u = totalUnits(g);
      const cls = u >= 10 ? 'tick-ok' : u >= 1 ? 'tick-warn' : 'tick-out';
      return `<span class="tick-item ${cls}">${esc(g)} · ${Number(u)} units</span>`;
    }).join('<span class="tick-sep">◆</span>');
    ticker.innerHTML = items + '<span class="tick-sep">◆</span>' + items + '<span class="tick-sep">◆</span>';
  }

  // Bento feature grid (varied spans set via data classes)
  const features = [
    { icon: '🏕️', title: 'Find Blood Camps', desc: 'Every upcoming donation camp in Mumbai — nearest first, with one-tap Google Maps directions.', link: 'pages/camps.html', span: 'b-wide' },
    { icon: '🏥', title: 'Live Hospital Stock', desc: 'See which hospital has your blood group right now. No more frantic phone calls.', link: 'pages/hospitals.html', span: '' },
    { icon: '🚨', title: 'Emergency SOS', desc: 'Broadcast an urgent need to every compatible donor in seconds.', link: 'pages/sos.html', span: '' },
    { icon: '🧬', title: 'Smart Matching', desc: 'Requests matched with real transfusion-compatibility rules — A+ gets A+, A−, O+, O− and nothing unsafe.', link: 'pages/request-blood.html', span: '' },
    { icon: '⏳', title: 'Expiry Tracking', desc: 'Every unit has a countdown. Units expiring within 7 days get flagged so nothing goes to waste.', link: 'pages/admin-dashboard.html', span: 'b-wide' },
    { icon: '🏅', title: 'Badges & Gamification', desc: 'First Drop → Lifesaver → Hero → Legend. Track your 90-day eligibility countdown.', link: 'pages/donor-register.html', span: '' },
  ];
  const bento = document.getElementById('featureCards');
  if (bento) {
    bento.innerHTML = features.map(f => `
      <a class="bento-card ${f.span} reveal" href="${esc(f.link)}">
        <div class="card-icon">${esc(f.icon)}</div>
        <div><h3>${esc(f.title)}</h3><p>${esc(f.desc)}</p></div>
        <span class="bento-arrow">→</span>
      </a>`).join('');
  }

  // Next camp spotlight
  const next = [...camps].sort((a, b) => a.date.localeCompare(b.date))[0];
  const nextEl = document.getElementById('nextCampCard');
  if (next && nextEl) {
    nextEl.innerHTML = `
      <div class="camp-date"><span class="day">${new Date(next.date).getDate()}</span>
        <span class="month">${esc(new Date(next.date).toLocaleString('en-IN', { month: 'short' }))}</span></div>
      <div class="camp-info">
        <h3>${esc(next.name)}</h3>
        <p>📍 ${esc(next.venue)}, ${esc(next.area)} · 🕐 ${esc(next.time)}</p>
        <p class="muted">Organized by ${esc(next.organizer)}</p>
      </div>
      <div class="camp-actions">
        <a class="btn btn-primary" href="pages/camps.html">View All Camps</a>
        <a class="btn btn-outline" target="_blank" rel="noopener"
           href="${MapUtil.directionsUrl(next.lat, next.lng)}">🗺️ Directions</a>
      </div>`;
  }

  // Subtle tilt on hero image
  const tilt = document.getElementById('tiltCard');
  if (tilt) {
    tilt.addEventListener('mousemove', e => {
      const r = tilt.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    tilt.addEventListener('mouseleave', () => { tilt.style.transform = ''; });
  }
});
