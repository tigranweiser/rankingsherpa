(() => {
  const box = document.querySelector('.gpu-check');
  if (!box) return;
  const slider = box.querySelector('input');
  const output = box.querySelector('output');
  const rows = box.querySelectorAll('[data-length]');
  function update() {
    const mm = slider.valueAsNumber;
    output.value = mm + ' mm';
    slider.setAttribute('aria-valuetext', output.value);
    for (const row of rows) {
      const remaining = mm - Number(row.dataset.length);
      const result = row.querySelector('strong');
      result.textContent = remaining < 0 ? -remaining + ' mm zu lang'
        : remaining === 0 ? 'Keine Reserve' : remaining + ' mm übrig';
      result.dataset.fit = remaining < 0 ? 'short' : remaining === 0 ? 'exact' : 'room';
    }
  }
  slider.addEventListener('input', update);
  slider.addEventListener('change', update);
  update();
  box.hidden = false;
})();
