/* 普速水牌：5:1 水牌绘制与导出 */
(function(){
'use strict';
const R = window.Rail;
const { $, el, todayISO } = R;

const PRESETS = [
  { id:'sky', name:'天蓝', hex:'#008ED0' },
  { id:'green', name:'草绿', hex:'#00A54B' },
  { id:'royal', name:'宝蓝', hex:'#1464BF' },
  { id:'ocean', name:'海蓝', hex:'#056AB7' }
];
const state = {
  origin:'南京', originEnglish:'NAN JING',
  secondOrigin:'', secondOriginEnglish:'',
  destination:'上海', destinationEnglish:'SHANG HAI',
  secondDestination:'', secondDestinationEnglish:'',
  upperCategory:'特快', lowerCategory:'',
  trainLines:['T8321 / T8322',''],
  bandPreset:'sky', bandHex:'#008ED0',
  emblem:'gold', customEmblem:null, customEmblemName:''
};
const autoEn = {
  originEnglish:true, secondOriginEnglish:true,
  destinationEnglish:true, secondDestinationEnglish:true
};
let inputs = {};
let canvas;

/* ---------- drawing helpers ---------- */
function setFont(ctx, family, size, weight){ ctx.font = (weight||'normal') + ' ' + size + 'px "' + family + '"'; }
function drawSpaced(ctx, text, x, y, spacing, align){
  const chars = Array.from(String(text));
  let w = 0; const widths = [];
  for (const ch of chars){ const m = ctx.measureText(ch).width; widths.push(m); w += m + spacing; }
  if (chars.length) w -= spacing;
  let cx = x; if (align === 'center') cx = x - w/2; else if (align === 'right') cx = x - w;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  for (let i=0;i<chars.length;i++){ ctx.fillText(chars[i], cx, y); cx += widths[i] + spacing; }
  return w;
}
function measureSpaced(ctx, text, spacing){
  let w = 0; const chars = Array.from(String(text));
  for (const ch of chars) w += ctx.measureText(ch).width + spacing;
  if (chars.length) w -= spacing;
  return w;
}
function drawSpacedFit(ctx, text, cx, baseline, size, spacing, maxW, color, family, weight){
  setFont(ctx, family, size, weight);
  let sp = spacing;
  let w = measureSpaced(ctx, text, sp);
  if (w > maxW && w > 0){ const ratio = maxW / w; size *= ratio; sp *= ratio; setFont(ctx, family, size, weight); }
  ctx.fillStyle = color;
  drawSpaced(ctx, text, cx, baseline, sp, 'center');
}
function contrastText(hex){
  const h = hex.replace('#','');
  const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
  const lum = (0.299*r + 0.587*g + 0.114*b) / 255;
  return lum > 0.62 ? '#14202b' : '#ffffff';
}

/* ---------- render ---------- */
function drawPlaque(ctx){
  const W = 3600, H = 720;
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,W,H);
  // thin frame
  ctx.strokeStyle = '#d6d6d6'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, W-4, H-4);

  const bandHex = state.bandHex || '#008ED0';
  const bandText = contrastText(bandHex);
  const ink = '#151515';

  const leftNames = [state.origin, state.secondOrigin].map(x => R.stripZhan(x)).filter(x => x && x.trim());
  const rightNames = [state.destination, state.secondDestination].map(x => R.stripZhan(x)).filter(x => x && x.trim());
  const leftEn = [state.originEnglish, state.secondOriginEnglish];
  const rightEn = [state.destinationEnglish, state.secondDestinationEnglish];
  // keep alignment: filter names but keep matching English positions
  const leftRows = [];
  if (R.stripZhan(state.origin)) leftRows.push({name:R.stripZhan(state.origin), en:state.originEnglish});
  if (R.stripZhan(state.secondOrigin)) leftRows.push({name:R.stripZhan(state.secondOrigin), en:state.secondOriginEnglish});
  const rightRows = [];
  if (R.stripZhan(state.destination)) rightRows.push({name:R.stripZhan(state.destination), en:state.destinationEnglish});
  if (R.stripZhan(state.secondDestination)) rightRows.push({name:R.stripZhan(state.secondDestination), en:state.secondDestinationEnglish});

  const leftX = 70, leftW = 1320;     // 0 .. 0.386W
  const rightX = 2210, rightW = 1320; // 0.614W .. 1

  function side(rows, x0, width){
    if (!rows.length) return;
    const two = rows.length > 1;
    rows.forEach((row, i) => {
      const rowTop = two ? i * 360 : 0;
      const yBase = two ? rowTop + 228 : 392;
      const size = two ? 200 : 300;
      const bandTop = two ? rowTop + 246 : 470;
      const bandH = two ? 94 : 132;
      const bandBase = bandTop + (two ? 70 : 100);
      const bandSize = two ? 58 : 86;
      // Chinese station
      drawStationSpread(ctx, row.name, x0, width, yBase, size, ink);
      // band
      ctx.fillStyle = bandHex;
      ctx.fillRect(x0, bandTop, width, bandH);
      if (row.en) drawSpacedFit(ctx, row.en, x0 + width/2, bandBase, bandSize, two ? 5 : 9, width * 0.86, bandText, 'TimesSemi', 'bold');
    });
  }
  side(leftRows, leftX, leftW);
  side(rightRows, rightX, rightW);

  // center emblem
  const embSize = 360;
  const embX = W/2 - embSize/2, embY = 140;
  let img = null;
  if (state.emblem === 'blue') img = R.IMG.emblemBlue;
  else if (state.emblem === 'gold') img = R.IMG.emblemGold;
  else if (state.emblem === 'imported' && state.customEmblem) img = state.customEmblem;
  if (img){
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, embX, embY, embSize, embSize);
    ctx.restore();
  }

  // categories split left/right around emblem
  function drawCategory(text, baseline){
    const t = String(text||'').trim();
    if (!t) return;
    const chars = Array.from(t);
    const mid = Math.ceil(chars.length / 2);
    const l = chars.slice(0, mid).join('');
    const r = chars.slice(mid).join('');
    ctx.fillStyle = '#141414';
    ctx.textBaseline = 'alphabetic';
    if (l){
      setFont(ctx, 'PingFang SC', 84, '500');
      ctx.textAlign = 'right';
      ctx.fillText(l, W/2 - embSize/2 - 26, baseline);
    }
    if (r){
      setFont(ctx, 'PingFang SC', 84, '500');
      ctx.textAlign = 'left';
      ctx.fillText(r, W/2 + embSize/2 + 26, baseline);
    }
  }
  drawCategory(state.upperCategory, 128);
  drawCategory(state.lowerCategory, 546);

  // train lines
  const lines = (state.trainLines || []).map(x => String(x||'').trim()).filter(Boolean).slice(0,2);
  ctx.fillStyle = '#161616'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  if (lines.length === 1){
    setFont(ctx, 'PingFang SC', 54, '500');
    ctx.fillText(lines[0], W/2, 652);
  } else if (lines.length === 2){
    setFont(ctx, 'PingFang SC', 46, '500');
    ctx.fillText(lines[0], W/2, 628);
    ctx.fillText(lines[1], W/2, 682);
  }
}
function drawStationSpread(ctx, name, x0, width, baseline, size, ink){
  const chars = Array.from(name);
  if (!chars.length) return;
  setFont(ctx, 'TicketSong', size);
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  // fit if too wide
  let natural = 0; for (const ch of chars) natural += ctx.measureText(ch).width;
  const maxW = width * 0.92;
  let s = size;
  if (natural > maxW) s = size * maxW / natural;
  setFont(ctx, 'TicketSong', s);
  const n = chars.length;
  for (let i=0;i<n;i++){
    const cx = x0 + width * ((i + 0.5) / n);
    ctx.fillText(chars[i], cx, baseline);
  }
}

function refresh(){
  drawPlaque(canvas.getContext('2d'));
  const meta = $('#plaque-meta');
  if (meta) meta.textContent = [state.origin, state.destination].filter(Boolean).join(' — ') || '—';
}

/* ---------- UI ---------- */
function buildFormUI(){
  const host = $('#plaque-form');
  host.innerHTML = '';

  const block1 = el('div', {class:'card form-section'});
  block1.append(el('h3', {text:'水牌内容'}));
  const grid = el('div', {class:'form-grid'});

  const stationFields = [
    ['origin','始发站', 'originEnglish','始发站英文','list'],
    ['destination','终到站', 'destinationEnglish','终到站英文','list'],
  ];
  function addStation(key, label, enKey, enLabel, ph){
    const f = el('div', {class:'field'});
    f.append(el('label', {text:label}));
    const inp = el('input', {type:'text', list:'stationList', placeholder: ph||''});
    inp.value = state[key] || '';
    inp.addEventListener('input', () => {
      state[key] = inp.value;
      if (autoEn[enKey]) {
        state[enKey] = R.pinyinWords(state[key]);
        if (inputs[enKey]) inputs[enKey].value = state[enKey];
      }
      refresh();
    });
    f.append(inp); inputs[key] = inp;
    grid.append(f);
  }
  function addEnglish(enKey, label){
    const f = el('div', {class:'field'});
    f.append(el('label', {text:label}));
    const inp = el('input', {type:'text', placeholder:'自动注音'});
    inp.value = state[enKey] || '';
    inp.addEventListener('input', () => {
      state[enKey] = inp.value;
      autoEn[enKey] = !inp.value.trim() || inp.value.trim().toUpperCase() === R.pinyinWords(enKey === 'originEnglish' ? state.origin : enKey === 'destinationEnglish' ? state.destination : enKey === 'secondOriginEnglish' ? state.secondOrigin : state.secondDestination);
      refresh();
    });
    f.append(inp); inputs[enKey] = inp;
    grid.append(f);
  }
  // main rows: origin | destination, then their English
  addStation('origin','始发站','originEnglish','始发站英文','南京');
  addStation('destination','终到站','destinationEnglish','终到站英文','上海');
  addEnglish('originEnglish','始发站英文');
  addEnglish('destinationEnglish','终到站英文');

  grid.append(el('div', {class:'field-group-title', text:'第二站（选填）'}));
  addStation('secondOrigin','第二始发站','secondOriginEnglish','第二始发站英文','');
  addStation('secondDestination','第二终到站','secondDestinationEnglish','第二终到站英文','');
  addEnglish('secondOriginEnglish','第二始发站英文');
  addEnglish('secondDestinationEnglish','第二终到站英文');

  // train lines
  grid.append(el('div', {class:'field-group-title', text:'车次与类别'}));
  const tl = el('div', {class:'field span2'});
  tl.append(el('span', {class:'lbl', text:'水牌车次（最多两行）'}));
  const tlWrap = el('div', {class:'stack'});
  const t1 = el('input', {type:'text', placeholder:'T8321 / T8322'});
  const t2 = el('input', {type:'text', placeholder:'第二行车次（选填）'});
  t1.value = state.trainLines[0] || ''; t2.value = state.trainLines[1] || '';
  t1.addEventListener('input', () => { state.trainLines[0] = t1.value; refresh(); });
  t2.addEventListener('input', () => { state.trainLines[1] = t2.value; refresh(); });
  tlWrap.append(t1, t2); tl.append(tlWrap); grid.append(tl);
  inputs.trainLine1 = t1; inputs.trainLine2 = t2;

  // categories with datalist
  const dl = document.createElement('datalist'); dl.id = 'categoryList';
  for (const c of ['特快','快速','直达','普快','旅游','临客','动车','高铁','城际']){ const o=document.createElement('option'); o.value=c; dl.append(o); }
  document.body.append(dl);
  function addText(key, label, list, ph){
    const f = el('div', {class:'field'});
    f.append(el('label', {text:label}));
    const inp = el('input', {type:'text', placeholder: ph||''});
    if (list) inp.setAttribute('list', list);
    inp.value = state[key] || '';
    inp.addEventListener('input', () => { state[key] = inp.value; refresh(); });
    f.append(inp); inputs[key] = inp; grid.append(f);
  }
  addText('upperCategory','上行列车类别','categoryList','特快');
  addText('lowerCategory','下行列车类别（选填）','categoryList','');

  block1.append(grid);
  host.append(block1);

  /* ---- band + emblem card ---- */
  const block2 = el('div', {class:'card form-section'});
  block2.append(el('h3', {text:'模板颜色与路徽'}));
  const swRow = el('div', {class:'swatch-row'});
  const colorInp = el('input', {type:'color'});
  colorInp.value = state.bandHex;
  const hexInp = el('input', {type:'text', placeholder:'#008ED0', maxlength:7});
  hexInp.value = state.bandHex;

  function setBand(hex, presetId){
    hex = String(hex||'').toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(hex)) return;
    state.bandHex = hex;
    state.bandPreset = presetId || (PRESETS.find(p => p.hex === hex)?.id || null);
    hexInp.value = hex; colorInp.value = hex;
    Array.from(swRow.children).forEach(b => b.classList.toggle('active', b.dataset.hex === hex));
    refresh();
  }
  for (const p of PRESETS){
    const b = el('button', {type:'button', class:'swatch' + (p.hex === state.bandHex ? ' active' : '')});
    b.dataset.hex = p.hex;
    b.append(el('i'), document.createTextNode(p.name));
    b.querySelector('i').style.background = p.hex;
    b.addEventListener('click', () => setBand(p.hex, p.id));
    swRow.append(b);
  }
  const custColor = el('div', {class:'color-row'});
  custColor.append(el('span', {class:'muted', text:'自定义'}), colorInp, hexInp);
  colorInp.addEventListener('input', () => setBand(colorInp.value.toUpperCase(), null));
  hexInp.addEventListener('input', () => { if (/^#[0-9A-Fa-f]{6}$/.test(hexInp.value)) setBand(hexInp.value.toUpperCase(), null); });
  block2.append(swRow, custColor);

  const embTitle = el('div', {class:'field-group-title', text:'路徽', style:'margin-top:16px;border-top:0;padding-top:0'});
  block2.append(embTitle);
  const embRow = el('div', {class:'emblem-row'});
  const embOpts = {};
  const emblems = [
    ['blue','蓝底款', R.IMG.emblemBlue],
    ['gold','金边款', R.IMG.emblemGold]
  ];
  function setEmblem(id){
    state.emblem = id;
    Object.entries(embOpts).forEach(([k,b]) => b.classList.toggle('active', k === id));
    refresh();
  }
  for (const [id, name, img] of emblems){
    const b = el('button', {type:'button', class:'emblem-opt' + (state.emblem === id ? ' active' : '')});
    const im = el('img', {alt:''});
    im.src = img ? img.src : '';
    b.append(im, document.createTextNode(name));
    b.addEventListener('click', () => setEmblem(id));
    embOpts[id] = b; embRow.append(b);
  }
  // imported emblem option
  const impBtn = el('button', {type:'button', class:'emblem-opt' + (state.emblem === 'imported' ? ' active' : '')});
  const impImg = el('img', {alt:''});
  if (state.customEmblem) impImg.src = state.customEmblem.src; else impImg.style.display = 'none';
  impBtn.append(impImg, document.createTextNode(state.customEmblemName || '自定义路徽'));
  impBtn.addEventListener('click', () => { if (state.customEmblem) setEmblem('imported'); });
  embOpts.imported = impBtn; embRow.append(impBtn);

  const fileWrap = el('label', {class:'btn file-drop'});
  fileWrap.append(document.createTextNode('导入 1:1 路徽'));
  const fileInp = el('input', {type:'file', accept:'image/png,image/jpeg,image/webp'});
  fileWrap.append(fileInp);
  fileInp.addEventListener('change', () => {
    const file = fileInp.files && fileInp.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const im = new Image();
      im.onload = () => {
        state.customEmblem = im;
        state.customEmblemName = file.name.replace(/\.[^.]+$/, '').slice(0, 12) || '自定义路徽';
        impImg.src = im.src; impImg.style.display = '';
        setEmblem('imported');
      };
      im.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  embRow.append(fileWrap);
  block2.append(embRow);
  block2.append(el('p', {class:'hint', text:'路徽图片会按 1:1 裁入方框；最合适的是正方形 PNG / JPEG / WebP。'}));
  host.append(block2);

  // expose color inputs for state sync on programmatic updates (not needed but handy)
  inputs.color = colorInp; inputs.hex = hexInp;
}

function init(){
  canvas = document.getElementById('plaque-canvas');
  canvas.width = 3600; canvas.height = 720;
  buildFormUI();
  refresh();
  $('#plaque-export').addEventListener('click', async () => {
    const out = document.createElement('canvas');
    out.width = 3600; out.height = 720;
    drawPlaque(out.getContext('2d'));
    const origin = R.stripZhan(state.origin) || '始发站';
    const dest = R.stripZhan(state.destination) || '终到站';
    const secondDest = R.stripZhan(state.secondDestination);
    const fn = '普速水牌-' + origin + '-' + dest + (secondDest ? '、' + secondDest : '') + '.png';
    await R.canvasToPng(out, fn);
  });
}

window.PlaqueTool = { init, state, drawPlaque, refresh };
})();
