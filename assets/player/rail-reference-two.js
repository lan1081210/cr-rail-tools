/* CRH380BL exterior sign. Coordinates below are LED columns and scanlines. */
(() => {
  'use strict';

  const width = 768, height = 360;
  const columns = 144, rows = 64, pitch = 5.25;
  const left = (width - columns * pitch) / 2;
  const top = (height - rows * pitch) / 2;
  let instance = 0;

  // Each group of bits describes a row of the 13-dot train and clock lettering.
  const lettering = {
    '0': '001111100 011111110 111000111 110000011 110000011 110000011 110000011 110000011 110000011 110000011 111000111 011111110 001111100',
    '1': '000110000 001110000 011110000 110110000 000110000 000110000 000110000 000110000 000110000 000110000 000110000 011111110 011111110',
    '2': '001111100 011111110 111000111 110000011 110000011 000000111 000001110 000011100 000111000 001110000 011100000 111111111 111111111',
    '3': '001111100 011111110 111000111 110000011 110000111 000111110 000111110 000000111 110000011 110000011 111000111 011111110 001111100',
    '4': '000001100 000011100 000111100 001101100 001101100 011001100 110001100 110001100 111111111 111111111 000001100 000001100 000001100',
    '5': '111111110 111111110 110000000 110000000 110111100 111111110 111000111 000000011 000000011 110000011 110000111 011111110 001111100',
    '6': '001111100 011111110 111000111 110000000 110111100 111111110 111000111 110000011 110000011 110000011 111000111 011111110 001111100',
    '7': '111111111 111111111 000000111 000000110 000001110 000001100 000011100 000011000 000111000 000110000 001110000 001100000 001100000',
    '8': '0011111100 0111111110 0110000110 0110000110 0110000110 0011111100 0111111110 1110000111 1100000011 1100000011 1110000111 0111111110 0011111100',
    '9': '001111100 011111110 111000111 110000011 110000011 110000011 111000111 011111111 001111011 000000011 111000111 011111110 001111100',
    ':': '00 00 00 00 11 11 00 00 00 11 11 00 00',
    C: '00011111100 00111111110 01110000111 01100000011 11000000000 11000000000 11000000000 11000000000 11000000000 01100000011 01110000111 00111111110 00011111100',
    G: '00011111100 00111111110 01110000111 11100000011 11000000000 11000000000 11000111111 11000111111 11000000011 11100000011 01110000111 00111111111 00011111011'
  };
  const coach = [
    '001111111111111111100',
    '011111111111111111110',
    '110000000000000000011',
    '110000000000000000011',
    '110000000000000000011',
    '111111111111111111111',
    '111111111111111111111',
    '111111111111111111111',
    '111111111111111111111',
    '001111000000000111100',
    '000110000000000011000'
  ];
  // Lowercase letters from the scrolling line have heavier uprights and a
  // three-row descender below the baseline, unlike the clock numerals.
  const routeLetters = {
    a: '000000000 000000000 000000000 011111110 111111111 111000111 000000111 011111111 111111111 111000111 111000111 111111111 011111111 000000000 000000000 000000000',
    n: '000000000 000000000 000000000 111111110 111111111 111100111 111000111 111000111 111000111 111000111 111000111 111000111 111000111 000000000 000000000 000000000',
    y: '000000000 000000000 000000000 111000111 111000111 111000111 111000111 111000111 111000111 111101111 011111111 001111111 000000111 000001111 011111110 011111100',
    g: '0000000000 0000000000 0000000000 0011111111 0111111111 1111001111 1110000111 1110000111 1110000111 1111001111 0111111111 0011111111 0000000111 0111001111 0111111110 0011111100',
    d: '0000000111 0000000111 0000000111 0001111111 0111111111 1111001111 1110000111 1110000111 1110000111 1110000111 1111001111 0111111111 0011111111 0000000000 0000000000 0000000000',
    o: '0000000000 0000000000 0000000000 0011111100 0111111110 1111001111 1110000111 1110000111 1110000111 1110000111 1111001111 0111111110 0011111100 0000000000 0000000000 0000000000'
  };

  function startMinute(value) {
    const match = /^(\d{1,2}):([0-5]\d)$/.exec(String(value ?? ''));
    if (!match || Number(match[1]) >= 24) return 12 * 60 + 25;
    return Number(match[1]) * 60 + Number(match[2]);
  }

  // Sample the station lettering once per distinct character. Animate the resulting
  // scanlines by integer columns so the physical lamps never drift with the text.
  function rasterizer() {
    const canvas = document.createElement('canvas');
    const scale = 4, side = 24;
    canvas.width = canvas.height = side * scale;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    ctx.scale(scale, scale);
    const cache = new Map();
    return (letter, mode) => {
      const key = mode + letter;
      if (cache.has(key)) return cache.get(key);
      const header = mode === 'header';
      const wide = !header && /[\u3000-\u9fff\uf900-\ufaff\uff01-\uff60\u{20000}-\u{323af}]/u.test(letter);
      ctx.clearRect(0, 0, side, side);
      ctx.font = wide ? '24px SimSun, Songti SC, Noto Serif CJK SC, serif'
        : 'bold 18px Arial, sans-serif';
      const metrics = ctx.measureText(letter);
      const naturalWidth = Math.max(3, Math.round(metrics.width));
      const advance = wide ? side : Math.min(header ? 12 : side, naturalWidth);
      ctx.save();
      if (header) {
        // Other train prefixes use the same cap height as the measured C and G.
        ctx.scale(advance / naturalWidth, 13 / (metrics.actualBoundingBoxAscent || 13));
        ctx.fillText(letter, 0, metrics.actualBoundingBoxAscent);
      } else {
        const baseline = wide ? 20.5 : 16;
        ctx.lineWidth = wide ? .2 : .32;
        // Chinese vertical strokes typically span two lamps, horizontal strokes one.
        if (wide) {
          ctx.fillText(letter, -.48, baseline);
          ctx.fillText(letter, .48, baseline);
        }
        ctx.strokeText(letter, 0, baseline);
        ctx.fillText(letter, 0, baseline);
      }
      ctx.restore();
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const bitmap = [];
      for (let y = 0; y < (header ? 13 : side); y++) {
        let bits = '';
        for (let x = 0; x < advance; x++) {
          let alpha = 0;
          for (let dy = 0; dy < scale; dy++) {
            const start = ((y * scale + dy) * canvas.width + x * scale) * 4;
            for (let dx = 0; dx < scale; dx++) alpha += pixels[start + dx * 4 + 3];
          }
          bits += alpha >= 255 * scale * scale * .37 ? '1' : '0';
        }
        bitmap.push(bits);
      }
      if (cache.size >= 256) cache.clear();
      cache.set(key, bitmap);
      return bitmap;
    };
  }

  function scanlines(bitmap, x, topRow = 0) {
    const parts = [];
    bitmap.forEach((row, y) => {
      for (const run of row.matchAll(/1+/g)) {
        parts.push('M' + (x + run.index) + ' ' + (topRow + y) + 'h' + run[0].length + 'v1H' + (x + run.index) + 'Z');
      }
    });
    return parts.join('');
  }

  function mount(host, initialConfig) {
    const id = 'rail-crh380bl-' + ++instance;
    const raster = rasterizer();
    const svg = (tag, attrs = {}) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
      return node;
    };
    const root = svg('svg', {
      xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 ' + width + ' ' + height,
      preserveAspectRatio: 'xMidYMid meet', role: 'img',
      style: 'display:block;width:100%;height:100%;overflow:hidden'
    });
    const url = name => 'url(#' + id + '-' + name + ')';
    const defs = svg('defs');
    defs.innerHTML = `
      <pattern id="${id}-grid" patternUnits="userSpaceOnUse" width="1" height="1">
        <rect x=".11" y=".07" width=".78" height=".86" rx=".22" fill="#171613"/>
        <circle cx=".5" cy=".5" r=".28" fill="#201e19"/>
      </pattern>
      <pattern id="${id}-lamp" patternUnits="userSpaceOnUse" width="1" height="1">
        <rect x=".09" y=".04" width=".82" height=".92" rx=".30" fill="#ffbe32"/>
        <rect x=".19" y=".12" width=".62" height=".76" rx=".27" fill="#ffdf72"/>
      </pattern>
      <clipPath id="${id}-slot"><rect y="40" width="144" height="24"/></clipPath>`;
    const board = svg('g', {transform: 'translate(' + left + ' ' + top + ') scale(' + pitch + ')'});
    const lights = svg('g', {fill:url('lamp')});
    const slot = svg('g', {'clip-path':url('slot')});
    board.append(svg('rect', {width:columns, height:rows, fill:url('grid')}), lights);
    root.append(defs, svg('rect', {width, height, fill:'#080909'}), board);
    host.replaceChildren(root);

    function line(part, parent) {
      const group = svg('g', {'data-part':part});
      const title = svg('title'), path = svg('path');
      group.append(title, path);
      parent.append(group);
      return {
        write(value, mode = 'header') {
          title.textContent = value;
          const pieces = [];
          let x = 0;
          for (const char of value) {
            if (mode !== 'header' && /[—–－-]/.test(char)) {
              const length = mode === 'zh' ? 24 : 7;
              pieces.push('M' + x + ' 11h' + length + 'v' + (mode === 'zh' ? 1 : 2) + 'H' + x + 'Z');
              x += length;
              continue;
            }
            const fixed = mode === 'header' ? lettering[char] : routeLetters[char];
            const bitmap = fixed ? fixed.split(' ') : raster(char, mode);
            pieces.push(scanlines(bitmap, x, fixed && mode !== 'header' ? 3 : 0));
            x += bitmap[0].length + (mode === 'header' ? 1 : 0);
          }
          path.setAttribute('d', pieces.join(''));
          return Math.max(0, x - (mode === 'header' ? 1 : 0));
        },
        place(x,y) { group.setAttribute('transform', 'translate(' + x + ' ' + y + ')'); }
      };
    }

    const train = line('train', lights), clock = line('clock', lights);
    const coachRow = svg('g', {'data-part':'carriage-row'});
    coachRow.append(svg('path', {d:scanlines(coach, 0), transform:'translate(0 2)'}));
    lights.append(coachRow, slot);
    const carriage = line('carriage', coachRow), notice = line('notice', slot);
    let minuteBase, displayedMinute, language, noticeWidth, progress;

    function configure(config) {
      train.write(String(config.train ?? '').toUpperCase());
      train.place(2, 0);
      const carWidth = carriage.write(String(config.carriage ?? ''));
      const gap = coach[0].length + 7;
      carriage.place(gap, 0);
      const span = gap + carWidth;
      const scale = Math.min(1, (columns - 4) / span);
      const offset = Math.floor((columns - span * scale) / 2);
      coachRow.setAttribute('transform', 'translate(' + offset + ' 20) scale(' + scale + ' 1)');
      minuteBase = startMinute(config.clock);
      displayedMinute = -1;
      language = null;
    }

    function draw(ms, config) {
      const minute = (minuteBase + Math.floor(ms / 60000)) % 1440;
      if (minute !== displayedMinute) {
        const time = String(Math.floor(minute / 60)).padStart(2, '0') + ':' +
          String(minute % 60).padStart(2, '0');
        clock.place(columns - 2 - clock.write(time), 0);
        displayedMinute = minute;
      }
      const phase = RailTemplates.phaseAt(ms, config);
      if (language !== phase.language) {
        language = phase.language;
        const text = String(config[language] ?? '').replace(/[\r\n]+/g, ' ');
        noticeWidth = notice.write(text, language);
        root.setAttribute('aria-label', [config.train, '车厢 ' + config.carriage, text].join('，'));
      }
      progress = phase.progress;
      // A short dark interval separates the two complete passes in the footage.
      const travel = columns + noticeWidth;
      const column = config.galleryPreview
        ? Math.max(0, Math.round((columns - noticeWidth) / 2))
        : columns - Math.floor(Math.min(1, progress / .86) * travel);
      notice.place(column, 40);
    }
    return RailTemplates.timedPlayer(root, initialConfig, draw, configure,
      () => ({language, progress, scrolling: noticeWidth > 0}));
  }

  window.RailReferenceTwo = Object.freeze({width, height, mount});
})();
