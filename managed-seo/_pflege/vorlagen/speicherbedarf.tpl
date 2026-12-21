<section id="ssd-rechner" class="ssd-planner" aria-labelledby="ssd-title">
  <h3 id="ssd-title">Wie viel SSD-Speicher brauchst du?</h3>
  <div hidden data-storage-controls>
    <div class="storage-fields">
      <label>Alle Spiele in GB<input type="number" inputmode="decimal" min="0" max="999999" step="any" value="330" required></label>
      <label>System und Dateien in GB<input type="number" inputmode="decimal" min="0" max="999999" step="any" value="80" required></label>
      <label>Reserve in GB<input type="number" inputmode="decimal" min="0" max="999999" step="any" value="50" required></label>
    </div>
    <button type="button" class="storage-reset">Beispielwerte einsetzen</button>
  </div>
  <div aria-live="polite" aria-atomic="true">
    <p data-storage-total>Insgesamt eingeplant sind 460 GB.</p>
    <div class="storage-results">
      <div data-capacity="500"><strong>500 GB</strong><span>40 GB übrig</span><meter aria-label="Geplanter Platz auf 500 GB" min="0" max="500" value="460"></meter></div>
      <div data-capacity="1000"><strong>1 TB</strong><span>540 GB übrig</span><meter aria-label="Geplanter Platz auf 1 TB" min="0" max="1000" value="460"></meter></div>
      <div data-capacity="2000"><strong>2 TB</strong><span>1.540 GB übrig</span><meter aria-label="Geplanter Platz auf 2 TB" min="0" max="2000" value="460"></meter></div>
    </div>
  </div>
</section>
