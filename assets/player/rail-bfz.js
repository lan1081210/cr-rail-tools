(() => {
  'use strict';

  const noticeLeft = 365;
  const noticeWidth = 652;
  const fontFamily = 'Arial, "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
  let nextId = 0;

  function mount(host, initialConfig) {
    const id = 'train-display-' + ++nextId;
    host.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 284"
           preserveAspectRatio="xMidYMid meet" role="img"
           style="width:100%;height:100%;display:block;overflow:hidden;background:transparent">
        <defs>
          <radialGradient id="${id}-base" cx=".46" cy=".47" r=".64" gradientTransform="translate(0 -.1) scale(1 1.2)">
            <stop stop-color="#0b476d"/><stop offset=".40" stop-color="#0a3558"/>
            <stop offset=".74" stop-color="#092340"/><stop offset="1" stop-color="#07162e"/>
          </radialGradient>
          <linearGradient id="${id}-sweep" gradientUnits="userSpaceOnUse" x1="285" y1="0" x2="842" y2="154">
            <stop stop-color="#1673a3" stop-opacity="0"/><stop offset=".36" stop-color="#2587b2" stop-opacity=".35"/>
            <stop offset=".68" stop-color="#216996" stop-opacity=".41"/><stop offset="1" stop-color="#174674" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="${id}-crease" gradientUnits="userSpaceOnUse" x1="338" x2="845" y1="0" y2="150">
            <stop stop-color="#6eaed0" stop-opacity="0"/><stop offset=".52" stop-color="#5f9ebf" stop-opacity=".34"/>
            <stop offset=".78" stop-color="#548aaf" stop-opacity=".26"/><stop offset="1" stop-color="#346296" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="${id}-lower-sweep" gradientUnits="userSpaceOnUse" x1="248" y1="46" x2="602" y2="240">
            <stop stop-color="#1a6792" stop-opacity="0"/><stop offset=".52" stop-color="#2580aa" stop-opacity=".19"/>
            <stop offset="1" stop-color="#1a6792" stop-opacity="0"/>
          </linearGradient>
          <radialGradient id="${id}-lower" cx=".48" cy="1" r=".56">
            <stop stop-color="#13518a" stop-opacity=".82"/><stop offset=".57" stop-color="#123e70" stop-opacity=".51"/>
            <stop offset="1" stop-color="#0a2443" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="${id}-rim" gradientUnits="userSpaceOnUse" x1="16" x2="977" y1="251" y2="251">
            <stop stop-color="#255585" stop-opacity="0"/><stop offset=".19" stop-color="#287cb5" stop-opacity=".7"/>
            <stop offset=".38" stop-color="#428fc6"/><stop offset=".50" stop-color="#246195" stop-opacity=".5"/>
            <stop offset=".63" stop-color="#428fc6"/><stop offset=".87" stop-color="#2f75af" stop-opacity=".82"/>
            <stop offset="1" stop-color="#255585" stop-opacity="0"/>
          </linearGradient>
          <linearGradient id="${id}-line">
            <stop stop-color="#1886c9" stop-opacity=".15"/>
            <stop offset=".23" stop-color="#29bff8"/>
            <stop offset=".55" stop-color="#89ffff"/>
            <stop offset=".81" stop-color="#29c8fa"/>
            <stop offset="1" stop-color="#197bba" stop-opacity=".45"/>
          </linearGradient>
          <clipPath id="${id}-window" clipPathUnits="userSpaceOnUse">
            <rect x="${noticeLeft}" y="157" width="${noticeWidth}" height="125"/>
          </clipPath>
        </defs>
        <g aria-hidden="true">
          <rect width="1060" height="284" fill="url(#${id}-base)"/>
          <!-- Three overlapping sweeps descend behind the train number and fade under the rows. -->
          <path d="M375 -4H523 C641 62 732 95 828 94 Q873 131 850 165
                   C687 155 568 50 375 -4Z" fill="url(#${id}-sweep)"/>
          <path d="M523 -4H668 C717 39 775 74 828 94 C732 95 641 62 523 -4Z"
                fill="url(#${id}-sweep)" opacity=".34"/>
          <path d="M184 -6 C295 32 372 92 449 150 S582 237 619 259 H482
                   C405 166 293 68 184 -6Z" fill="url(#${id}-lower-sweep)"/>
          <g fill="none" stroke="url(#${id}-crease)">
            <path d="M375 -4 C568 50 687 155 850 165"/>
            <path d="M523 -4 C641 62 732 95 828 94" opacity=".58"/>
            <path d="M184 -6 C295 32 372 92 449 150 S582 237 619 259" opacity=".39"/>
          </g>
          <path d="M0 66H1060V221H968L622 283H405L48 222H0Z" fill="url(#${id}-lower)"/>
          <path d="M0 222H48L405 283H622L968 221H1060V284H0Z" fill="#09162e" opacity=".7"/>
          <path d="M259 259H768" stroke="url(#${id}-rim)" stroke-width=".6" opacity=".55"/>
          <path d="M17 222H48L405 283H622L958 222L977 221" fill="none"
                stroke="url(#${id}-rim)" stroke-width="1.5" stroke-linejoin="round"/>
        </g>

        <g transform="translate(132 145)" fill="none" aria-hidden="true">
          <circle data-part="rim" r="116" pathLength="360" stroke="#40d0f7" stroke-width="3.8" stroke-dasharray="270 90"/>
          <g data-part="band" stroke-width="17.6">
            <circle r="99" stroke="#098fc6"/>
            <circle r="99" pathLength="360" stroke="#31d0ff" stroke-dasharray=".60 .40"/>
            <circle r="99" pathLength="360" stroke="#59e3f8" stroke-dasharray="108 252"/>
            <circle r="99" pathLength="360" stroke="#1775aa" stroke-dasharray="1.5 106.5 1.5 250.5"/>
          </g>
          <circle data-part="long-arc" r="80" pathLength="360" stroke="#3ed0f5" stroke-width="3.8" stroke-dasharray="276 84"/>
          <circle data-part="middle-arc" r="69" pathLength="360" stroke="#39c2f4" stroke-width="3.5" stroke-dasharray="210 150"/>
          <circle data-part="short-arc" r="59" pathLength="360" stroke="#48d7fb" stroke-width="2.8" stroke-dasharray="92 268"/>
        </g>
        <g fill="#55eafb" style="font-family:${fontFamily.replaceAll('"', '&quot;')};font-weight:700;font-variant-numeric:tabular-nums">
          <text data-part="carriage" x="132" y="195" text-anchor="middle" font-size="144"/>
          <text data-part="train" x="262" y="90" font-size="79"/>
          <g data-part="rows">
            <text data-part="row-start" y="90" font-size="77"/>
            <path data-part="row-arrow" aria-hidden="true" d="M0 0 26.5 -19.4 32.3 -14.4 19 -4.5 H81 L67.7 -14.4 73.5 -19.4 100 0 73.5 19.4 67.7 14.4 81 4.5 H19 L32.3 14.4 26.5 19.4Z"/>
            <text data-part="row-end" y="90" font-size="77"/>
          </g>
          <rect x="381" y="146" width="578" height="3.6" fill="url(#${id}-line)"/>
          <g clip-path="url(#${id}-window)">
            <text data-part="notice" y="239" font-size="67"
                  xml:space="preserve" style="white-space:pre"/>
          </g>
        </g>
      </svg>`;

    const svg = host.querySelector('svg');
    const part = (name) => svg.querySelector('[data-part="' + name + '"]');
    const train = part('train');
    const carriage = part('carriage');
    const rows = part('rows');
    const rowStart = part('row-start'), rowEnd = part('row-end'), rowArrow = part('row-arrow');
    const notice = part('notice');
    // Start angles and angular increments measured from the reference clip.
    // The sign of each increment gives the direction in SVG coordinates.
    const rings = [
      { element: part('rim'),        start: 301, increment: -20, phase: .40 },
      { element: part('band'),       start: 215, increment:  10, phase: .40 },
      { element: part('long-arc'),   start:  67, increment: -10, phase: .40 },
      { element: part('middle-arc'), start: 171, increment:  20, phase: .40 },
      { element: part('short-arc'),  start: 142, increment: -40, phase: .72 }
    ];
    const gauge = document.createElement('canvas');
    gauge.width = gauge.height = 160;
    const canvas = gauge.getContext('2d', { willReadFrequently: true });

    let config = { ...initialConfig };
    let origin = performance.now();
    let pausedTime = null;
    let frame = 0;
    let language = '';
    let headerScale = 1;
    let rowWidth = 416;
    let textWidth = 0;
    let progress = 0;

    function measure(element) {
      const svgWidth = element.getComputedTextLength();
      if (svgWidth > 0 || !element.textContent) return svgWidth;
      // A player can be prepared inside a hidden panel before its first frame.
      canvas.font = '700 ' + element.getAttribute('font-size') + 'px ' + fontFamily;
      return canvas.measureText(element.textContent).width;
    }

    function naturalWidth(element) {
      element.removeAttribute('textLength');
      element.removeAttribute('lengthAdjust');
      return measure(element);
    }

    function sizeHeader() {
      const percent = config.headerFontPercent;
      headerScale = Number.isFinite(percent) ? Math.max(70, Math.min(120, Math.round(percent))) / 100 : 1;
      // Scale the original baseline (90) about the arrow's vertical centre (65).
      for (const label of [train, rowStart, rowEnd]) {
        label.setAttribute('font-size', (label === train ? 79 : 77) * headerScale);
        label.setAttribute('y', 65 + 25 * headerScale);
      }
      const width = naturalWidth(train);
      const trainWidth = Math.min(width, 326 * headerScale, 326);
      if (width > trainWidth) {
        train.setAttribute('textLength', trainWidth);
        train.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
      // Keep the rows centred at x=816, clear of both the train and right edge.
      rowWidth = Math.min(416 * headerScale, 2 * (816 - 262 - trainWidth - 20), 2 * (1060 - 816 - 12));
    }

    function singleDigitRadius(digit, dx, dy) {
      // A 7 has a square corner where an 8 curves inward. Measure the actual
      // silhouette so the narrowest rotating arc clears every single digit.
      const middle = gauge.width / 2;
      canvas.clearRect(0, 0, gauge.width, gauge.height);
      canvas.fillText(digit, middle + dx, middle + dy);
      const { data } = canvas.getImageData(0, 0, gauge.width, gauge.height);
      let radiusSquared = 0;
      for (let y = 0; y < gauge.height; y++) {
        for (let x = 0; x < gauge.width; x++) {
          if (data[(y * gauge.width + x) * 4 + 3] === 0) continue;
          radiusSquared = Math.max(radiusSquared, (x + .5 - middle) ** 2 + (y + .5 - middle) ** 2);
        }
      }
      return Math.sqrt(radiusSquared);
    }

    function fitCarriage(value) {
      const single = value.length === 1;
      const nominalSize = single ? 144 : 105;
      canvas.font = '700 ' + nominalSize + 'px ' + fontFamily;
      canvas.textAlign = 'center';
      const ink = canvas.measureText(value);
      const width = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
      const height = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
      const dx = (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2;
      const dy = (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2;
      const radius = single ? singleDigitRadius(value, dx, dy) : Math.hypot(width, height) / 2;
      const scale = .95 * Math.min(1, (single ? 54 : 52) / radius);
      carriage.textContent = value;
      carriage.setAttribute('font-size', nominalSize * scale);
      carriage.setAttribute('x', 132 + dx * scale);
      carriage.setAttribute('y', 145 + dy * scale);
    }

    function setLanguage(next) {
      language = next;
      const suffix = language === 'zh' ? '排' : '';
      const hasRows = RailTemplates.hasRows(config);
      rows.setAttribute('display', hasRows ? 'inline' : 'none');
      rowStart.textContent = hasRows ? config.rowStart + suffix : '';
      rowEnd.textContent = hasRows ? config.rowEnd + suffix : '';
      const startWidth = naturalWidth(rowStart), endWidth = naturalWidth(rowEnd);
      // Scale the labels to fit while keeping the photographed arrow's silhouette and gaps.
      const arrowWidth = 86 * headerScale, gap = (language === 'zh' ? 10 : 13) * headerScale;
      const textScale = Math.min(1, (rowWidth - arrowWidth - 2 * gap) / (startWidth + endWidth || 1));
      const totalWidth = (startWidth + endWidth) * textScale + arrowWidth + 2 * gap;
      const startX = 816 - totalWidth / 2;
      const arrowX = startX + startWidth * textScale + gap;
      rowStart.setAttribute('x', startX);
      rowEnd.setAttribute('x', arrowX + arrowWidth + gap);
      if (textScale < 1) {
        rowStart.setAttribute('textLength', startWidth * textScale);
        rowEnd.setAttribute('textLength', endWidth * textScale);
        rowStart.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        rowEnd.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      }
      rowArrow.setAttribute('transform', 'translate(' + arrowX + ' 65) scale(' + (arrowWidth / 100) + ')');
      const rowLabel = hasRows ? rowStart.textContent + '↔' + rowEnd.textContent : '';
      rows.setAttribute('aria-label', rowLabel);
      notice.textContent = config[language].replace(/[\r\n]+/g, ' ');
      textWidth = measure(notice);
      svg.setAttribute('aria-label', [config.carriage + ' 车厢', config.train, rowLabel, notice.textContent].filter(Boolean).join('，'));
    }

    function draw(now) {
      const elapsed = pausedTime ?? Math.max(0, now - origin);
      const phase = RailTemplates.phaseAt(elapsed, config);
      if (phase.language !== language) setLanguage(phase.language);
      progress = phase.progress;
      const overflow = textWidth - noticeWidth;
      // Hold the beginning and end briefly so both ends of a long name are visible.
      const offset = config.forceScroll && textWidth > 0
        ? noticeWidth - (noticeWidth + textWidth) * progress
        : overflow > 0
        ? -overflow * Math.max(0, Math.min(1, (progress - .09) / .82))
        : -overflow / 2;
      notice.setAttribute('x', (noticeLeft + offset).toFixed(2));
      const degreesTravelled = elapsed * .191;
      for (const ring of rings) {
        const step = Math.floor(degreesTravelled / Math.abs(ring.increment) + ring.phase);
        if (ring.lastStep === step) continue;
        ring.lastStep = step;
        const angle = (ring.start + step * ring.increment) % 360;
        ring.element.setAttribute('transform', 'rotate(' + angle + ')');
      }
    }

    function tick(now) {
      draw(now);
      if (pausedTime === null) frame = requestAnimationFrame(tick);
    }

    function update(nextConfig) {
      config = { ...config, ...nextConfig };
      fitCarriage(config.carriage);
      train.textContent = config.train;
      sizeHeader();
      language = '';
      draw(performance.now());
    }

    function setPaused(pause) {
      if (Boolean(pause) === (pausedTime !== null)) return;
      const now = performance.now();
      if (pause) {
        pausedTime = Math.max(0, now - origin);
        cancelAnimationFrame(frame);
        draw(now);
      } else {
        origin = now - pausedTime;
        pausedTime = null;
        frame = requestAnimationFrame(tick);
      }
    }

    function reset() {
      origin = performance.now();
      if (pausedTime !== null) pausedTime = 0;
      draw(origin);
    }

    update(config);
    frame = requestAnimationFrame(tick);
    if (document.fonts) document.fonts.ready.then(() => update(config));
    return {
      update,
      setPaused,
      reset,
      renderAt(elapsedMs) { cancelAnimationFrame(frame); pausedTime = Math.max(0, elapsedMs); draw(0); },
      destroy() { cancelAnimationFrame(frame); pausedTime = 0; svg.remove(); },
      getState: () => ({ language, scrolling: textWidth > 0 && (Boolean(config.forceScroll) || textWidth > noticeWidth), paused: pausedTime !== null, progress })
    };
  }

  window.TrainDisplay = { mount };
})();
