/** LifeLine — staff menu dropdown toggle (shared by all pages). */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('staffToggle');
    const menu = document.getElementById('staffDropdown');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', e => {
      e.stopPropagation();
      menu.classList.toggle('open');
    });
    // Close when clicking anywhere else
    document.addEventListener('click', e => {
      if (!e.target.closest('.staff-menu')) menu.classList.remove('open');
    });
  });
})();
