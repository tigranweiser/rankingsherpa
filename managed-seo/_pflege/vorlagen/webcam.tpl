<section class="hardware-tool webcam-preview" id="kamerabild" data-hardware-tool="webcam" aria-labelledby="kamerabild-heading">
  <div class="tool-heading">
    <h2 id="kamerabild-heading">Wie viel Auflösung braucht dein Kamerabild?</h2>
    <p>Wähle zwischen einer kleinen Facecam beim Zocken und einem großen Kamerabild. Zieh den Zoom-Regler und schau, ob Full HD für den Ausschnitt reicht oder 4K dir mehr Spielraum gibt.</p>
  </div>
  <div data-tool-ready hidden>
    <div class="camera-controls">
      <fieldset>
        <legend>Kamera im Stream</legend>
        <div class="camera-toggle">
          <label><input type="radio" name="kamerabild-scene" value="corner" checked><span>Gaming</span></label>
          <label><input type="radio" name="kamerabild-scene" value="large"><span>Just Chatting</span></label>
        </div>
      </fieldset>
      <div class="camera-crop">
        <label for="kamerabild-zoom">Zoom <output data-zoom-level for="kamerabild-zoom">2×</output></label>
        <input id="kamerabild-zoom" data-zoom type="range" min="1" max="3" step="0.25" value="2">
      </div>
    </div>
    <figure class="camera-figure">
      <div class="camera-stage" data-scene="corner">
        <div class="game-sample" aria-hidden="true"><span>Spielbild</span></div>
        <div class="camera-frame">
          <img src="/assets/stream-beispiel.webp" width="1672" height="941" alt="Fiktive Webcam-Szene mit einer Person am Schreibtisch" loading="lazy" decoding="async">
        </div>
      </div>
      <figcaption><strong data-camera-target>Kamerafenster 480 × 270 px</strong><span>Beispielmotiv · Stream in Full HD</span></figcaption>
    </figure>
    <div class="camera-sources" aria-label="Quellauflösungen">
      <div class="camera-source" data-camera-width="1920" data-camera-height="1080">
        <strong>1080p-Webcam</strong><span data-remain></span><span class="pixel-status" data-pixel-status></span>
      </div>
      <div class="camera-source" data-camera-width="3840" data-camera-height="2160">
        <strong>4K-Webcam</strong><span data-remain></span><span class="pixel-status" data-pixel-status></span>
      </div>
    </div>
    <p class="tool-result" data-webcam-result aria-live="polite"></p>
  </div>
  <noscript><p class="tool-footnote">Bei zweifachem Digitalzoom bleiben von 1080p 960 × 540 Pixel übrig. Bei einer 4K-Quelle sind es 1920 × 1080 Pixel.</p></noscript>
</section>
