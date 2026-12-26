/* 纪念车票：蓝票 / 红票 绘制与导出 */
(function(){
'use strict';
const R = window.Rail;
const { $, todayISO } = R;

const BLUE = {
  tpl:'blue',
  from:'北京南', to:'上海虹桥', fromPinyin:'', toPinyin:'',
  date: todayISO(), time:'07:00', train:'G1', seatClass:'二等座', car:'02', seat:'05F', fare:'662',
  passenger:'国铁', docType:'JM', document:'11010120190618399X',
  omitDocument:false, unmask:false,
  gate:'', note:'中国铁路纪念票',
  message1:'买票请到12306，发货请到95306', message2:'中国铁路祝您旅途愉快',
  window:'1', hideWindow:false, serial:'K065651', tmis:'', channel:'00', office:'001', settlement:'',
  codeMode:'parts', code21:'',
  fillBackground:false
};
const RED = {
  tpl:'red',
  from:'北京', to:'上海', fromPinyin:'', toPinyin:'',
  date: todayISO(), time:'00:00', train:'N1', seatClass:'硬座', car:'01', seat:'001', fare:'117.5',
  passenger:'ZNV', docType:'QT', document:'20261125',
  omitDocument:false, unmask:false,
  gate:'', note:'中国铁路纪念票',
  message1:'买票请到12306，发货请到95306', message2:'中国铁路祝您旅途愉快',
  window:'1', hideWindow:false, serial:'K065651', tmis:'', channel:'00', office:'001', settlement:'',
  codeMode:'parts', code21:'',
  fillBackground:false
};

const states = { blue: BLUE, red: RED };
let active = 'blue';
let inputs = {};
let canvas;

/* ---------- derived values ---------- */
function pickTmis(s){
  const raw = String(s.tmis || '').trim();
  if (/^\d{5}$/.test(raw)) return raw;
  const info = R.stationInfo(s.from);
  if (info && info.tmis) return info.tmis;
  return '22691';
}
function pickOffice(s){
  const raw = String(s.office || '').trim();
  if (/^\d{3}$/.test(raw)) return raw;
  const w = String(s.window || '').trim();
  if (/^\d+$/.test(w)) return w.padStart(3,'0').slice(-3);
  return '001';
}
function pickSerial(s){
  let v = String(s.serial || 'K065651').trim().toUpperCase().replace(/\s+/g,'');
  if (!v) v = 'K065651';
  return v;
}
function settlementISO(s){ return s.settlement || todayISO(); }
function code21(s){
  if (s.codeMode === 'whole') return String(s.code21 || '').trim().toUpperCase();
  const st = settlementISO(s).split('-');
  const mm = (st[1] || '01').slice(-2);
  const dd = (st[2] || '01').slice(-2);
  return pickTmis(s) + (String(s.channel||'00').trim().padStart(2,'0').slice(-2)) + pickOffice(s) + mm + dd + pickSerial(s).slice(0,7);
}
function serialShown(s){
  const ser = pickSerial(s);
  if (s.hideWindow) return ser;
  const w = String(s.window || '').trim();
  return (w || '1') + ser;
}
function fareText(s){
  const n = Number(String(s.fare||'').trim());
  if (isFinite(n) && String(s.fare||'').trim() !== '') return n.toFixed(2);
  return String(s.fare || '').trim();
}
function docInfo(s){
  if (s.omitDocument) return { shown:'', typeCode:'', country:'' };
  const code = s.docType || 'JM';
  const shown = R.maskDocument(s.document, code, s.unmask);
  return { shown, typeCode: code, country: code === 'HZ' ? 'CHN' : '' };
}
function qrText(s){
  const di = docInfo(s);
  const clean = (t) => String(t||'').replace(/\s+/g,' ').trim();
  const fl = s.seatClass === '无座' ? '' : s.seat;
  const lines = [];
  lines.push(s.from + ' → ' + s.to + '  ' + s.train);
  lines.push(pickFromEn(s) + ' → ' + pickToEn(s));
  lines.push(s.date + ' ' + s.time + '开');
  lines.push(clean(s.car + '车 ' + fl + ' ' + s.seatClass + '  ¥' + fareText(s)));
  lines.push(clean([s.passenger, di.shown, di.typeCode, di.country].join(' ')));
  let tk = '票号 ' + serialShown(s);
  if (String(s.gate||'').trim()) tk += '  检票 ' + s.gate;
  lines.push(tk);
  lines.push(code21(s));
  if (s.note) lines.push(s.note);
  if (s.message1) lines.push(s.message1);
  if (s.message2) lines.push(s.message2);
  return lines.join('\n');
}
function pickFromEn(s){ return String(s.fromPinyin||'').trim() || R.pinyinCamel(R.stripZhan(s.from)); }
function pickToEn(s){ return String(s.toPinyin||'').trim() || R.pinyinCamel(R.stripZhan(s.to)); }

/* ---------- text drawing helpers ---------- */
function setFont(ctx, family, size, weight){
  ctx.font = (weight || 'normal') + ' ' + size + 'px "' + family + '"';
}
function drawSpaced(ctx, text, x, y, spacing, align){
  // returns width
  const chars = Array.from(String(text));
  let w = 0;
  const widths = chars.map(ch => { const m = ctx.measureText(ch).width; w += m + spacing; return m; });
  if (chars.length) w -= spacing;
  let cx = x;
  if (align === 'center') cx = x - w/2;
  else if (align === 'right') cx = x - w;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  for (let i=0;i<chars.length;i++){
    ctx.fillText(chars[i], cx, y);
    cx += widths[i] + spacing;
  }
  return w;
}
function measureParts(ctx, parts){
  let total = 0;
  for (const p of parts){
    setFont(ctx, p.f, p.s, p.w);
    total += ctx.measureText(p.t).width + (p.gap || 0);
  }
  return total;
}
function drawParts(ctx, parts, x, y, align){
  const total = measureParts(ctx, parts);
  let cx = x;
  if (align === 'center') cx = x - total/2;
  else if (align === 'right') cx = x - total;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  for (const p of parts){
    setFont(ctx, p.f, p.s, p.w);
    ctx.fillStyle = p.color || ctx.fillStyle;
    ctx.fillText(p.t, cx, y + (p.dy || 0));
    cx += ctx.measureText(p.t).width + (p.gap || 0);
  }
  return total;
}
function fitSize(ctx, family, size, weight, text, maxW){
  setFont(ctx, family, size, weight);
  const w = ctx.measureText(text).width;
  if (w > maxW && maxW > 0) size = size * maxW / w;
  return size;
}
function text(ctx, str, x, y, o){
  o = o || {};
  const size = o.maxW ? fitSize(ctx, o.f, o.size, o.w, str, o.maxW) : o.size;
  setFont(ctx, o.f, size, o.w);
  ctx.fillStyle = o.color || '#2b2b2b';
  if (o.spacing){
    return drawSpaced(ctx, str, x, y, o.spacing, o.align);
  }
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  return ctx.measureText(str).width;
}
function roundRectPath(ctx, x, y, w, h, r){
  r = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}
function ticketClipPath(ctx, W, H, r, notchY){
  // rounded outer rectangle
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.lineTo(W-r, 0); ctx.arcTo(W, 0, W, r, r);
  ctx.lineTo(W, H-r); ctx.arcTo(W, H, W-r, H, r);
  ctx.lineTo(r, H); ctx.arcTo(0, H, 0, H-r, r);
  ctx.lineTo(0, r); ctx.arcTo(0, 0, r, 0, r);
  ctx.closePath();
  // punch notches on both sides (even-odd cuts them out)
  for (const y of notchY){
    ctx.moveTo(30, y); ctx.arc(0, y, 30, 0, Math.PI*2, false);
    ctx.moveTo(W - 30, y); ctx.arc(W, y, 30, 0, Math.PI*2, false);
  }
}
function drawArrowLine(ctx, x1, x2, y, color, lw){
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  const a = lw * 2.2;
  ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - a*1.5, y - a*.55); ctx.lineTo(x2 - a*1.5, y + a*.55); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawQR(ctx, data, x, y, size){
  try {
    if (typeof qrcode !== 'function') return;
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const qr = qrcode(0, 'M');
    qr.addData(data, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const cell = Math.max(1, Math.floor((size - Math.max(8, size*0.04)) / n));
    const total = cell * n;
    const ox = Math.round(x + (size - total)/2), oy = Math.round(y + (size - total)/2);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    roundRectPath(ctx, x - size*0.015, y - size*0.015, size*1.03, size*1.03, size*0.02);
    ctx.fill();
    ctx.fillStyle = '#161616';
    for (let r=0;r<n;r++) for (let c=0;c<n;c++) if (qr.isDark(r,c)) ctx.fillRect(ox + c*cell, oy + r*cell, cell, cell);
    ctx.restore();
  } catch(e){ console.warn('QR draw failed', e); }
}

/* ---------- blue ticket ---------- */
function drawBlue(s, off){
  const W = 2568, H = 1620;
  off.width = W; off.height = H;
  const ctx = off.getContext('2d');
  if (R.IMG.blueRelief) ctx.drawImage(R.IMG.blueRelief, 0, 0, W, H);
  else { ctx.fillStyle = '#cfe4ee'; ctx.fillRect(0,0,W,H); }
  if (R.IMG.blueInk) { ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(R.IMG.blueInk, 0, 0, W, H); ctx.restore(); }

  const ink = '#2c2c2c';
  // serial
  text(ctx, serialShown(s), 0.040*W, 0.130*H, {f:'TicketSerial', size:0.094*H, color:'#c73647'});
  if (String(s.gate||'').trim()){
    text(ctx, '检票口 ' + s.gate, 0.965*W, 0.115*H, {f:'TicketSong', size:0.045*H, color:'#7c2b34', align:'right'});
  }
  // stations
  const stationSize = 0.112*H;
  drawBlueStation(ctx, R.stripZhan(s.from), 0.235*W, 0.230*H, stationSize, 'center', ink);
  drawBlueStation(ctx, R.stripZhan(s.to), 0.795*W, 0.230*H, stationSize, 'center', ink);
  // train
  text(ctx, String(s.train||'').toUpperCase(), 0.525*W, 0.228*H, {f:'TicketRoman', size:0.112*H, color:'#313131', align:'center', maxW:0.16*W});
  drawArrowLine(ctx, 0.452*W, 0.615*W, 0.238*H, '#3b3b3b', 0.0028*H);
  // pinyin
  text(ctx, pickFromEn(s), 0.235*W, 0.292*H, {f:'TicketRoman', size:0.060*H, color:'#2f2f2f', align:'center', maxW:0.34*W});
  text(ctx, pickToEn(s), 0.795*W, 0.292*H, {f:'TicketRoman', size:0.060*H, color:'#2f2f2f', align:'center', maxW:0.34*W});
  // date line
  const dateParts = () => {
    const d = String(s.date||'').split('-');
    return [
      {t:d[0]||'2026', f:'TicketFigures', s:0.078*H, color:ink, gap:8},
      {t:'年', f:'TicketSong', s:0.052*H, color:ink, gap:8},
      {t:d[1]||'01', f:'TicketFigures', s:0.078*H, color:ink, gap:8},
      {t:'月', f:'TicketSong', s:0.052*H, color:ink, gap:8},
      {t:d[2]||'01', f:'TicketFigures', s:0.078*H, color:ink, gap:8},
      {t:'日', f:'TicketSong', s:0.052*H, color:ink, gap:8},
      {t:s.time||'07:00', f:'TicketFigures', s:0.078*H, color:ink, gap:4},
      {t:'开', f:'TicketSong', s:0.052*H, color:ink}
    ];
  };
  drawParts(ctx, dateParts(), 0.045*W, 0.362*H, 'left');
  // car seat
  if (s.seatClass === '无座'){
    drawParts(ctx, [
      {t:String(s.car||'01'), f:'TicketFigures', s:0.078*H, color:ink, gap:2},
      {t:'车', f:'TicketSong', s:0.052*H, color:ink, gap:2},
      {t:'无座', f:'TicketSong', s:0.062*H, color:ink}
    ], 0.610*W, 0.362*H, 'left');
  } else {
    drawParts(ctx, [
      {t:String(s.car||'01'), f:'TicketFigures', s:0.078*H, color:ink, gap:2},
      {t:'车', f:'TicketSong', s:0.052*H, color:ink, gap:2},
      {t:String(s.seat||''), f:'TicketFigures', s:0.078*H, color:ink, gap:2},
      {t:'号', f:'TicketSong', s:0.052*H, color:ink}
    ], 0.610*W, 0.362*H, 'left');
  }
  // fare
  drawParts(ctx, [
    {t:'¥', f:'TicketFigures', s:0.078*H, color:ink, gap:2},
    {t:fareText(s), f:'TicketFigures', s:0.078*H, color:ink, gap:2},
    {t:'元', f:'TicketSong', s:0.052*H, color:ink}
  ], 0.045*W, 0.442*H, 'left');
  // seat class
  text(ctx, s.seatClass, 0.745*W, 0.448*H, {f:'TicketSong', size:0.070*H, color:ink, align:'center'});
  // note
  if (s.note) text(ctx, s.note, 0.045*W, 0.568*H, {f:'TicketSong', size:0.059*H, color:ink});
  // doc line
  const di = docInfo(s);
  if (!s.omitDocument && di.shown){
    drawDocMasked(ctx, di.shown, 0.045*W, 0.662*H, 0.074*H, ink);
    text(ctx, s.passenger || '', 0.615*W, 0.662*H, {f:'TicketSong', size:0.062*H, color:ink});
  }
  // dashed box
  const bx1 = 0.110*W, bx2 = 0.662*W, by1 = 0.693*H, by2 = 0.840*H;
  ctx.save(); ctx.strokeStyle = '#52606a'; ctx.lineWidth = 0.0022*H; ctx.setLineDash([0.012*W, 0.008*W]);
  ctx.strokeRect(bx1, by1, bx2-bx1, by2-by1); ctx.restore();
  text(ctx, s.message1 || '', (bx1+bx2)/2, 0.756*H, {f:'TicketSong', size:0.046*H, color:ink, align:'center', maxW:(bx2-bx1)*0.94});
  text(ctx, s.message2 || '', (bx1+bx2)/2, 0.813*H, {f:'TicketSong', size:0.046*H, color:ink, align:'center', maxW:(bx2-bx1)*0.94});
  // QR
  drawQR(ctx, qrText(s), 0.742*W, 0.596*H, 0.234*H);
  // bottom code
  const code = code21(s);
  drawParts(ctx, [
    {t:code, f:'TicketFigures', s:0.055*H, color:'#3f3f3f', gap:0.014*W},
    {t:di.typeCode, f:'TicketFigures', s:0.055*H, color:'#3f3f3f'}
  ], 0.045*W, 0.928*H, 'left');
}
function drawBlueStation(ctx, name, cx, baseline, size, align, ink){
  if (!name) return;
  const smallSize = size * 0.55;
  setFont(ctx, 'TicketSong', size);
  const mainW = ctx.measureText(name).width;
  setFont(ctx, 'TicketSong', smallSize);
  const zhanW = ctx.measureText('站').width;
  const gap = size * 0.12;
  let total = mainW + gap + zhanW;
  let s = size;
  if (total > 0.42*2568){ s = size * (0.42*2568) / total; }
  setFont(ctx, 'TicketSong', s);
  const wMain = ctx.measureText(name).width;
  setFont(ctx, 'TicketSong', s*0.55);
  const wZhan = ctx.measureText('站').width;
  const tot = wMain + s*0.12 + wZhan;
  const start = align === 'center' ? cx - tot/2 : cx;
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  setFont(ctx, 'TicketSong', s);
  ctx.fillText(name, start, baseline);
  setFont(ctx, 'TicketSong', s*0.55);
  ctx.fillText('站', start + wMain + s*0.12, baseline);
}
function drawDocMasked(ctx, str, x, baseline, size, ink){
  // asterisks between numbers are raised a little in the printed style
  const idx = str.indexOf('****');
  if (idx < 0) { text(ctx, str, x, baseline, {f:'TicketFigures', size, color:ink}); return; }
  const before = str.slice(0, idx), after = str.slice(idx+4);
  let cx = x;
  setFont(ctx, 'TicketFigures', size);
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (before){ ctx.fillText(before, cx, baseline); cx += ctx.measureText(before).width; }
  setFont(ctx, 'TicketSong', size*0.92);
  ctx.fillText('****', cx, baseline - size*0.30);
  cx += ctx.measureText('****').width + size*0.02;
  setFont(ctx, 'TicketFigures', size);
  if (after) ctx.fillText(after, cx, baseline);
}

/* ---------- red ticket ---------- */
function drawRed(s, outer, inner){
  const W = 2160, H = 1400;
  outer.width = W; outer.height = H;
  const octx = outer.getContext('2d');
  // white paper margin
  octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, W, H);
  // inner pink area
  const mx = 40, my = 36, IW = W - 2*mx, IH = H - 2*my;
  inner.width = IW; inner.height = IH;
  const ctx = inner.getContext('2d');
  // paper texture pattern
  if (R.IMG.redPaper){
    const sc = 0.9;
    const tw = Math.round(R.IMG.redPaper.width * sc), th = Math.round(R.IMG.redPaper.height * sc);
    const tile = document.createElement('canvas'); tile.width = tw; tile.height = th;
    tile.getContext('2d').drawImage(R.IMG.redPaper, 0, 0, tw, th);
    const pat = ctx.createPattern(tile, 'repeat');
    ctx.fillStyle = pat; ctx.fillRect(0, 0, IW, IH);
  } else { ctx.fillStyle = '#f3c3cb'; ctx.fillRect(0,0,IW,IH); }

  const ink = '#2b2929';
  // serial
  text(ctx, serialShown(s), 0.045*IW, 0.095*IH, {f:'TicketSerial', size:0.090*IH, color:'#c22f3f'});
  if (String(s.gate||'').trim()){
    text(ctx, '检票口 ' + s.gate, 0.970*IW, 0.085*IH, {f:'TicketSong', size:0.036*IH, color:'#7c2b34', align:'right'});
  }
  // stations (spread)
  drawRedStation(ctx, R.stripZhan(s.from), 0.045*IW, 0.285*IW, 0.175*IH, 0.085*IH, ink);
  drawRedStation(ctx, R.stripZhan(s.to), 0.665*IW, 0.925*IW, 0.175*IH, 0.085*IH, ink);
  // train + arrow
  text(ctx, String(s.train||'').toUpperCase(), 0.515*IW, 0.170*IH, {f:'TicketRoman', size:0.086*IH, color:ink, align:'center', maxW:0.16*IW});
  drawArrowLine(ctx, 0.375*IW, 0.615*IW, 0.235*IH, '#3d3535', 0.0022*IH);
  // pinyin
  text(ctx, pickFromEn(s), 0.165*IW, 0.232*IH, {f:'TicketRoman', size:0.044*IH, color:ink, align:'center', maxW:0.27*IW});
  text(ctx, pickToEn(s), 0.795*IW, 0.232*IH, {f:'TicketRoman', size:0.044*IH, color:ink, align:'center', maxW:0.27*IW});
  // date line
  const d = String(s.date||'').split('-');
  drawParts(ctx, [
    {t:d[0]||'2026', f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
    {t:'年', f:'TicketSong', s:0.038*IH, color:ink, gap:2},
    {t:d[1]||'01', f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
    {t:'月', f:'TicketSong', s:0.038*IH, color:ink, gap:2},
    {t:d[2]||'01', f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
    {t:'日', f:'TicketSong', s:0.038*IH, color:ink, gap:6},
    {t:s.time||'00:00', f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
    {t:'开', f:'TicketSong', s:0.038*IH, color:ink}
  ], 0.032*IW, 0.308*IH, 'left');
  // car seat right
  if (s.seatClass === '无座'){
    drawParts(ctx, [
      {t:String(s.car||'01'), f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
      {t:'车', f:'TicketSong', s:0.038*IH, color:ink}
    ], 0.625*IW, 0.308*IH, 'left');
  } else {
    drawParts(ctx, [
      {t:String(s.car||'01'), f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
      {t:'车', f:'TicketSong', s:0.038*IH, color:ink, gap:2},
      {t:String(s.seat||''), f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
      {t:'号', f:'TicketSong', s:0.038*IH, color:ink}
    ], 0.625*IW, 0.308*IH, 'left');
  }
  // fare
  drawParts(ctx, [
    {t:'¥', f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
    {t:fareText(s), f:'TicketFigures', s:0.060*IH, color:ink, gap:2},
    {t:'元', f:'TicketSong', s:0.038*IH, color:ink}
  ], 0.032*IW, 0.392*IH, 'left');
  text(ctx, s.seatClass, 0.760*IW, 0.392*IH, {f:'TicketSong', size:0.050*IH, color:ink, align:'center'});
  // note
  if (s.note) text(ctx, s.note, 0.032*IW, 0.532*IH, {f:'TicketSong', size:0.048*IH, color:ink});
  // doc line
  const di = docInfo(s);
  if (!s.omitDocument && di.shown){
    drawDocMaskedRed(ctx, di.shown, 0.032*IW, 0.612*IH, 0.060*IH, ink);
    text(ctx, s.passenger || '', 0.520*IW, 0.612*IH, {f:'TicketSong', size:0.050*IH, color:ink});
  }
  // dashed box
  const bx1 = 0.070*IW, bx2 = 0.700*IW, by1 = 0.648*IH, by2 = 0.800*IH;
  ctx.save(); ctx.strokeStyle = '#6a5555'; ctx.lineWidth = 0.0018*IH; ctx.setLineDash([0.010*IW, 0.006*IW]);
  ctx.strokeRect(bx1, by1, bx2-bx1, by2-by1); ctx.restore();
  text(ctx, s.message1 || '', (bx1+bx2)/2, 0.700*IH, {f:'TicketSong', size:0.035*IH, color:ink, align:'center', maxW:(bx2-bx1)*0.94});
  text(ctx, s.message2 || '', (bx1+bx2)/2, 0.752*IH, {f:'TicketSong', size:0.035*IH, color:ink, align:'center', maxW:(bx2-bx1)*0.94});
  // QR
  drawQR(ctx, qrText(s), 0.720*IW, 0.612*IH, 0.208*IW);
  // bottom code + type
  const code = code21(s);
  drawParts(ctx, [
    {t:code, f:'TicketFigures', s:0.045*IH, color:'#3c3c3c', gap:0.016*IW},
    {t:di.typeCode, f:'TicketFigures', s:0.045*IH, color:'#3c3c3c'}
  ], 0.032*IW, 0.858*IH, 'left');
  octx.drawImage(inner, mx, my);
}
function drawRedStation(ctx, name, xL, xR, baseline, size, ink){
  if (!name) return;
  const chars = Array.from(name);
  const n = chars.length;
  const zhanSize = size * 0.58;
  setFont(ctx, 'TicketSong', zhanSize);
  const zhanW = ctx.measureText('站').width;
  const gap = size * 0.10;
  const mainSpan = (xR - xL) - zhanW - gap;
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
  setFont(ctx, 'TicketSong', size);
  for (let i=0;i<n;i++){
    const cx = xL + mainSpan * ((i + 0.5) / n);
    ctx.fillText(chars[i], cx, baseline);
  }
  setFont(ctx, 'TicketSong', zhanSize);
  ctx.fillText('站', xR - zhanW/2, baseline);
}
function drawDocMaskedRed(ctx, str, x, baseline, size, ink){
  const idx = str.indexOf('****');
  if (idx < 0) { text(ctx, str, x, baseline, {f:'TicketFigures', size, color:ink}); return; }
  const before = str.slice(0, idx), after = str.slice(idx+4);
  let cx = x;
  setFont(ctx, 'TicketFigures', size);
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (before){ ctx.fillText(before, cx, baseline); cx += ctx.measureText(before).width; }
  setFont(ctx, 'TicketSong', size*0.92);
  ctx.fillText('****', cx, baseline - size*0.30);
  cx += ctx.measureText('****').width + size*0.02;
  setFont(ctx, 'TicketFigures', size);
  if (after) ctx.fillText(after, cx, baseline);
}

/* ---------- main render ---------- */
const blueOff = document.createElement('canvas');
const redInner = document.createElement('canvas');
function renderTo(canvasEl, s, whiteBg){
  const W = 2160;
  const H = s.tpl === 'blue' ? 1363 : 1400;
  if (canvasEl.width !== W || canvasEl.height !== H){ canvasEl.width = W; canvasEl.height = H; }
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0,0,W,H);
  if (s.tpl === 'blue'){
    drawBlue(s, blueOff);
    if (whiteBg){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,W,H); }
    ctx.save();
    const sx = W / 2568, sy = H / 1620;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ticketClipPath(ctx, 2568, 1620, 70, [0.172*1620, 0.776*1620]);
    ctx.save(); ctx.clip('evenodd');
    ctx.drawImage(blueOff, 0, 0);
    ctx.restore();
    ctx.restore();
  } else {
    drawRed(s, canvasEl, redInner);
  }
}
function refresh(){
  const s = states[active];
  // placeholders for auto pinyin
  if (inputs.fromPinyin) inputs.fromPinyin.placeholder = R.pinyinCamel(R.stripZhan(s.from)) || '自动';
  if (inputs.toPinyin) inputs.toPinyin.placeholder = R.pinyinCamel(R.stripZhan(s.to)) || '自动';
  renderTo(canvas, s, s.fillBackground);
  const meta = $('#ticket-meta');
  if (meta) meta.textContent = (s.from || '—') + ' → ' + (s.to || '—') + ' · ' + (s.train || '—');
  const size = $('#ticket-size');
  if (size) size.textContent = '2160 × ' + (s.tpl === 'blue' ? 1363 : 1400) + ' px';
  const bg = $('#ticket-bg');
  if (bg) bg.checked = !!s.fillBackground;
}

/* ---------- UI ---------- */
function blocksFor(s){
  return [
    { title:'乘车信息', fields:[
      {key:'from', label:'出发站', type:'text', list:'stationList', placeholder:'北京南'},
      {key:'to', label:'到达站', type:'text', list:'stationList', placeholder:'上海虹桥'},
      {key:'fromPinyin', label:'出发站拼音', type:'text', placeholder:'自动', auto:true},
      {key:'toPinyin', label:'到达站拼音', type:'text', placeholder:'自动', auto:true},
      {key:'date', label:'乘车日期', type:'date'},
      {key:'time', label:'开车时间', type:'time'},
      {key:'train', label:'车次', type:'text', placeholder:'G1'},
      {key:'seatClass', label:'席别', type:'text', list:'seatClassList', placeholder:'二等座'},
      {key:'car', label:'车厢号', type:'text', placeholder:'02'},
      {key:'seat', label:'席位号', type:'text', placeholder:'05F'},
      {key:'fare', label:'金额（元）', type:'text', placeholder:'662'},
      {key:'passenger', label:'乘车人', type:'text', placeholder:'国铁'}
    ]},
    { title:'证件与票面', fields:[
      {key:'docType', label:'证件类型', type:'select', options:R.DOC_TYPES},
      {key:'document', label:'证件号', type:'text', placeholder:'11010120190618399X'},
      {key:'omitDocument', label:'不填写证件号（票面与二维码均省略）', type:'checkbox', span:true},
      {key:'unmask', label:'不脱敏（显示完整号码）', type:'checkbox', span:true},
      {key:'gate', label:'检票口（可留空）', type:'text', placeholder:'B7'},
      {key:'note', label:'票面提示', type:'text', placeholder:'中国铁路纪念票'},
      {key:'message1', label:'祝语第一行', type:'text', span:true, placeholder:'买票请到12306，发货请到95306'},
      {key:'message2', label:'祝语第二行', type:'text', span:true, placeholder:'中国铁路祝您旅途愉快'}
    ]},
    { title:'高级选项 · 窗口号 / 票号 / 21 位编码', collapsed:true, fields:[
      {key:'window', label:'票面窗口号', type:'text', placeholder:'1'},
      {key:'hideWindow', label:'隐藏窗口号', type:'checkbox'},
      {key:'serial', label:'票号（1 位字母 + 6 位数字）', type:'text', placeholder:'K065651'},
      {key:'tmis', label:'出票站 TMIS（5 位）', type:'text', placeholder:'留空取出发站'},
      {key:'channel', label:'售票方式码', type:'text', placeholder:'00'},
      {key:'office', label:'编码内窗口号', type:'text', placeholder:'001'},
      {key:'settlement', label:'结账日期', type:'date'},
      {key:'codeMode', label:'21 位码方式', type:'select', options:[['parts','分段自动编码'],['whole','直接填写 21 位码']]},
      {key:'code21', label:'21 位展示编码', type:'text', span:true, placeholder:'自动生成（14 位数字 + 1 位字母 + 6 位数字）'}
    ]}
  ];
}

function init(){
  canvas = document.getElementById('ticket-canvas');
  // seat class datalist
  const dl = document.createElement('datalist');
  dl.id = 'seatClassList';
  for (const c of R.SEAT_CLASSES){ const o = document.createElement('option'); o.value = c; dl.append(o); }
  document.body.append(dl);

  const formHost = document.getElementById('ticket-form');
  build();

  $('#ticket-template').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tpl]');
    if (!b) return;
    active = b.dataset.tpl;
    $$('#ticket-template button').forEach(x => x.classList.toggle('active', x === b));
    build();
  });
  $('#ticket-export').addEventListener('click', async () => {
    const s = states[active];
    const out = document.createElement('canvas');
    renderTo(out, s, s.fillBackground);
    const fn = '纪念车票-' + (s.tpl === 'blue' ? '蓝票' : '红票') + '-' + (s.train || '车次') + '-' + pickSerial(s) + '.png';
    await R.canvasToPng(out, fn);
  });
  $('#ticket-bg').addEventListener('change', (e) => {
    states[active].fillBackground = e.target.checked;
    refresh();
  });
}
function $$(sel){ return Array.from(document.querySelectorAll(sel)); }
function build(){
  const s = states[active];
  const formHost = document.getElementById('ticket-form');
  inputs = R.buildForm(formHost, blocksFor(s), s, (key) => {
    refresh();
  });
  refresh();
}

window.TicketTool = { init, states, renderTo, qrText, code21, refresh };
})();
