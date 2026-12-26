(() => {
  'use strict';

  const font = 'Arial, "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
  const noticeLeft = 250, noticeRight = 1042;
  let nextId = 0;

  function mount(host, initialConfig) {
    const id = 'rail-af-' + ++nextId;
    host.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 284"
           preserveAspectRatio="xMidYMid meet" role="img" style="display:block;width:100%;height:100%;overflow:hidden">
        <defs>
          <clipPath id="${id}-notice" clipPathUnits="userSpaceOnUse"><rect x="250" y="138" width="792" height="142"/></clipPath>
        </defs>
        <rect width="1060" height="284" fill="#0a121a"/>
        <g font-family='${font}' font-weight="700" fill="#00deff">
          <g text-anchor="middle">
            <text data-part="carriage" x="142" y="207" font-size="162"/>
            <text data-part="train" x="400" y="100" font-size="76"/>
            <g data-part="rows">
              <text data-part="row-start" x="661" y="100" font-size="73"/>
              <path d="M751 66l19-13v8h52v-8l19 13-19 13v-8h-52v8z"/>
              <text data-part="row-end" x="928" y="100" font-size="73"/>
            </g>
          </g>
          <g clip-path="url(#${id}-notice)">
            <g data-part="notice" font-size="82" style="white-space:pre">
              <text data-part="from" x="0" y="236" xml:space="preserve"/>
              <g data-part="arrows">
                <path d="M0 184l36 21-36 21 10-21z M41 184l36 21-36 21 10-21z M82 184l36 21-36 21 10-21z M123 184l36 21-36 21 10-21z"/>
              </g>
              <text data-part="to" y="236" xml:space="preserve"/>
            </g>
          </g>
        </g>
      </svg>`;

    const root = host.querySelector('svg');
    const part = name => root.querySelector('[data-part="' + name + '"]');
    const carriage = part('carriage'), train = part('train');
    const rows = part('rows'), rowStart = part('row-start'), rowEnd = part('row-end');
    const notice = part('notice'), from = part('from'), to = part('to'), arrows = part('arrows');
    const canvas = document.createElement('canvas').getContext('2d');
    let config = { ...initialConfig };
    let language = '', progress = 0, noticeWidth = 0;
    let origin = performance.now(), frozen = null, frame = 0, destroyed = false;

    function measure(node, size) {
      const width = node.getComputedTextLength();
      if (width || !node.textContent) return width;
      canvas.font = '700 ' + size + 'px ' + font;
      return canvas.measureText(node.textContent).width;
    }
    function fit(node, value, size, width) {
      node.textContent = value;
      node.setAttribute('font-size', size);
      const natural = measure(node, size);
      if (natural > width) node.setAttribute('font-size', size * width / natural);
    }
    function layout() {
      const suffix = language === 'zh' ? '排' : '';
      const hasRows = RailTemplates.hasRows(config);
      rows.setAttribute('display', hasRows ? 'inline' : 'none');
      fit(rowStart, hasRows ? config.rowStart + suffix : '', 73, 151);
      fit(rowEnd, hasRows ? config.rowEnd + suffix : '', 73, 151);
      const value = String(config[language] ?? '').replace(/[\r\n]+/g, ' ');
      // One route separator represents the four direction markers on this display.
      // Prefer a long dash between stations so hyphens within a name can be retained.
      const route = /^(.+?)\s*[—–－]\s*(.+)$/.exec(value) ||
          /^([^-]+?)\s*-\s*([^-]+)$/.exec(value);
      from.textContent = route ? route[1].trimEnd() : value;
      to.textContent = route ? route[2].trimStart() : '';
      arrows.setAttribute('display', route ? 'inline' : 'none');
      noticeWidth = measure(from, 82);
      if (route) {
        const arrowStart = noticeWidth + 25;
        arrows.setAttribute('transform', 'translate(' + arrowStart + ' 0)');
        const destinationStart = arrowStart + 159 + 25;
        to.setAttribute('x', destinationStart);
        noticeWidth = destinationStart + measure(to, 82);
      }
      root.setAttribute('aria-label', [config.carriage + ' 车厢', config.train,
        hasRows ? rowStart.textContent + ' ↔ ' + rowEnd.textContent : '', value].filter(Boolean).join('，'));
    }
    const windowWidth = noticeRight - noticeLeft;
    function draw(ms) {
      const phase = RailTemplates.phaseAt(ms, config);
      if (language !== phase.language) {
        language = phase.language;
        layout();
      }
      progress = phase.progress;
      // In the reference the complete long line enters from the right and leaves at the left.
      const x = noticeWidth > 0 && (config.forceScroll || noticeWidth > windowWidth)
        ? noticeRight - progress * (windowWidth + noticeWidth)
        : noticeLeft + (windowWidth - noticeWidth) / 2;
      notice.setAttribute('transform', 'translate(' + x.toFixed(2) + ' 0)');
    }
    function elapsed() { return frozen ?? Math.max(0, performance.now() - origin); }
    function update(settings) {
      config = { ...config, ...settings };
      fit(train, config.train, 76, 297);
      const digits = String(config.carriage);
      fit(carriage, digits, digits.length > 1 ? 137 : 162, 196);
      language = '';
      draw(elapsed());
    }
    function tick() {
      if (destroyed || frozen !== null) return;
      draw(elapsed());
      frame = requestAnimationFrame(tick);
    }
    function renderAt(ms) {
      if (!Number.isFinite(ms) || ms < 0) throw new RangeError('播放时间必须是非负毫秒数');
      cancelAnimationFrame(frame);
      frozen = ms;
      draw(ms);
    }
    function setPaused(pause) {
      if (destroyed || Boolean(pause) === (frozen !== null)) return;
      if (pause) renderAt(elapsed());
      else {
        origin = performance.now() - frozen;
        frozen = null;
        tick();
      }
    }
    function reset() {
      origin = performance.now();
      if (frozen !== null) frozen = 0;
      draw(0);
    }
    function destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      root.remove();
    }
    update(config);
    tick();
    if (document.fonts) document.fonts.ready.then(() => { if (!destroyed) update(config); });
    return {update, setPaused, reset, renderAt, destroy,
      getState: () => ({language, scrolling: noticeWidth > 0 && (Boolean(config.forceScroll) || noticeWidth > windowWidth), paused: frozen !== null, progress})};
  }

  window.RailAF = Object.freeze({mount});
})();
