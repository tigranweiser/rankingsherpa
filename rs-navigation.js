
(() => {
  const toggle = document.querySelector('.toggle');
  const menu = document.getElementById('menu');
  function openMenu(on) {
    toggle.setAttribute('aria-expanded', String(on));
    menu.classList.toggle('open', on);
  }
  toggle.addEventListener('click', e => {
    openMenu(!menu.classList.contains('open'));
    if (e.detail === 0 && menu.classList.contains('open')) menu.querySelector('a').focus();
  });
  document.addEventListener('focusin', e => {
    if (!menu.contains(e.target) && e.target !== toggle) openMenu(false);
  });
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) openMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      openMenu(false);
      toggle.focus();
    }
  });
  for (const b of document.querySelectorAll('[data-print]')) b.addEventListener('click', () => window.print());
  const comparison = document.querySelector('.sample-comparison');
  function selectExample(tier) {
    if (!comparison) return;
    comparison.dataset.selected = tier;
    for (const button of comparison.querySelectorAll('button[data-tier]')) {
      button.setAttribute('aria-pressed', String(button.dataset.tier === tier));
    }
  }
  if (comparison) {
    for (const button of comparison.querySelectorAll('button[data-tier]')) {
      button.addEventListener('click', () => {
        selectExample(button.dataset.tier);
        const audit = button.dataset.tier === 'audit';
        const prefix = document.querySelector('[data-page]') ? '#/sample-report' : '';
        const suffix = audit ? (prefix ? '?audit' : '#audit-example') : '';
        try { history.replaceState(null, '', location.href.split('#')[0] + prefix + suffix); } catch {}
      });
    }
    const restoreExample = () => selectExample(['#audit-example', '#/sample-report?audit'].includes(location.hash) ? 'audit' : 'check');
    window.addEventListener('hashchange', restoreExample);
    restoreExample();
  }
  // Local copies of a multi-page download need explicit index filenames.
  if (location.protocol === 'file:' && !document.querySelector('[data-page]')) {
    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (/^\.{1,2}\//.test(href)) a.setAttribute('href', href.replace(/\/(?=#|$)/, '/index.html'));
    });
  }
  // The self-contained preview uses the same content with local hash navigation.
  const pages = Array.from(document.querySelectorAll('[data-page]'));
  if (!pages.length) return;
  function showPage(event) {
    const hash = location.hash.slice(1);
    if (hash === 'privacy' || hash === 'impressum' || hash === 'main') return;
    const target = pages.find(p => hash.split('?')[0] === '/' + p.dataset.page) || pages[0];
    for (const page of pages) page.hidden = page !== target;
    document.title = target.dataset.title;
    document.querySelector('meta[name=description]').content=target.dataset.description;
    const dest = hash && document.getElementById(hash);
    if (dest) dest.scrollIntoView();
    else if (event || hash) {
      window.scrollTo({top:0,behavior:'instant'});
      document.getElementById('main').focus({preventScroll:true});
    }
  }
  window.addEventListener('hashchange', showPage);
  showPage();
})();

