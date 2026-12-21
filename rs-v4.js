(() => {
  const menu = document.getElementById('menu');
  const nav = document.querySelector('.nav-trigger');
  const services = document.getElementById('seo-trigger');
  const list = document.getElementById('seo-menu');
  // Older pages list SEO first. Move the link itself to preserve keyboard order and relative URLs.
  const firstService = list.firstElementChild;
  if (firstService && firstService.textContent.trim() === 'SEO Services') {
    list.appendChild(firstService);
  }
  const mobile = matchMedia('(max-width:1000px)');
  function seo(open) {
    services.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  }
  function showNav(open) {
    nav.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open);
    if (!open) seo(false);
  }
  nav.addEventListener('click', () => showNav(!menu.classList.contains('open')));
  services.addEventListener('click', () => seo(list.hidden));
  services.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      seo(true);
      list.querySelector('a').focus();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!list.hidden) { seo(false); services.focus(); }
    else if (menu.classList.contains('open')) { showNav(false); nav.focus(); }
  });
  function dismiss(e) {
    if (nav.contains(e.target)) return;
    if (!menu.contains(e.target) || (e.type === 'click' && e.target.closest('a'))) showNav(false);
    else if (!services.parentElement.contains(e.target)) seo(false);
  }
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);
  if (mobile.addEventListener) mobile.addEventListener('change', () => showNav(false));
  else mobile.addListener(() => showNav(false));
  window.addEventListener('hashchange', () => showNav(false));
  const switches = document.querySelectorAll('.switcher button');
  for (const button of switches) {
    button.addEventListener('click', () => {
      for (const option of switches) {
        option.setAttribute('aria-pressed', String(option === button));
        document.getElementById(option.getAttribute('aria-controls')).hidden = option !== button;
      }
    });
  }
})();

(() => {
  const dialog = document.querySelector('#inquiry');
  const form = document.querySelector('#contact');
  const service = document.querySelector('#offer');
  const review = document.querySelector('#review');
  const price = document.querySelector('#offer-price');
  const note = document.querySelector('#form-note');
  const message = form.querySelector('details');
  const submit = form.querySelector('button[type="submit"]');
  let sending = false;

  // Keep the reassurance next to the action on every page using this dialog.
  const reassurance = document.createElement('strong');
  reassurance.textContent = 'Sending this won’t place an order.';
  const nextStep = document.createElement('span');
  if (location.protocol === 'file:' || document.documentElement.hasAttribute('data-preview')) reassurance.textContent='Preview only. No order or email will be sent.';
  note.append(reassurance, nextStep);
  submit.before(note);
  submit.setAttribute('aria-describedby', note.id);
  note.setAttribute('aria-live', 'polite');
  Object.assign(note.style, {
    margin: '0 0 12px', padding: '11px 14px', textAlign: 'left',
    color: 'var(--ink)', background: '#ffebdd', borderLeft: '3px solid var(--orange)'
  });
  Object.assign(reassurance.style, {
    display: 'block', marginBottom: '3px', font: '700 16px/1.3 var(--display)',
    letterSpacing: '-0.025em'
  });

  function showTerms() {
    price.value = service.selectedOptions[0].dataset.price || '';
    const compare = service.value === 'Provider comparison';
    const leads = service.value === 'Lead Generation';
    document.querySelector('#dialog-title').innerHTML=compare?'Plan your switch<span>.</span>':'Let’s talk<span>.</span>';
    form.querySelector('label[for=url]').textContent=compare?'Your website or current provider’s website':'Website';
    submit.textContent=compare?'Send my request':'Send inquiry';
    if(compare){
      message.open=true;
      message.querySelector('summary').firstChild.textContent='What’s changing? ';
      form.elements.message.placeholder='Which service is ending, when do you need to switch and what would you like us to negotiate?';
      form.elements.message.setAttribute('aria-label','Current service, deadline and priorities (optional)');
      nextStep.textContent='We’ll ask your permission before including you in a group request. There’s no obligation to switch.';
      return;
    }
    const general = service.value === 'General inquiry';
    message.querySelector('summary').firstChild.textContent = leads ? 'Who would you like to reach? ' : 'Add a message ';
    form.elements.message.setAttribute('aria-label', leads ? 'What you offer and who you want to reach (optional)' : 'Message (optional)');
    form.elements.message.placeholder = leads ? 'What do you offer? Which companies or markets are you interested in?' : general ? 'How can we help?' : 'What would you like to improve?';
    if (leads) {
      nextStep.textContent = 'We’ll discuss your ideal customers and agree on pricing by email before we start.';
    } else if (service.value === 'General inquiry') {
      nextStep.textContent = 'We’ll reply by email.';
    } else if (service.value === 'Managed SEO') {
      nextStep.textContent = 'We’ll email you to arrange a consultation.';
    } else {
      nextStep.textContent = 'We’ll discuss the details by email and send a PayPal invoice only with your approval.';
    }
  }
  service.addEventListener('change', () => {
    message.open = service.value === 'Lead Generation' || Boolean(form.elements.message.value);
    showTerms();
  });
  document.querySelectorAll('[data-contact]').forEach(button => {
    button.addEventListener('click', () => {
      if (!sending) {
        service.value = button.dataset.contact;
        review.hidden = true;
        message.open = service.value === 'Lead Generation' || Boolean(form.elements.message.value);
        showTerms();
        form.elements.website.setCustomValidity('');
      }
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  document.querySelector('#close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  form.addEventListener('input', () => { form.elements.website.setCustomValidity(''); if (!sending) review.hidden = true; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const website = form.elements.website;
    const raw = website.value.trim();
    let url;
    try {
      url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw);
      if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.includes('.') ||
          url.hostname.startsWith('.') || url.hostname.endsWith('.') || url.username || url.password) throw Error();
    } catch {
      website.setCustomValidity('Enter a website like example.com.');
      website.reportValidity();
      return;
    }
    if (location.protocol === 'file:' || document.documentElement.hasAttribute('data-preview')) {
      review.removeAttribute('data-error');
      review.textContent='Preview only. No inquiry was sent.';
      review.hidden=false;
      review.scrollIntoView({block:'nearest'});
      return;
    }
    const payload = new FormData(form);
    payload.set('website', url.href);
    const quote = service.selectedOptions[0].dataset.price;
    if (quote) payload.set('listed_price', quote.replace('$', 'USD '));
    sending = true;
    for (const field of form.querySelectorAll('input,textarea,select,button')) field.disabled = true;
    submit.textContent = 'Sending…';
    review.hidden = true;
    review.removeAttribute('data-error');
    try {
      const response = await fetch(form.action, {
        ...(typeof AbortSignal.timeout === 'function' ? {signal: AbortSignal.timeout(30000)} : {}),
        method: form.method,
        headers: { Accept: 'application/json' },
        body: payload
      });
      if (!response.ok) {
        const result = await response.json();
        review.setAttribute('data-error', '');
        review.textContent = result.errors?.[0]?.message || 'Please check your details and try again.';
        return;
      }
      const selected = service.value;
      form.reset();
      service.value = selected;
      showTerms();
      message.open = selected === 'Lead Generation' || selected === 'Provider comparison';
      review.textContent = 'Inquiry sent. No order was placed. We’ll be in touch by email.';
    } catch (error) {
      review.setAttribute('data-error', '');
      review.textContent = 'Delivery unconfirmed. Please retry or email us directly.';
    } finally {
      sending = false;
      for (const field of form.querySelectorAll('input,textarea,select,button')) field.disabled = false;
      submit.textContent = service.value === 'Provider comparison' ? 'Send my request' : 'Send inquiry';
      review.hidden = false;
      if (dialog.open) review.scrollIntoView({block:'nearest'});
    }
  });
})();


// Both notices can be opened from the page or by a direct link.
(() => {
  const notices = [...document.querySelectorAll('dialog.notice')];

  function openNotice(panel) {
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }

  function showLinkedNotice() {
    for (const panel of notices) {
      if (location.hash === '#' + panel.id) openNotice(panel);
      else if (panel.open) panel.close();
    }
  }

  for (const panel of notices) {
    const toggle = panel.querySelector('.notice-language');
    toggle.addEventListener('click', () => {
      panel.lang = panel.lang === 'en' ? 'de' : 'en';
      toggle.textContent = panel.lang === 'en' ? 'Deutsch' : 'English';
      toggle.lang = panel.lang === 'en' ? 'de' : 'en';
      panel.setAttribute('aria-labelledby', panel.id + '-' + panel.lang);
      panel.querySelector('.icon').setAttribute('aria-label', panel.lang === 'en' ? 'Close' : 'Schließen');
      panel.scrollTop = 0;
    });
    panel.querySelector('.icon').addEventListener('click', () => panel.close());
    panel.addEventListener('click', event => {
      if (event.target !== panel) return;
      const bounds = panel.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) panel.close();
    });
    panel.addEventListener('close', () => {
      if (location.hash === '#' + panel.id) {
        const page = document.querySelector('[data-page]:not([hidden])');
        const fallback = page && page.dataset.page !== 'home' ? '#/' + page.dataset.page : '';
        history.replaceState(null, '', location.href.split('#')[0] + fallback);
      }
    });
  }

  for (const link of document.querySelectorAll('a[data-notice]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openNotice(document.getElementById(link.hash.slice(1)));
    });
  }
  window.addEventListener('hashchange', showLinkedNotice);
  showLinkedNotice();
})();



(() => {
  document.querySelectorAll('[data-print]').forEach(b=>b.addEventListener('click',()=>window.print()));
  if (location.protocol !== 'file:' || document.documentElement.hasAttribute('data-preview')) return;
  for (const link of document.querySelectorAll('a[href]')) {
    const path=link.getAttribute('href');
    if (/^\.{1,2}\//.test(path)) link.setAttribute('href',path.replace(/\/(?=#|$)/, '/index.html'));
  }
})();
