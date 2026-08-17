# 🩸 LifeLine — Mumbai Blood Donation Network

A frontend blood bank platform for Mumbai: donors register and track eligibility,
hospitals submit requests matched by real transfusion-compatibility rules, camp staff
register walk-in donors, and admins manage a live inventory board.

## Run it

No build step needed. Open `index.html` in a browser, or serve the folder:

```powershell
npx serve .
```

All data lives in `localStorage` (seeded automatically on first load with real Mumbai
hospitals, upcoming camps, sample donors, and inventory). To reset the demo data, run
`DB.reset()` in the browser console.

## Project structure

```
lifeline/
├── index.html                  # Home: hero, live stats, next camp teaser
├── css/styles.css              # Shared theme (red/white, responsive)
├── pages/
│   ├── camps.html              # Donor camp finder + nearest camp + directions
│   ├── hospitals.html          # Find blood by group + Google Maps directions
│   ├── donor-register.html     # Donor signup
│   ├── donor-dashboard.html    # Eligibility countdown, badges, history
│   ├── request-blood.html      # Patient/hospital request + compatibility match
│   ├── sos.html                # Emergency SOS broadcast to compatible donors
│   ├── camp-staff.html         # Staff: register donors at camps → updates DB
│   ├── manage-camps.html       # Add/delete camp locations (auto-geocoding)
│   ├── hospital-portal.html    # Hospital: requests, transfers, own inventory
│   └── admin-dashboard.html    # Live inventory board + expiry tracking
└── js/
    ├── config.js               # Constants + helpers (uid, esc, dates)
    ├── db.js                   # localStorage data layer + donor logic
    ├── compatibility.js        # Real ABO/Rh transfusion rules
    ├── seed.js                 # Mumbai hospitals, camps, sample data
    ├── map.js                  # Google Maps deep links (no API key)
    ├── firebase-config.js      # Paste Firebase config here to go live
    ├── cloud-sync.js           # Real-time Firestore sync adapter
    ├── server-sync.js          # PHP/MySQL sync adapter (api/)
    ├── auth.js                 # Role gate for staff portals
    ├── notify.js               # Device push + Twilio WhatsApp broadcast
    ├── request-actions.js      # Approve request + WhatsApp patient
    ├── effects.js              # Scroll reveals + animated counters
    └── pages/*.js              # One script per page
└── api/
    ├── config.php              # MySQL credentials (XAMPP defaults)
    ├── schema.sql              # Creates lifeline DB + 9 tables
    └── api.php                 # REST API (GET snapshot / POST collection)
```

## Key implementation notes

- **Data layer**: every page reads/writes through `js/db.js` (`DB.getAll/insert/update`).
  Swapping localStorage for Firebase/Supabase later only touches this file.
- **Compatibility engine**: `js/compatibility.js` holds the recipient → donor-group map
  (e.g. A+ receives from A+, A−, O+, O−). Used by requests, SOS, and donor dashboards.
- **Google Maps directions**: deep links `google.com/maps/dir/?api=1&destination=LAT,LNG`
  — no API key or cost. Distance sorting uses browser geolocation (falls back to Mumbai center).
- **Blood expiry**: every inventory batch carries `expiryDate` (35-day shelf life);
  the admin board flags anything expiring within 7 days.
- **Camp staff flow**: registering a screened donor at a camp automatically adds units
  to the nearest hospital's inventory and updates the donor's cooldown.
- **WhatsApp alerts**: `wa.me/91<phone>?text=...` links are generated for every matched
  donor on SOS/request pages.

- **Camp management**: organizers add camps on `pages/manage-camps.html`; the address is
  geocoded for free via OpenStreetMap Nominatim, so directions just work.
- **WhatsApp camp alerts**: donors opt in at registration (`whatsappAlerts`); publishing a
  new camp shows the organizer a broadcast panel. One click on **🚀 Auto-send** reaches
  every opted-in donor:
  - *Device push* (Notification API) — free, automatic, no setup; donors enable it at
    registration or on their dashboard.
  - *WhatsApp Business* (Twilio) — paste `CONFIG.whatsapp` credentials in `js/config.js`
    and messages send fully automatically (free trial covers thousands of messages).
    Production: proxy via a Firebase Cloud Function to keep the token server-side.
  - *Manual `wa.me` links* remain as fallback — personal WhatsApp cannot auto-send by design.
- **Role-based access**: hospital portal, camp staff, manage-camps and admin pages are
  locked behind logins (`js/auth.js`, `<body data-role="...">`). Demo credentials:
  `admin / lifeline2026`, `hospital / hospital123`, `staff / camp123`.
  Swap for Firebase Authentication in production.

## Going live with a real database (Firebase, ~5 min)

By default all data lives in `localStorage` (per-browser). To share one live database
across every device:

1. Create a free project at https://console.firebase.google.com
2. Project settings → Your apps → **Web app** → copy the `firebaseConfig`
3. Paste it into `js/firebase-config.js`
4. Build → Firestore Database → Create database → **Start in test mode**

That's it — `js/cloud-sync.js` detects the config and mirrors every collection to
Firestore in real time (writes push up, remote changes refresh the page). The Admin
board shows `DB: ☁️ Firebase (live)` when connected.

## Going live with PHP + MySQL (recommended for real hosting)

A complete PHP/MySQL backend ships in `api/` — one central database shared by every
device, browsable in phpMyAdmin.

**Setup (XAMPP, ~5 minutes):**
1. Install XAMPP, start **Apache** + **MySQL**.
2. Copy this `lifeline` folder into `C:\xampp\htdocs\`.
3. In `http://localhost/phpmyadmin` → **Import** → pick `api/schema.sql` → Go.
   Creates the `lifeline` database with 9 real tables (donors, patients, camps,
   hospitals, inventory, requests, sos, transfers, donations).
4. Open `http://localhost/lifeline/` — the admin badge flips to
   **DB: 🐬 MySQL (live)** and your seed data uploads automatically.

XAMPP defaults (`root`, empty password) work as-is; edit `api/config.php` for
cPanel/production. `js/server-sync.js` pulls a snapshot on load (server-newer wins,
safe one-time reload) and pushes every write back (debounced). If PHP is offline the
site silently stays on localStorage — even `npx serve` on :3000 syncs to the XAMPP
MySQL over CORS.

Query it straight from phpMyAdmin:
```sql
SELECT data->>'$.name' AS name, data->>'$.area' AS area, data->>'$.bloodGroup' AS grp
FROM lifeline.donors WHERE data->>'$.bloodGroup' = 'O+';
```

## Roadmap ideas

- WhatsApp Business API / Twilio for fully automated broadcasts
- Firebase Authentication to replace demo logins
- Hospital login + role-based access (staff / hospital / admin)
- Push notifications for SOS alerts and eligibility reminders
