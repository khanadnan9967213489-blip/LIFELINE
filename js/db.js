/**
 * LifeLine — localStorage database layer.
 * Every page reads/writes through this single API so the whole app
 * stays consistent (and can be swapped for a real backend later).
 *
 * Collections: donors, patients, camps, hospitals, inventory,
 *              requests, sos, transfers, donations, badges (on donor)
 */
const DB = {
  _key(name) {
    return CONFIG.storagePrefix + name;
  },

  /** Read a full collection (array). */
  getAll(name) {
    try {
      return JSON.parse(localStorage.getItem(this._key(name))) || [];
    } catch {
      return [];
    }
  },

  /** Overwrite a full collection. */
  setAll(name, rows) {
    localStorage.setItem(this._key(name), JSON.stringify(rows));
    window.dispatchEvent(new CustomEvent('lifeline:write', { detail: { name } }));
  },

  /** Append one record, returns the record. */
  insert(name, record) {
    const rows = this.getAll(name);
    if (!record.id) record.id = uid(name.slice(0, -1));
    record.createdAt = record.createdAt || new Date().toISOString();
    rows.push(record);
    this.setAll(name, rows);
    return record;
  },

  /** Find one record by id. */
  findById(name, id) {
    return this.getAll(name).find(r => r.id === id) || null;
  },

  /** Update one record by id (merge patch). */
  update(name, id, patch) {
    const rows = this.getAll(name);
    const i = rows.findIndex(r => r.id === id);
    if (i === -1) return null;
    rows[i] = { ...rows[i], ...patch };
    this.setAll(name, rows);
    return rows[i];
  },

  /** Delete one record by id. */
  remove(name, id) {
    this.setAll(name, this.getAll(name).filter(r => r.id !== id));
  },

  /** Reset the whole database back to seed data. */
  reset() {
    Object.keys(localStorage)
      .filter(k => k.startsWith(CONFIG.storagePrefix))
      .forEach(k => localStorage.removeItem(k));
    if (typeof seedDatabase === 'function') seedDatabase();
  },
};

/* ---------- Domain helpers built on top of the raw layer ---------- */

/** Total available units of a blood group across all hospitals. */
function totalUnits(bloodGroup) {
  return DB.getAll('inventory')
    .filter(u => u.bloodGroup === bloodGroup && u.status === 'available')
    .reduce((sum, u) => sum + u.units, 0);
}

/** Inventory rows for one hospital. */
function hospitalInventory(hospitalId) {
  return DB.getAll('inventory').filter(u => u.hospitalId === hospitalId);
}

/** Eligible donors who can give TO a recipient blood group. */
function compatibleDonors(recipientGroup) {
  const donors = DB.getAll('donors');
  return donors.filter(d =>
    d.consent !== false &&
    Compatibility.canDonate(d.bloodGroup, recipientGroup) &&
    DonorLogic.isEligible(d).eligible
  );
}

/** Current logged-in donor (single-browser demo: one donor per device). */
const DonorSession = {
  get() {
    const id = localStorage.getItem(CONFIG.storagePrefix + 'currentDonor');
    return id ? DB.findById('donors', id) : null;
  },
  set(id) {
    localStorage.setItem(CONFIG.storagePrefix + 'currentDonor', id);
  },
  clear() {
    localStorage.removeItem(CONFIG.storagePrefix + 'currentDonor');
  },
};

/** Donor eligibility + badge logic. */
const DonorLogic = {
  isEligible(donor) {
    const age = Math.floor(daysBetween(donor.dob, new Date()) / 365.25);
    if (age < CONFIG.donorMinAge || age > CONFIG.donorMaxAge)
      return { eligible: false, reason: `Age ${age} outside ${CONFIG.donorMinAge}–${CONFIG.donorMaxAge}` };
    if (donor.lastDonation) {
      const daysSince = daysBetween(donor.lastDonation, new Date());
      if (daysSince < CONFIG.donorCooldownDays)
        return {
          eligible: false,
          reason: `Wait ${CONFIG.donorCooldownDays - daysSince} more days (90-day gap rule)`,
          daysLeft: CONFIG.donorCooldownDays - daysSince,
        };
    }
    return { eligible: true };
  },

  /** Award badges based on donationCount. */
  badges(donationCount) {
    const tiers = [
      { at: 1, icon: '🥉', name: 'First Drop' },
      { at: 3, icon: '🥈', name: 'Lifesaver' },
      { at: 5, icon: '🥇', name: 'Hero' },
      { at: 10, icon: '🏆', name: 'Legend' },
    ];
    return tiers.filter(t => donationCount >= t.at);
  },
};
