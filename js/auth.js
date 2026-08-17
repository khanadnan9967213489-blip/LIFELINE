/**
 * LifeLine — role-based access control (demo mode).
 * Protected pages set <body data-role="admin|hospital|staff">.
 * Without a valid session the page is covered by a login screen.
 *
 * Demo credentials (shown on the login screen):
 *   admin    / lifeline2026   → Admin dashboard + Manage Camps + everything
 *   hospital / hospital123    → Hospital portal
 *   staff    / camp123        → Camp staff registration
 *
 * For production, swap this for Firebase Authentication.
 */
(function () {
  const role = document.body.dataset.role;
  if (!role) return; // public page

  const CREDS = {
    admin: { user: 'admin', pass: 'lifeline2026', label: 'Admin' },
    hospital: { user: 'hospital', pass: 'hospital123', label: 'Hospital Staff' },
    staff: { user: 'staff', pass: 'camp123', label: 'Camp Staff' },
  };
  const KEY = CONFIG.storagePrefix + 'session';

  function session() {
    try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
  }
  function allowed(s) {
    if (!s || !CREDS[s.role]) return false;
    return s.role === 'admin' || s.role === role; // admin can enter every portal
  }

  if (allowed(session())) {
    mountPill(session());
    return;
  }

  // ---- Locked: cover the page with a login screen ----
  function mountLogin() {
    const need = CREDS[role] || CREDS.admin;
    const ov = document.createElement('div');
    ov.className = 'auth-overlay';
    ov.innerHTML = `
      <div class="auth-card">
        <div class="auth-logo">🩸 Life<span>Line</span></div>
        <h2>🔒 ${need.label} Portal</h2>
        <p class="muted">This area is restricted. Sign in to continue.</p>
        <form id="authForm">
          <label>Username <input type="text" id="authUser" autocomplete="off" required /></label>
          <label>Password <input type="password" id="authPass" autocomplete="new-password" required /></label>
          <p id="authError" class="auth-error"></p>
          <button type="submit" class="btn btn-primary btn-block">Sign In</button>
          <button type="button" class="btn btn-outline btn-block" id="authFill">
            ⚡ Fill ${need.label} demo login</button>
        </form>
        <div class="auth-hints">
          <p class="muted small">Demo logins:</p>
          <p class="small">admin / lifeline2026 · hospital / hospital123 · staff / camp123</p>
        </div>
        <a class="auth-back" href="${role ? '../index.html' : 'index.html'}">← Back to public site</a>
      </div>`;
    document.body.appendChild(ov);
    document.body.classList.add('auth-locked');

    ov.querySelector('#authFill').addEventListener('click', () => {
      ov.querySelector('#authUser').value = need.user;
      ov.querySelector('#authPass').value = need.pass;
      ov.querySelector('#authError').textContent = '';
    });

    ov.querySelector('#authForm').addEventListener('submit', e => {
      e.preventDefault();
      const u = ov.querySelector('#authUser').value.trim().toLowerCase();
      const p = ov.querySelector('#authPass').value.trim();

      // Accept the page's own role credentials, or admin credentials anywhere
      const match = Object.entries(CREDS).find(([, c]) => c.user === u && c.pass === p);
      if (!match || !(match[0] === role || match[0] === 'admin')) {
        ov.querySelector('#authError').textContent = '❌ Invalid credentials for this portal.';
        return;
      }
      sessionStorage.setItem(KEY, JSON.stringify({ role: match[0], user: u, label: match[1].label }));
      window.location.reload();
    });
  }

  // ---- Unlocked: small status pill with logout ----
  function mountPill(s) {
    document.addEventListener('DOMContentLoaded', () => {
      const pill = document.createElement('div');
      pill.className = 'auth-pill';
      pill.innerHTML = `🔓 <b>${typeof esc === 'function' ? esc(s.label) : s.label}</b>
        <button class="auth-logout" type="button">Logout</button>`;
      document.body.appendChild(pill);
      pill.querySelector('.auth-logout').addEventListener('click', () => {
        sessionStorage.removeItem(KEY);
        window.location.href = '../index.html';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', mountLogin);
})();
