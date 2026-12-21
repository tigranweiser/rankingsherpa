/* Die Modellporträts und der Direktvergleich sind auch ohne JavaScript lesbar. */
(() => {
  'use strict';

  const finder = document.querySelector('[data-mouse-finder]');
  if (!finder) return;

  const article = finder.closest('article');
  const form = finder.querySelector('form');
  const result = finder.querySelector('[data-answer]');
  const link = result.querySelector('a');
  const models = new Map(
    [...article.querySelectorAll('[data-mouse-model]')].map(section => [
      section.dataset.mouseModel,
      { id: section.id, name: section.querySelector('h3').textContent }
    ])
  );

  const baseChoices = {
    budget: ['g305', 'Die G305 ist unsere erste Wahl für den preisbewussten Einstieg. Ihr USB-Empfänger verbindet sie mit dem PC, eine einzelne AA-Batterie versorgt sie mit Strom.'],
    weight: ['haste', 'Die HyperX ist die leichteste der drei. Das passt zu schnellen Richtungswechseln und zu einer lockeren Führung mit den Fingerspitzen.'],
    buttons: ['basilisk', 'Die Razer hat neben den beiden Seitentasten einen weiteren Auslöser für den rechten Daumen. Damit liegt eine zusätzliche Aktion direkt an der Maus.']
  };

  function refresh() {
    const priority = form.elements.priority.value;
    const need = form.elements.need.value;
    let [model, reason] = baseChoices[priority];
    if (need === 'left') {
      model = null;
      reason = 'Bei allen drei Mäusen sitzen die Seitentasten links am Gehäuse. Für den linken Daumen lohnt ein Modell mit Tasten rechts oder auf beiden Seiten.';
    } else if (need === 'charge' && model !== 'haste') {
      model = 'haste';
      reason = priority === 'buttons'
        ? 'Die HyperX lässt sich per USB-C laden und dabei weiterspielen. Du bekommst zwei Daumentasten. Der zusätzliche Auslöser der Razer wäre der Vorteil, wenn eine AA-Batterie für dich doch infrage kommt.'
        : 'Von diesen drei hat die HyperX den eingebauten, per USB-C ladbaren Akku. Die G305 nutzt eine wechselbare AA-Batterie.';
    } else if (need === 'bluetooth' && model === 'g305') {
      model = 'basilisk';
      reason = 'Die G305 braucht ihren USB-Empfänger. Für den Wechsel zwischen PC und Notebook bietet sich die Basilisk an. Auch die leichtere HyperX kann Bluetooth. Wenn allein das Budget entscheidet, vergleiche die aktuellen Angebote für diese beiden.';
    } else if (need === 'bluetooth') {
      reason += ' Bluetooth ist ebenfalls an Bord.';
    } else if (need === 'charge') {
      reason += ' Den Akku lädst du über USB-C.';
    }

    const choice = models.get(model);
    result.querySelector('strong').textContent = choice ? choice.name : 'Keines der drei Modelle passt zu diesem Wunsch.';
    result.querySelector('p').textContent = reason;
    link.hidden = !choice;
    if (choice) link.href = '#' + choice.id;
    else link.removeAttribute('href');
  }

  form.addEventListener('change', refresh);
  form.addEventListener('submit', event => event.preventDefault());
  refresh();
  form.hidden = false;
  result.hidden = false;
  finder.querySelector('[data-fallback]').hidden = true;
})();
