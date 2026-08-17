/**
 * LifeLine — cloud sync adapter.
 * Mirrors every localStorage collection to Firebase Firestore in real time.
 * Inactive unless js/firebase-config.js contains a real config.
 *
 * Strategy: one Firestore document per collection ({ rows, updatedAt, origin }).
 * Local writes push to the cloud; remote changes overwrite localStorage and
 * refresh the page so every screen stays live.
 */
(function () {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) return; // offline mode — nothing to do

  const COLLECTIONS = ['donors', 'camps', 'hospitals', 'inventory',
    'requests', 'sos', 'transfers', 'donations', 'patients'];
  const CDN = [
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  ];
  const clientId = sessionStorage.getItem('lifeline_client') ||
    sessionStorage.setItem('lifeline_client', Math.random().toString(36).slice(2)) ||
    sessionStorage.getItem('lifeline_client');

  const lastLocalWrite = {};
  let firestore = null;

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
  }

  async function getDb() {
    if (firestore) return firestore;
    for (const src of CDN) await loadScript(src);
    if (!window.firebase.apps.length) window.firebase.initializeApp(cfg);
    firestore = window.firebase.firestore();
    listen();
    return firestore;
  }

  /** Push one collection to the cloud. */
  async function push(name) {
    try {
      const db = await getDb();
      await db.collection('lifeline').doc(name).set({
        rows: DB.getAll(name),
        updatedAt: Date.now(),
        origin: clientId,
      });
    } catch (err) {
      console.warn('[LifeLine cloud] push failed for', name, err);
    }
  }

  /** Subscribe to remote changes. */
  function listen() {
    COLLECTIONS.forEach(name => {
      firestore.collection('lifeline').doc(name).onSnapshot(snap => {
        if (!snap.exists) return;
        const data = snap.data();
        if (data.origin === clientId) return;                 // our own echo
        if ((data.updatedAt || 0) <= (lastLocalWrite[name] || 0)) return;
        localStorage.setItem(CONFIG.storagePrefix + name, JSON.stringify(data.rows || []));
        scheduleReload();
      });
    });
  }

  /** Debounced reload so remote updates show on this screen. */
  let reloadTimer = null;
  function scheduleReload() {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      const writingRecently = Object.values(lastLocalWrite)
        .some(t => Date.now() - t < 3000);
      if (!writingRecently) window.location.reload();
    }, 800);
  }

  // Local writes (dispatched by db.js) get pushed to the cloud
  window.addEventListener('lifeline:write', e => {
    const name = e.detail && e.detail.name;
    if (!name || !COLLECTIONS.includes(name)) return;
    lastLocalWrite[name] = Date.now();
    push(name);
  });

  getDb().catch(err => console.warn('[LifeLine cloud] init failed', err));
})();
