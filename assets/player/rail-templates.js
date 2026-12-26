/* Offline train display templates, versions 1 and 2. */
(() => {
  'use strict';

  const maxBytes = 128 * 1024;
  const svgNS = 'http://www.w3.org/2000/svg';
  const font = 'Arial, "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
  const textFields = ['train', 'carriage', 'rowStart', 'rowEnd', 'rows', 'notice', 'literal'];
  const numericFields = ['carriage', 'rowStart', 'rowEnd', 'rows'];
  const v2TextKeys = ['font', 'letterSpacing', 'scaleX', 'baselineOffset', 'minDigits', 'dotMatrix', 'glow'];
  const layerKeys = {
    rect: ['x', 'y', 'width', 'height', 'color', 'radius'],
    line: ['x1', 'y1', 'x2', 'y2', 'color', 'strokeWidth'],
    path: ['points', 'closed', 'fill', 'stroke', 'strokeWidth'],
    ring: ['cx', 'cy', 'radius', 'strokeWidth', 'color', 'arc', 'start', 'speed'],
    text: ['x', 'y', 'width', 'height', 'color', 'fontSize', 'field', 'text', 'align', 'weight', 'overflow']
  };
  let nextInstance = 0;

  function fail(location, message) {
    throw new Error(location + '：' + message);
  }
  function record(value, location) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(location, '需要 JSON 对象');
  }
  function keys(value, allowed, location) {
    for (const key of Object.keys(value)) {
      if (!allowed.includes(key)) fail(location, '不支持属性 ' + key);
    }
  }
  function number(value, min, max, location, integer = false) {
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
      fail(location, '请输入 ' + min + ' 至 ' + max + ' 的' + (integer ? '整数' : '数值'));
    }
    return value;
  }
  function choice(value, allowed, location) {
    if (!allowed.includes(value)) fail(location, '可选值为 ' + allowed.join('、'));
    return value;
  }
  function color(value, location) {
    if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) fail(location, '请使用 #RRGGBB 颜色');
    return value;
  }
  function plainText(value, max, location) {
    if (typeof value !== 'string' || !value.trim() || [...value].length > max ||
        /[<>\u0000-\u001f\u007f]/u.test(value)) {
      fail(location, '请使用 1 至 ' + max + ' 个字符的单行纯文本，不含尖括号或控制字符');
    }
    return value;
  }
  function textStyle(raw, item, at) {
    item.font = choice(raw.font === undefined ? 'system' : raw.font, ['system', 'matrix16'], at + '.font');
    if (item.font === 'matrix16') {
      if (raw.weight !== undefined) fail(at + '.weight', 'matrix16 使用固定点阵字形，请省略 weight');
    } else {
      item.weight = choice(raw.weight === undefined ? 700 : raw.weight, [400, 700], at + '.weight');
    }
    for (const [key, min, max, fallback] of [
      ['letterSpacing', -32, 128, 0], ['scaleX', .25, 4, 1], ['baselineOffset', -256, 256, 0]
    ]) {
      item[key] = number(raw[key] === undefined ? fallback : raw[key], min, max, at + '.' + key);
    }
    if (raw.minDigits !== undefined) {
      if (!numericFields.includes(item.field)) fail(at + '.minDigits', '只适用于 carriage、rowStart、rowEnd 或 rows');
      item.minDigits = number(raw.minDigits, 1, 8, at + '.minDigits', true);
    }
    if (raw.dotMatrix !== undefined) {
      const value = raw.dotMatrix, where = at + '.dotMatrix';
      record(value, where);
      keys(value, ['pitchX', 'pitchY', 'size', 'shape'], where);
      const pitchX = number(value.pitchX, .5, 64, where + '.pitchX');
      const pitchY = number(value.pitchY, .5, 64, where + '.pitchY');
      item.dotMatrix = { pitchX, pitchY, size: number(value.size, .25, Math.min(pitchX, pitchY), where + '.size'),
        shape: choice(value.shape === undefined ? 'square' : value.shape, ['square', 'circle'], where + '.shape') };
    }
    if (raw.glow !== undefined) {
      const value = raw.glow, where = at + '.glow';
      record(value, where);
      keys(value, ['color', 'radius', 'opacity'], where);
      item.glow = {
        color: color(value.color === undefined ? item.color : value.color, where + '.color'),
        radius: number(value.radius === undefined ? 2 : value.radius, 0, 24, where + '.radius'),
        opacity: number(value.opacity === undefined ? .35 : value.opacity, 0, 1, where + '.opacity')
      };
    }
  }
  function layer(raw, index, width, height, version) {
    const at = '图层 ' + (index + 1);
    record(raw, at);
    const type = choice(raw.type, Object.keys(layerKeys), at + '.type');
    const extras = version === 2 && type === 'text' ? v2TextKeys : [];
    keys(raw, ['type', 'language', 'opacity', ...layerKeys[type], ...extras], at);
    const item = {
      type,
      language: choice(raw.language === undefined ? 'both' : raw.language, ['both', 'en', 'zh'], at + '.language'),
      opacity: number(raw.opacity === undefined ? 1 : raw.opacity, 0, 1, at + '.opacity')
    };
    const num = (key, min, max, fallback) => number(raw[key] === undefined ? fallback : raw[key], min, max, at + '.' + key);
    const col = key => color(raw[key], at + '.' + key);
    if (type === 'rect' || type === 'text') {
      item.x = num('x', 0, width);
      item.y = num('y', 0, height);
      item.width = num('width', 1, width - item.x);
      item.height = num('height', 1, height - item.y);
      item.color = col('color');
    }
    switch (type) {
      case 'rect':
        item.radius = num('radius', 0, Math.min(item.width, item.height) / 2, 0);
        break;
      case 'line':
        for (const key of ['x1', 'x2']) item[key] = num(key, 0, width);
        for (const key of ['y1', 'y2']) item[key] = num(key, 0, height);
        item.color = col('color');
        item.strokeWidth = num('strokeWidth', .1, 128, 1);
        break;
      case 'path':
        if (raw.closed !== undefined && typeof raw.closed !== 'boolean') fail(at + '.closed', '需要 true 或 false');
        item.closed = raw.closed === true;
        if (!Array.isArray(raw.points) || raw.points.length < (item.closed ? 3 : 2) || raw.points.length > 128) {
          fail(at + '.points', '折线需要 2–128 个点，闭合图形需要 3–128 个点');
        }
        item.points = raw.points.map((point, i) => {
          const position = at + '.points[' + i + ']';
          if (!Array.isArray(point) || point.length !== 2) fail(position, '使用 [x, y]');
          return [number(point[0], 0, width, position), number(point[1], 0, height, position)];
        });
        if (raw.fill !== undefined) {
          if (!item.closed) fail(at + '.fill', '填色图形需要 closed 为 true');
          item.fill = col('fill');
        }
        if (raw.stroke !== undefined) item.stroke = col('stroke');
        if (!item.fill && !item.stroke) fail(at, '至少需要 fill 或 stroke');
        if (raw.strokeWidth !== undefined && !item.stroke) fail(at + '.strokeWidth', '请同时设置 stroke');
        if (item.stroke) item.strokeWidth = num('strokeWidth', .1, 128, 1);
        break;
      case 'ring':
        item.cx = num('cx', 0, width);
        item.cy = num('cy', 0, height);
        item.radius = num('radius', 1, Math.min(width, height) / 2);
        item.strokeWidth = num('strokeWidth', .1, 128, 2);
        item.color = col('color');
        item.arc = num('arc', .1, 360, 360);
        item.start = num('start', -360, 360, 0);
        item.speed = num('speed', -720, 720, 0);
        break;
      case 'text':
        item.field = choice(raw.field, textFields, at + '.field');
        if (item.field === 'literal') item.text = plainText(raw.text, 256, at + '.text');
        else if (raw.text !== undefined) fail(at + '.text', '只有 literal 字段可以提供固定文字');
        item.fontSize = num('fontSize', 1, 512);
        if (version === 2) textStyle(raw, item, at);
        else item.weight = choice(raw.weight === undefined ? 700 : raw.weight, [400, 700], at + '.weight');
        item.align = choice(raw.align === undefined ? 'center' : raw.align, ['left', 'center', 'right'], at + '.align');
        item.overflow = choice(raw.overflow === undefined ? (item.field === 'notice' ? 'scroll' : 'fit') : raw.overflow,
          ['fit', 'scroll'], at + '.overflow');
        break;
    }
    return item;
  }
  function validate(raw) {
    record(raw, '模板');
    keys(raw, ['version', 'id', 'name', 'width', 'height', 'background', 'layers'], '模板');
    const version = choice(raw.version, [1, 2], 'version');
    if (typeof raw.id !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(raw.id) || raw.id === 'classic-blue') {
      fail('id', '以小写字母开头，只含小写字母、数字和连字符，最长 48 位。classic-blue 已由内置模板使用');
    }
    const name = plainText(raw.name, 48, 'name');
    const width = number(raw.width, 64, 4096, 'width', true);
    const height = number(raw.height, 64, 4096, 'height', true);
    const background = color(raw.background, 'background');
    if (!Array.isArray(raw.layers) || !raw.layers.length || raw.layers.length > 64) fail('layers', '需要 1 至 64 个图层');
    return { version, id: raw.id, name, width, height, background,
      layers: raw.layers.map((item, i) => layer(item, i, width, height, version)) };
  }
  function parse(source) {
    if (typeof source !== 'string' || source.length > maxBytes || new Blob([source]).size > maxBytes) {
      fail('文件', '请使用不超过 128 KiB 的 UTF-8 JSON 文件');
    }
    let raw;
    try { raw = JSON.parse(source.replace(/^\uFEFF/, '')); }
    catch { fail('文件', 'JSON 语法有误，请检查引号、逗号和括号'); }
    return validate(raw);
  }

  function svg(tag, attrs) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
    return node;
  }
  const missingGlyph = {width: 16, rows: [0, 0x7ffe, ...Array(12).fill(0x4002), 0x7ffe, 0]};

  // Merge consecutive lit bits along each scanline. Bit 31 is valid for double-width glyphs.
  function glyphPath(glyph) {
    const parts = [];
    for (let y = 0; y < glyph.rows.length; y++) {
      const bits = glyph.rows[y] >>> 0;
      let start = 0, run = 0;
      for (let x = 0; x <= glyph.width; x++) {
        if (x < glyph.width && ((bits >>> (glyph.width - x - 1)) & 1)) {
          if (run === 0) start = x;
          run++;
        } else if (run) {
          parts.push('M' + start + ' ' + y + 'h' + run + 'v1h-' + run + 'z');
          run = 0;
        }
      }
    }
    return parts.join('');
  }
  function matrixLine(shape, defs, id, item, size, face) {
    const symbols = svg('g', {});
    defs.append(symbols);
    const units = face ? face.height : 16;
    const cellY = size / units, cellX = cellY * item.scaleX;
    shape.setAttribute('transform', 'translate(0 ' + (-size / 2) + ') scale(' + cellX + ' ' + cellY + ')');
    return value => {
      const paths = document.createDocumentFragment(), letters = document.createDocumentFragment();
      const known = new Map();
      let x = 0, width = 0;
      for (const character of value) {
        let letter = known.get(character);
        if (!letter) {
          const glyph = face?.get(character) || window.RailGlyphs?.get(character) || missingGlyph;
          const scale = units / glyph.rows.length;
          const path = glyphPath(glyph);
          letter = {id: id + '-c' + known.size, width: glyph.width * scale, hasInk: !!path};
          if (path) paths.append(svg('path', {id: letter.id, d: path,
            ...(scale === 1 ? {} : {transform: 'scale(' + scale + ')'})}));
          known.set(character, letter);
        }
        if (letter.hasInk) letters.append(svg('use', {href: '#' + letter.id, x}));
        width = Math.max(width, x + letter.width);
        // Negative tracking can overlap glyphs, but their origins never advance backwards.
        x += Math.max(0, letter.width + item.letterSpacing / cellX);
      }
      symbols.replaceChildren(paths);
      shape.replaceChildren(letters);
      return {left: 0, width: width * cellX};
    };
  }
  function systemLine(shape, item, size, canvas) {
    const spacing = item.letterSpacing / item.scaleX;
    const node = svg('text', {'font-family': font, 'font-size': size, 'font-weight': item.weight,
      'letter-spacing': spacing, 'dominant-baseline': 'central', 'xml:space': 'preserve',
      style: 'white-space:pre', transform: 'scale(' + item.scaleX + ' 1)'});
    shape.append(node);
    return value => {
      node.textContent = value;
      if (!value) return {left: 0, width: 0};
      canvas.font = item.weight + ' ' + size + 'px ' + font;
      const advance = node.getComputedTextLength() || canvas.measureText(value).width + [...value].length * spacing;
      const ink = node.getBBox();
      const left = Math.min(0, ink.x);
      const right = Math.max(0, advance - spacing, ink.x + ink.width);
      return {left: left * item.scaleX, width: (right - left) * item.scaleX};
    };
  }
  function styledText(group, defs, id, item, canvas, face) {
    const isMatrix = item.font === 'matrix16';
    const size = Math.min(item.fontSize, item.height * (isMatrix ? 1 : .8));
    const effects = svg('g', {}), position = svg('g', {}), line = svg('g', {fill: item.color});
    group.append(effects);
    effects.append(position);
    position.append(line);
    if (item.glow?.opacity && item.glow.radius) {
      const filter = svg('filter', {id: id + '-glow', filterUnits: 'userSpaceOnUse',
        x: item.x, y: item.y, width: item.width, height: item.height, 'color-interpolation-filters': 'sRGB'});
      filter.append(svg('feDropShadow', {dx: 0, dy: 0, stdDeviation: item.glow.radius,
        'flood-color': item.glow.color, 'flood-opacity': item.glow.opacity}));
      defs.append(filter);
      effects.setAttribute('filter', 'url(#' + id + '-glow)');
    }
    const dots = item.dotMatrix;
    let shape, paint;
    if (dots) {
      const pattern = svg('pattern', {id: id + '-dots', patternUnits: 'userSpaceOnUse', x: 0, y: -size / 2,
        width: dots.pitchX, height: dots.pitchY});
      pattern.append(dots.shape === 'circle'
        ? svg('circle', {cx: dots.pitchX / 2, cy: dots.pitchY / 2, r: dots.size / 2, fill: item.color})
        : svg('rect', {x: (dots.pitchX - dots.size) / 2, y: (dots.pitchY - dots.size) / 2,
          width: dots.size, height: dots.size, fill: item.color}));
      shape = svg('clipPath', {id: id + '-ink', clipPathUnits: 'userSpaceOnUse'});
      defs.append(pattern, shape);
      paint = svg('rect', {y: -size, height: size * 2, fill: 'url(#' + id + '-dots)',
        'clip-path': 'url(#' + id + '-ink)'});
      line.append(paint);
    } else {
      shape = svg('g', {});
      line.append(shape);
    }
    const compose = isMatrix ? matrixLine(shape, defs, id, item, size, face) : systemLine(shape, item, size, canvas);
    let previous, metrics, fit = 1;
    return {
      layout(value, allowFit) {
        if (previous !== value || !isMatrix) {
          previous = value;
          metrics = compose(value);
          group.setAttribute('aria-label', value);
          if (paint) {
            paint.setAttribute('x', metrics.left - 1);
            paint.setAttribute('width', metrics.width + 2);
          }
        }
        fit = allowFit && item.overflow === 'fit' && metrics.width > item.width ? item.width / metrics.width : 1;
        line.setAttribute('transform', 'scale(' + fit + ')');
        return fit < 1 ? item.width : metrics.width;
      },
      place(x) {
        const y = item.y + item.height / 2 + item.baselineOffset;
        position.setAttribute('transform', 'translate(' + (x - metrics.left * fit) + ' ' + y + ')');
      }
    };
  }
  function seconds(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 120 ? n : 5;
  }
  function phaseAt(elapsedMs, config = {}) {
    const en = seconds(config.enSeconds) * 1000;
    const zh = seconds(config.zhSeconds) * 1000;
    const zhFirst = config.firstLanguage !== 'en';
    const elapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : 0;
    const position = elapsed % (en + zh);
    const firstDuration = zhFirst ? zh : en;
    if (position < firstDuration) {
      return { language: zhFirst ? 'zh' : 'en', progress: position / firstDuration };
    }
    return { language: zhFirst ? 'en' : 'zh', progress: (position - firstDuration) / (zhFirst ? en : zh) };
  }
  function hasRows(config) {
    return [config.rowStart, config.rowEnd].every(value => String(value ?? '').trim() !== '');
  }
  function mount(host, design, initialConfig, face) {
    const template = validate(design);
    const prefix = 'rail-custom-' + (++nextInstance) + '-';
    const root = svg('svg', {xmlns: svgNS, viewBox: '0 0 ' + template.width + ' ' + template.height,
      preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': template.name,
      style: 'display:block;width:100%;height:100%;overflow:hidden'});
    const defs = svg('defs', {});
    root.append(defs, svg('rect', {width: template.width, height: template.height, fill: template.background}));
    host.replaceChildren(root);
    const canvas = document.createElement('canvas').getContext('2d');
    const groups = [];
    const texts = [];
    const rings = [];
    for (const [i, item] of template.layers.entries()) {
      const group = svg('g', {opacity: item.opacity});
      root.append(group);
      groups.push({ item, group });
      switch (item.type) {
        case 'rect':
          group.append(svg('rect', {x: item.x, y: item.y, width: item.width, height: item.height, rx: item.radius, fill: item.color}));
          break;
        case 'line':
          group.append(svg('line', {x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2, stroke: item.color, 'stroke-width': item.strokeWidth}));
          break;
        case 'path':
          group.append(svg(item.closed ? 'polygon' : 'polyline', {points: item.points.map(p => p.join(',')).join(' '),
            fill: item.fill || 'none', stroke: item.stroke || 'none', 'stroke-width': item.strokeWidth || 1, 'stroke-linejoin': 'round'}));
          break;
        case 'ring': {
          const circle = svg('circle', {cx: item.cx, cy: item.cy, r: item.radius, fill: 'none', stroke: item.color,
            'stroke-width': item.strokeWidth, pathLength: 360, transform: 'rotate(' + item.start + ' ' + item.cx + ' ' + item.cy + ')'});
          if (item.arc < 360) circle.setAttribute('stroke-dasharray', item.arc + ' ' + (360 - item.arc));
          group.append(circle);
          if (item.speed && item.arc < 360) rings.push({item, circle});
          break;
        }
        case 'text': {
          const clip = svg('clipPath', {id: prefix + i, clipPathUnits: 'userSpaceOnUse'});
          clip.append(svg('rect', {x: item.x, y: item.y, width: item.width, height: item.height}));
          defs.append(clip);
          group.setAttribute('clip-path', 'url(#' + prefix + i + ')');
          if (template.version === 2) {
            const styled = styledText(group, defs, prefix + i, item, canvas, face);
            texts.push({item, styled, excess: 0});
            break;
          }
          const node = svg('text', {'font-family': font, 'font-weight': item.weight,
            'dominant-baseline': 'central', y: item.y + item.height / 2, fill: item.color, 'xml:space': 'preserve', style:'white-space:pre'});
          group.append(node);
          texts.push({item, node, excess: 0});
          break;
        }
      }
    }
    let config = {...initialConfig};
    let origin = performance.now();
    let frozen = null;
    let frame = 0;
    let destroyed = false;
    let language = '';
    let progress = 0;
    let scrolling = false;
    function visible(item) { return item.language === 'both' || item.language === language; }
    function digits(value, minDigits) {
      const text = String(value ?? '');
      return minDigits && /^[0-9]+$/.test(text) ? text.padStart(minDigits, '0') : text;
    }
    function content(item) {
      if (item.field === 'literal') return item.text;
      if (item.field === 'rows') {
        if (!hasRows(config)) return '';
        const suffix = language === 'zh' ? '排' : '';
        return digits(config.rowStart, item.minDigits) + suffix + ' ↔ ' + digits(config.rowEnd, item.minDigits) + suffix;
      }
      if (item.minDigits) return digits(config[item.field], item.minDigits);
      const value = String(config[item.field === 'notice' ? language : item.field] ?? '').replace(/[\r\n]+/g, ' ');
      return item.field === 'train' ? value.toUpperCase() : value;
    }
    function layout() {
      for (const {item, group} of groups) group.style.display = visible(item) ? '' : 'none';
      scrolling = false;
      for (const entry of texts) {
        const {item, node, styled} = entry;
        entry.excess = 0;
        entry.fullTravel = 0;
        if (!visible(item)) continue;
        const value = content(item);
        const fullScroll = config.forceScroll === true && item.field === 'notice' && value.length > 0;
        if (styled) {
          const width = styled.layout(value, !fullScroll);
          if (fullScroll) {
            entry.fullTravel = item.width + width;
            scrolling = true;
            continue;
          }
          entry.excess = Math.max(0, width - item.width);
          if (entry.excess > 0) scrolling = true;
          const spare = Math.max(0, item.width - width);
          styled.place(item.x + (item.align === 'center' ? spare / 2 : item.align === 'right' ? spare : 0));
          continue;
        }
        const size = Math.min(item.fontSize, item.height * .8);
        node.textContent = value;
        node.setAttribute('font-size', size);
        let width = node.getComputedTextLength();
        if (!width && value) {
          canvas.font = item.weight + ' ' + size + 'px ' + font;
          width = canvas.measureText(value).width;
        }
        if (fullScroll) {
          entry.fullTravel = item.width + width;
          scrolling = true;
          continue;
        }
        if (width > item.width) {
          if (item.overflow === 'fit') {
            node.setAttribute('font-size', size * item.width / width);
            width = item.width;
          } else {
            entry.excess = width - item.width;
            scrolling = true;
          }
        }
        const remaining = Math.max(0, item.width - width);
        const offset = item.align === 'left' ? 0 : item.align === 'right' ? remaining : remaining / 2;
        node.setAttribute('x', item.x + offset);
      }
    }
    function draw(elapsed) {
      const phase = phaseAt(elapsed, config);
      if (language !== phase.language) {
        language = phase.language;
        layout();
      }
      progress = phase.progress;
      const pan = Math.max(0, Math.min(1, (progress - .09) / .82));
      for (const {item, node, styled, excess, fullTravel} of texts) {
        if (fullTravel > 0 || excess > 0) {
          const x = fullTravel > 0 ? item.x + item.width - progress * fullTravel : item.x - pan * excess;
          if (styled) styled.place(x);
          else node.setAttribute('x', x);
        }
      }
      for (const {item, circle} of rings) {
        if (!visible(item)) continue;
        const angle = (item.start + elapsed * item.speed / 1000) % 360;
        circle.setAttribute('transform', 'rotate(' + angle + ' ' + item.cx + ' ' + item.cy + ')');
      }
    }
    function elapsed() { return frozen ?? Math.max(0, performance.now() - origin); }
    function tick() {
      if (destroyed || frozen !== null) return;
      draw(elapsed());
      frame = requestAnimationFrame(tick);
    }
    function update(next) {
      config = {...config, ...next};
      language = '';
      draw(elapsed());
    }
    function setPaused(pause) {
      if (destroyed || Boolean(pause) === (frozen !== null)) return;
      if (pause) {
        frozen = elapsed();
        cancelAnimationFrame(frame);
        draw(frozen);
      } else {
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
    function renderAt(ms) {
      if (!Number.isFinite(ms) || ms < 0) throw new RangeError('播放时间必须是非负毫秒数');
      cancelAnimationFrame(frame);
      frozen = ms;
      draw(ms);
    }
    function destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      root.remove();
    }
    tick();
    if (document.fonts) document.fonts.ready.then(() => { if (!destroyed) update(config); });
    return {update, setPaused, reset, renderAt, destroy,
      getState: () => ({language, scrolling, paused: frozen !== null, progress})};
  }
  // One timebase for live playback, manual seeking and deterministic video frames.
  function timedPlayer(root, initialConfig, draw, configure, getState = () => ({})) {
    let config = {...initialConfig};
    let origin = performance.now(), frozen = null, frame, destroyed = false;
    const position = () => frozen ?? Math.max(0, performance.now() - origin);
    const paint = () => draw(position(), config);
    function tick() {
      if (destroyed || frozen !== null) return;
      paint();
      frame = requestAnimationFrame(tick);
    }
    function renderAt(ms) {
      if (!Number.isFinite(ms) || ms < 0) throw new RangeError('播放时间必须是非负毫秒数');
      cancelAnimationFrame(frame);
      frozen = ms;
      paint();
    }
    function setPaused(pause) {
      if (destroyed || Boolean(pause) === (frozen !== null)) return;
      if (pause) renderAt(position());
      else {
        origin = performance.now() - frozen;
        frozen = null;
        tick();
      }
    }
    configure(config);
    tick();
    return {
      setPaused, renderAt, position,
      update(next) {
        config = {...config, ...next};
        configure(config);
        paint();
      },
      reset() {
        origin = performance.now();
        if (frozen !== null) frozen = 0;
        paint();
      },
      getState: () => ({...getState(), paused: frozen !== null}),
      destroy() {
        destroyed = true;
        cancelAnimationFrame(frame);
        root.remove();
      }
    };
  }
  window.RailTemplates = Object.freeze({parse, mount, phaseAt, timedPlayer, matrixLine, hasRows});
})();
