/* 火车票生成器：蓝票(报销凭证) / 蓝票(5代磁介质实名) / 红票(3代软质) */
(function(){
'use strict';
const R = window.Rail;
const { $, el } = R;
const B = window.CR_BUNDLE;

/* ---------- 票种 ---------- */
const TYPES = {
  receipt:  { label:'蓝票(报销凭证)', short:'报销凭证' },
  blue:     { label:'蓝票(5代磁介质实名车票)', short:'蓝票' },
  ticket4g: { label:'蓝票(4代磁介质非实名车票)', dev:true },
  red:      { label:'红票(3代软质车票)', short:'红票' },
  ticket2g: { label:'红票(2代软质一维码车票)', dev:true },
  ticket1g: { label:'纸板票(1代纸板火车票)', dev:true }
};
const TYPE_ORDER = ['receipt','blue','ticket4g','red','ticket2g','ticket1g'];

const IDENTITIES = [['adult','成人'],['student','学生'],['child','儿童'],['military','军人'],['disabled','残疾']];
const IDENTITY_MARK = { adult:'成', student:'学', child:'孩', military:'军', disabled:'残' };
const PAY_OPTIONS = [['微','微信'],['支','支付宝'],['现','现金'],['银','银行卡']];

function defaultStyle(){
  return { wearEnabled:false, wearIntensity:0.35, showProtrusions:true, backgroundOpacity:0.06,
           qrContent:'', whiteBg:false, digitFont:'TicketScan' };
}

function makeState(tpl){
  const common = {
    tpl, id:'', redId:'', ticketOffice:'', from:'', to:'', fromPinyin:'', toPinyin:'',
    date:R.todayISO(), time:'07:00', train:'', price:'', seatType:'二等座', seatTypeCustom:'',
    car:'01', seat:'01A', passengerName:'国铁', passengerId:'11010120190618399X', checkGate:'',
    identity:'adult', isDiscount:false, payMethod:'',
    docType:'JM', unmask:false, omitDocument:false,
    note:'中国铁路纪念票', message1:'买票请到12306，发货请到95306', message2:'中国铁路祝您旅途愉快',
    window:'1', hideWindow:false, serial:'K065651', tmis:'', channel:'00', office:'001',
    settlement:'', codeMode:'parts', code21:'',
    style: defaultStyle()
  };
  if (tpl === 'blue') return Object.assign(common, {
    ticketOffice:'北京南', from:'北京南', to:'上海虹桥', train:'G1', time:'07:00', price:'662',
    seatType:'二等座', car:'02', seat:'05F', passengerName:'国铁'
  });
  if (tpl === 'red') return Object.assign(common, {
    ticketOffice:'北京', from:'北京', to:'上海', train:'N1', time:'00:00', price:'117.5',
    seatType:'硬座', car:'01', seat:'001', passengerName:'ZNV', docType:'QT', passengerId:'20261125'
  });
  if (tpl === 'receipt') return Object.assign(common, {
    ticketOffice:'杭州东', from:'杭州东', to:'北京南', train:'G176', time:'18:57', price:'623',
    seatType:'二等座', seatTypeCustom:'二等座始发改签', car:'08', seat:'08F',
    passengerName:'陈嘉禾', passengerId:'330102200401011234', redId:'Z160L088888',
    note:'仅供报销使用', message1:'报销凭证 遗失不补', message2:'退票改签时须交回车站'
  });
  return common;
}

const states = { receipt: makeState('receipt'), blue: makeState('blue'), red: makeState('red') };
let active = 'blue';

/* ---------- derived values ---------- */
function isDev(){ return !!(TYPES[active] && TYPES[active].dev); }
function pad2(v){ return String(v == null ? '' : v).padStart(2, '0'); }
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
  if (/^\d+$/.test(w)) return w.padStart(3, '0').slice(-3);
  return '001';
}
function pickSerial(s){
  let v = String(s.serial || 'K065651').trim().toUpperCase().replace(/\s+/g, '');
  return v || 'K065651';
}
function code21(s){
  if (String(s.codeMode || '') === 'whole') return String(s.code21 || '').trim().toUpperCase();
  const st = String(s.settlement || R.todayISO()).split('-');
  const mm = (st[1] || '01').slice(-2), dd = (st[2] || '01').slice(-2);
  return pickTmis(s) + String(s.channel || '00').trim().padStart(2, '0').slice(-2) + pickOffice(s) + mm + dd + pickSerial(s).slice(0, 7);
}
function ticketIdText(s){
  const raw = String(s.id || '').trim().toUpperCase();
  return raw || code21(s);
}
function serialShown(s){
  const ser = pickSerial(s);
  if (s.hideWindow) return ser;
  return (String(s.window || '').trim() || '1') + ser;
}
function redIdText(s){
  const raw = String(s.redId || '').trim().toUpperCase();
  return raw || serialShown(s);
}
function figOf(s){
  const f = (s.style && s.style.digitFont) || 'TicketScan';
  return f + ', TicketFigures';
}
function priceText(s){
  const raw = String(s.price == null ? '' : s.price).trim();
  const n = Number(raw);
  if (raw === '' || !isFinite(n)) return raw;
  return s.tpl === 'receipt' ? n.toFixed(1) : n.toFixed(2);
}
function seatText(s){ return String(s.seatTypeCustom || '').trim() || String(s.seatType || ''); }
function docInfo(s){
  if (s.omitDocument) return { shown:'', typeCode:'' };
  const code = s.docType || 'JM';
  return { shown: R.maskDocument(s.passengerId, code, s.unmask), typeCode: code };
}
function maskIdReceipt(s){
  const d = String(s.passengerId || '').trim();
  if (!d) return '';
  if (s.unmask) return d;
  if (d.length >= 15) return d.slice(0, 10) + '****' + d.slice(14);
  if (d.length <= 2) return '**';
  return d.slice(0, -2) + '**';
}
function pickFromEn(s){ return String(s.fromPinyin || '').trim() || R.pinyinCamel(R.stripZhan(s.from)); }
function pickToEn(s){ return String(s.toPinyin || '').trim() || R.pinyinCamel(R.stripZhan(s.to)); }
function markChars(s){
  const arr = [];
  if (s.identity && IDENTITY_MARK[s.identity]) arr.push(IDENTITY_MARK[s.identity]);
  if (s.isDiscount) arr.push('惠');
  const pay = String(s.payMethod || '').trim();
  if (pay) arr.push(pay.slice(0, 1));
  return arr;
}
function qrDefaultText(s){
  if (s.tpl === 'receipt') return 'https://lan1081210.github.io/cr-rail-tools/';
  const di = docInfo(s);
  const clean = t => String(t || '').replace(/\s+/g, ' ').trim();
  const fl = seatText(s) === '无座' ? '' : s.seat;
  const lines = [];
  lines.push(s.from + ' → ' + s.to + '  ' + s.train);
  lines.push(pickFromEn(s) + ' → ' + pickToEn(s));
  lines.push(s.date + ' ' + s.time + '开');
  lines.push(clean(s.car + '车 ' + fl + ' ' + seatText(s) + '  ¥' + priceText(s)));
  lines.push(clean([s.passengerName, di.shown, di.typeCode].join(' ')));
  let tk = '票号 ' + redIdText(s);
  if (String(s.checkGate || '').trim()) tk += '  检票 ' + s.checkGate;
  lines.push(tk);
  lines.push(ticketIdText(s));
  if (s.note) lines.push(s.note);
  if (s.message1) lines.push(s.message1);
  if (s.message2) lines.push(s.message2);
  return lines.join('\n');
}
function qrText(s){
  const custom = (s.style && s.style.qrContent || '').trim();
  return custom || qrDefaultText(s);
}

/* ---------- text drawing helpers ---------- */
function setFont(ctx, family, size, weight){
  const fams = String(family).split(',').map(f => '"' + f.trim() + '"').join(', ');
  ctx.font = (weight || 'normal') + ' ' + size + 'px ' + fams;
}
function drawSpaced(ctx, text, x, y, spacing, align){
  const chars = Array.from(String(text));
  let w = 0;
  const widths = chars.map(ch => { const m = ctx.measureText(ch).width; w += m + spacing; return m; });
  if (chars.length) w -= spacing;
  let cx = x;
  if (align === 'center') cx = x - w / 2;
  else if (align === 'right') cx = x - w;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < chars.length; i++){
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
  if (align === 'center') cx = x - total / 2;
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
function fitSize(ctx, family, size, weight, str, maxW){
  setFont(ctx, family, size, weight);
  const w = ctx.measureText(str).width;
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
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ticketClipPath(ctx, W, H, r, notchY){
  ctx.beginPath();
  ctx.moveTo(r, 0); ctx.lineTo(W - r, 0); ctx.arcTo(W, 0, W, r, r);
  ctx.lineTo(W, H - r); ctx.arcTo(W, H, W - r, H, r);
  ctx.lineTo(r, H); ctx.arcTo(0, H, 0, H - r, r);
  ctx.lineTo(0, r); ctx.arcTo(0, 0, r, 0, r);
  ctx.closePath();
  for (const y of notchY){
    ctx.moveTo(30, y); ctx.arc(0, y, 30, 0, Math.PI * 2, false);
    ctx.moveTo(W - 30, y); ctx.arc(W, y, 30, 0, Math.PI * 2, false);
  }
}
function drawArrowLine(ctx, x1, x2, y, color, lw){
  ctx.save();
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  const a = lw * 2.2;
  ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - a * 1.5, y - a * .55); ctx.lineTo(x2 - a * 1.5, y + a * .55); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawQR(ctx, data, x, y, size){
  try {
    if (typeof qrcode !== 'function') return;
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const qr = qrcode(0, 'M');
    qr.addData(String(data == null ? '' : data), 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const cell = Math.max(1, Math.floor((size - Math.max(8, size * 0.04)) / n));
    const total = cell * n;
    const ox = Math.round(x + (size - total) / 2), oy = Math.round(y + (size - total) / 2);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.66)';
    roundRectPath(ctx, x - size * 0.015, y - size * 0.015, size * 1.03, size * 1.03, size * 0.02);
    ctx.fill();
    ctx.fillStyle = '#161616';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
    ctx.restore();
  } catch(e){ console.warn('QR draw failed', e); }
}
function wrapLines(ctx, text2, maxW){
  const lines = []; let cur = '';
  for (const ch of Array.from(String(text2))){
    if (ch === '\n'){ lines.push(cur); cur = ''; continue; }
    const trial = cur + ch;
    if (cur && ctx.measureText(trial).width > maxW){ lines.push(cur); cur = ch; }
    else cur = trial;
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(ctx, str, x, y, maxW, lineH){
  const lines = wrapLines(ctx, str, maxW);
  for (const ln of lines){ ctx.fillText(ln, x, y); y += lineH; }
  return y;
}
function drawMarks(ctx, marks, cx, cy, r, ink, lw, family){
  if (!marks.length) return;
  const gap = r * 2.7;
  const total = marks.length * r * 2 + (marks.length - 1) * (gap - r * 2);
  let x = cx - total / 2 + r;
  ctx.save();
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = lw;
  for (const ch of marks){
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.stroke();
    setFont(ctx, family || 'TicketSong', r * 1.05);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(ch, x, cy + r * 0.04);
    x += gap;
  }
  ctx.restore();
}
function drawDocMasked(ctx, str, x, baseline, size, ink, figF){
  figF = figF || 'TicketScan, TicketFigures';
  const idx = str.indexOf('****');
  if (idx < 0){ text(ctx, str, x, baseline, {f:figF, size:size, color:ink}); return; }
  const before = str.slice(0, idx), after = str.slice(idx + 4);
  let cx = x;
  setFont(ctx, figF, size);
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (before){ ctx.fillText(before, cx, baseline); cx += ctx.measureText(before).width; }
  setFont(ctx, figF, size * 0.92);
  ctx.fillText('****', cx, baseline - size * 0.30);
  cx += ctx.measureText('****').width + size * 0.02;
  setFont(ctx, figF, size);
  if (after) ctx.fillText(after, cx, baseline);
}

/* ---------- blue ticket (2160 × 1363) ---------- */
function drawBlue(s, off){
  const W = 2568, H = 1620;
  off.width = W; off.height = H;
  const ctx = off.getContext('2d');
  const FIG = figOf(s);
  if (R.IMG.blueRelief) ctx.drawImage(R.IMG.blueRelief, 0, 0, W, H);
  else { ctx.fillStyle = '#cfe4ee'; ctx.fillRect(0, 0, W, H); }
  if (R.IMG.blueInk){ ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(R.IMG.blueInk, 0, 0, W, H); ctx.restore(); }

  const ink = '#2c2c2c';
  text(ctx, redIdText(s), 0.040 * W, 0.130 * H, { f:'TicketSerial', size:0.094 * H, color:'#c73647', maxW:0.56 * W });
  if (String(s.checkGate || '').trim()){
    text(ctx, '检票口 ' + s.checkGate, 0.965 * W, 0.115 * H, { f:'TicketSong', size:0.045 * H, color:'#7c2b34', align:'right' });
  }
  const stationSize = 0.112 * H;
  drawBlueStation(ctx, R.stripZhan(s.from), 0.235 * W, 0.230 * H, stationSize, 'center', ink);
  drawBlueStation(ctx, R.stripZhan(s.to), 0.795 * W, 0.230 * H, stationSize, 'center', ink);
  text(ctx, String(s.train || '').toUpperCase(), 0.525 * W, 0.228 * H, { f:'TicketRoman', size:0.112 * H, color:'#313131', align:'center', maxW:0.16 * W });
  drawArrowLine(ctx, 0.452 * W, 0.615 * W, 0.238 * H, '#3b3b3b', 0.0028 * H);
  text(ctx, pickFromEn(s), 0.235 * W, 0.292 * H, { f:'TicketRoman', size:0.060 * H, color:'#2f2f2f', align:'center', maxW:0.34 * W });
  text(ctx, pickToEn(s), 0.795 * W, 0.292 * H, { f:'TicketRoman', size:0.060 * H, color:'#2f2f2f', align:'center', maxW:0.34 * W });
  // date line
  const d = String(s.date || '').split('-');
  drawParts(ctx, [
    { t:d[0] || '2026', f:FIG, s:0.078 * H, color:ink, gap:8 },
    { t:'年', f:'TicketSong', s:0.052 * H, color:ink, gap:8 },
    { t:d[1] || '01', f:FIG, s:0.078 * H, color:ink, gap:8 },
    { t:'月', f:'TicketSong', s:0.052 * H, color:ink, gap:8 },
    { t:d[2] || '01', f:FIG, s:0.078 * H, color:ink, gap:8 },
    { t:'日', f:'TicketSong', s:0.052 * H, color:ink, gap:8 },
    { t:s.time || '07:00', f:FIG, s:0.078 * H, color:ink, gap:4 },
    { t:'开', f:'TicketSong', s:0.052 * H, color:ink }
  ], 0.045 * W, 0.362 * H, 'left');
  // car seat
  const carS = String(s.car || '01');
  if (seatText(s) === '无座'){
    drawParts(ctx, [
      { t:carS, f:FIG, s:0.078 * H, color:ink, gap:2 },
      { t:'车', f:'TicketSong', s:0.052 * H, color:ink, gap:2 },
      { t:'无座', f:'TicketSong', s:0.062 * H, color:ink }
    ], 0.610 * W, 0.362 * H, 'left');
  } else {
    drawParts(ctx, [
      { t:carS, f:FIG, s:0.078 * H, color:ink, gap:2 },
      { t:'车', f:'TicketSong', s:0.052 * H, color:ink, gap:2 },
      { t:String(s.seat || ''), f:FIG, s:0.078 * H, color:ink, gap:2 },
      { t:'号', f:'TicketSong', s:0.052 * H, color:ink }
    ], 0.610 * W, 0.362 * H, 'left');
  }
  // fare
  drawParts(ctx, [
    { t:'¥', f:'TicketFigures', s:0.078 * H, color:ink, gap:2 },
    { t:priceText(s), f:FIG, s:0.078 * H, color:ink, gap:2 },
    { t:'元', f:'TicketSong', s:0.052 * H, color:ink }
  ], 0.045 * W, 0.442 * H, 'left');
  // seat class
  text(ctx, seatText(s), 0.745 * W, 0.448 * H, { f:'TicketSong', size:0.070 * H, color:ink, align:'center', maxW:0.26 * W });
  // identity / discount / pay marks
  const marks = markChars(s);
  if (marks.length) drawMarks(ctx, marks, 0.470 * W, 0.405 * H, 0.030 * H, ink, 0.0018 * H, 'TicketSong');
  // note
  if (s.note) text(ctx, s.note, 0.045 * W, 0.568 * H, { f:'TicketSong', size:0.059 * H, color:ink });
  // doc line
  const di = docInfo(s);
  if (!s.omitDocument && di.shown){
    drawDocMasked(ctx, di.shown, 0.045 * W, 0.662 * H, 0.074 * H, ink, FIG);
    setFont(ctx, 'TicketSong', 0.062 * H);
    const docW = ctx.measureText(di.shown).width;
    text(ctx, s.passengerName || '', Math.max(0.615 * W, 0.045 * W + docW + 0.04 * W), 0.662 * H, { f:'TicketSong', size:0.062 * H, color:ink, maxW:0.24 * W });
  }
  // dashed box
  const bx1 = 0.110 * W, bx2 = 0.662 * W, by1 = 0.693 * H, by2 = 0.840 * H;
  ctx.save(); ctx.strokeStyle = '#52606a'; ctx.lineWidth = 0.0022 * H; ctx.setLineDash([0.012 * W, 0.008 * W]);
  ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1); ctx.restore();
  text(ctx, s.message1 || '', (bx1 + bx2) / 2, 0.756 * H, { f:'TicketSong', size:0.046 * H, color:ink, align:'center', maxW:(bx2 - bx1) * 0.94 });
  text(ctx, s.message2 || '', (bx1 + bx2) / 2, 0.813 * H, { f:'TicketSong', size:0.046 * H, color:ink, align:'center', maxW:(bx2 - bx1) * 0.94 });
  // QR
  drawQR(ctx, qrText(s), 0.742 * W, 0.596 * H, 0.234 * H);
  // bottom code
  drawParts(ctx, [
    { t:ticketIdText(s), f:FIG, s:0.055 * H, color:'#3f3f3f', gap:0.014 * W },
    { t:di.typeCode, f:FIG, s:0.055 * H, color:'#3f3f3f' }
  ], 0.045 * W, 0.928 * H, 'left');
}
function drawBlueStation(ctx, name, cx, baseline, size, align, ink){
  if (!name) return;
  const smallSize = size * 0.55;
  setFont(ctx, 'TicketSong', size);
  const mainW = ctx.measureText(name).width;
  setFont(ctx, 'TicketSong', smallSize);
  const zhanW = ctx.measureText('站').width;
  const gap = size * 0.12;
  const total = mainW + gap + zhanW;
  let s = size;
  if (total > 0.42 * 2568){ s = size * (0.42 * 2568) / total; }
  setFont(ctx, 'TicketSong', s);
  const wMain = ctx.measureText(name).width;
  setFont(ctx, 'TicketSong', s * 0.55);
  const wZhan = ctx.measureText('站').width;
  const tot = wMain + s * 0.12 + wZhan;
  const start = align === 'center' ? cx - tot / 2 : cx;
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  setFont(ctx, 'TicketSong', s);
  ctx.fillText(name, start, baseline);
  setFont(ctx, 'TicketSong', s * 0.55);
  ctx.fillText('站', start + wMain + s * 0.12, baseline);
}

function drawBlueBack(canvasEl, s){
  const W = 2568, H = 1620;
  canvasEl.width = 2160; canvasEl.height = 1363;
  const off = blueBackOff;
  off.width = W; off.height = H;
  const b = off.getContext('2d');
  b.clearRect(0, 0, W, H);
  b.fillStyle = '#dbe8f0'; b.fillRect(0, 0, W, H);
  b.strokeStyle = 'rgba(255,255,255,.4)'; b.lineWidth = 4;
  for (let x = -H; x < W + H; x += 44){ b.beginPath(); b.moveTo(x, 0); b.lineTo(x + H, H); b.stroke(); }
  b.strokeStyle = 'rgba(74,110,134,.5)'; b.lineWidth = 8; b.strokeRect(130, 120, W - 260, H - 250);
  setFont(b, 'TicketSong', 78); b.fillStyle = '#2b3339'; b.textAlign = 'center'; b.textBaseline = 'alphabetic';
  b.fillText('铁路电子客票使用须知', W / 2, 300);
  b.fillRect(W / 2 - 180, 340, 360, 4);
  setFont(b, 'TicketSong', 54); b.fillStyle = '#333c42'; b.textAlign = 'left';
  let y = 450;
  for (const p of BLUE_NOTICE){ y = drawWrapped(b, '· ' + p, 210, y, W - 420, 92) + 8; if (y > H - 240) break; }
  setFont(b, 'TicketSong', 38); b.fillStyle = 'rgba(60,74,84,.65)'; b.textAlign = 'center';
  b.fillText('本工具仅供学习交流 · 票面不作为乘车凭证', W / 2, H - 150);

  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, 2160, 1363);
  ctx.save();
  const sx = 2160 / W, sy = 1363 / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  ticketClipPath(ctx, W, H, 70, [0.172 * 1620, 0.776 * 1620]);
  ctx.save(); ctx.clip('evenodd'); ctx.drawImage(off, 0, 0); ctx.restore();
  ctx.restore();
}

/* ---------- red ticket (2160 × 1400) ---------- */
function drawRed(s, outer, inner){
  const W = 2160, H = 1400;
  outer.width = W; outer.height = H;
  const octx = outer.getContext('2d');
  const FIG = figOf(s);
  octx.fillStyle = '#ffffff'; octx.fillRect(0, 0, W, H);
  const mx = 40, my = 36, IW = W - 2 * mx, IH = H - 2 * my;
  inner.width = IW; inner.height = IH;
  const ctx = inner.getContext('2d');
  if (R.IMG.redPaper){
    const sc = 0.9;
    const tw = Math.round(R.IMG.redPaper.width * sc), th = Math.round(R.IMG.redPaper.height * sc);
    const tile = document.createElement('canvas'); tile.width = tw; tile.height = th;
    tile.getContext('2d').drawImage(R.IMG.redPaper, 0, 0, tw, th);
    const pat = ctx.createPattern(tile, 'repeat');
    ctx.fillStyle = pat; ctx.fillRect(0, 0, IW, IH);
  } else { ctx.fillStyle = '#f3c3cb'; ctx.fillRect(0, 0, IW, IH); }

  const ink = '#2b2929';
  text(ctx, redIdText(s), 0.045 * IW, 0.095 * IH, { f:'TicketSerial', size:0.090 * IH, color:'#c22f3f', maxW:0.6 * IW });
  if (String(s.checkGate || '').trim()){
    text(ctx, '检票口 ' + s.checkGate, 0.970 * IW, 0.085 * IH, { f:'TicketSong', size:0.036 * IH, color:'#7c2b34', align:'right' });
  }
  drawRedStation(ctx, R.stripZhan(s.from), 0.045 * IW, 0.285 * IW, 0.175 * IH, 0.085 * IH, ink);
  drawRedStation(ctx, R.stripZhan(s.to), 0.665 * IW, 0.925 * IW, 0.175 * IH, 0.085 * IH, ink);
  text(ctx, String(s.train || '').toUpperCase(), 0.515 * IW, 0.170 * IH, { f:'TicketRoman', size:0.086 * IH, color:ink, align:'center', maxW:0.16 * IW });
  drawArrowLine(ctx, 0.375 * IW, 0.615 * IW, 0.235 * IH, '#3d3535', 0.0022 * IH);
  text(ctx, pickFromEn(s), 0.165 * IW, 0.232 * IH, { f:'TicketRoman', size:0.044 * IH, color:ink, align:'center', maxW:0.27 * IW });
  text(ctx, pickToEn(s), 0.795 * IW, 0.232 * IH, { f:'TicketRoman', size:0.044 * IH, color:ink, align:'center', maxW:0.27 * IW });
  const d = String(s.date || '').split('-');
  drawParts(ctx, [
    { t:d[0] || '2026', f:FIG, s:0.060 * IH, color:ink, gap:2 },
    { t:'年', f:'TicketSong', s:0.038 * IH, color:ink, gap:2 },
    { t:d[1] || '01', f:FIG, s:0.060 * IH, color:ink, gap:2 },
    { t:'月', f:'TicketSong', s:0.038 * IH, color:ink, gap:2 },
    { t:d[2] || '01', f:FIG, s:0.060 * IH, color:ink, gap:2 },
    { t:'日', f:'TicketSong', s:0.038 * IH, color:ink, gap:6 },
    { t:s.time || '00:00', f:FIG, s:0.060 * IH, color:ink, gap:2 },
    { t:'开', f:'TicketSong', s:0.038 * IH, color:ink }
  ], 0.032 * IW, 0.308 * IH, 'left');
  if (seatText(s) === '无座'){
    drawParts(ctx, [
      { t:String(s.car || '01'), f:FIG, s:0.060 * IH, color:ink, gap:2 },
      { t:'车', f:'TicketSong', s:0.038 * IH, color:ink }
    ], 0.625 * IW, 0.308 * IH, 'left');
  } else {
    drawParts(ctx, [
      { t:String(s.car || '01'), f:FIG, s:0.060 * IH, color:ink, gap:2 },
      { t:'车', f:'TicketSong', s:0.038 * IH, color:ink, gap:2 },
      { t:String(s.seat || ''), f:FIG, s:0.060 * IH, color:ink, gap:2 },
      { t:'号', f:'TicketSong', s:0.038 * IH, color:ink }
    ], 0.625 * IW, 0.308 * IH, 'left');
  }
  drawParts(ctx, [
    { t:'¥', f:'TicketFigures', s:0.060 * IH, color:ink, gap:2 },
    { t:priceText(s), f:FIG, s:0.060 * IH, color:ink, gap:2 },
    { t:'元', f:'TicketSong', s:0.038 * IH, color:ink }
  ], 0.032 * IW, 0.392 * IH, 'left');
  text(ctx, seatText(s), 0.760 * IW, 0.392 * IH, { f:'TicketSong', size:0.050 * IH, color:ink, align:'center', maxW:0.24 * IW });
  const marks = markChars(s);
  if (marks.length) drawMarks(ctx, marks, 0.470 * IW, 0.372 * IH, 0.030 * IH, ink, 0.0015 * IH, 'TicketSong');
  if (s.note) text(ctx, s.note, 0.032 * IW, 0.532 * IH, { f:'TicketSong', size:0.048 * IH, color:ink });
  const di = docInfo(s);
  if (!s.omitDocument && di.shown){
    drawDocMasked(ctx, di.shown, 0.032 * IW, 0.612 * IH, 0.060 * IH, ink, FIG);
    setFont(ctx, 'TicketSong', 0.050 * IH);
    const docW = ctx.measureText(di.shown).width;
    text(ctx, s.passengerName || '', Math.max(0.520 * IW, 0.032 * IW + docW + 0.03 * IW), 0.612 * IH, { f:'TicketSong', size:0.050 * IH, color:ink, maxW:0.24 * IW });
  }
  const bx1 = 0.070 * IW, bx2 = 0.700 * IW, by1 = 0.648 * IH, by2 = 0.800 * IH;
  ctx.save(); ctx.strokeStyle = '#6a5555'; ctx.lineWidth = 0.0018 * IH; ctx.setLineDash([0.010 * IW, 0.006 * IW]);
  ctx.strokeRect(bx1, by1, bx2 - bx1, by2 - by1); ctx.restore();
  text(ctx, s.message1 || '', (bx1 + bx2) / 2, 0.700 * IH, { f:'TicketSong', size:0.035 * IH, color:ink, align:'center', maxW:(bx2 - bx1) * 0.94 });
  text(ctx, s.message2 || '', (bx1 + bx2) / 2, 0.752 * IH, { f:'TicketSong', size:0.035 * IH, color:ink, align:'center', maxW:(bx2 - bx1) * 0.94 });
  drawQR(ctx, qrText(s), 0.720 * IW, 0.612 * IH, 0.208 * IW);
  drawParts(ctx, [
    { t:ticketIdText(s), f:FIG, s:0.045 * IH, color:'#3c3c3c', gap:0.016 * IW },
    { t:di.typeCode, f:FIG, s:0.045 * IH, color:'#3c3c3c' }
  ], 0.032 * IW, 0.858 * IH, 'left');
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
  for (let i = 0; i < n; i++){ const cx = xL + mainSpan * ((i + 0.5) / n); ctx.fillText(chars[i], cx, baseline); }
  setFont(ctx, 'TicketSong', zhanSize);
  ctx.fillText('站', xR - zhanW / 2, baseline);
}

function drawRedBack(canvasEl, s){
  const W = 2160, H = 1400;
  canvasEl.width = W; canvasEl.height = H;
  const ctx = canvasEl.getContext('2d');
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
  const mx = 40, my = 36, IW = W - 80, IH = H - 72;
  ctx.fillStyle = '#f7e3e4'; ctx.fillRect(mx, my, IW, IH);
  ctx.strokeStyle = 'rgba(160,96,104,.5)'; ctx.lineWidth = 6;
  ctx.strokeRect(mx + 56, my + 56, IW - 112, IH - 112);
  setFont(ctx, 'TicketSong', 72); ctx.fillStyle = '#5a2a2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('铁路旅客乘车须知', W / 2, 285);
  ctx.fillRect(W / 2 - 160, 320, 320, 4);
  setFont(ctx, 'TicketSong', 46); ctx.fillStyle = '#482f31'; ctx.textAlign = 'left';
  let y = 420;
  for (const p of RED_NOTICE){ y = drawWrapped(ctx, '· ' + p, 190, y, W - 380, 78) + 8; if (y > H - 230) break; }
  setFont(ctx, 'TicketSong', 36); ctx.fillStyle = 'rgba(90,60,64,.62)'; ctx.textAlign = 'center';
  ctx.fillText('本工具仅供学习交流 · 票面不作为乘车凭证', W / 2, H - 150);
}

/* ---------- 蓝票（报销凭证） 876×539 逻辑坐标 → 2160 宽 ---------- */
const REC_W = 876, REC_H = 539, REC_U = 2160 / REC_W;
function addReceiptShape(ctx, W, H, showPro){
  roundRectPath(ctx, 20, 10, W - 40, H - 20, 20);
}
function drawReceiptStation(ctx, name, x, y, size, spacing, ink){
  if (!name) return;
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  setFont(ctx, 'TicketSong', size);
  let cx = x;
  for (const ch of Array.from(name)){
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  setFont(ctx, 'TicketSong', size * 0.5);
  ctx.fillText('站', cx + 2, y);
}
function drawReceipt(s, canvasEl){
  const W = REC_W, H = REC_H, U = REC_U;
  const FIG = figOf(s);
  canvasEl.width = 2160; canvasEl.height = Math.round(H * U);
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.save();
  ctx.setTransform(U, 0, 0, U, 0, 0);
  const style = s.style || {};
  const showPro = style.showProtrusions !== false;
  const topOffset = String(s.checkGate || '').trim() ? 35 : 20;
  const ink = '#1d1d1d';

  // ticket body
  roundRectPath(ctx, 20, 10, W - 40, H - 20, 20);
  ctx.fillStyle = '#eff8fd'; ctx.fill();
  ctx.save();
  roundRectPath(ctx, 20, 10, W - 40, H - 20, 20);
  ctx.clip();
  // diagonal security lines
  ctx.strokeStyle = 'rgba(147,201,228,.55)'; ctx.lineWidth = 1;
  for (let x = -H; x < W + H; x += 5){ ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke(); }
  // bottom band
  ctx.fillStyle = '#92c9df'; ctx.fillRect(20, H * 0.88, W - 40, H * 0.12);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  setFont(ctx, 'TicketRoman', 8);
  for (let x = 24; x < W - 24; x += 18) for (const yy of [H * 0.905, H * 0.96]) ctx.fillText('CR', x, yy);
  // background watermark image
  const img = R.IMG.crMark || R.IMG.blueRelief;
  const bgOp = Math.max(0, Math.min(0.3, style.backgroundOpacity == null ? 0.06 : style.backgroundOpacity));
  if (img && bgOp > 0){
    ctx.globalAlpha = bgOp;
    ctx.drawImage(img, 40, 100, W - 80, H - 200);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // trapezoid protrusions
  if (showPro){
    ctx.fillStyle = '#d9eef8';
    for (const cy of [H * 0.2, H * 0.8]){
      ctx.beginPath(); ctx.moveTo(20, cy + 5); ctx.lineTo(20, cy + 35); ctx.lineTo(10, cy + 40); ctx.lineTo(10, cy); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W - 20, cy + 5); ctx.lineTo(W - 20, cy + 35); ctx.lineTo(W - 10, cy + 40); ctx.lineTo(W - 10, cy); ctx.closePath(); ctx.fill();
    }
  }
  // check gate
  if (String(s.checkGate || '').trim()){
    const gt = '检票:' + s.checkGate;
    setFont(ctx, 'TicketSong', 24);
    const gw = ctx.measureText(gt).width;
    text(ctx, gt, W - 100 - gw, 60, { f:'TicketSong', size:24, color:ink });
  }
  // red id
  text(ctx, redIdText(s), 80, 65, { f:'TicketRoman', size:38, color:'rgba(214,48,60,.72)', maxW:230 });
  // stations
  const startName = R.stripZhan(s.from), endName = R.stripZhan(s.to);
  const spc = len => len >= 4 ? -6 : (len === 3 ? 10 : 65);
  drawReceiptStation(ctx, startName, startName.length >= 5 ? 70 : 110, topOffset + 80, 45, spc(startName.length), ink);
  drawReceiptStation(ctx, endName, W / 2 + (endName.length >= 5 ? 80 : 120), topOffset + 80, 45, spc(endName.length), ink);
  // pinyin
  const sp = pickFromEn(s), ep = pickToEn(s);
  setFont(ctx, 'TicketRoman', 26);
  text(ctx, sp, 200 - ctx.measureText(sp).width / 2, topOffset + 115, { f:'TicketRoman', size:26, color:ink });
  text(ctx, ep, W / 2 + 220 - ctx.measureText(ep).width / 2, topOffset + 115, { f:'TicketRoman', size:26, color:ink });
  // train + arrow
  text(ctx, String(s.train || '').toUpperCase(), W / 2, topOffset + 76, { f:'TicketRoman', size:44, color:ink, align:'center', maxW:96 });
  ctx.save();
  ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  const ay = topOffset + 88;
  ctx.beginPath(); ctx.moveTo(W / 2 - 62, ay); ctx.lineTo(W / 2 + 62, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W / 2 + 62, ay); ctx.lineTo(W / 2 + 52, ay - 4); ctx.moveTo(W / 2 + 62, ay); ctx.lineTo(W / 2 + 52, ay + 4); ctx.stroke();
  ctx.restore();
  // date / time
  const d = String(s.date || '').split('-');
  drawParts(ctx, [
    { t:d[0] || '2026', f:FIG, s:36, color:ink, gap:3 },
    { t:'年', f:'TicketSong', s:21, color:ink, gap:8 },
    { t:d[1] || '01', f:FIG, s:36, color:ink, gap:3 },
    { t:'月', f:'TicketSong', s:21, color:ink, gap:8 },
    { t:d[2] || '01', f:FIG, s:36, color:ink, gap:3 },
    { t:'日', f:'TicketSong', s:21, color:ink, gap:10 },
    { t:s.time || '18:57', f:FIG, s:36, color:ink, gap:4 },
    { t:'开', f:'TicketSong', s:21, color:ink }
  ], 80, topOffset + 172, 'left');
  // car / seat
  const seatParts = [
    { t:pad2(s.car || '01'), f:FIG, s:36, color:ink, gap:2 },
    { t:'车', f:'TicketSong', s:21, color:ink, gap:8 }
  ];
  const seatStr = String(s.seat || '').trim();
  if (seatStr){
    const last = seatStr.slice(-1);
    if (/[A-Za-z]/.test(last)){
      seatParts.push({ t:seatStr.slice(0, -1), f:FIG, s:36, color:ink, gap:2 });
      seatParts.push({ t:last.toUpperCase(), f:FIG, s:25, color:ink, gap:2, dy:-4 });
      seatParts.push({ t:'号', f:'TicketSong', s:21, color:ink });
    } else {
      seatParts.push({ t:seatStr, f:FIG, s:36, color:ink, gap:2 });
      seatParts.push({ t:'号', f:'TicketSong', s:21, color:ink });
    }
  }
  drawParts(ctx, seatParts, W / 2 + 118, topOffset + 172, 'left');
  // seat type
  text(ctx, seatText(s), 650, topOffset + 212, { f:'TicketSong', size:26, color:ink, align:'center', maxW:210 });
  // fare
  drawParts(ctx, [
    { t:'￥', f:'TicketFigures', s:30, color:ink, gap:4 },
    { t:priceText(s), f:FIG, s:36, color:ink, gap:2 },
    { t:'元', f:'TicketSong', s:21, color:ink }
  ], 80, topOffset + 218, 'left');
  // marks
  const marks = markChars(s);
  if (marks.length) drawMarks(ctx, marks, W / 2, topOffset + 198, 17, ink, 1.2, 'TicketSong');
  // notice line
  text(ctx, s.note || '仅供报销使用', 80, 332, { f:'TicketSong', size:29, color:ink, maxW:520 });
  // passenger
  if (String(s.passengerId || '').trim() && !s.omitDocument){
    const shown = maskIdReceipt(s);
    drawDocMasked(ctx, shown, 80, 370, 31, ink, FIG);
    setFont(ctx, FIG, 31);
    const idw = ctx.measureText(shown).width;
    text(ctx, s.passengerName || '', 80 + idw + 14, 370, { f:'TicketSong', size:31, color:ink, maxW:170 });
  }
  // dashed box
  ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.setLineDash([8, 2]);
  ctx.strokeRect(110, 380, 440, 70); ctx.restore();
  text(ctx, s.message1 || '报销凭证 遗失不补', 330, 408, { f:'TicketSong', size:24, color:ink, align:'center', maxW:420 });
  text(ctx, s.message2 || '退票改签时须交回车站', 330, 440, { f:'TicketSong', size:24, color:ink, align:'center', maxW:420 });
  // bottom id
  drawParts(ctx, [
    { t:ticketIdText(s), f:FIG, s:21, color:'#182833', gap:4 },
    { t:'JM', f:'TicketSong', s:21, color:'#182833' }
  ], 80, H - 42, 'left');
  ctx.restore();
  // QR in device pixels for crispness
  const qsize = 120 * U;
  drawQR(ctx, qrText(s), 618 * U, 330 * U, qsize);
}
function drawReceiptBack(canvasEl, s){
  const W = REC_W, H = REC_H, U = REC_U;
  canvasEl.width = 2160; canvasEl.height = Math.round(H * U);
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.save();
  ctx.setTransform(U, 0, 0, U, 0, 0);
  roundRectPath(ctx, 20, 10, W - 40, H - 20, 20);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = '#b7d2e0'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, '报销凭证使用须知', W / 2, 80, { f:'TicketSong', size:34, color:'#5a6a75', align:'center' });
  setFont(ctx, 'TicketSong', 18.5); ctx.fillStyle = '#333'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let y = 126;
  for (const p of RECEIPT_NOTICE){
    const lines = wrapLines(ctx, '☆' + p, W - 110);
    for (const ln of lines){ if (y > H - 32) break; ctx.fillText(ln, 55, y); y += 28.5; }
    if (y > H - 32) break;
  }
  ctx.restore();
}

/* ---------- notices ---------- */
const BLUE_NOTICE = [
  '请按车票票面记载的车次、日期、时间、席别乘车，并配合车站和列车工作人员进行实名制查验。',
  '开车前办理退票、改签请按铁路旅客运输规程执行，改签后的车票以新票面信息为准。',
  '儿童、学生、残疾军人等优惠票请按规定出示相应证件，并主动接受查验。',
  '车票是乘车凭证，请妥善保管，不要折叠、污损票面条码和二维码区域。',
  '开车后自愿退票按铁路规定办理；票面信息以铁路12306公布为准。',
  '本页面仅供学习交流，票面不作为乘车凭证。'
];
const RED_NOTICE = [
  '请按票面记载的车次、日期、时间、席别乘车，进站时请主动出示车票并配合查验。',
  '退票、改签须在开车前按规定办理，车票一经使用即失效。',
  '儿童、学生、残疾军人等优惠票请按规定出示相应证件，并主动接受查验。',
  '请妥善保管车票，保持票面整洁，票面条码和二维码勿折叠污损。',
  '票面信息以铁路12306公布为准，本页面仅供学习交流，票面不作为乘车凭证。'
];
const RECEIPT_NOTICE = [
  '购票后如需报销凭证的，应在开车前或乘车日期之日起180日以内（含当日），持购票时所使用的有效身份证件原件到车站售票窗口、自动售票机领取。',
  '退票后如需退票费报销凭证，应在办理之日起180天以内（含当日），持购票时所使用的有效身份证件原件到车站退票窗口领取。',
  '报销凭证开具后请妥善保管，丢失后将无法办理补办申领手续。',
  '已领取报销凭证的车票办理改签、退票或退款手续时，须交回报销凭证方可办理。',
  '报销凭证不能作为乘车凭证使用。',
  '本页面仅供学习交流，票面不作为乘车、报销凭证。'
];

/* ---------- wear effect ---------- */
function applyWear(canvasEl, s){
  const st = s.style || {};
  if (!st.wearEnabled) return;
  const k = Math.max(0, Math.min(1, st.wearIntensity == null ? 0.35 : st.wearIntensity));
  if (k <= 0) return;
  const ctx = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  let seed = 20261226;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  ctx.save();
  const n = Math.round(2600 * k);
  for (let i = 0; i < n; i++){
    const x = rnd() * W, y = rnd() * H;
    const r = (rnd() * 0.0028 * H) * k + Math.max(0.6, H * 0.0005);
    ctx.globalAlpha = (0.03 + rnd() * 0.16) * k;
    ctx.fillStyle = rnd() < 0.55 ? '#ffffff' : '#aab4bb';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const ns = Math.round(14 * k);
  ctx.lineWidth = Math.max(1, H * 0.0007);
  for (let i = 0; i < ns; i++){
    ctx.globalAlpha = (0.04 + rnd() * 0.07) * k;
    ctx.strokeStyle = '#ffffff';
    const x = rnd() * W, y = rnd() * H, len = (0.02 + rnd() * 0.07) * W;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y + (rnd() - 0.5) * H * 0.012); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- render dispatch ---------- */
const blueOff = document.createElement('canvas');
const blueBackOff = document.createElement('canvas');
const redInner = document.createElement('canvas');

function renderFront(canvasEl, s){
  if (s.tpl === 'blue'){
    const W = 2160, H = 1363;
    canvasEl.width = W; canvasEl.height = H;
    const ctx = canvasEl.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    drawBlue(s, blueOff);
    if (s.style && s.style.whiteBg){ ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
    ctx.save();
    const sx = W / 2568, sy = H / 1620;
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ticketClipPath(ctx, 2568, 1620, 70, [0.172 * 1620, 0.776 * 1620]);
    ctx.save(); ctx.clip('evenodd'); ctx.drawImage(blueOff, 0, 0); ctx.restore();
    ctx.restore();
  } else if (s.tpl === 'red'){
    drawRed(s, canvasEl, redInner);
  } else if (s.tpl === 'receipt'){
    drawReceipt(s, canvasEl);
  }
  applyWear(canvasEl, s);
}
function renderBack(canvasEl, s){
  if (s.tpl === 'blue') drawBlueBack(canvasEl, s);
  else if (s.tpl === 'red') drawRedBack(canvasEl, s);
  else if (s.tpl === 'receipt') drawReceiptBack(canvasEl, s);
  applyWear(canvasEl, s);
}

/* ---------- form ---------- */
function makeField(label, key, kind, opt, s){
  opt = opt || {};
  const w = el('div', { class:'field' });
  w.append(el('label', { text:label }));
  let inp;
  if (kind === 'select'){
    inp = el('select');
    for (const o of (opt.options || [])){
      const val = Array.isArray(o) ? o[0] : o;
      const txt = Array.isArray(o) ? o[1] : o;
      inp.append(el('option', { value:val, text:String(txt) }));
    }
    inp.value = s[key] == null ? '' : s[key];
  } else {
    inp = el('input', { type: kind === 'text' ? 'text' : kind });
    if (opt.maxlength) inp.maxLength = opt.maxlength;
    if (opt.placeholder) inp.placeholder = opt.placeholder;
    if (opt.list) inp.setAttribute('list', opt.list);
    if (opt.min !== undefined) inp.min = opt.min;
    if (opt.max !== undefined) inp.max = opt.max;
    if (opt.step !== undefined) inp.step = opt.step;
    inp.value = s[key] == null ? '' : s[key];
  }
  const handler = () => { s[key] = inp.value; scheduleRender(); };
  inp.addEventListener('input', handler);
  inp.addEventListener('change', handler);
  w.append(inp);
  return w;
}
function makeCheckField(label, key, s){
  const w = el('div', { class:'field' });
  const lab = el('label', { class:'check' });
  const inp = el('input', { type:'checkbox' });
  inp.checked = !!s[key];
  inp.addEventListener('change', () => { s[key] = inp.checked; scheduleRender(); });
  lab.append(inp, document.createTextNode(' ' + label));
  w.append(lab);
  return w;
}
function buildAdvancedDetails(s){
  const det = el('details', { class:'advanced' });
  det.append(el('summary', { text:'更多设置 · 证件 / 票面文案 / 票号编码' }));
  const grid = el('div', { class:'form-grid' });
  grid.append(makeField('证件类型', 'docType', 'select', { options:R.DOC_TYPES }, s));
  grid.append(makeField('票面提示', 'note', 'text', { placeholder:'中国铁路纪念票' }, s));
  grid.append(makeField('祝语第一行', 'message1', 'text', { placeholder:'买票请到12306，发货请到95306' }, s));
  grid.append(makeField('祝语第二行', 'message2', 'text', { placeholder:'中国铁路祝您旅途愉快' }, s));
  grid.append(makeCheckField('不显示证件号', 'omitDocument', s));
  grid.append(makeCheckField('证件号不脱敏', 'unmask', s));
  grid.append(makeField('票面窗口号', 'window', 'text', { placeholder:'1' }, s));
  grid.append(makeField('票号（1 位字母 + 6 位数字）', 'serial', 'text', { placeholder:'K065651' }, s));
  grid.append(makeField('出票站 TMIS（5 位）', 'tmis', 'text', { placeholder:'留空取出发站' }, s));
  grid.append(makeField('售票方式码', 'channel', 'text', { placeholder:'00' }, s));
  grid.append(makeField('编码内窗口号', 'office', 'text', { placeholder:'001' }, s));
  grid.append(makeField('结账日期', 'settlement', 'date', {}, s));
  grid.append(makeField('21 位码方式', 'codeMode', 'select', { options:[['parts', '分段自动编码'], ['whole', '直接填写 21 位码']] }, s));
  grid.append(makeField('21 位展示编码', 'code21', 'text', { placeholder:'分段编码留空即可' }, s));
  grid.append(makeCheckField('隐藏窗口号', 'hideWindow', s));
  det.append(grid);
  return det;
}
function buildForm(){
  const host = $('#ticket-form');
  host.innerHTML = '';
  const s = states[active];
  if (!s) return;
  const defs = [
    ['火车票 ID', 'id', 'text', { maxlength:21, placeholder:'留空自动生成 21 位码' }],
    ['红色 ID', 'redId', 'text', { maxlength:11, placeholder:'自动' }],
    ['售票点', 'ticketOffice', 'text', { placeholder:'北京南' }],
    ['出发地', 'from', 'text', { list:'stationList', placeholder:'北京南' }],
    ['目的地', 'to', 'text', { list:'stationList', placeholder:'上海虹桥' }],
    ['车次', 'train', 'text', { maxlength:6, placeholder:'G1' }],
    ['日期', 'date', 'date', {}],
    ['时间', 'time', 'time', {}],
    ['价格', 'price', 'number', { step:'0.01', min:'0', max:'50000' }],
    ['座位类型', 'seatType', 'select', { options:R.SEAT_CLASSES }],
    ['车厢号', 'car', 'text', { maxlength:2, placeholder:'02' }],
    ['座位号', 'seat', 'text', { maxlength:3, placeholder:'05F' }],
    ['乘客姓名', 'passengerName', 'text', { maxlength:12, placeholder:'国铁' }],
    ['身份证号', 'passengerId', 'text', { maxlength:18, placeholder:'11010120190618399X' }],
    ['自定义座位类型', 'seatTypeCustom', 'text', { maxlength:12, placeholder:'例如 二等座始发改签' }],
    ['检票口', 'checkGate', 'text', { maxlength:12, placeholder:'B7' }]
  ];
  for (const def of defs) host.append(makeField(def[0], def[1], def[2], def[3], s));
  host.append(buildAdvancedDetails(s));
  host.querySelectorAll('input,select').forEach(inp => { inp.autocomplete = 'off'; });
}

/* ---------- badges ---------- */
function renderBadges(){
  const s = states[active];
  if (!s) return;
  // identity
  const idHost = $('#badge-identity');
  idHost.innerHTML = '';
  for (const [val, label] of IDENTITIES){
    const b = el('button', { type:'button', class:'tk-chip' + (s.identity === val ? ' active' : ''), text:label });
    b.addEventListener('click', () => {
      s.identity = val;
      if (val === 'student') s.isDiscount = true;
      renderBadges(); scheduleRender();
    });
    idHost.append(b);
  }
  // discount
  const dHost = $('#badge-discount');
  dHost.innerHTML = '';
  const locked = s.identity === 'student';
  const db = el('button', { type:'button', class:'tk-chip' + (s.isDiscount ? ' active' : ''), text:'优惠' });
  db.disabled = locked;
  db.title = locked ? '学生票默认享受优惠' : '';
  db.addEventListener('click', () => {
    if (locked) return;
    s.isDiscount = !s.isDiscount;
    renderBadges(); scheduleRender();
  });
  dHost.append(db);
  // pay
  const pHost = $('#badge-pay');
  pHost.innerHTML = '';
  for (const [val, label] of PAY_OPTIONS){
    const b = el('button', { type:'button', class:'tk-chip' + (s.payMethod === val ? ' active' : ''), text:label });
    b.addEventListener('click', () => {
      s.payMethod = s.payMethod === val ? '' : val;
      renderBadges(); scheduleRender();
    });
    pHost.append(b);
  }
  const cin = el('input', { type:'text', class:'tk-chip-input', maxlength:1, placeholder:'其它' });
  cin.value = (s.payMethod && !PAY_OPTIONS.some(o => o[0] === s.payMethod)) ? s.payMethod : '';
  cin.addEventListener('input', () => {
    const v = cin.value.slice(0, 1);
    s.payMethod = v;
    scheduleRender();
  });
  cin.addEventListener('blur', () => loadBadgePayClasses(cin));
  pHost.append(cin);
  loadBadgePayClasses(cin);
}
function loadBadgePayClasses(cin){
  const s = states[active]; if (!s) return;
  const host = $('#badge-pay'); if (!host) return;
  Array.from(host.querySelectorAll('button')).forEach(b => {
    const txt = b.textContent;
    const map = { '微信':'微', '支付宝':'支', '现金':'现', '银行卡':'银' };
    b.classList.toggle('active', map[txt] === s.payMethod);
  });
  if (!cin) return;
  const isCustom = s.payMethod && !['微','支','现','银'].includes(s.payMethod);
  if (!isCustom && document.activeElement !== cin) cin.value = '';
}

/* ---------- type select ---------- */
function buildTypeSelect(){
  const sel = $('#ticket-type');
  sel.innerHTML = '';
  for (const key of TYPE_ORDER){
    const t = TYPES[key];
    sel.append(el('option', { value:key, text: t.label + (t.dev ? '（开发中）' : '') }));
  }
  sel.value = active;
  sel.addEventListener('change', () => {
    active = sel.value;
    buildForm();
    renderBadges();
    syncStyleControls();
    scheduleRender(0);
  });
}

/* ---------- style config ---------- */
function makeToggle(label, checked, cb){
  const lab = el('label', { class:'tk-inline' });
  const inp = el('input', { type:'checkbox' });
  inp.checked = !!checked;
  inp.addEventListener('change', () => cb(inp.checked));
  lab.append(inp, document.createTextNode(' ' + label));
  return lab;
}
function makeRange(label, min, max, step, val, setter, fmt){
  const row = el('div', { class:'tk-style-field' });
  row.append(el('span', { text:label }));
  const inp = el('input', { type:'range', min:min, max:max, step:step });
  inp.value = val;
  const out = el('output', { text:fmt(val) });
  inp.addEventListener('input', () => { const v = Number(inp.value); setter(v); out.textContent = fmt(v); scheduleRender(); });
  row.append(inp, out);
  return row;
}
function syncStyleControls(){
  const s = states[active];
  const body = $('#ticket-style-body');
  if (!body) return;
  body.innerHTML = '';
  if (!s) return;
  const st = s.style;
  const row1 = el('div', { class:'tk-style-toggle-row' });
  if (s.tpl === 'receipt'){
    row1.append(makeToggle('梯形突出', st.showProtrusions !== false, v => { st.showProtrusions = v; scheduleRender(); }));
  }
  row1.append(makeToggle('磨损效果', !!st.wearEnabled, v => { st.wearEnabled = v; syncStyleControls(); scheduleRender(); }));
  if (s.tpl === 'blue'){
    row1.append(makeToggle('白色底', !!st.whiteBg, v => { st.whiteBg = v; scheduleRender(); }));
  }
  body.append(row1);
  if (st.wearEnabled){
    body.append(makeRange('磨损强度', 0, 100, 1, Math.round((st.wearIntensity == null ? 0.35 : st.wearIntensity) * 100), v => { st.wearIntensity = v / 100; }, v => v + '%'));
  }
  const grid = el('div', { class:'tk-style-grid' });
  if (s.tpl === 'receipt'){
    grid.append(makeRange('水印透明度', 0, 30, 1, Math.round((st.backgroundOpacity == null ? 0.06 : st.backgroundOpacity) * 100), v => { st.backgroundOpacity = v / 100; }, v => v + '%'));
  }
  // QR content
  const qrF = el('div', { class:'tk-style-field' });
  qrF.append(el('span', { text:'二维码内容' }));
  const qrInp = el('input', { type:'text', placeholder:'留空使用默认' });
  qrInp.value = st.qrContent || '';
  qrInp.addEventListener('input', () => { st.qrContent = qrInp.value; scheduleRender(); });
  qrF.append(qrInp); grid.append(qrF);
  // digit font
  const fontF = el('div', { class:'tk-style-field' });
  fontF.append(el('span', { text:'数字字体' }));
  const fsel = el('select');
  for (const [val, lab] of [['TicketScan', 'TicketScan（扫描字）'], ['TicketFigures', 'TicketFigures（票据数字）'], ['TicketRoman', 'TicketRoman（罗马体）']]){
    fsel.append(el('option', { value:val, text:lab }));
  }
  fsel.value = st.digitFont || 'TicketScan';
  fsel.addEventListener('change', () => { st.digitFont = fsel.value; scheduleRender(); });
  fontF.append(fsel); grid.append(fontF);
  body.append(grid);
  const reset = el('button', { type:'button', class:'tk-reset-btn', text:'重置默认' });
  reset.addEventListener('click', () => { s.style = defaultStyle(); syncStyleControls(); scheduleRender(); });
  body.append(reset);
}

/* ---------- preview / 3D / export / print ---------- */
let renderTimer = null;
function scheduleRender(delay){
  if (delay === 0){ clearTimeout(renderTimer); renderTimer = null; renderAll(); return; }
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => { renderTimer = null; renderAll(); }, 45);
}
function copyCanvas(src, dst){
  if (dst.width !== src.width || dst.height !== src.height){ dst.width = src.width; dst.height = src.height; }
  const c = dst.getContext('2d');
  c.clearRect(0, 0, dst.width, dst.height);
  c.drawImage(src, 0, 0);
}
let currentView = '2d';
function setView(view){
  currentView = view;
  const inner = $('#tk-preview-inner');
  if (inner) inner.dataset.view = view;
  document.querySelectorAll('.tk-tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  renderAll();
  if (view === '3d' && $('#tk-auto-rotate').checked) startAutoRotate();
}
function renderAll(){
  const s = states[active];
  const dev = isDev();
  const empty = $('#tk-empty'), v2 = $('#tk-view-2d'), v3 = $('#tk-view-3d');
  const printBtn = $('#ticket-print'), expBtn = $('#ticket-export');
  const meta = $('#ticket-meta'), sizeEl = $('#ticket-size');
  if (dev || !s){
    empty.hidden = false;
    v2.hidden = true; v3.hidden = true;
    printBtn.disabled = true; expBtn.disabled = true;
    meta.textContent = ''; sizeEl.textContent = '';
    return;
  }
  empty.hidden = true;
  printBtn.disabled = false; expBtn.disabled = false;
  v2.hidden = currentView !== '2d';
  v3.hidden = currentView !== '3d';
  const front = $('#ticket-canvas'), back = $('#ticket-back-canvas');
  renderFront(front, s);
  renderBack(back, s);
  copyCanvas(front, $('#ticket-canvas-3d'));
  copyCanvas(back, $('#ticket-back-canvas-3d'));
  const card = $('#tk-card3d');
  if (card) card.style.setProperty('--tk-ar', (front.width / front.height).toFixed(4));
  meta.textContent = (s.from || '—') + ' → ' + (s.to || '—') + ' · ' + (s.train || '—');
  sizeEl.textContent = front.width + ' × ' + front.height + ' px';
}
function exportPng(){
  const s = states[active];
  if (!s || isDev()) return;
  const out = document.createElement('canvas');
  renderFront(out, s);
  const short = TYPES[active].short || '车票';
  const fn = '纪念车票-' + short + '-' + (s.train || '车次') + '-' + pickSerial(s) + '.png';
  R.canvasToPng(out, fn);
}
function printTicket(){
  const s = states[active];
  if (!s || isDev()) return;
  const fUrl = $('#ticket-canvas').toDataURL('image/png');
  const bUrl = $('#ticket-back-canvas').toDataURL('image/png');
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>打印车票</title><style>' +
    '@page{size:auto;margin:8mm}' +
    'html,body{margin:0;padding:0}' +
    '.pg{display:flex;align-items:center;justify-content:center;height:100vh;page-break-after:always}' +
    '.pg:last-child{page-break-after:auto}' +
    'img{max-width:100%;max-height:94vh;display:block}' +
    '</style></head><body>' +
    '<div class="pg"><img src="' + fUrl + '"></div>' +
    '<div class="pg"><img src="' + bUrl + '"></div>' +
    '</body></html>';
  let ifr = document.getElementById('tk-print-frame');
  if (ifr) ifr.remove();
  ifr = document.createElement('iframe');
  ifr.id = 'tk-print-frame';
  ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.append(ifr);
  const doc = ifr.contentDocument;
  doc.open(); doc.write(html); doc.close();
  setTimeout(() => {
    try { ifr.contentWindow.focus(); ifr.contentWindow.print(); }
    catch(e){ console.warn('print failed', e); }
  }, 350);
}

/* fullscreen */
function openFs(which){
  if (isDev()) return;
  const src = which === 'front' ? $('#ticket-canvas') : $('#ticket-back-canvas');
  const fc = $('#ticket-fs-canvas');
  fc.width = src.width; fc.height = src.height;
  fc.getContext('2d').drawImage(src, 0, 0);
  $('#ticket-fs').hidden = false;
  $('#ticket-fs-label').textContent = which === 'front' ? '正面' : '背面';
  document.body.style.overflow = 'hidden';
}
function closeFs(){
  const fs = $('#ticket-fs');
  if (fs) fs.hidden = true;
  document.body.style.overflow = '';
}

/* 3D view: CSS perspective card, drag / wheel / auto rotate */
let rx = -10, ry = -18, zoom = 1, dragging = false, lastPX = 0, lastPY = 0, autoRaf = null;
const ZOOM_MIN = 0.6, ZOOM_MAX = 2;
function apply3d(){
  const card = $('#tk-card3d');
  if (card) card.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(' + zoom.toFixed(3) + ')';
  const lab = $('#tk-zoom-label');
  if (lab) lab.textContent = Math.round(zoom * 100) + '%';
}
function startAutoRotate(){
  if (autoRaf) return;
  const tick = () => {
    if (!dragging && $('#tk-auto-rotate').checked && currentView === '3d' && !isDev()){
      ry += 0.4; apply3d();
    }
    autoRaf = requestAnimationFrame(tick);
  };
  autoRaf = requestAnimationFrame(tick);
}
function bindPreviewEvents(){
  document.querySelectorAll('.tk-tabs button').forEach(b => {
    b.addEventListener('click', () => setView(b.dataset.view));
  });
  $('#tk-front-wrap').addEventListener('click', () => openFs('front'));
  $('#tk-back-wrap').addEventListener('click', () => openFs('back'));
  $('#ticket-fs-close').addEventListener('click', closeFs);
  $('#ticket-fs').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeFs(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#ticket-fs').hidden) closeFs(); });
  $('#ticket-export').addEventListener('click', exportPng);
  $('#ticket-print').addEventListener('click', printTicket);

  // style fold
  const styleToggle = $('#ticket-style-toggle');
  const styleBody = $('#ticket-style-body');
  styleToggle.addEventListener('click', () => {
    const open = styleBody.hidden;
    styleBody.hidden = !open;
    styleToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $('#ticket-font-status').textContent = '已载入 ' + Object.keys(B.fonts || {}).length + ' 个字体';

  // 3d interactions
  const scene = $('#tk-scene');
  $('#tk-auto-rotate').addEventListener('change', () => { if ($('#tk-auto-rotate').checked) startAutoRotate(); });
  $('#tk-zoom-in').addEventListener('click', () => { zoom = Math.min(ZOOM_MAX, zoom + 0.1); apply3d(); });
  $('#tk-zoom-out').addEventListener('click', () => { zoom = Math.max(ZOOM_MIN, zoom - 0.1); apply3d(); });
  $('#tk-reset-view').addEventListener('click', () => { rx = -10; ry = -18; zoom = 1; apply3d(); });
  scene.addEventListener('pointerdown', (e) => {
    if (currentView !== '3d') return;
    dragging = true; lastPX = e.clientX; lastPY = e.clientY;
    try { scene.setPointerCapture(e.pointerId); } catch(err){}
  });
  scene.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPX, dy = e.clientY - lastPY;
    lastPX = e.clientX; lastPY = e.clientY;
    ry += dx * 0.45;
    rx = Math.max(-80, Math.min(80, rx - dy * 0.45));
    apply3d();
  });
  const endDrag = () => { dragging = false; };
  scene.addEventListener('pointerup', endDrag);
  scene.addEventListener('pointercancel', endDrag);
  scene.addEventListener('wheel', (e) => {
    if (currentView !== '3d') return;
    e.preventDefault();
    zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom * (e.deltaY < 0 ? 1.08 : 0.92)));
    apply3d();
  }, { passive:false });
  apply3d();
}

/* ---------- init ---------- */
function init(){
  if (!$('#ticket-form')) return;
  buildTypeSelect();
  bindPreviewEvents();
  buildForm();
  renderBadges();
  syncStyleControls();
  renderAll();
  // 切换到车票页时重画一次（有些浏览器隐藏时 canvas 尺寸为 0）
  window.addEventListener('rail-tool-change', (e) => { if (e.detail === 'ticket') scheduleRender(0); });
}

window.TicketTool = { init, states, renderFront, renderBack, exportPng };
})();
