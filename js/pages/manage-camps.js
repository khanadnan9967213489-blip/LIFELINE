/** LifeLine — camp management: add/delete camps with address auto-geocoding. */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('navToggle')?.addEventListener('click', () =>
    document.querySelector('.nav-links').classList.toggle('open'));

  const form = document.getElementById('campForm');
  const listEl = document.getElementById('manageCampList');
  const geoStatus = document.getElementById('geoStatus');

  // Free geocoding via OpenStreetMap Nominatim (no API key)
  document.getElementById('geocodeBtn').addEventListener('click', async () => {
    const venue = document.getElementById('campVenue').value.trim();
    const area = document.getElementById('campArea').value.trim();
    if (!venue || !area) {
      geoStatus.textContent = '⚠️ Fill in venue and area first.';
      return;
    }
    geoStatus.textContent = '🔎 Looking up address...';
    try {
      const q = encodeURIComponent(`${venue}, ${area}, Mumbai, India`);
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`);
      const hits = await res.json();
      if (hits.length) {
        document.getElementById('campLat').value = Number(hits[0].lat).toFixed(6);
        document.getElementById('campLng').value = Number(hits[0].lon).toFixed(6);
        geoStatus.textContent = '✅ Coordinates found — camp will show accurate directions.';
      } else {
        geoStatus.textContent = '❌ Address not found. Camp will be pinned to the area center instead.';
      }
    } catch {
      geoStatus.textContent = '❌ Lookup failed (offline?). Camp will be pinned to the area center.';
    }
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const lat = parseFloat(fd.get('lat'));
    const lng = parseFloat(fd.get('lng'));
    const camp = {
      name: fd.get('name').trim(),
      organizer: fd.get('organizer').trim(),
      venue: fd.get('venue').trim(),
      area: fd.get('area').trim(),
      date: fd.get('date'),
      time: fd.get('time').trim(),
      // Fallback to Mumbai center if geocoding was skipped/failed
      lat: Number.isFinite(lat) ? lat : 19.0760,
      lng: Number.isFinite(lng) ? lng : 72.8777,
      interested: [],
    };
    DB.insert('camps', camp);
    alert(`🏕️ "${camp.name}" published! It's now live on the Blood Camps page.`);
    buildNotifyPanel(camp);
    form.reset();
    form.elements.time.value = '9:00 AM – 4:00 PM';
    geoStatus.textContent = '';
    render();
  });

  /**
   * WhatsApp broadcast: donors who opted into alerts get a one-tap
   * wa.me link with a pre-filled camp announcement.
   * Same-area donors first; if none, all opted-in donors are offered.
   */
  function buildNotifyPanel(camp) {
    const panel = document.getElementById('notifyPanel');
    const listEl = document.getElementById('notifyList');
    const optedIn = DB.getAll('donors').filter(d => d.whatsappAlerts && d.phone);
    if (!optedIn.length) {
      panel.classList.remove('hidden');
      document.getElementById('notifySummary').textContent =
        'No donors have WhatsApp alerts enabled yet.';
      listEl.innerHTML = '';
      return;
    }
    const areaHit = optedIn.filter(d =>
      (d.area || '').toLowerCase().includes(camp.area.toLowerCase()) ||
      camp.area.toLowerCase().includes((d.area || '').toLowerCase()));
    const targets = areaHit.length ? areaHit : optedIn;
    const scope = areaHit.length ? `in/near ${camp.area}` : 'across Mumbai (no area matches found)';

    const msg = `Hi! New blood donation camp by LifeLine:\n` +
      `\u{1F3D5}\uFE0F ${camp.name}\n\u{1F4CD} ${camp.venue}, ${camp.area}\n` +
      `\u{1F4C5} ${fmtDate(camp.date)} \u00B7 ${camp.time}\nOne donation can save 3 lives. See you there!`;

    document.getElementById('notifySummary').textContent =
      `${targets.length} donor(s) ${scope} opted into WhatsApp alerts.`;
    listEl.innerHTML = targets.map(d => `
      <div class="list-item manage-item">
        <div>
          <h4>${esc(d.name)} <span class="tag">${esc(d.bloodGroup)}</span>
            <span class="notify-status muted small" data-status="${esc(d.id)}"></span></h4>
          <p class="muted">${esc(d.area)} \u00B7 +91 ${esc(d.phone)}${d.notifyDevice ? ' \u00B7 \u{1F514} device alerts on' : ''}</p>
        </div>
        <a class="btn btn-outline" target="_blank" rel="noopener"
           href="https://wa.me/91${esc(d.phone)}?text=${encodeURIComponent(msg)}">\u{1F4F2} Manual send</a>
      </div>`).join('');

    // Auto-broadcast: one click → everyone. Uses Twilio WhatsApp if configured,
    // always fires device push for subscribed donors.
    const actions = document.getElementById('notifyActions');
    actions.innerHTML = `
      <button class="btn btn-primary" id="autoSendBtn">\u{1F680} Auto-send to all ${targets.length} donors</button>
      <span class="tag ${Notify.twilioReady() ? 'tag-ok' : 'tag-muted'}">
        ${Notify.twilioReady() ? 'WhatsApp API: connected' : 'WhatsApp API: not configured (manual links active)'}</span>`;
    actions.querySelector('#autoSendBtn').addEventListener('click', async e => {
      e.target.disabled = true;
      e.target.textContent = '\u23F3 Broadcasting...';
      let sent = 0, pushed = 0;
      for (const d of targets) {
        const statusEl = listEl.querySelector(`[data-status="${d.id}"]`);
        if (Notify.twilioReady()) {
          const ok = await Notify.sendWhatsApp(d.phone, msg);
          if (ok) { sent++; if (statusEl) statusEl.textContent = '\u2705 WhatsApp sent'; }
          else if (statusEl) statusEl.textContent = '\u26A0\uFE0F send failed \u2014 use manual';
        } else if (statusEl) {
          statusEl.textContent = '\u{1F517} manual link ready';
        }
        if (d.notifyDevice) { Notify.push('\u{1F3D5}\uFE0F New blood camp near you!', msg.split('\n').slice(1, 4).join(' ')); pushed++; }
        await new Promise(r => setTimeout(r, 250)); // gentle pacing
      }
      e.target.textContent = `\u2705 Done${sent ? ` \u00B7 ${sent} WhatsApp sent` : ''}${pushed ? ` \u00B7 ${pushed} device alerts` : ''}`;
    });
    panel.classList.remove('hidden');
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function render() {
    const camps = DB.getAll('camps').sort((a, b) => a.date.localeCompare(b.date));
    document.getElementById('campCount').textContent = camps.length;
    listEl.innerHTML = camps.length ? camps.map(c => `
      <div class="list-item manage-item">
        <div>
          <h4>${esc(c.name)}</h4>
          <p>📍 ${esc(c.venue)}, ${esc(c.area)} · ${esc(fmtDate(c.date))} · ${esc(c.time)}</p>
          <p class="muted">${esc(c.organizer)} · ${(c.interested || []).length} interested</p>
        </div>
        <div class="manage-actions">
          <a class="btn btn-outline" target="_blank" rel="noopener"
             href="${MapUtil.placeUrl(c.venue, c.area)}">🗺️ Map</a>
          <button class="btn btn-remove" data-del="${esc(c.id)}">Delete</button>
        </div>
      </div>`).join('')
      : '<p class="muted">No camps scheduled yet.</p>';

    listEl.querySelectorAll('button[data-del]').forEach(btn =>
      btn.addEventListener('click', () => {
        if (confirm('Remove this camp? Donors will no longer see it.')) {
          DB.remove('camps', btn.dataset.del);
          render();
        }
      }));
  }

  // Refresh list if another device/tab syncs data
  window.addEventListener('lifeline:synced', render);
  render();
});
