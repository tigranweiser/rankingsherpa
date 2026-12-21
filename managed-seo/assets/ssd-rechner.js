(() => {
  'use strict';
  const box = document.querySelector('#ssd-rechner');
  if (!box) return;
  const inputs = [...box.querySelectorAll('input')];
  const rows = [...box.querySelectorAll('[data-capacity]')];
  const total = box.querySelector('[data-storage-total]');
  const results = box.querySelector('.storage-results');
  const gb = n => new Intl.NumberFormat('de-DE', {maximumFractionDigits: 2}).format(n) + ' GB';
  function update() {
    const valid = inputs.every(input => input.validity.valid && Number.isFinite(input.valueAsNumber));
    results.hidden = !valid;
    if (!valid) {
      total.textContent = 'Gib für alle drei Felder einen Wert zwischen 0 und 999.999 GB ein.';
      return;
    }
    const used = Math.round(inputs.reduce((sum, el) => sum + el.valueAsNumber, 0) * 100) / 100;
    total.textContent = 'Insgesamt eingeplant sind ' + gb(used) + '.';
    for (const row of rows) {
      const capacity = Number(row.dataset.capacity);
      const left = Math.round((capacity - used) * 100) / 100;
      row.querySelector('span').textContent = left < 0 ? gb(-left) + ' fehlen' :
        left === 0 ? 'Kein weiterer Platz' : gb(left) + ' übrig';
      row.querySelector('meter').value = Math.min(used, capacity);
      row.classList.toggle('too-small', left < 0);
    }
  }
  for (const input of inputs) input.addEventListener('input', update);
  box.querySelector('button').addEventListener('click', () => {
    inputs.forEach(input => { input.value = input.defaultValue; });
    update();
  });
  box.querySelector('[data-storage-controls]').hidden = false;
  update();
})();
