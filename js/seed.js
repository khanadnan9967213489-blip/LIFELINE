/**
 * LifeLine — seed data: real Mumbai hospitals, upcoming camps,
 * sample inventory, donors. Loaded once per browser (localStorage).
 */

/* ---------------- Mumbai hospitals (with coordinates) ---------------- */
const MUMBAI_HOSPITALS = [
  { name: 'KEM Hospital', area: 'Parel', lat: 19.0010, lng: 72.8420, phone: '022-24107000', hasBloodBank: true },
  { name: 'JJ Hospital', area: 'Byculla', lat: 18.9582, lng: 72.8356, phone: '022-23795150', hasBloodBank: true },
  { name: 'Lilavati Hospital', area: 'Bandra West', lat: 19.0510, lng: 72.8290, phone: '022-26751000', hasBloodBank: true },
  { name: 'Nanavati Hospital', area: 'Vile Parle West', lat: 19.1009, lng: 72.8347, phone: '022-68346666', hasBloodBank: true },
  { name: 'Hinduja Hospital', area: 'Mahim', lat: 19.0446, lng: 72.8386, phone: '022-24449141', hasBloodBank: true },
  { name: 'Bombay Hospital', area: 'Marine Lines', lat: 18.9451, lng: 72.8257, phone: '022-22067890', hasBloodBank: true },
  { name: 'Fortis Hospital', area: 'Mulund West', lat: 19.1730, lng: 72.9440, phone: '022-45676000', hasBloodBank: true },
  { name: 'Hiranandani Hospital', area: 'Powai', lat: 19.1170, lng: 72.9110, phone: '022-25763300', hasBloodBank: true },
  { name: 'Cooper Hospital', area: 'Vile Parle East', lat: 19.0993, lng: 72.8479, phone: '022-26203945', hasBloodBank: true },
  { name: 'Sion Hospital', area: 'Sion', lat: 19.0422, lng: 72.8649, phone: '022-24076381', hasBloodBank: true },
  { name: 'Nair Hospital', area: 'Mumbai Central', lat: 18.9730, lng: 72.8347, phone: '022-23020555', hasBloodBank: true },
  { name: 'Apollo Hospitals', area: 'CBD Belapur, Navi Mumbai', lat: 19.0330, lng: 73.0220, phone: '022-62806280', hasBloodBank: true },
];

/* ---------------- Upcoming blood camps ---------------- */
function upcomingCamps() {
  const today = new Date();
  const plus = days => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  };
  return [
    { name: 'Red Cross Mega Camp', organizer: 'Indian Red Cross Society', venue: 'Azad Maidan, Fort', area: 'Fort', date: plus(2), time: '9:00 AM – 5:00 PM', lat: 18.9388, lng: 72.8295 },
    { name: 'Andheri Youth Drive', organizer: 'Lions Club Andheri', venue: 'Andheri Sports Complex', area: 'Andheri West', date: plus(5), time: '10:00 AM – 4:00 PM', lat: 19.1197, lng: 72.8464 },
    { name: 'Bandra Beach Camp', organizer: 'Rotary Club Bandra', venue: 'Carter Road Promenade', area: 'Bandra West', date: plus(9), time: '8:00 AM – 2:00 PM', lat: 19.0544, lng: 72.8230 },
    { name: 'Powai Tech Donors', organizer: 'Hiranandani Foundation', venue: 'Hiranandani Gardens', area: 'Powai', date: plus(12), time: '9:30 AM – 4:30 PM', lat: 19.1176, lng: 72.9060 },
    { name: 'Dadar Shivaji Park Camp', organizer: 'Mumbai Blood Bank', venue: 'Shivaji Park', area: 'Dadar', date: plus(16), time: '9:00 AM – 5:00 PM', lat: 19.0245, lng: 72.8416 },
    { name: 'Mulund Charity Camp', organizer: 'Fortis Foundation', venue: 'Fortis Hospital Grounds', area: 'Mulund West', date: plus(21), time: '10:00 AM – 4:00 PM', lat: 19.1730, lng: 72.9440 },
  ];
}

/* ---------------- Sample donors ---------------- */
const SAMPLE_DONORS = [
  { name: 'Rahul Sharma', phone: '9820011001', bloodGroup: 'O+', dob: '1994-05-12', gender: 'Male', area: 'Andheri West', donationCount: 4, lastDonation: '2026-04-10' },
  { name: 'Priya Nair', phone: '9820011002', bloodGroup: 'A+', dob: '1997-09-21', gender: 'Female', area: 'Bandra West', donationCount: 2, lastDonation: '2026-01-15' },
  { name: 'Amit Deshmukh', phone: '9820011003', bloodGroup: 'B+', dob: '1990-02-03', gender: 'Male', area: 'Dadar', donationCount: 6, lastDonation: '2026-03-22' },
  { name: 'Sana Sheikh', phone: '9820011004', bloodGroup: 'O-', dob: '1996-11-30', gender: 'Female', area: 'Powai', donationCount: 3, lastDonation: '2026-02-18' },
  { name: 'Vikram Rao', phone: '9820011005', bloodGroup: 'AB+', dob: '1988-07-08', gender: 'Male', area: 'Sion', donationCount: 1, lastDonation: null },
  { name: 'Meera Iyer', phone: '9820011006', bloodGroup: 'A-', dob: '1999-04-19', gender: 'Female', area: 'Vile Parle West', donationCount: 0, lastDonation: null },
];

/* ---------------- Seed function ---------------- */
function seedDatabase() {
  if (localStorage.getItem(CONFIG.storagePrefix + 'seeded')) return;

  // Hospitals
  const hospitals = MUMBAI_HOSPITALS.map(h => ({ ...h, id: uid('hosp') }));
  DB.setAll('hospitals', hospitals);

  // Camps
  const camps = upcomingCamps().map(c => ({ ...c, id: uid('camp'), interested: [] }));
  DB.setAll('camps', camps);

  // Donors
  const donors = SAMPLE_DONORS.map(d => ({ ...d, id: uid('donor'), consent: true }));
  DB.setAll('donors', donors);

  // Inventory: random-ish stock per hospital, with expiry dates
  const inventory = [];
  const now = new Date();
  hospitals.forEach((h, hi) => {
    BLOOD_GROUPS.forEach((g, gi) => {
      const units = (hi + gi) % 7; // deterministic spread incl. some 0s
      if (units > 0) {
        const expiry = new Date(now);
        expiry.setDate(expiry.getDate() + 4 + ((hi * 3 + gi * 5) % 30)); // 4–33 days left
        inventory.push({
          id: uid('inv'),
          hospitalId: h.id,
          bloodGroup: g,
          units,
          status: 'available',
          collectedOn: new Date(now.getTime() - 86400000 * 5).toISOString(),
          expiryDate: expiry.toISOString(),
        });
      }
    });
  });
  DB.setAll('inventory', inventory);

  DB.setAll('requests', []);
  DB.setAll('sos', []);
  DB.setAll('transfers', []);
  DB.setAll('donations', []);
  DB.setAll('patients', []);

  localStorage.setItem(CONFIG.storagePrefix + 'seeded', '1');
}

/** Ensure DB is seeded whenever any page loads seed.js. */
seedDatabase();
