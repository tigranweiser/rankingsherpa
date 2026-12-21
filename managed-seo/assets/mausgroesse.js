/* A common physical scale for every mouse, including when layers are moved or hidden. */
(() => {
  'use strict';

  function mount(section) {
    const field = section.querySelector('[data-field]');
    const layers = [...field.querySelectorAll('[data-layer]')].map(button => ({
      id: button.dataset.layer, button, width: Number(button.dataset.width),
      length: Number(button.dataset.length), x: 0, y: 0, visible: !button.hidden
    }));
    const presets = [...section.querySelectorAll('[data-preset]')];
    const keys = [...section.querySelectorAll('[data-model]')];
    const outlines = section.querySelector('[data-contour]');
    let mode = 'separate';
    let scale = 1;
    let baseline = 0;
    let capture = null;
    let front = layers.length + 1;
    const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

    function syncMode(next) {
      mode = next;
      for (const button of presets) {
        button.setAttribute('aria-pressed', String(button.dataset.preset === mode));
      }
    }

    function contours(on) {
      field.classList.toggle('show-contours', on);
      outlines.setAttribute('aria-pressed', String(on));
    }

    function paint(layer) {
      const w = layer.width * scale;
      const h = layer.length * scale;
      const left = clamp(field.clientWidth / 2 + layer.x * scale - w / 2, 4, field.clientWidth - w - 4);
      const top = clamp(baseline + layer.y * scale - h, 5, field.clientHeight - h - 38);
      layer.x = (left + w / 2 - field.clientWidth / 2) / scale;
      layer.y = (top + h - baseline) / scale;
      Object.assign(layer.button.style, {left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px'});
    }

    function arrange() {
      const width = field.clientWidth, height = field.clientHeight;
      if (!width || !height) return;
      const visible = layers.filter(layer => layer.visible);
      const reference = layers.length <= 3 ? layers : visible;
      const allWidths = reference.reduce((sum, layer) => sum + layer.width, 0);
      const maxLength = Math.max(...layers.map(layer => layer.length));
      scale = Math.min((width - 28) / (allWidths + 9 * (reference.length - 1)), (height - 70) / maxLength);
      baseline = (height + maxLength * scale) / 2 - 11;
      field.style.setProperty('--unit', scale + 'px');
      field.style.setProperty('--rail', baseline + 'px');
      if (mode !== 'free') {
        const span = visible.reduce((sum, layer) => sum + layer.width, 0);
        const gap = visible.length > 1 ? Math.min(38, ((width - 28) / scale - span) / (visible.length - 1)) : 0;
        let start = -(span + gap * (visible.length - 1)) / 2;
        for (const layer of visible) {
          layer.x = mode === 'overlay' ? 0 : start + layer.width / 2;
          layer.y = 0;
          start += layer.width + gap;
        }
      }
      for (const layer of visible) paint(layer);
    }

    function raise(layer) {
      layer.button.style.zIndex = ++front;
    }

    function release() {
      if (!capture) return;
      const {layer, pointer} = capture;
      capture = null;
      field.classList.remove('is-moving');
      if (layer.button.hasPointerCapture(pointer)) layer.button.releasePointerCapture(pointer);
    }

    function setPreset(next) {
      release();
      syncMode(next);
      field.classList.toggle('is-overlaid', next === 'overlay');
      // The broadest shell sits at the back when the outlines share a baseline.
      [...layers].sort((a, b) => b.width - a.width).forEach(raise);
      arrange();
    }

    for (const layer of layers) {
      const button = layer.button;
      button.disabled = false;
      button.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary || capture) return;
        button.focus({preventScroll:true});
        raise(layer);
        capture = {layer, pointer:event.pointerId, startX:event.clientX, startY:event.clientY, x:layer.x, y:layer.y};
        button.setPointerCapture(event.pointerId);
      });
      button.addEventListener('pointermove', event => {
        if (!capture || capture.pointer !== event.pointerId || capture.layer !== layer) return;
        const dx = event.clientX - capture.startX, dy = event.clientY - capture.startY;
        if (!field.classList.contains('is-moving') && Math.hypot(dx, dy) < 3) return;
        field.classList.add('is-moving');
        syncMode('free');
        layer.x = capture.x + dx / scale;
        layer.y = capture.y + dy / scale;
        paint(layer);
      });
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(name, event => {
          if (capture && event.pointerId === capture.pointer && capture.layer === layer) release();
        });
      }
      button.addEventListener('click', () => raise(layer));
      button.addEventListener('keydown', event => {
        const arrows = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
        const arrow = arrows[event.key];
        if (!arrow) return;
        event.preventDefault();
        release();
        raise(layer);
        syncMode('free');
        const step = event.shiftKey ? 5 : 1;
        layer.x += arrow[0] * step;
        layer.y += arrow[1] * step;
        paint(layer);
      });
    }
    function updateKeys() {
      const visible = layers.filter(layer => layer.visible).length;
      for (const key of keys) {
        const layer = layers.find(item => item.id === key.dataset.model);
        key.setAttribute('aria-pressed', String(layer.visible));
        key.setAttribute('aria-disabled', String((visible === 1 && layer.visible) || (visible >= 3 && !layer.visible)));
        key.closest('li').classList.toggle('is-off', !layer.visible);
        layer.button.hidden = !layer.visible;
      }
      presets.find(button => button.dataset.preset === 'overlay').disabled = visible === 1;
    }
    for (const key of keys) {
      key.hidden = false;
      key.addEventListener('click', () => {
        if (key.getAttribute('aria-disabled') === 'true') return;
        release();
        const layer = layers.find(item => item.id === key.dataset.model);
        layer.visible = !layer.visible;
        updateKeys();
        if (mode === 'overlay' && layers.filter(item => item.visible).length === 1) setPreset('separate');
        else if (mode === 'free' && layers.length > 3) setPreset('separate');
        else arrange();
      });
    }
    for (const button of presets) button.addEventListener('click', () => setPreset(button.dataset.preset));
    outlines.addEventListener('click', () => contours(outlines.getAttribute('aria-pressed') !== 'true'));
    section.querySelectorAll('[data-interactive]').forEach(el => { el.hidden = false; });
    field.classList.add('is-ready');
    updateKeys();
    setPreset('separate');
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(arrange);
      observer.observe(field);
    } else {
      window.addEventListener('resize', arrange);
      window.addEventListener('hashchange', arrange);
    }
  }

  document.querySelectorAll('[data-mouse-size]').forEach(mount);
})();
