/* Two-line exterior destination display. One grid cell is one physical LED. */
(() => {
  'use strict';

  const columns = 128, rows = 32, pitch = 8;
  const width = columns * pitch, height = rows * pitch;
  let instance = 0;

  const text = value => String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  // Use integer milliseconds throughout so decimal model timings end on
  // the same frame in live playback, seeking and MP4 rendering.
  function routeMs(value, fallback) {
    return (Number.isInteger(value) && value >= 1 && value <= 120 ? value : fallback) * 1000;
  }
  function modelMs(value) {
    if (!Number.isFinite(value) || value < .1 || value > 120) return 2500;
    const tenths = value * 10;
    return Number.isInteger(tenths) ? tenths * 100 : 2500;
  }
  function playlist(config) {
    const languages = config.firstLanguage === 'en' ? ['en', 'zh'] : ['zh', 'en'];
    const routes = languages.map(language => ({
      field: language, language, value: text(config[language]),
      ms: language === 'zh' ? routeMs(config.zhSeconds, 3) : routeMs(config.enSeconds, 5)
    }));
    for (const language of languages) {
      const field = language === 'zh' ? 'modelZh' : 'modelEn';
      const value = text(config[field]);
      if (value) routes.push({field, language, value, ms: modelMs(config[field + 'Seconds'])});
    }
    return routes;
  }
  const totalMs = pages => pages.reduce((sum, page) => sum + page.ms, 0);

  // The moving line assigns a full character cell to each Latin letter as well.
  function marqueeGlyphs(value) {
    return value.replace(/[!-~]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xfee0))
      .replace(/ /g, '\u3000');
  }

  function mount(host, initialConfig) {
    const id = 'rail-destination-' + ++instance;
    host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"
      preserveAspectRatio="xMidYMid meet" role="img" style="display:block;width:100%;height:100%;overflow:hidden">
      <defs>
        <pattern id="${id}-unlit" patternUnits="userSpaceOnUse" width="1" height="1">
          <circle cx=".5" cy=".5" r=".31" fill="#25231d"/>
        </pattern>
        <pattern id="${id}-green" patternUnits="userSpaceOnUse" width="1" height="1">
          <circle cx=".5" cy=".5" r=".38" fill="#79d64e"/>
        </pattern>
        <pattern id="${id}-amber" patternUnits="userSpaceOnUse" width="1" height="1">
          <circle cx=".5" cy=".5" r=".38" fill="#ffac50"/>
        </pattern>
        <filter id="${id}-light" filterUnits="userSpaceOnUse" x="0" y="0" width="128" height="32" color-interpolation-filters="sRGB">
          <feGaussianBlur stdDeviation=".53"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <rect width="${width}" height="${height}" fill="#0b0c0b"/>
      <g transform="scale(${pitch})">
        <rect width="128" height="32" fill="url(#${id}-unlit)"/>
        <g filter="url(#${id}-light)">
          <g data-part="train" fill="url(#${id}-green)"><g/></g>
          <g data-part="marquee" fill="url(#${id}-amber)"><g/></g>
        </g>
      </g>
    </svg>`;
    const root = host.querySelector('svg');
    const defs = root.querySelector('defs');
    const train = root.querySelector('[data-part="train"]');
    const marquee = root.querySelector('[data-part="marquee"]');
    const letterStyle = {scaleX: 1, letterSpacing: 0};
    const setTrain = RailTemplates.matrixLine(train.firstElementChild, defs, id + '-train', letterStyle, 16);
    const setMarquee = RailTemplates.matrixLine(marquee.firstElementChild, defs, id + '-marquee', letterStyle, 16);
    let pages, cycleMs, currentPage, messageWidth = 0, progress = 0;

    function configure(config) {
      const value = text(config.train).toUpperCase();
      const measured = setTrain(value).width;
      train.setAttribute('transform', `translate(${Math.round((columns - measured) / 2)} 8)`);
      train.setAttribute('aria-label', value);
      pages = playlist(config);
      cycleMs = totalMs(pages);
      currentPage = null;
    }
    function draw(ms, config) {
      let offset = ms % cycleMs;
      let next = pages[0];
      for (const page of pages) {
        next = page;
        if (offset < page.ms) break;
        offset -= page.ms;
      }
      if (currentPage !== next) {
        currentPage = next;
        messageWidth = setMarquee(marqueeGlyphs(next.value)).width;
        marquee.setAttribute('aria-label', next.value);
        root.setAttribute('aria-label', [train.getAttribute('aria-label'), next.value].filter(Boolean).join('，'));
      }
      progress = offset / next.ms;
      const column = config.galleryPreview
        ? Math.max(0, Math.round((columns - messageWidth) / 2))
        : columns - Math.floor((columns + messageWidth) * progress);
      marquee.setAttribute('transform', `translate(${column} 24)`);
    }
    return RailTemplates.timedPlayer(root, initialConfig, draw, configure, () => ({
      language: currentPage.language, field: currentPage.field, scrolling: messageWidth > 0, progress
    }));
  }
  window.RailReferenceOne = Object.freeze({mount, width, height, duration: config => totalMs(playlist(config)) / 1000});
})();
