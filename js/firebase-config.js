/**
 * LifeLine — cloud database configuration.
 *
 * PASTE YOUR FIREBASE CONFIG BELOW to switch from localStorage (single browser)
 * to a real shared database (Firebase Firestore — free tier).
 *
 * How to get it (5 minutes):
 *  1. Go to https://console.firebase.google.com → Add project (any name, e.g. "lifeline")
 *  2. Project settings → "Your apps" → Web app → copy the firebaseConfig object
 *  3. Paste it below.
 *  4. In the console: Build → Firestore Database → Create database → Start in TEST MODE
 *
 * Until you paste a config, LifeLine runs fully offline on localStorage.
 */
window.FIREBASE_CONFIG = {
  apiKey: '',            // e.g. 'AIzaSy...'
  authDomain: '',        // e.g. 'lifeline-xxxxx.firebaseapp.com'
  projectId: '',         // e.g. 'lifeline-xxxxx'
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};
