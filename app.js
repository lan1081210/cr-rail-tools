/* 铁路出图台 — 公共工具、表单构建、站点与拼音数据 */
(function(){
'use strict';
const B = window.CR_BUNDLE;

/* ---------- tiny DOM helpers ---------- */
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => Array.from(root.querySelectorAll(s));
function el(tag, attrs, ...kids){
  const n = document.createElement(tag);
  if (attrs) for (const [k,v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null) n.append(kid.nodeType ? kid : document.createTextNode(kid));
  return n;
}

/* ---------- date/time ---------- */
function todayISO(){
  const d = new Date();
  const p = n => String(n).padStart(2,'0');
  return d.getFullYear() + '-' + p(d.getMonth()+1) + '-' + p(d.getDate());
}
function capFirst(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

/* ---------- stations ---------- */
const STATIONS = Array.isArray(B.stations) ? B.stations : [];
const stationMap = new Map();
for (const row of STATIONS) {
  const rec = { name: row[0], pinyin: row[1] || '', telecode: row[2] || '', initials: row[3] || '', tmis: row[4] || '',
    alt: row[6] || '', special: row[7] || '' };
  stationMap.set(rec.name, rec);
}
const SPECIAL_EN = {
  '香港西九龙': 'Hong Kong West Kowloon',
  '万象': 'Vientiane',
  '磨丁': 'Boten',
  '琅勃拉邦': 'Luang Prabang',
  '万荣': 'Vang Vieng'
};

/* character -> pinyin syllable */
const charPin = new Map();
(function(){
  const txt = B.characters || '';
  for (const line of txt.split(/\r?\n/)) {
    const i = line.indexOf('#');
    if (i < 0) continue;
    const py = line.slice(0, i).trim();
    for (const ch of line.slice(i+1).split('/')) {
      if (ch && !charPin.has(ch)) charPin.set(ch, py);
    }
  }
})();
const syllableSet = new Set(charPin.values());

function stripZhan(name){ return String(name||'').trim().replace(/站$/, ''); }
function stationInfo(name){
  const n = stripZhan(name);
  return stationMap.get(n) || null;
}
function splitSyllables(py, count){
  // DP split pinyin into `count` syllables (prefer longest valid ones)
  py = String(py||'').toLowerCase();
  if (!py) return [];
  const L = py.length, n = count && count > 0 ? count : null;
  if (!n) {
    // greedy longest
    const out = []; let i = 0;
    while (i < L) {
      let take = 0;
      for (let len = Math.min(6, L-i); len >= 1; len--) {
        if (syllableSet.has(py.slice(i, i+len))) { take = len; break; }
      }
      if (!take) take = Math.min(2, L-i);
      out.push(py.slice(i, i+take)); i += take;
    }
    return out;
  }
  const memo = new Map();
  function go(pos, k){
    const key = pos + ':' + k;
    if (memo.has(key)) return memo.get(key);
    if (k === 0) return pos === L ? [] : null;
    if (L - pos < k || L - pos > k * 6) { memo.set(key, null); return null; }
    for (let len = Math.min(6, L - pos); len >= 1; len--) {
      const part = py.slice(pos, pos + len);
      if (!syllableSet.has(part)) continue;
      const rest = go(pos + len, k - 1);
      if (rest) { const r = [part, ...rest]; memo.set(key, r); return r; }
    }
    memo.set(key, null);
    return null;
  }
  const res = go(0, n);
  if (res) return res;
  return splitSyllables(py, 0);
}
function pinyinCamel(name){
  const raw = stripZhan(name);
  if (SPECIAL_EN[raw]) return SPECIAL_EN[raw];
  const info = stationInfo(raw);
  if (info && info.pinyin) {
    // station pinyin is lowercase without spaces: beijingnan, shanghaihongqiao
    return capFirst(info.pinyin);
  }
  const chars = Array.from(raw);
  const parts = [];
  for (const ch of chars) {
    const p = charPin.get(ch) || '';
    parts.push(p);
  }
  return capFirst(parts.join(''));
}
function pinyinWords(name){
  const raw = stripZhan(name);
  if (SPECIAL_EN[raw]) return SPECIAL_EN[raw].toUpperCase();
  const info = stationInfo(raw);
  if (info && info.pinyin) {
    const parts = splitSyllables(info.pinyin, Array.from(raw).length);
    return parts.map(p => p.toUpperCase()).join(' ');
  }
  const chars = Array.from(raw);
  return chars.map(ch => (charPin.get(ch) || ch).toUpperCase()).join(' ');
}
function displayAutoEnglish(zhText){
  // 北京南站—上海虹桥 -> Beijingnan Station—Shanghaihongqiao
  const src = String(zhText || '');
  const re = /([—–－\-→↔])/;
  const parts = src.split(re);
  return parts.map(p => {
    if (re.test(p)) return p;
    const t = p.trim();
    if (!t) return '';
    const isZhan = /站$/.test(t);
    const base = isZhan ? t.slice(0, -1) : t;
    if (SPECIAL_EN[base]) return SPECIAL_EN[base] + (isZhan ? ' Station' : '');
    const info = stationInfo(base);
    if (info && info.pinyin) return capFirst(info.pinyin) + (isZhan ? ' Station' : '');
    // unknown: per-char pinyin camel
    const camel = Array.from(base).map(ch => charPin.get(ch) || ch).join('');
    return capFirst(camel) + (isZhan ? ' Station' : '');
  }).join('');
}

/* ---------- document types ---------- */
const DOC_TYPES = [
  ['JM', '中华人民共和国居民身份证'],
  ['HZ', '中国护照'],
  ['NG', '内地往来港澳通行证'],
  ['QT', '其他'],
  ['LS', '中华人民共和国临时居民身份证'],
  ['WJ', '中国人民武装警察部队警官证'],
  ['JG', '中国人民解放军军官证'],
  ['JS', '中国人民解放军士兵证'],
  ['JX', '军校学员证'],
  ['JW', '中国人民解放军文职人员证'],
  ['JT', '军队离退休干部证'],
  ['JB', '中国人民解放军军人保障卡'],
  ['GN', '港澳居民来往内地通行证'],
  ['LX', '中华人民共和国旅行证'],
  ['NT', '内地往来台湾通行证'],
  ['TN', '台湾居民来往大陆通行证'],
  ['WL', '中华人民共和国外国人永久居留证 / 居留许可'],
  ['WR', '外国人出入境证'],
  ['WG', '外交官证'],
  ['LG', '领事馆证'],
  ['HY', '中华人民共和国海员证'],
  ['DL', '调令'],
  ['HK', '居民户口簿'],
  ['MP', '公免签证'],
  ['SF', '刑满释放证明'],
  ['JZ', '救助证'],
  ['HW', '外国护照']
];
const SEAT_CLASSES = ['二等座','一等座','商务座','特等座','优选一等座','无座','硬座','软座','硬卧','软卧','高级软卧','动卧','一等卧','二等卧'];
const CATEGORY_OPTIONS = ['特快','快速','直达','普快','旅游','临客','动车','高铁','城际',''];

function maskDocument(doc, typeCode, unmask){
  const d = String(doc || '');
  if (!d) return '';
  if (unmask) return d;
  if (typeCode === 'JM' && d.length >= 15) return d.slice(0, 10) + '****' + d.slice(14);
  if (d.length <= 2) return '**';
  return d.slice(0, -2) + '**';
}

/* ---------- pinyin / font load ---------- */
async function loadFonts(){
  const defs = [
    ['TicketSong', 'TicketSong'], ['TicketRoman','TicketRoman'], ['TicketSerial','TicketSerial'],
    ['TicketFigures','TicketFigures'], ['TicketScan','TicketScan'], ['TimesSemi','TimesSemi'],
    ['PlateSong','PlateSong'], ['PlateLevel','PlateLevel'], ['PlateEnglish','PlateEnglish'],
    ['PlateNum','PlateNum'], ['LedStation','LedStation'], ['LedTrain','LedTrain'], ['LedCar','LedCar'],
    ['ProgramHei','ProgramHei'], ['ProgramHeiRed','ProgramHeiRed'], ['ProgramSong','ProgramSong'], ['ProgramXinwei','ProgramXinwei']
  ];
  const jobs = [];
  for (const [key, family] of defs) {
    const url = B.fonts && B.fonts[key];
    if (!url) continue;
    try {
      const ff = new FontFace(family, 'url(' + url + ')');
      document.fonts.add(ff);
      jobs.push(ff.load().catch(e => console.warn('font load failed', key, e)));
    } catch(e) { console.warn('font error', key, e); }
  }
  try { await Promise.all(jobs); await document.fonts.ready; } catch(e){}
}

/* ---------- image load ---------- */
const IMG = {};
function loadImages(){
  const jobs = [];
  for (const [k, url] of Object.entries(B.images || {})) {
    if (Array.isArray(url)) {
      IMG[k] = [];
      url.forEach((u, i) => {
        const im = new Image();
        IMG[k][i] = im;
        jobs.push(new Promise((res) => {
          im.onload = () => res();
          im.onerror = () => { console.warn('image failed', k, i); res(); };
          im.src = u;
        }));
      });
    } else {
      jobs.push(new Promise((res) => {
        const im = new Image();
        im.onload = () => { IMG[k] = im; res(); };
        im.onerror = () => { console.warn('image failed', k); res(); };
        im.src = url;
      }));
    }
  }
  return Promise.all(jobs);
}

/* ---------- generic form builder ---------- */
/* blocks: [{ title, collapsed, fields: [ {key,label,type,...} ] }] */
function buildForm(container, blocks, state, onChange){
  container.innerHTML = '';
  const inputs = {};
  const getVal = (f) => state[f.key];
  const setVal = (f, v) => { state[f.key] = v; };

  function makeField(f){
    if (f.type === 'group') return el('div', {class:'field-group-title', text:f.label});
    if (f.type === 'custom') {
      const wrap = el('div', {class:'field' + (f.span ? ' span2' : '')});
      if (f.label) wrap.append(el('span', {class:'lbl', text:f.label}));
      f.render(wrap, state, (k, v) => { state[k] = v; onChange(k); });
      return wrap;
    }
    if (f.type === 'checkbox') {
      const lab = el('label', {class:'check'});
      const inp = el('input', {type:'checkbox'});
      inp.checked = !!getVal(f);
      inp.addEventListener('change', () => { setVal(f, inp.checked); onChange(f.key); });
      lab.append(inp, document.createTextNode(' ' + f.label));
      const wrap = el('div', {class:'field' + (f.span ? ' span2' : '')});
      if (f.topLabel) wrap.append(el('span', {class:'lbl', text:f.topLabel}));
      wrap.append(lab);
      inputs[f.key] = inp;
      return wrap;
    }
    const wrap = el('div', {class:'field' + (f.span ? ' span2' : '')});
    wrap.append(el('label', {for:'fld-' + f.key, text:f.label}));
    let inp;
    if (f.type === 'select') {
      inp = el('select', {id:'fld-' + f.key});
      for (const opt of (f.options || [])) {
        const val = Array.isArray(opt) ? opt[0] : opt;
        const txt = Array.isArray(opt) ? opt[1] : opt;
        const o = el('option', {value:val, text: String(txt === '' ? '（留空）' : txt)});
        inp.append(o);
      }
      inp.value = getVal(f) ?? '';
      inp.addEventListener('change', () => { setVal(f, inp.value); onChange(f.key); });
    } else if (f.type === 'textarea') {
      inp = el('textarea', {id:'fld-' + f.key, rows: f.rows || 2, placeholder: f.placeholder || ''});
      inp.value = getVal(f) ?? '';
      inp.addEventListener('input', () => { setVal(f, inp.value); onChange(f.key); });
    } else {
      inp = el('input', {id:'fld-' + f.key, type: f.type || 'text', placeholder: f.placeholder || ''});
      if (f.type === 'number') {
        if (f.min !== undefined) inp.min = f.min;
        if (f.max !== undefined) inp.max = f.max;
        if (f.step !== undefined) inp.step = f.step;
      }
      if (f.list) inp.setAttribute('list', f.list);
      if (f.maxlength) inp.maxLength = f.maxlength;
      inp.value = getVal(f) ?? '';
      if (f.auto) inp.autocomplete = 'off';
      inp.addEventListener('input', () => { setVal(f, inp.value); onChange(f.key); });
      if (f.type === 'date' || f.type === 'time' || f.type === 'select') {
        inp.addEventListener('change', () => { setVal(f, inp.value); onChange(f.key); });
      }
    }
    wrap.append(inp);
    if (f.hint) wrap.append(el('span', {class:'auto-hint', text:f.hint}));
    inputs[f.key] = inp;
    return wrap;
  }

  for (const block of blocks) {
    const card = document.createDocumentFragment();
    if (block.collapsed) {
      const det = el('details', {class:'advanced'});
      det.append(el('summary', {text: block.title}));
      const grid = el('div', {class:'form-grid'});
      for (const f of block.fields) grid.append(makeField(f));
      det.append(grid);
      card.append(det);
    } else {
      const c = el('div', {class:'card form-section'});
      c.append(el('h3', {text: block.title}));
      const grid = el('div', {class:'form-grid'});
      for (const f of block.fields) grid.append(makeField(f));
      c.append(grid);
      card.append(c);
    }
    container.append(card);
  }
  return inputs;
}

/* ---------- export helpers ---------- */
function downloadBlob(blob, name){
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}
function canvasToPng(canvas, name){
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) { resolve(false); return; }
      downloadBlob(blob, name);
      resolve(true);
    }, 'image/png');
  });
}

/* ---------- tabs ---------- */
function initTabs(){
  $$('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.nav-btn').forEach(b => b.classList.toggle('active', b === btn));
      $$('.tool').forEach(t => t.classList.toggle('active', t.id === 'tool-' + btn.dataset.tool));
      window.dispatchEvent(new CustomEvent('rail-tool-change', {detail: btn.dataset.tool}));
    });
  });
}

/* ---------- station datalist ---------- */
function fillStationList(){
  const dl = $('#stationList');
  if (!dl) return;
  const frag = document.createDocumentFragment();
  for (const row of STATIONS) {
    const opt = document.createElement('option');
    opt.value = row[0];
    frag.append(opt);
  }
  dl.append(frag);
}

window.Rail = {
  $, $$, el, todayISO, capFirst,
  STATIONS, stationMap, stationInfo, stripZhan, SPECIAL_EN,
  pinyinCamel, pinyinWords, displayAutoEnglish, splitSyllables,
  DOC_TYPES, SEAT_CLASSES, CATEGORY_OPTIONS, maskDocument,
  loadFonts, loadImages, IMG,
  buildForm, downloadBlob, canvasToPng, initTabs, fillStationList
};
})();
