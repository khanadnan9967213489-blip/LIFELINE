/**
 * LifeLine — shared request queue UI.
 * Staff can open any incoming blood request, approve it, and one-tap send an
 * appropriate WhatsApp confirmation to the patient's given number.
 */
const RequestQueue = {
  /** Compose the patient-facing approval message. */
  message(r, h) {
    const when = r.urgency === 'critical' ? 'immediately — this is a critical request'
      : r.urgency === 'urgent' ? 'within 24 hours'
        : 'within 2–3 days';
    return `Namaste 🙏 ${r.patientName},\n` +
      `Good news — your blood request is APPROVED ✅\n` +
      `🩸 ${r.bloodGroup} · ${r.units} unit(s)\n` +
      `🏥 ${h ? `${h.name}, ${h.area}` : 'your chosen hospital, Mumbai'}\n` +
      `🕐 Arrangement ready ${when}.\n` +
      `Show this message at the blood bank desk.\n— LifeLine Mumbai 🩸`;
  },

  /** Render the pending request queue into `el` with approve/fulfill actions. */
  render(el) {
    const requests = DB.getAll('requests')
      .filter(r => r.status !== 'fulfilled')
      .sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1));

    el.innerHTML = requests.length ? requests.map(r => {
      const h = DB.findById('hospitals', r.hospitalId);
      return `
      <div class="list-item ${r.urgency === 'critical' ? 'item-critical' : ''}">
        <h4>${esc(r.patientName)} — ${esc(r.bloodGroup)} × ${Number(r.units)}
          <span class="tag ${r.status === 'approved' ? 'tag-ok' : 'tag-muted'}">${esc(r.status)}</span>
          <span class="tag ${r.urgency === 'critical' ? 'tag-danger' : 'tag-muted'}">${esc(r.urgency)}</span></h4>
        <p class="muted">📞 +91 ${esc(r.phone)} · 🏥 ${esc(h ? h.name : '—')} · ${esc(fmtDate(r.createdAt))}</p>
        ${r.notes ? `<p class="muted">📝 ${esc(r.notes)}</p>` : ''}
        <p class="muted">Compatible donor groups:
          <strong>${Compatibility.canReceiveFrom[r.bloodGroup].map(esc).join(', ')}</strong></p>
        <div class="panel-actions">
          <button class="btn btn-primary" data-approve="${esc(r.id)}">✅ Approve &amp; Message Patient</button>
          <button class="btn btn-outline" data-fulfill="${esc(r.id)}">Mark Fulfilled</button>
        </div>
      </div>`;
    }).join('') : '<p class="muted">No pending requests. 🙏</p>';

    el.querySelectorAll('[data-approve]').forEach(btn =>
      btn.addEventListener('click', () => {
        const r = DB.findById('requests', btn.dataset.approve);
        if (!r) return;
        const h = DB.findById('hospitals', r.hospitalId);
        DB.update('requests', r.id, { status: 'approved', approvedAt: new Date().toISOString() });
        // Open WhatsApp with the approval message pre-filled to the given number
        window.open(`https://wa.me/91${r.phone}?text=${encodeURIComponent(this.message(r, h))}`, '_blank');
        this.render(el);
      }));

    el.querySelectorAll('[data-fulfill]').forEach(btn =>
      btn.addEventListener('click', () => {
        DB.update('requests', btn.dataset.fulfill, { status: 'fulfilled' });
        this.render(el);
      }));
  },
};
