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
  red:      { label:'红票(3代软质车票)', short:'红票' }
};
const TYPE_ORDER = ['receipt','blue','red'];

const IDENTITIES = [['adult','成人'],['student','学生'],['child','儿童'],['military','军人'],['disabled','残疾']];
const IDENTITY_MARK = { adult:'成', student:'学', child:'孩', military:'军', disabled:'残' };
const PAY_OPTIONS = [['微','微信'],['支','支付宝'],['现','现金'],['银','银行卡']];

function defaultStyle(tpl){
  if (tpl === 'receipt' || tpl === 'blue'){
    return { wearEnabled:true, wearIntensity:0.7, showProtrusions:true, backgroundOpacity:0.05,
             qrContent:'', whiteBg:false, digitFont:'TicketScan' };
  }
  return { wearEnabled:false, wearIntensity:0.35, showProtrusions:true, backgroundOpacity:0.06,
           qrContent:'', whiteBg:false, digitFont:'TicketScan' };
}

function ri(n){ return Math.floor(Math.random() * n); }
function pickOne(arr){ return arr[ri(arr.length)]; }
const SURNAMES = '王李张刘陈杨黄赵周吴徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾萧田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦傅方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤'.split('');
const GIVEN_CHARS = '伟芳娜秀英敏静丽强磊军洋勇艳杰涛明超霞平刚文辉力宁建华红梅兰玉嘉怡子轩梓涵欣宇浩然思远雨桐诗若曦宸睿佳琪一诺晨曦可欣'.split('');
function randName(){
  let given = '';
  const len = Math.random() < 0.35 ? 1 : 2;
  for (let i = 0; i < len; i++) given += pickOne(GIVEN_CHARS);
  return pickOne(SURNAMES) + given;
}
function buildStationPool(){
  const seen = new Set(), out = [];
  for (const row of (R.STATIONS || [])){
    const name = row && row[0];
    if (!name || name.length < 2 || name.length > 5 || name.endsWith('站') || seen.has(name)) continue;
    seen.add(name); out.push(name);
  }
  return out.length >= 2 ? out : ['北京南','上海虹桥','广州南','杭州东','成都东'];
}
const STATION_POOL = buildStationPool();
function randStation(exclude){
  let name = pickOne(STATION_POOL), guard = 0;
  while ((name === exclude || !R.stationInfo(name) || !R.pinyinCamel(name)) && guard++ < 40) name = pickOne(STATION_POOL);
  return name;
}
function randDateISO(daysBack, daysFwd){
  const d = new Date();
  d.setDate(d.getDate() + ri(daysBack + daysFwd + 1) - daysBack);
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function randTime(h0, h1){
  return String(h0 + ri(h1 - h0 + 1)).padStart(2, '0') + ':' + String(ri(60)).padStart(2, '0');
}
function randDigits(n){ let out = ''; for (let i = 0; i < n; i++) out += ri(10); return out; }
function randId18(){
  const regions = ['110101','310101','440301','330102','510104','420106','320102','610103','370102','500103','210102','350102','430104','340104','450103'];
  const body = pickOne(regions) + '19' + String(60 + ri(40)) + String(1 + ri(12)).padStart(2, '0') + String(1 + ri(28)).padStart(2, '0') + randDigits(3);
  const weights = [7,9,10,5,8,4,2,1,6,3,7,9,10,5,8,4,2];
  const check = ['1','0','X','9','8','7','6','5','4','3','2'];
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += Number(body[i]) * weights[i];
  return body + check[sum % 11];
}
function randReceiptId(){ return randDigits(14) + 'L' + randDigits(6); }
function randRedId(){ return 'Z' + randDigits(3) + 'L' + randDigits(6); }
function randTrain(isRed){
  const prefixes = isRed ? ['K','T','Z','N','Y','L'] : ['G','D','C','Z','T','K','Y'];
  const pre = pickOne(prefixes);
  const max = isRed ? 999 : 9999;
  let num = 1 + ri(max);
  if (!isRed && pre === 'G' && Math.random() < 0.7) num = 1 + ri(999);
  return pre + String(num);
}
function randPrice(){
  const base = 15 + ri(600);
  return (base + (Math.random() < 0.5 ? 0 : 0.5)).toFixed(2);
}
function randSerial(){ return pickOne(['K','E','T','J','L']) + String(100000 + ri(900000)); }
function randCheckGate(){ return (1 + ri(28)) + pickOne(['A','B','C','D','E','F']); }
function randIdentity(){
  const r = Math.random();
  if (r < 0.6) return 'adult';
  if (r < 0.75) return 'student';
  if (r < 0.85) return 'child';
  if (r < 0.93) return 'military';
  return 'disabled';
}
function randPay(){ return Math.random() < 0.4 ? '' : pickOne(['微','支','现','银']); }
function randSeatType(tpl){
  if (tpl === 'red') return pickOne(['硬座','硬座','硬卧','软卧','软座','无座']);
  return pickOne(['二等座','二等座','一等座','商务座','硬卧','软卧','无座']);
}
function randCar(){ return String(1 + ri(16)).padStart(2, '0'); }
function randSeat(tpl){
  if (tpl === 'red') return String(1 + ri(118)).padStart(3, '0');
  return String(1 + ri(20)).padStart(2, '0') + pickOne(['A','B','C','D','F']);
}

function makeState(tpl){
  const from = randStation();
  const to = randStation(from);
  const date = randDateISO(8, 30);
  const time = randTime(tpl === 'red' ? 0 : 6, tpl === 'red' ? 23 : 22);
  const train = randTrain(tpl === 'red');
  const price = randPrice();
  const seatType = randSeatType(tpl);
  const seat = seatType === '无座' ? '' : randSeat(tpl);
  const name = randName();
  const pid = randId18();
  const identity = tpl === 'receipt' ? randIdentity() : randIdentity();
  const common = {
    tpl, id:'', redId:randRedId(), ticketOffice:from, from, to, fromPinyin:'', toPinyin:'',
    date, time, train, price, seatType, seatTypeCustom:'',
    car:randCar(), seat, passengerName:name, passengerId:pid,
    checkGate: Math.random() < 0.75 ? randCheckGate() : '',
    identity, isDiscount: Math.random() < 0.5, payMethod: randPay(),
    docType:'JM', unmask:false, omitDocument:false,
    note:'中国铁路纪念票', message1:'买票请到12306，发货请到95306', message2:'中国铁路祝您旅途愉快',
    window:String(1 + ri(30)), hideWindow:false, serial:randSerial(), tmis:'',
    channel:String(ri(99)).padStart(2, '0'), office:String(1 + ri(999)).padStart(3, '0'),
    settlement:'', codeMode:'parts', code21:'',
    style: defaultStyle(tpl)
  };
  if (tpl === 'receipt'){
    common.id = randReceiptId();
    common.ticketOffice = from;
    common.checkGate = randCheckGate();
    common.seatTypeCustom = Math.random() < 0.35 ? seatType + pickOne(['改签','始发改签','变更到站']) : '';
    common.note = '仅供报销使用';
    common.message1 = '报销凭证 遗失不补';
    common.message2 = '退票改签时须交回车站';
  }
  if (tpl === 'blue'){
    common.id = randReceiptId();
    common.ticketOffice = from;
    common.seatTypeCustom = '';
    common.note = '仅供报销使用';
    common.message1 = '买票请到12306 发货请到95306';
    common.message2 = '中国铁路祝您旅途愉快';
  }
  if (tpl === 'red'){
    common.note = '仅供报销使用';
    common.message1 = '买票请到12306 发货请到95306';
    common.message2 = '中国铁路祝您旅途愉快';
  }
  return common;
}

const states = { receipt: makeState('receipt'), blue: makeState('blue'), red: makeState('red') };
let active = 'receipt';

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
  if (s.tpl === 'receipt') return 'https://github.com/FoskyM/train-ticket-generator';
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

/* ---------- 蓝票(5代) / 红票(3代)：按《火车票根生成器》3.0.11 展示系统版面 ---------- */
function drawProgramTicket(canvasEl, s, kind){
  const W = 1890, H = 1190;
  canvasEl.width = W; canvasEl.height = H;
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  const bg = R.IMG && (kind === 'red' ? R.IMG.programRed : R.IMG.programBlue);
  if (bg && (bg.naturalWidth || bg.width)) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = kind === 'red' ? '#f9dff0' : '#e6f4f8'; ctx.fillRect(0, 0, W, H); }

  const fy = y => y * 340 / 307;
  const famMap = { code:'ProgramHeiRed', hei:'ProgramHei', song:'ProgramSong', xinwei:'ProgramXinwei' };
  const setF = (fam, size) => { ctx.font = size + 'px "' + famMap[fam] + '", "PingFang SC", sans-serif'; };
  const measure = (text, fam, size) => { setF(fam, size); return ctx.measureText(String(text)).width; };
  const put = (text, x, y, fam, size, color) => {
    ctx.fillStyle = color || '#000'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    setF(fam, size); ctx.fillText(String(text), x, y);
  };
  const putRight = (text, rightX, y, fam, size, color) => {
    put(text, rightX - measure(text, fam, size), y, fam, size, color);
  };

  // 左上票据编号
  put(redIdText(s), 111, fy(42), 'code', 98, '#FF7878');
  // 检票口
  const gate = String(s.checkGate || '').trim();
  if (gate) putRight('检票:' + gate, 1780, fy(49), 'song', 63);
  // 站名（两字中间加空格）+ 小号「站」
  let from = String(s.from || ''), to = String(s.to || '');
  if (Array.from(from).length === 2) from = Array.from(from).join('  ');
  if (Array.from(to).length === 2) to = Array.from(to).join('  ');
  put(from, 156, fy(158), 'hei', 119);
  put(to, 1224, fy(158), 'hei', 119);
  put('站', 156 + measure(from, 'hei', 119) + 35, fy(158) + Math.trunc(fy(25)), 'song', 77);
  put('站', 1224 + measure(to, 'hei', 119) + 35, fy(158) + Math.trunc(fy(25)), 'song', 77);
  // 拼音
  put(pickFromEn(s), 219, fy(284), 'song', 70);
  put(pickToEn(s), 1287, fy(284), 'song', 70);
  // 车次与箭头
  const train = String(s.train || '').toUpperCase();
  put(train, 940 - measure(train, 'song', 102) / 2, fy(161), 'song', 102);
  const wC = measure('C3895', 'song', 102);
  ctx.save();
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2 * 3.5;
  ctx.beginPath(); ctx.moveTo(940 - wC / 2, fy(280)); ctx.lineTo(968 + wC / 2, fy(280)); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(968 + wC / 2 - measure('5', 'song', 102), fy(263));
  ctx.lineTo(968 + wC / 2, fy(280));
  ctx.stroke();
  ctx.restore();
  // 日期时间
  const dparts = String(s.date || '').split('-');
  const tparts = String(s.time || '').split(':');
  const dateArr = [dparts[0] || '', dparts[1] || '', dparts[2] || '', (tparts[0] || '00') + ':' + (tparts[1] || '00')];
  let cx = 118;
  const dyLabel = Math.trunc(fy(25));
  const drawSeg = (text, fam, size, preGap, dy) => {
    if (preGap) cx += preGap;
    put(text, cx, fy(368) + (dy || 0), fam, size);
    cx += measure(text, fam, size);
  };
  drawSeg(dateArr[0], 'hei', 91, 0, 0);
  drawSeg('年', 'song', 46, 18, dyLabel);
  drawSeg(dateArr[1], 'hei', 91, 18, 0);
  drawSeg('月', 'song', 46, 18, dyLabel);
  drawSeg(dateArr[2], 'hei', 91, 18, 0);
  drawSeg('日', 'song', 46, 18, dyLabel);
  drawSeg(dateArr[3], 'hei', 91, 18, 0);
  drawSeg('开', 'song', 46, 18, dyLabel);
  // 座号
  const seatType = seatText(s);
  if (seatType === '无座' || !String(s.seat || '').trim()){
    put('不对号入座', 1238, fy(368), 'song', 67);
  } else {
    const car = String(s.car || '').padStart(2, '0');
    const seatNum = String(s.seat || '').replace(/号$/, '');
    const baseY = fy(368) + Math.trunc(fy(11));
    put(car, 1238, baseY, 'hei', 70);
    let px = 1238 + measure(car, 'hei', 70) + 11;
    put('车', px, baseY + Math.trunc(fy(14)), 'song', 46);
    px += measure('车', 'song', 46) + 11;
    put(seatNum, px, baseY, 'hei', 70);
    px += measure(seatNum, 'hei', 70) + 14;
    put('号', px, baseY + Math.trunc(fy(14)), 'song', 46);
  }
  // 票价
  put('一', 118 + 18, fy(455) + Math.trunc(fy(36)), 'hei', 53);
  const priceStr = '￥' + String(s.price == null ? '' : s.price);
  put(priceStr, 118, fy(455), 'hei', 91);
  put('元', 118 + measure(priceStr, 'hei', 91) + 11, fy(455) + Math.trunc(fy(25)), 'song', 46);
  // 中部圈字
  const marks = markChars(s).slice(0, 2);
  if (marks.length){
    let mx = marks.length === 2 ? 888 - 81 : 888;
    const rCircle = Math.round(12 * 3.5);
    const half = measure('人', 'song', 60) / 2;
    ctx.save(); ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    for (let i = 0; i < marks.length; i++){
      if (i === 1) mx -= 11;
      put(marks[i], mx, fy(476), 'song', 60);
      const cw = measure(marks[i], 'song', 60);
      ctx.beginPath(); ctx.arc(mx + half, fy(476) + 30, rCircle, 0, Math.PI * 2); ctx.stroke();
      mx += cw + (i === 0 && marks.length === 2 ? measure('  ', 'song', 60) : 0);
    }
    ctx.restore();
  }
  // 席别（宋体显示）
  putRight(seatType, 1587, fy(455), 'song', 67);
  // 提示第二行
  if (s.note) put(s.note, 107, fy(665), 'song', 67);
  // 身份信息
  const rawId = String(s.passengerId || '');
  const idPart = rawId.slice(0, 10) + '****' + rawId.slice(14);
  put(idPart, 107, fy(753), 'song', 77);
  const nameX = 107 + measure(idPart, 'song', 77) + measure('    ', 'song', 67);
  put(String(s.passengerName || ''), nameX, fy(753), 'song', 67);
  // 虚线框
  ctx.save(); ctx.strokeStyle = '#000'; ctx.lineWidth = 3.5;
  const kd = 290 / 27 * 3.5;
  for (let i = 0; i < 27; i++){
    const x1 = 205 + kd * i, x2 = 205 + kd * i + kd / 3 * 2;
    ctx.beginPath(); ctx.moveTo(x1, fy(832)); ctx.lineTo(x2, fy(832)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, fy(962)); ctx.lineTo(x2, fy(962)); ctx.stroke();
  }
  const kd2 = 140 / 4;
  for (let i = 0; i < 4; i++){
    ctx.beginPath(); ctx.moveTo(200, fy(832 + kd2 * i)); ctx.lineTo(200, fy(832 + kd2 * i + kd2 / 3 * 2)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1210, fy(832 + kd2 * i)); ctx.lineTo(1210, fy(832 + kd2 * i + kd2 / 3 * 2)); ctx.stroke();
  }
  ctx.restore();
  // 框内两行、框下编码
  const m1 = String(s.message1 || ''), m2 = String(s.message2 || '');
  put(m1, 730 - measure(m1, 'song', 49) / 2, fy(844), 'song', 49);
  put(m2, 730 - measure(m2, 'song', 49) / 2, fy(904), 'song', 49);
  const docCode = String(s.docType || 'JM');
  const undl = ticketIdText(s) + '  ' + (docCode === 'JM' ? 'J M' : docCode);
  put(undl, 107, fy(971), 'song', 49);
  // 二维码
  const qr = qrText(s);
  if (qr) drawReceiptQR(ctx, qr, 1382, 696, 280, null, s);
}

/* ---------- blue ticket (2160 × 1363) ---------- */
function drawBlue(s, off){
  const W = 2568, H = 1620;
  off.width = W; off.height = H;
  const ctx = off.getContext('2d');
  if (R.IMG.blueRelief) ctx.drawImage(R.IMG.blueRelief, 0, 0, W, H);
  else { ctx.fillStyle = '#cfe4ee'; ctx.fillRect(0, 0, W, H); }
  if (R.IMG.blueInk){ ctx.save(); ctx.globalAlpha = 0.9; ctx.drawImage(R.IMG.blueInk, 0, 0, W, H); ctx.restore(); }
  // 票面文字直接复用报销凭证的内容层（同字体、同文字、同坐标比例）
  const style = s.style || {};
  const wearEffect = { enabled:!!style.wearEnabled, intensity: style.wearIntensity == null ? 0.7 : style.wearIntensity };
  const S = W / RECEIPT_W;
  ctx.save();
  ctx.translate(0, (H - RECEIPT_H * S) / 2);
  ctx.scale(S, S);
  drawReceiptContentRef(ctx, s, RECEIPT_W, RECEIPT_H, wearEffect, style, []);
  ctx.restore();
}

function drawBlueBack(canvasEl, s){
  const W = 2568, H = 1620;
  canvasEl.width = 2160; canvasEl.height = 1363;
  const off = blueBackOff;
  off.width = W; off.height = H;
  const b = off.getContext('2d');
  const DIG = (s.style && s.style.digitFont) || 'TicketScan';
  const BF = fam => DIG + ', ' + fam;
  b.clearRect(0, 0, W, H);
  b.fillStyle = '#dbe8f0'; b.fillRect(0, 0, W, H);
  b.strokeStyle = 'rgba(255,255,255,.4)'; b.lineWidth = 4;
  for (let x = -H; x < W + H; x += 44){ b.beginPath(); b.moveTo(x, 0); b.lineTo(x + H, H); b.stroke(); }
  b.strokeStyle = 'rgba(74,110,134,.5)'; b.lineWidth = 8; b.strokeRect(130, 120, W - 260, H - 250);
  setFont(b, BF('SimHei'), 78); b.fillStyle = '#2b3339'; b.textAlign = 'center'; b.textBaseline = 'alphabetic';
  b.fillText('铁路电子客票使用须知', W / 2, 300);
  b.fillRect(W / 2 - 180, 340, 360, 4);
  setFont(b, BF('SimSun'), 54); b.fillStyle = '#333c42'; b.textAlign = 'left';
  let y = 450;
  for (const p of BLUE_NOTICE){ y = drawWrapped(b, '· ' + p, 210, y, W - 420, 92) + 8; if (y > H - 240) break; }
  setFont(b, BF('FangSong'), 38); b.fillStyle = 'rgba(60,74,84,.65)'; b.textAlign = 'center';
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

/* ---------- 蓝票（报销凭证）：按参考站渲染逻辑 1:1 复刻（数字字体用 TicketScan） ---------- */
const RECEIPT_W = 876, RECEIPT_H = 539;
const RECEIPT_DEFAULT_QR = 'https://github.com/FoskyM/train-ticket-generator';
const RECEIPT_TRAPS = [
  { x:10, y:RECEIPT_H * 0.2, width:10, height:40, offset:5, direction:'left' },
  { x:RECEIPT_W - 10, y:RECEIPT_H * 0.2, width:10, height:40, offset:5, direction:'right' },
  { x:10, y:RECEIPT_H * 0.8, width:10, height:40, offset:5, direction:'left' },
  { x:RECEIPT_W - 10, y:RECEIPT_H * 0.8, width:10, height:40, offset:5, direction:'right' }
];
const wearTextureCache = new Map();
function createWearTexture(width, height, cacheKey, intensity, scale){
  const sc = scale || 1;
  const pw = Math.max(1, Math.ceil(width * sc)), ph = Math.max(1, Math.ceil(height * sc));
  const cached = wearTextureCache.get(cacheKey);
  if (cached && cached.width >= pw && cached.height >= ph) return cached;
  const tc = document.createElement('canvas');
  tc.width = Math.max(pw, Math.ceil(100 * sc)); tc.height = Math.max(ph, Math.ceil(50 * sc));
  const tctx = tc.getContext('2d');
  const imageData = tctx.createImageData(tc.width, tc.height);
  const data = imageData.data;
  const minAlpha = 1 - intensity * 0.7;
  const alphaRange = 1 - minAlpha;
  for (let i = 0; i < data.length; i += 4){
    data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
    data[i + 3] = Math.floor((Math.random() * alphaRange + minAlpha) * 255);
  }
  tctx.putImageData(imageData, 0, 0);
  wearTextureCache.set(cacheKey, tc);
  return tc;
}
function drawCustomTextRef(ctx, text, x, y, spacing, color, wearEffect){
  if (!text) return;
  spacing = spacing || 0;
  color = color || [0, 0, 0];
  const fontSize = parseInt(ctx.font, 10) || 16;
  const extraSpace = 5;
  let totalWidth = 0;
  for (let i = 0; i < text.length; i++) totalWidth += ctx.measureText(text[i]).width + (i < text.length - 1 ? spacing : 0);
  const canvasWidth = Math.ceil(totalWidth) + 10;
  const canvasHeight = fontSize + extraSpace * 2 + 10;
  const tr = ctx.getTransform ? ctx.getTransform() : null;
  const dpr = tr ? Math.max(1e-3, Math.sqrt(Math.abs(tr.a * tr.d))) : 1;
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.ceil(canvasWidth * dpr));
  off.height = Math.max(1, Math.ceil(canvasHeight * dpr));
  const octx = off.getContext('2d');
  octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  octx.font = ctx.font;
  octx.textBaseline = ctx.textBaseline;
  octx.fillStyle = 'rgb(' + color[0] + ', ' + color[1] + ', ' + color[2] + ')';
  let offsetX = 5;
  for (let i = 0; i < text.length; i++){
    const ch = text[i];
    octx.fillText(ch, offsetX, fontSize + extraSpace);
    offsetX += ctx.measureText(ch).width + spacing;
  }
  if (wearEffect && wearEffect.enabled && wearEffect.intensity > 0){
    const cacheKey = 'wear_' + canvasWidth + '_' + canvasHeight + '_' + wearEffect.intensity.toFixed(2) + '_' + dpr.toFixed(2);
    const tex = createWearTexture(canvasWidth, canvasHeight, cacheKey, wearEffect.intensity, dpr);
    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(tex, 0, 0, canvasWidth, canvasHeight);
    octx.globalCompositeOperation = 'source-over';
  }
  ctx.drawImage(off, x - 5, y - fontSize - extraSpace, canvasWidth, canvasHeight);
}
function drawParagraphRef(ctx, paragraphs, indent, x, y, lineSpace, maxWidth, spacing, color, wearEffect){
  paragraphs.forEach((paragraph) => {
    const words = paragraph.split('');
    let line = '';
    let isFirstLine = true;
    for (let n = 0; n < words.length; n++){
      const testLine = line + words[n];
      const testWidth = ctx.measureText(testLine).width + (isFirstLine ? indent : 0);
      if (testWidth > maxWidth && line !== ''){
        let textSpacing = spacing;
        const isSymbol = /[，、,.)!]/.test(words[n]);
        for (let i = 0; i < 2; i++){
          if (isSymbol){ line = line.slice(0, -1); n--; textSpacing += 0.6; }
        }
        drawCustomTextRef(ctx, line, x + (isFirstLine ? indent : 0), y, textSpacing, color, wearEffect);
        line = words[n];
        y += lineSpace;
        isFirstLine = false;
      } else {
        line = testLine;
      }
    }
    drawCustomTextRef(ctx, line, x + (isFirstLine ? indent : 0), y, spacing, color, wearEffect);
    y += lineSpace;
  });
}
function drawTrapezoidRef(ctx, x, y, width, height, offset, direction){
  ctx.beginPath();
  if (direction === 'left'){
    ctx.moveTo(x, y - height / 2 + offset);
    ctx.lineTo(x + width, y - height / 2);
    ctx.lineTo(x + width, y + height / 2);
    ctx.lineTo(x, y + height / 2 - offset);
  } else {
    ctx.moveTo(x, y - height / 2 + offset);
    ctx.lineTo(x - width, y - height / 2);
    ctx.lineTo(x - width, y + height / 2);
    ctx.lineTo(x, y + height / 2 - offset);
  }
  ctx.closePath();
  ctx.fill();
}
function drawRoundRectRef(ctx, x, y, width, height, radius, fillStyle){
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
  ctx.fill();
}
function createTicketClipPathRef(ctx, rectX, rectY, rectWidth, rectHeight, radius, trapezoids){
  ctx.beginPath();
  ctx.moveTo(rectX + radius, rectY);
  ctx.arcTo(rectX + rectWidth, rectY, rectX + rectWidth, rectY + rectHeight, radius);
  ctx.arcTo(rectX + rectWidth, rectY + rectHeight, rectX, rectY + rectHeight, radius);
  ctx.arcTo(rectX, rectY + rectHeight, rectX, rectY, radius);
  ctx.arcTo(rectX, rectY, rectX + rectWidth, rectY, radius);
  ctx.closePath();
  trapezoids.forEach((trap) => {
    ctx.moveTo(trap.x, trap.y - trap.height / 2 + trap.offset);
    if (trap.direction === 'left'){
      ctx.lineTo(trap.x + trap.width, trap.y - trap.height / 2);
      ctx.lineTo(trap.x + trap.width, trap.y + trap.height / 2);
      ctx.lineTo(trap.x, trap.y + trap.height / 2 - trap.offset);
    } else {
      ctx.lineTo(trap.x - trap.width, trap.y - trap.height / 2);
      ctx.lineTo(trap.x - trap.width, trap.y + trap.height / 2);
      ctx.lineTo(trap.x, trap.y + trap.height / 2 - trap.offset);
    }
    ctx.closePath();
  });
}
function drawDiagonalPatternRef(ctx, canvasWidth, canvasHeight, rectX, rectY, rectWidth, rectHeight, radius, trapezoids, strokeStyle, lineWidth, spacing){
  const patternCanvas = document.createElement('canvas');
  patternCanvas.width = canvasWidth; patternCanvas.height = canvasHeight;
  const patternCtx = patternCanvas.getContext('2d');
  patternCtx.strokeStyle = strokeStyle; patternCtx.lineWidth = lineWidth;
  const angle = Math.PI / 6;
  const maxDimension = Math.max(canvasWidth, canvasHeight) * 2;
  patternCtx.beginPath();
  for (let i = -maxDimension; i < maxDimension; i += spacing){
    const startX = canvasWidth - i, startY = 0;
    const endX = startX - canvasHeight / Math.tan(angle), endY = canvasHeight;
    patternCtx.moveTo(startX, startY);
    patternCtx.lineTo(endX, endY);
  }
  patternCtx.stroke();
  ctx.save();
  createTicketClipPathRef(ctx, rectX, rectY, rectWidth, rectHeight, radius, trapezoids);
  ctx.clip();
  ctx.drawImage(patternCanvas, 0, 0);
  ctx.restore();
}
function getStationSpacingRef(stationText){
  if (stationText.length >= 4) return -6;
  if (stationText.length === 3) return 10;
  return 65;
}
function drawReceiptQR(ctx, content, x, y, size, wearEffect, s){
  try {
    if (typeof qrcode !== 'function') return;
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    const qr = qrcode(0, 'M');
    qr.addData(String(content), 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const tr = ctx.getTransform ? ctx.getTransform() : null;
    const dpr = tr ? Math.max(1e-3, Math.sqrt(Math.abs(tr.a * tr.d))) : 1;
    const px = Math.max(1, Math.round(size * dpr));
    const off = document.createElement('canvas');
    off.width = px; off.height = px;
    const octx = off.getContext('2d');
    octx.fillStyle = 'rgba(0,0,0,0.69)';
    const cell = px / n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) octx.fillRect(c * cell, r * cell, cell, cell);
    if (wearEffect && wearEffect.enabled && wearEffect.intensity > 0){
      const wInt = wearEffect.intensity * 0.3;
      const key = 'wear_img_' + px + '_' + px + '_' + wInt.toFixed(2);
      const tex = createWearTexture(px, px, key, wInt, 1);
      octx.globalCompositeOperation = 'destination-in';
      octx.drawImage(tex, 0, 0, px, px);
      octx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(off, x, y, size, size);
  } catch(e){ console.warn('QR draw failed', e); }
}
function refFont(ctx, s, family, size){
  const dig = (s.style && s.style.digitFont) || 'TicketScan';
  ctx.font = size + 'px ' + dig + ', ' + family;
}
function drawReceiptRef(canvasEl, s){
  const W = RECEIPT_W, H = RECEIPT_H;
  canvasEl.width = W; canvasEl.height = H;
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  const style = s.style || {};
  const showPro = style.showProtrusions !== false;
  const activeTraps = showPro ? RECEIPT_TRAPS : [];
  const wearEffect = { enabled:!!style.wearEnabled, intensity: style.wearIntensity == null ? 0.7 : style.wearIntensity };
  // 白色底（裁剪到票面形状）
  ctx.save();
  createTicketClipPathRef(ctx, 20, 10, W - 40, H - 20, 20, activeTraps);
  ctx.clip();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // 背景水印图
  const bgImage = R.IMG && R.IMG.receiptBg;
  if (bgImage && (bgImage.naturalWidth || bgImage.width)){
    ctx.globalAlpha = Math.max(0, Math.min(1, style.backgroundOpacity == null ? 0.05 : style.backgroundOpacity));
    ctx.drawImage(bgImage, 40, 100, W - 80, H - 200);
    ctx.globalAlpha = 1.0;
  }
  drawReceiptFrameRef(ctx, W, H, style, activeTraps);
  drawReceiptContentRef(ctx, s, W, H, wearEffect, style, activeTraps);
}
function drawReceiptFrameRef(ctx, W, H, style, activeTraps){
  drawRoundRectRef(ctx, 20, 10, W - 40, H - 20, 20, 'rgba(173, 216, 230, .2)');
  if (style.showProtrusions !== false){
    ctx.fillStyle = 'rgba(173, 216, 230, .2)';
    drawTrapezoidRef(ctx, 10, H * 0.2, 10, 40, 5, 'left');
    drawTrapezoidRef(ctx, W - 10, H * 0.2, 10, 40, 5, 'right');
    drawTrapezoidRef(ctx, 10, H * 0.8, 10, 40, 5, 'left');
    drawTrapezoidRef(ctx, W - 10, H * 0.8, 10, 40, 5, 'right');
  }
  // 斜线纹理
  drawDiagonalPatternRef(ctx, W, H, 20, 10, W - 40, H - 20, 20, activeTraps, 'rgba(173, 216, 230, .5)', 1, 5);
  // 下方蓝色色带
  ctx.fillStyle = '#94cae0';
  ctx.beginPath();
  ctx.moveTo(30, H * 0.9);
  ctx.lineTo(W - 20, H * 0.9);
  ctx.lineTo(W - 20, H - 20);
  ctx.arcTo(W - 20, H - 10, W - 50, H - 10, 20);
  ctx.lineTo(50, H - 10);
  ctx.arcTo(20, H - 10, 20, H - 30, 20);
  ctx.lineTo(20, H * 0.9);
  ctx.closePath();
  ctx.fill();
  // 色带上的 CR 水印
  const wm = document.createElement('canvas');
  wm.width = 16; wm.height = 18;
  const wmc = wm.getContext('2d');
  wmc.font = '8px Arial'; wmc.fillStyle = '#94cae0'; wmc.fillText('CR', 5, 12);
  const pat = ctx.createPattern(wm, 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(20, H * 0.88, W - 40, 20);
  ctx.fillStyle = '#000';

}
function drawReceiptContentRef(ctx, s, W, H, wearEffect, style, activeTraps){
  const drawText = (text, x, y, spacing, color) => drawCustomTextRef(ctx, text, x, y, spacing, color, wearEffect);
  const topOffset = String(s.checkGate || '') !== '' ? 35 : 20;
  // 检票口
  refFont(ctx, s, 'SimSun', 24);
  if (String(s.checkGate || '') !== ''){
    const checkGateText = '检票:' + s.checkGate;
    const checkGateWidth = ctx.measureText(checkGateText).width;
    drawText(checkGateText, W - checkGateWidth - 100, 60);
  }
  // 始发站、车次、目的地
  const startStation = String(s.from || '');
  const endStation = String(s.to || '');
  refFont(ctx, s, 'SimHei', 45);
  let left = 110;
  if (startStation.length === 5) left = 70;
  drawText(startStation, left, topOffset + 80, getStationSpacingRef(startStation));
  left = W / 2 + 120;
  if (endStation.length === 5) left = W / 2 + 80;
  drawText(endStation, left, topOffset + 80, getStationSpacingRef(endStation));
  // 站名拼音
  refFont(ctx, s, 'FangSong', 30);
  const sp = pickFromEn(s), ep = pickToEn(s);
  const spW = ctx.measureText(sp).width, epW = ctx.measureText(ep).width;
  drawText(sp, 200 - spW / 2, topOffset + 115, -1);
  drawText(ep, W / 2 + 220 - epW / 2, topOffset + 115, -1);
  // 车次与箭头
  refFont(ctx, s, 'SimSun', 42);
  const trainNumber = String(s.train || '');
  const trainNumberWidth = ctx.measureText(trainNumber).width + 2 * trainNumber.length;
  drawText(trainNumber, W / 2 - trainNumberWidth / 2, topOffset + 75, 2);
  ctx.beginPath();
  ctx.moveTo(W / 2 - 60, topOffset + 82);
  ctx.lineTo(W / 2 + 60, topOffset + 82);
  ctx.lineTo(W / 2 + 60 - 20, topOffset + 82 - 5);
  ctx.stroke();
  refFont(ctx, s, 'SimSun', 28);
  drawText('站', 270, topOffset + 75);
  drawText('站', W - 160, topOffset + 75);
  // 日期时间
  refFont(ctx, s, 'SimHei', 40);
  const d = String(s.date || '').split('-');
  drawText(d[0] || '', 90, topOffset + 170, -2);
  drawText(d[1] || '', 198, topOffset + 170, -2);
  drawText(d[2] || '', 260, topOffset + 170, -2);
  drawText(String(s.time || ''), 328, topOffset + 170, -2);
  // 座席
  const seatCarriage = String(s.car || '').padStart(2, '0');
  let seatNumber = String(s.seat || '').padStart(3, '0');
  drawText(seatCarriage, W / 2 + 120, topOffset + 170, -2);
  if (isNaN(parseInt(seatNumber.slice(-1)))){
    const seatNumberLast = seatNumber.slice(-1);
    seatNumber = seatNumber.slice(0, -1);
    drawText(seatNumber, W / 2 + 182, topOffset + 170, -3);
    refFont(ctx, s, 'SimSun', 20);
    drawText(seatNumberLast, W / 2 + 182 + 38, topOffset + 167, -3);
  } else {
    drawText(seatNumber, W / 2 + 182, topOffset + 170, -3);
  }
  // 座位类型
  refFont(ctx, s, 'SimSun', 28);
  const seatType = String(s.seatTypeCustom || '') === '' ? String(s.seatType || '') : String(s.seatTypeCustom);
  const seatTypeWidth = ctx.measureText(seatType).width;
  drawText(seatType, 650 - seatTypeWidth / 2, topOffset + 210);
  // 标签
  refFont(ctx, s, 'FangSong', 21);
  drawText('年', 170, topOffset + 164);
  drawText('月', 235, topOffset + 164);
  drawText('日', 298, topOffset + 164);
  drawText('开', 425, topOffset + 164);
  drawText('车', 595, topOffset + 164);
  drawText('号', 674, topOffset + 164);
  // 票价
  refFont(ctx, s, 'SimHei', 40);
  drawText('￥', 95, topOffset + 215);
  const price = (Number(s.price) || 0).toFixed(1);
  const priceWidth = ctx.measureText(price).width;
  drawText(price, 130, topOffset + 215, -2);
  refFont(ctx, s, 'FangSong', 21);
  drawText('元', 122 + priceWidth, topOffset + 210);
  // 身份 / 优惠 / 支付 圈字
  refFont(ctx, s, 'SimSun', 32);
  const identity = s.identity || 'adult';
  const markMap = { adult:'成', student:'学', child:'孩', military:'军', disabled:'残' };
  const marks = [];
  if (markMap[identity]) marks.push(markMap[identity]);
  if (s.isDiscount) marks.push('惠');
  if (String(s.payMethod || '')) marks.push(String(s.payMethod).slice(0, 1));
  if (marks.length > 0){
    const circleR = 17, gap = 50;
    const totalWidth = marks.length * circleR * 2 + (marks.length - 1) * (gap - circleR * 2);
    const startCx = W / 2 - totalWidth / 2 + circleR;
    for (let i = 0; i < marks.length; i++){
      const cx = startCx + i * gap;
      const markText = marks[i];
      const markWidth = ctx.measureText(markText).width;
      drawText(markText, cx - markWidth / 2, topOffset + 210);
      ctx.beginPath();
      ctx.arc(cx, topOffset + 198, circleR, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // 仅供报销使用
  refFont(ctx, s, 'SimSun', 32);
  drawText(String(s.note || '仅供报销使用'), 80, 330);
  // 证件号与姓名
  refFont(ctx, s, 'FangSong', 40);
  const rawId = String(s.passengerId || '');
  const idText = rawId.slice(0, 10) + '****' + rawId.slice(14);
  const idWidth = ctx.measureText(idText).width;
  drawText(idText, 80, 370, -3);
  refFont(ctx, s, 'FangSong', 36);
  drawText(String(s.passengerName || ''), 80 + idWidth + 10 - 48, 370);
  // 虚线框
  refFont(ctx, s, 'FangSong', 27);
  ctx.setLineDash([8, 2]);
  ctx.strokeRect(108, 380, 440, 70);
  ctx.setLineDash([]);
  const text1 = String(s.message1 || '报销凭证 遗失不补');
  const text1Width = ctx.measureText(text1).width;
  const text2 = String(s.message2 || '退票改签时须交回车站');
  const text2Width = ctx.measureText(text2).width;
  drawText(text1, 108 + 440 / 2 - text1Width / 2, 408);
  drawText(text2, 108 + 440 / 2 - text2Width / 2, 440);
  // 二维码
  const qrContent = String((style.qrContent || '')).trim() || RECEIPT_DEFAULT_QR;
  drawReceiptQR(ctx, qrContent, 108 + 440 + 60, 330, 120, wearEffect, s);
  // 底部票据 ID 与左上红色 ID
  refFont(ctx, s, 'FangSong', 24);
  const bottomOffset = Math.floor(Math.random() * 25) + 10;
  drawText(String(s.id || '') + ' JM', 80, H - 50 + bottomOffset);
  ctx.fillStyle = 'rgba(255,0,0,0.5)';
  refFont(ctx, s, 'Arial', 42);
  ctx.fillText(String(s.redId || ''), 80, 65);
}
function drawReceiptBackRef(canvasEl, s){
  const W = RECEIPT_W, H = RECEIPT_H;
  canvasEl.width = W; canvasEl.height = H;
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  const style = s.style || {};
  const showPro = style.showProtrusions !== false;
  const activeTraps = showPro ? RECEIPT_TRAPS : [];
  const wearEffect = { enabled:!!style.wearEnabled, intensity: style.wearIntensity == null ? 0.7 : style.wearIntensity };
  const color = [180, 180, 180];
  ctx.save();
  createTicketClipPathRef(ctx, 20, 10, W - 40, H - 20, 20, activeTraps);
  ctx.clip();
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  drawRoundRectRef(ctx, 20, 10, W - 40, H - 20, 20, 'rgba(0, 0, 0, .9)');
  if (showPro){
    ctx.fillStyle = 'rgba(0, 0, 0, .9)';
    drawTrapezoidRef(ctx, 10, H * 0.2, 10, 40, 5, 'left');
    drawTrapezoidRef(ctx, W - 10, H * 0.2, 10, 40, 5, 'right');
    drawTrapezoidRef(ctx, 10, H * 0.8, 10, 40, 5, 'left');
    drawTrapezoidRef(ctx, W - 10, H * 0.8, 10, 40, 5, 'right');
  }
  refFont(ctx, s, 'SimHei', 40);
  const title = '报销凭证使用须知';
  const titleWidth = ctx.measureText(title).width;
  drawCustomTextRef(ctx, title, W / 2 - titleWidth / 2, 80, 0, color, wearEffect);
  refFont(ctx, s, 'SimSun', 25);
  const paragraph = '☆购票后如需报销凭证的，应在开车前或乘车日期之日起180日以内(含当日)，持购票时所使用的有效身份证件原件到车站售票窗口、自动售票机领取。☆退票后如需退票费报销凭证，应在办理之日起180天以内(含当日)，持购票时所使用的有效身份证件原件到车站退票窗口领取。☆报销凭证开具后请妥善保管，丢失后将无法办理补办申领手续。☆已领取报销凭证的车票办理改签、退票或退款手续时，须交回报销凭证方可办理。☆报销凭证不能作为乘车凭证使用。☆未尽事宜见《国铁集团铁路旅客运输规程》等有关规定和车站公告。跨境旅客事宜见铁路跨境旅客相关运输组织规则和车站公告。';
  const paragraphs = paragraph.split('☆').filter(p => p !== '').map(p => '☆' + p);
  drawParagraphRef(ctx, paragraphs, 45, 40, 140, 35, W - 90, -1, color, wearEffect);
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
  if (s.tpl === 'blue' || s.tpl === 'red'){
    drawProgramTicket(canvasEl, s, s.tpl);
    return;
  }
  if (s.tpl === 'receipt'){
    drawReceiptRef(canvasEl, s);
    return;
  }
  applyWear(canvasEl, s);
}
function renderBack(canvasEl, s){
  if (s.tpl === 'blue') drawBlueBack(canvasEl, s);
  else if (s.tpl === 'red') drawRedBack(canvasEl, s);
  else if (s.tpl === 'receipt'){ drawReceiptBackRef(canvasEl, s); return; }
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
  if (s.tpl !== 'receipt'){
    const qrF = el('div', { class:'tk-style-field' });
    qrF.append(el('span', { text:'二维码内容' }));
    const qrInp = el('input', { type:'text', placeholder:'留空使用默认' });
    qrInp.value = st.qrContent || '';
    qrInp.addEventListener('input', () => { st.qrContent = qrInp.value; scheduleRender(); });
    qrF.append(qrInp); body.append(qrF);
    const reset2 = el('button', { type:'button', class:'tk-reset-btn', text:'重置默认' });
    reset2.addEventListener('click', () => { s.style = defaultStyle(s.tpl); syncStyleControls(); scheduleRender(); });
    body.append(reset2);
    return;
  }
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
    grid.append(makeRange('背景透明度', 0, 30, 1, Math.round((st.backgroundOpacity == null ? 0.06 : st.backgroundOpacity) * 100), v => { st.backgroundOpacity = v / 100; }, v => v + '%'));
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
  reset.addEventListener('click', () => { s.style = defaultStyle(s.tpl); syncStyleControls(); scheduleRender(); });
  body.append(reset);
}

/* ---------- preview / export / print ---------- */
let renderTimer = null;
function scheduleRender(delay){
  if (delay === 0){ clearTimeout(renderTimer); renderTimer = null; renderAll(); return; }
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => { renderTimer = null; renderAll(); }, 45);
}
function renderAll(){
  const s = states[active];
  const dev = isDev();
  const empty = $('#tk-empty'), v2 = $('#tk-view-2d');
  const printBtn = $('#ticket-print'), expBtn = $('#ticket-export');
  const meta = $('#ticket-meta'), sizeEl = $('#ticket-size');
  if (dev || !s){
    empty.hidden = false;
    v2.hidden = true;
    printBtn.disabled = true; expBtn.disabled = true;
    meta.textContent = ''; sizeEl.textContent = '';
    return;
  }
  empty.hidden = true;
  printBtn.disabled = false; expBtn.disabled = false;
  v2.hidden = false;
  const front = $('#ticket-canvas'), back = $('#ticket-back-canvas');
  renderFront(front, s);
  renderBack(back, s);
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

function bindPreviewEvents(){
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
