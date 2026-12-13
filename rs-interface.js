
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
    if (service.value === 'General inquiry') {
      nextStep.textContent = 'We’ll reply by email.';
    } else if (service.value === 'Managed SEO') {
      nextStep.textContent = 'We’ll email you to arrange a consultation.';
    } else {
      nextStep.textContent = 'We’ll discuss the details by email and send a PayPal invoice only with your approval.';
    }
  }
  service.addEventListener('change', showTerms);
  document.querySelectorAll('[data-contact]').forEach(button => {
    button.addEventListener('click', () => {
      if (!sending) {
        service.value = button.dataset.contact;
        review.hidden = true;
        message.open = Boolean(form.elements.message.value);
        showTerms();
        form.elements.website.setCustomValidity('');
      }
      dialog.showModal();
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
      message.open = false;
      review.textContent = 'Inquiry sent. No order was placed. We’ll be in touch by email.';
    } catch (error) {
      review.setAttribute('data-error', '');
      review.textContent = 'Delivery unconfirmed. Please retry or email us directly.';
    } finally {
      sending = false;
      for (const field of form.querySelectorAll('input,textarea,select,button')) field.disabled = false;
      submit.textContent = 'Send inquiry';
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

