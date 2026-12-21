(() => {
  "use strict";

  const number = new Intl.NumberFormat("de-DE", {maximumFractionDigits: 2});
  const percent = new Intl.NumberFormat("de-DE", {style: "percent", maximumFractionDigits: 1});
  const pixels = (width, height) => `${number.format(width)} × ${number.format(height)} px`;

  function initFps(tool) {
    const input = tool.querySelector("[data-fps-input]");
    const summary = tool.querySelector("[data-fps-result]");
    const rows = Array.from(tool.querySelectorAll("[data-hz]"), row => ({
      row,
      hz: Number(row.dataset.hz),
      count: row.querySelector("[data-fps-count]"),
      share: row.querySelector("[data-fps-share]"),
      bar: row.querySelector("[data-fps-bar]"),
    }));
    const examples = tool.querySelectorAll("[data-fps-example]");

    function update() {
      const fps = input.valueAsNumber;
      const valid = Number.isSafeInteger(fps) && fps >= 1;
      const covered = valid && rows.find(item => item.hz >= fps);
      const picked = valid && (covered || rows.at(-1));

      for (const {row, hz, count, share, bar} of rows) {
        const countValue = valid ? Math.min(fps, hz) : 0;
        const fraction = countValue / hz;
        row.classList.toggle("fps-picked", Boolean(picked && picked.hz === hz));
        bar.style.width = `${100 * fraction}%`;
        share.textContent = valid ? percent.format(fraction) : "–";
        count.textContent = valid
          ? `${number.format(countValue)} von ${number.format(hz)} Bildwechseln mit neuem Spielbild`
          : "FPS eingeben, um den Anteil zu sehen";
      }
      for (const button of examples) {
        button.setAttribute("aria-pressed", String(valid && Number(button.dataset.fpsExample) === fps));
      }
      input.setAttribute("aria-invalid", String(input.value !== "" && !valid));

      if (!valid) {
        summary.textContent = "Gib deine FPS als ganze Zahl ab 1 ein.";
        return;
      }
      if (!covered) {
        summary.textContent = `Dein PC liefert ${number.format(fps)} FPS. Der schnellste Monitor hier schafft mit ${picked.hz} Hz bis zu ${picked.hz} neue Spielbilder pro Sekunde.`;
        return;
      }
      if (picked === rows[0]) {
        summary.textContent = `${picked.hz} Hz reichen für deine ${number.format(fps)} FPS. Bei dieser Bildrate zeigen Monitore mit mehr Hz rechnerisch genauso viele neue Spielbilder.`;
        return;
      }
      const lower = rows[rows.indexOf(picked) - 1];
      summary.textContent = `${picked.hz} Hz reichen für deine ${number.format(fps)} FPS. Bei ${lower.hz} Hz wären es höchstens ${lower.hz} neue Spielbilder pro Sekunde.`;
    }

    input.addEventListener("input", update);
    for (const button of examples) {
      button.addEventListener("click", () => {
        input.value = button.dataset.fpsExample;
        update();
      });
    }
    update();
  }

  function initWebcam(tool) {
    const stage = tool.querySelector(".camera-stage");
    const zoomInput = tool.querySelector("[data-zoom]");
    const zoomLabel = tool.querySelector("[data-zoom-level]");
    const target = tool.querySelector("[data-camera-target]");
    const summary = tool.querySelector("[data-webcam-result]");
    const rows = Array.from(tool.querySelectorAll("[data-camera-width]"), row => ({
      row,
      width: Number(row.dataset.cameraWidth),
      height: Number(row.dataset.cameraHeight),
      remain: row.querySelector("[data-remain]"),
      status: row.querySelector("[data-pixel-status]"),
    }));

    function update() {
      const scene = tool.querySelector(".camera-toggle input:checked").value;
      const zoom = Number(zoomInput.value);
      const width = scene === "corner" ? 480 : 1920;
      const height = scene === "corner" ? 270 : 1080;
      stage.dataset.scene = scene;
      stage.style.setProperty("--zoom", zoom);
      zoomLabel.textContent = number.format(zoom) + "×";
      zoomInput.setAttribute("aria-valuetext", number.format(zoom) + "-fache Vergrößerung");
      target.textContent = `Kamerafenster ${pixels(width, height)}`;

      const fits = rows.map(item => {
        const cropWidth = Math.floor(item.width / zoom);
        const cropHeight = Math.floor(item.height / zoom);
        const enough = cropWidth >= width && cropHeight >= height;
        item.remain.textContent = pixels(cropWidth, cropHeight) + " im Ausschnitt";
        item.status.textContent = enough ? "Genug Pixel" : "Wird hochskaliert";
        item.row.dataset.fits = String(enough);
        return enough;
      });
      if (fits[0]) {
        summary.textContent = "Für dieses Kamerafenster reicht 1080p bei deinem Zoom. Bei einer kleinen Facecam kannst du bei deiner 1080p-Webcam bleiben.";
      } else if (fits[1]) {
        summary.textContent = "OBS vergrößert den 1080p-Ausschnitt, damit er das Kamerafenster füllt. Das Bild kann dadurch schlechter aussehen. Probier weniger Zoom. Wenn du oft einen engen Ausschnitt groß zeigst, kann sich 4K lohnen.";
      } else {
        summary.textContent = "Bei diesem Zoom vergrößert OBS auch den 4K-Ausschnitt. Das Bild kann dadurch schlechter aussehen. Zoome etwas raus oder mach das Kamerafenster kleiner.";
      }
    }

    tool.querySelector(".camera-toggle").addEventListener("change", update);
    zoomInput.addEventListener("input", update);
    update();
  }

  for (const tool of document.querySelectorAll("[data-hardware-tool]")) {
    if (tool.dataset.hardwareTool === "fps") initFps(tool);
    else initWebcam(tool);
    tool.querySelector("[data-tool-ready]").hidden = false;
  }
})();
