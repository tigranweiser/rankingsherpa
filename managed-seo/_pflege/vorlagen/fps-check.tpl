<section class="hardware-tool fps-check" id="fps-check" data-hardware-tool="fps" aria-labelledby="fps-check-heading">
  <div class="tool-heading">
    <h2 id="fps-check-heading">Welcher Monitor passt zu deinen FPS?</h2>
    <p><strong>FPS sind die Bilder pro Sekunde, die dein PC im Spiel berechnet.</strong> Hertz (Hz) gibt an, wie oft der Monitor sein Bild pro Sekunde aktualisiert.</p>
    <p id="fps-check-help">Gib die FPS ein, die du in einer typischen Runde erreichst. Der farbige Teil jedes Balkens zeigt, welcher Anteil der Bildwechsel ein neues Spielbild bekommt.</p>
  </div>
  <div data-tool-ready hidden>
    <div class="fps-controls">
      <div class="fps-field">
        <label for="fps-check-input">FPS in deiner Runde</label>
        <div class="fps-number">
          <input id="fps-check-input" data-fps-input type="number" inputmode="numeric" min="1" step="1" value="60" aria-describedby="fps-check-help">
          <span aria-hidden="true">FPS</span>
        </div>
      </div>
      <div class="fps-examples">
        <span>Beispielwerte</span>
        <div class="fps-example-buttons" role="group" aria-label="Beispielwerte für FPS">${beispiele}</div>
      </div>
    </div>
    <ul class="fps-rates" aria-label="Bildwiederholraten der Monitore im Artikel">
      ${raten}
    </ul>
    <p class="tool-result" data-fps-result aria-live="polite"></p>
    <p class="tool-footnote">Die Balken rechnen mit einer konstanten Bildrate. Bewegungsschärfe und Eingabeverzögerung hängen auch vom Monitor und vom Spiel ab.</p>
  </div>
  <noscript><p class="tool-footnote">Bei 60 FPS kann ein 240-Hz-Monitor bei 60 von 240 möglichen Bildwechseln pro Sekunde ein neues Spielbild zeigen. Das entspricht 25&nbsp;%.</p></noscript>
</section>
