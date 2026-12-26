/* Exterior coach guide. All movement is driven by the editor's playback head. */
(() => {
  'use strict';
  const width = 1120, height = 312;
  const font = 'Arial, "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", sans-serif';
  let instance = 0;

  // The coach numerals have a straight-sided zero, an unfooted one and
  // slanted tails on six and nine. Keep those shapes across system fonts.
  const nine = 'M50 64L31 100H8L26 68C9 65 0 54 0 34C0 12 11 0 31 0S62 12 62 33C62 46 57 53 50 64Z' +
    'M20 34Q20 17 31 17T42 34T31 51T20 34Z';
  const figures = [
    'M0 32Q0 0 31 0T62 32V68Q62 100 31 100T0 68ZM20 32V68Q20 83 31 83T42 68V32Q42 17 31 17T20 32Z',
    'M0 17L20 0H38V100H17V27L0 40Z',
    'M0 32Q0 0 31 0Q62 0 62 28Q62 40 50 54L25 82H62V100H0V83L35 43Q42 35 42 28Q42 17 31 17Q20 17 20 32Z',
    'M1 29Q1 0 31 0Q61 0 61 27Q61 41 50 48Q62 53 62 71Q62 100 31 100Q0 100 0 69H20Q20 83 31 83Q42 83 42 70Q42 57 30 57H23V40H30Q41 40 41 28Q41 17 31 17Q21 17 21 29Z',
    'M0 62L26 0H47L20 62H35V42H54V62H62V80H54V100H35V80H0Z',
    'M3 0H59V18H22L21 37Q27 32 37 32Q62 32 62 65Q62 100 31 100Q0 100 0 70H20Q20 83 31 83Q42 83 42 65Q42 49 31 49Q24 49 20 56H2Z',
    nine, 'M0 0H62V17L32 100H10L41 18H0Z',
    'M12 48Q1 41 1 27Q1 0 31 0T61 27Q61 41 50 48Q62 55 62 71Q62 100 31 100T0 71Q0 55 12 48Z' +
      'M21 28Q21 17 31 17T41 28Q41 40 31 40T21 28ZM20 70Q20 57 31 57T42 70T31 83T20 70Z',
    nine
  ];
  function digits(group, raw, cx, top, height, limit) {
    const title = document.createElementNS(group.namespaceURI, 'title');
    title.textContent = raw;
    group.replaceChildren(title);
    if (!/^\d+$/.test(raw)) return;
    let span = 0;
    for (const digit of raw) {
      const path = document.createElementNS(group.namespaceURI, 'path');
      path.setAttribute('d', figures[digit]);
      path.setAttribute('transform', 'translate(' + span + ' 0)' + (digit === '6' ? ' rotate(180 31 50)' : ''));
      group.append(path);
      span += (digit === '1' ? 38 : 62) + 8;
    }
    span -= 8;
    const scale = Math.min(height / 100, limit / span);
    group.setAttribute('transform', 'translate(' + (cx - scale * span / 2) + ' ' + top + ') scale(' + scale + ' ' + height / 100 + ')');
  }

  function stations(text) {
    const route = String(text ?? '').replace(/[\r\n]+/g, ' ').trim();
    const parts = /^(.+?)\s*[—–－→↔]\s*(.+)$/.exec(route) ||
      /^([^-]+?)\s*-\s*([^-]+)$/.exec(route);
    return parts ? [parts[1].trimEnd(), parts[2].trimStart()] : [route, ''];
  }

  function mount(host, initialConfig) {
    const id = 'rail-guide-' + ++instance;
    // Only instance-scoped paint references are interpolated in the markup.
    // Labels supplied by the editor are always written as text.
    host.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 312" role="img"
           preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:100%;overflow:hidden">
        <defs>
          <linearGradient id="${id}-top" x2="0" y2="1">
            <stop stop-color="#010a12"/>
            <stop offset=".75" stop-color="#062538"/>
            <stop offset="1" stop-color="#007597"/>
          </linearGradient>
          <linearGradient id="${id}-bottom" x2="0" y2="1">
            <stop stop-color="#00bfce"/>
            <stop offset=".18" stop-color="#00768d"/>
            <stop offset=".68" stop-color="#06344a"/>
            <stop offset="1" stop-color="#010c15"/>
          </linearGradient>
          <linearGradient id="${id}-road" gradientUnits="userSpaceOnUse" x1="0" y1="93" x2="0" y2="230">
            <stop stop-color="#053241"/>
            <stop offset=".5" stop-color="#169dac"/>
            <stop offset="1" stop-color="#43faff"/>
          </linearGradient>
          <linearGradient id="${id}-digits" x2="0" y2="1">
            <stop stop-color="#f1ff8e"/>
            <stop offset=".55" stop-color="#e0ff48"/>
            <stop offset="1" stop-color="#c2fa24"/>
          </linearGradient>
          <radialGradient id="${id}-floor" gradientTransform="translate(0 .35) scale(1 .65)">
            <stop stop-color="#045668"/>
            <stop offset=".58" stop-color="#052531"/>
            <stop offset="1" stop-color="#01090f"/>
          </radialGradient>
          <linearGradient id="${id}-pulse" data-part="pulse" gradientUnits="userSpaceOnUse" y1="0" y2="0">
            <stop stop-color="#0a8198"/>
            <stop offset=".48" stop-color="#17dbe3"/>
            <stop offset=".69" stop-color="#f0ffff"/>
            <stop offset="1" stop-color="#0a8198"/>
          </linearGradient>
          <clipPath id="${id}-left"><rect x="10" y="234" width="404" height="78"/></clipPath>
          <clipPath id="${id}-right"><rect x="706" y="234" width="404" height="78"/></clipPath>
        </defs>
        <rect width="1120" height="312" fill="url(#${id}-floor)"/>
        <g fill="url(#${id}-top)" stroke="#22e6f4" stroke-width="3">
          <path d="M-4 84H303L362 64V-4H-4"/>
          <path d="M1124 84H817L758 64V-4H1124"/>
        </g>
        <rect x="357" width="406" height="65" fill="#01090f"/>
        <g fill="url(#${id}-road)">
          <path d="M0 218L411 87L18 218Z M295 218L477 88L306 218Z
                   M1120 218L709 87L1102 218Z M825 218L643 88L814 218Z"/>
        </g>
        <path data-part="rays" d="M411 87L9 218M477 88L300 218M709 87L1111 218M643 88L820 218"
              stroke="#c9fffd" stroke-width="2.7" stroke-dasharray="29 203" opacity=".88"/>
        <g fill="url(#${id}-bottom)" stroke="#41f9fa" stroke-width="3">
          <path d="M-4 230H416L474 263H509L590 316H-4Z"/>
          <path d="M1124 230H704L646 263H611L530 316H1124Z"/>
        </g>
        <path d="M421 235L487 244H633L699 235L644 267H476Z" fill="#010c15"/>
        <path d="M474 265H646L723 316H397Z" fill="#010c15"/>
        <g transform="translate(560 224) scale(1 .242)" fill="none">
          <ellipse rx="132" ry="132" fill="#031e29"/>
          <circle r="127" stroke="#0b889a" stroke-width="5"/>
          <circle r="109" stroke="#13d6df" stroke-width="7"/>
          <circle r="91" stroke="#0a748b" stroke-width="6"/>
          <circle r="70" stroke="#32e6ea" stroke-width="4"/>
          <circle r="51" stroke="#00b5ce" stroke-width="6"/>
          <g data-part="rings" stroke="#81fcff">
            <circle r="127" stroke-width="6" stroke-dasharray="59 96 41 203"/>
            <circle r="91" stroke-width="8" stroke-dasharray="101 185"/>
            <circle r="51" stroke-width="5" stroke-dasharray="67 93"/>
          </g>
        </g>
        <path data-part="chevrons" transform="translate(503 275)" fill="url(#${id}-pulse)"
              d="M0 0h6l8 9-8 9H0l8-9Z M14 0h6l8 9-8 9h-6l8-9Z M28 0h6l8 9-8 9h-6l8-9Z
                 M42 0h6l8 9-8 9h-6l8-9Z M56 0h6l8 9-8 9h-6l8-9Z M70 0h6l8 9-8 9h-6l8-9Z
                 M84 0h6l8 9-8 9h-6l8-9Z M98 0h6l8 9-8 9h-6l8-9Z"/>
        <g font-family='${font}' font-weight="700" fill="#e7fcff" text-anchor="middle">
          <text data-part="train" x="151" y="69" font-size="59"/>
          <g data-part="company">
            <g transform="translate(367 12)" fill="#ecffff">
              <path d="M7 28a16.5 16.5 0 1 1 20 0l-3-4a11.5 11.5 0 1 0-14 0Z"/>
              <path d="M11 12h12v5l-3 2v9l8 2v4H6v-4l8-2v-9l-3-2Z"/>
            </g>
            <text data-part="operator" x="577" y="40" font-size="27"/>
          </g>
          <g data-part="rows" font-size="58">
            <path transform="translate(3 -7)" d="M768 37a6 6 0 1 1 12 0a6 6 0 1 1-12 0M769 45h11l3 13h11l6 16h-8l-4-9h-14Z
                     M762 46h4l5 22h14v4h-18Z"/>
            <text data-part="row-start" x="859" y="69"/>
            <path d="M919 51l12-9v6h36v-6l12 9-12 9v-6h-36v6Z"/>
            <text data-part="row-end" x="1041" y="69"/>
          </g>
          <g fill="url(#${id}-digits)" fill-rule="evenodd">
            <g data-part="left-car">
              <path data-part="left-arrow" fill="#ecfdff" stroke="none" d="M15 168l53-24-13 24 13 24Z"/>
              <g data-part="left-number"/>
            </g>
            <g data-part="right-car">
              <path data-part="right-arrow" fill="#ecfdff" stroke="none" d="M1105 168l-53-24 13 24-13 24Z"/>
              <g data-part="right-number"/>
            </g>
            <g data-part="carriage"/>
          </g>
          <g font-size="54" text-anchor="start">
            <g clip-path="url(#${id}-left)"><text data-part="from" y="292"/></g>
            <g clip-path="url(#${id}-right)"><text data-part="to" y="292"/></g>
          </g>
        </g>
      </svg>`;

    const root = host.querySelector('svg');
    const part = name => root.querySelector('[data-part="' + name + '"]');
    const train = part('train'), coach = part('carriage'), rows = part('rows');
    const start = part('row-start'), end = part('row-end'), company = part('operator');
    const rings = part('rings'), rays = part('rays'), pulse = part('pulse');
    const stops = [part('from'), part('to')];
    const context = document.createElement('canvas').getContext('2d');
    let language, progress, labels;

    function measure(node, size) {
      context.font = '700 ' + size + 'px ' + font;
      return context.measureText(node.textContent).width;
    }
    function fit(node, value, size, available) {
      node.textContent = value;
      const length = measure(node, size);
      if (length > available) {
        node.setAttribute('textLength', available);
        node.setAttribute('lengthAdjust', 'spacingAndGlyphs');
      } else {
        node.removeAttribute('textLength');
      }
    }
    function configure(config) {
      language = null;
      fit(train, config.train ?? '', 59, 276);
      const raw = String(config.carriage ?? '');
      digits(coach, raw, 560, 54, 160, 208);
      const step = config.carOrder === 'ascending' ? 1 : -1;
      const count = Number(config.coachCount ?? 17);
      for (const side of ['left', 'right']) {
        const number = Number(raw) + (side === 'left' ? -step : step);
        const valid = Number.isInteger(number) && number > 0 && number <= count;
        const value = /^0/.test(raw) ? String(number).padStart(raw.length, '0') : String(number);
        part(side + '-car').setAttribute('display', valid ? 'inline' : 'none');
        digits(part(side + '-number'), valid ? value : '', side === 'left' ? 169 : 951, 128, 82, 156);
      }
      const hasRows = RailTemplates.hasRows(config);
      rows.setAttribute('display', hasRows ? 'inline' : 'none');
      fit(start, hasRows ? config.rowStart : '', 58, 109);
      fit(end, hasRows ? config.rowEnd : '', 58, 109);
    }
    function layout(config) {
      const values = stations(config[language]);
      const zh = language === 'zh';
      fit(company, zh ? '中国国家铁路集团有限公司' : 'CHINA RAILWAY', 27, 342);
      company.setAttribute('letter-spacing', zh ? 0 : 5);
      part('company').setAttribute('transform', zh ? '' : 'translate(23 0)');
      part('chevrons').setAttribute('display', values[1] ? 'inline' : 'none');
      root.setAttribute('aria-label', [config.train, config.carriage + ' 车厢',
        RailTemplates.hasRows(config) ? config.rowStart + ' ↔ ' + config.rowEnd : '',
        ...values].filter(Boolean).join('，'));
      labels = stops.map((node, side) => {
        node.textContent = values[side];
        const natural = measure(node, 54);
        const length = natural * (zh ? 1 : .9);
        const scroll = !config.galleryPreview && length > 0 && (config.forceScroll || length > 455);
        const span = scroll ? length : Math.min(length, 398);
        node.setAttribute('textLength', span || 1);
        node.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        node.setAttribute('y', zh ? 291 : 288);
        const left = side ? 706 : 10;
        if (!scroll) node.setAttribute('x', left + (404 - span) / 2);
        return {node, span, scroll, left};
      });
    }
    function draw(ms, config) {
      const phase = RailTemplates.phaseAt(ms, config);
      if (language !== phase.language) {
        language = phase.language;
        layout(config);
      }
      progress = phase.progress;
      for (const {node, span, scroll, left} of labels) {
        if (scroll) {
          // Keep both ends readable without ever crossing the central dial.
          const t = Math.max(0, Math.min(1, (progress - .1) / .8));
          node.setAttribute('x', config.forceScroll
            ? left + 404 - progress * (span + 404) : left - (span - 404) * t);
        }
      }
      rings.setAttribute('transform', 'rotate(' + (ms % 5000 * .072) + ')');
      rays.setAttribute('stroke-dashoffset', -232 * (ms % 1250) / 1250);
      const offset = -112 + 224 * (ms % 1000) / 1000;
      pulse.setAttribute('x1', offset);
      pulse.setAttribute('x2', offset + 112);
    }
    return RailTemplates.timedPlayer(root, initialConfig, draw, configure,
      () => ({language, progress, scrolling: labels.some(label => label.scroll)}));
  }

  window.RailCoachGuide = Object.freeze({width, height, mount});
})();
