/** LifeLine — shared page effects: scroll reveals + animated counters. */
(function () {
  // Scroll reveal
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('in-view');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Page scripts inject .reveal cards after this file runs (DOMContentLoaded) —
  // watch the DOM and observe any new ones so they never stay invisible.
  new MutationObserver(muts => {
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.classList?.contains('reveal') && !n.classList.contains('in-view')) io.observe(n);
      n.querySelectorAll?.('.reveal:not(.in-view)').forEach(el => io.observe(el));
    }));
  }).observe(document.body, { childList: true, subtree: true });

  // Animated counters (elements with data-target)
  const cio = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const target = parseInt(el.dataset.target, 10) || 0;
      const dur = 1200, t0 = performance.now();
      (function tick(t) {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
      cio.unobserve(el);
    });
  }, { threshold: 0.4 });

  document.querySelectorAll('[data-count]').forEach(el => cio.observe(el));
})();
