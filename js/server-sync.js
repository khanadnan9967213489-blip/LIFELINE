/**
 * LifeLine — MySQL (PHP) sync adapter.
 *
 * Makes the whole app run on the central MySQL database instead of the
 * browser's localStorage, WITHOUT touching any page script:
 *
 *  - On load: pulls a snapshot from api/api.php. Server newer → adopt server
 *    data and reload once. Local newer (or server empty) → push local up.
 *  - On every DB write (db.js dispatches 'lifeline:write'): the changed
 *    collection is pushed to MySQL (debounced).
 *
 * If the PHP server is unreachable the site silently stays in local mode.
 */
(function () {
  const script = document.currentScript;
  const base = script ? script.src.replace(/js\/server-sync\.js$/, '') : '';
  const API = base + 'api/api.php';
  const COLLECTIONS = ['donors', 'patients', 'camps', 'hospitals',
    'inventory', 'requests', 'sos', 'transfers', 'donations'];
  const META_KEY = 'lifeline_sync_meta';
  const RELOAD_FLAG = 'lifeline_mysql_reloaded';

  let enabled = false;
  let booting = true;

  const meta = () => { try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch { return {}; } };
  const setMeta = m => localStorage.setItem(META_KEY, JSON.stringify(m));
  const localRows = c => { try { return JSON.parse(localStorage.getItem('lifeline_' + c)) || []; } catch { return []; } };

  async function push(c, rows, ts) {
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection: c, rows, updatedAt: ts }),
      });
      return res.ok;
    } catch { return false; } // PHP/MySQL offline → keep local mode
  }

  async function boot() {
    let snap;
    try {
      const res = await fetch(API + '?all=1', { cache: 'no-store' });
      snap = await res.json();
    } catch { booting = false; return; }
    if (!snap || !snap.ok) { booting = false; return; }

    // MySQL reached — flip the app into server mode
    enabled = true;
    window.LIFELINE_MYSQL = true;
    window.dispatchEvent(new CustomEvent('lifeline:dbmode', { detail: 'mysql' }));

    const m = meta();
    let adopted = false;

    for (const c of COLLECTIONS) {
      const serverList = snap.collections[c] || [];
      const serverRows = serverList.map(x => x.row);
      const serverTs = serverList.reduce((s, x) => Math.max(s, x.updatedAt || 0), 0);
      const localTs = m[c] || 0;
      const mine = localRows(c);
      const same = JSON.stringify(serverRows) === JSON.stringify(mine);

      if (serverTs > localTs && !same && serverRows.length) {
        // Server has newer truth → adopt it
        localStorage.setItem('lifeline_' + c, JSON.stringify(serverRows));
        m[c] = serverTs;
        adopted = true;
      } else if ((localTs > serverTs && !same) || (!serverRows.length && mine.length)) {
        // Local is ahead, or server table is empty → seed/push up
        const ts = Math.max(localTs, Date.now());
        if (await push(c, mine, ts)) m[c] = ts;
      } else if (serverRows.length && !same) {
        localStorage.setItem('lifeline_' + c, JSON.stringify(serverRows));
        m[c] = serverTs;
        adopted = true;
      }
    }
    setMeta(m);
    booting = false;

    if (adopted && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      location.reload();
    } else if (!adopted) {
      sessionStorage.removeItem(RELOAD_FLAG);
    }
  }

  // Push local writes to MySQL (debounced, per changed collection)
  const pending = new Set();
  let timer = null;
  window.addEventListener('lifeline:write', e => {
    if (!enabled || booting || !e.detail?.name) return;
    pending.add(e.detail.name);
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const m = meta();
      for (const c of [...pending]) {
        const ts = Date.now();
        if (await push(c, localRows(c), ts)) { m[c] = ts; setMeta(m); }
      }
      pending.clear();
    }, 600);
  });

  boot();
})();
