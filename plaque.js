/* 列车水牌 — 10 套模板（标准/套跑、套跑 1—7、电子水牌 1/2）
   坐标单位：dp（画布宽 360dp，1dp = 10px，导出 3600px 宽） */
(function(){
'use strict';
const R = window.Rail;
const { $, el } = R;

const DPX = 10;      // 1 dp = 10 px
const CW = 360;      // 画布宽（dp）

/* 等级：文字 + 色带颜色
   n = 等级字，c = 颜色，label = 下拉里显示的名字 */
const LEVELS = [
  {n:'直达', c:'#141637', label:'直达 1'},
  {n:'直达', c:'#032f94', label:'直达 2'},
  {n:'直达', c:'#1d74c6', label:'直达 3'},
  {n:'直达', c:'#05b2d6', label:'直达 4'},
  {n:'直达', c:'#114930', label:'直达 5'},
  {n:'特快', c:'#3c456c', label:'特快 1'},
  {n:'特快', c:'#193ed1', label:'特快 2'},
  {n:'特快', c:'#1d5841', label:'特快 3'},
  {n:'特快', c:'#03aae9', label:'特快 4'},
  {n:'特快', c:'#ff3145', label:'特快 5'},
  {n:'快速', c:'#ff3145', label:'快速 1'},
  {n:'快速', c:'#36854e', label:'快速 2'},
  {n:'旅游', c:'#ff3145', label:'旅游 1'},
  {n:'普快', c:'#007655', label:'普快 1'},
  {n:'普快', c:'#1dae4f', label:'普快 2'},
  {n:'普快', c:'#ff3145', label:'普快 3'},
  {n:'普客', c:'#35996b', label:'普客 1'},
  {n:'普客', c:'#436b6c', label:'普客 2'},
  {n:'普客', c:'#1b1d1c', label:'普客 3'},
  {n:'普客', c:'#ff3145', label:'普客 4'},
  {n:'临客', c:'#ff3145', label:'临客 1'},
  {n:'临客', c:'#406148', label:'临客 2'},
  {n:'临客', c:'#116384', label:'临客 3'},
  {n:'通勤', c:'#436b6c', label:'通勤 1'},
  {n:'路用', c:'#3a7f30', label:'路用 1'},
  {n:'路用', c:'#315f5b', label:'路用 2'},
  {n:'路用', c:'#ff3145', label:'路用 3'},
  {n:'', c:'#a7a7a7', label:'自定义…'}
];
const LEVEL_OPTS = LEVELS.map((l, i) => [String(i), l.label + '  ' + l.c]);

/* 电子水牌的三种文字颜色 */
const LED_COLORS = [
  ['#f3be58', '橙黄'],
  ['#fbfb81', '浅黄'],
  ['#a33d27', '暗红']
];
const LED_LINE_COLORS = [
  ['#ffe93e', '黄'],
  ['#faffa7', '浅黄'],
  ['#fedb3f', '金']
];

/* ---------- 各模板状态 ---------- */
const S = {
  tpl: 0,
  emblem: 0,
  t0: {start:'南京', startEn:'NAN JING', end:'上海', endEn:'SHANG HAI',
       start2:'', start2En:'', end2:'', end2En:'',
       n1:'T8321 / T8322', n2:'', n3:'', nl:'', nr:'',
       level:10, custom:'',
       oblate:false, alignSides:true, thinBand:false, numBelow:false, auto:{}},
  t1: {s1:'成都', s1En:'CHENGDU', e1:'北京西', e1En:'BEIJINGXI', n11:'Z50/49', n12:'', n13:'',
       s2:'成都', s2En:'CHENGDU', e2:'广州', e2En:'GUANGZHOU', n21:'Z124/1', n22:'Z122/3', n23:'',
       level:2, custom:'', alignSides:false, auto:{}},
  t2: {a1:'东胜西', a1En:'DONGSHENGXI', a2:'呼和浩特东', a2En:'HUHEHAOTEDONG', end:'北京西', endEn:'BEIJINGXI',
       n1:'K573/4 K617/8', n2:'', n3:'', level:10, custom:'',
       oblate:false, alignSides:true, auto:{}},
  t3: {start:'北京西', startEn:'BEI JING XI', b1:'广州', b1En:'GUANG ZHOU', b2:'三亚', b2En:'SAN YA',
       n1:'Z35/Z36', n2:'Z201/Z202', n3:'', level:2, custom:'', swapSides:false, auto:{}},
  t4: {start:'上海', startEn:'SHANGHAI', mid:'大连', midEn:'DALIAN', end:'大庆', endEn:'DAQING',
       n11:'T132/3/2', n12:'T131/4/1', n13:'', n21:'T129/30', n22:'T130/29', n23:'',
       exStart:'', exEnd:'', exNum:'',
       level1:6, level2:6, custom:'', alignSides:false, extra:false, auto:{}},
  t5: {ls:'加格达奇', lsEn:'JIAGEDAQI', le:'哈尔滨', leEn:'HAERBIN', ln1:'K7104', ln2:'K7103',
       rs:'漠河', rsEn:'MOHE', re:'哈尔滨', reEn:'HAERBIN', rn1:'K7042', rn2:'K7041',
       level:10, custom:'', showAbove:false, alignSides:true, auto:{}},
  t6: {s1:'沈阳', s1En:'SHEN YANG', s2:'抚顺北', s2En:'FU SHUN BEI', s3:'北京', s3En:'BEI JING', s4:'辽源', s4En:'LIAO YUAN',
       n11:'K7325/6', n12:'', n13:'', n21:'K96/5', n22:'', n23:'', n31:'2589/92', n32:'2591/90', n33:'',
       level1:10, level2:10, level3:15, custom:'', alignSides:true, auto:{}},
  t7: {start:'杭州', startEn:'HANG ZHOU', mid:'阿克苏', midEn:'A KE SU', end:'乌鲁木齐', endEn:'WU LU MU QI',
       n11:'K594/5', n12:'K596/3', n13:'', n21:'K9778/5', n22:'K9776/7', n23:'',
       level:10, custom:'', alignSides:true, auto:{}},
  t8: {car:'8', trip:'D686', station:'上海南-义乌', color:0},
  t9: {car:'2', line1:'中国铁路祝您旅途愉快', line2:'合肥南-温州南', color:0}
};

/* ---------- 文本工具（dp 坐标） ---------- */
function setFont(ctx, size, family, weight){ ctx.font = (weight || '') + ' ' + size + 'px "' + family + '"'; }

function textWidth(ctx, str, size, family, weight, spaceEm){
  const parts = String(str).split(' ');
  let w = 0;
  ctx.save();
  setFont(ctx, size, family, weight);
  for (let i = 0; i < parts.length; i++){
    if (i) w += size * (spaceEm === undefined ? 0.25 : spaceEm);
    if (parts[i]) w += ctx.measureText(parts[i]).width;
  }
  ctx.restore();
  return w;
}

/* o: {size, color, family, weight, align, scale, maxWidth, spaceEm} */
function paint(ctx, str, x, cy, o){
  if (str === undefined || str === null) return 0;
  str = String(str).trim();
  if (!str) return 0;
  const size = o.size, family = o.family || 'PlateSong', weight = o.weight || '';
  const spaceEm = o.spaceEm === undefined ? 0.25 : o.spaceEm;
  const w0 = textWidth(ctx, str, size, family, weight, spaceEm);
  let scale = o.scale === undefined ? 1 : o.scale;
  if (o.maxWidth && o.maxWidth > 0 && w0 * scale > o.maxWidth) scale = o.maxWidth / w0;
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(scale, 1);
  setFont(ctx, size, family, weight);
  ctx.fillStyle = o.color || '#000';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  let px = o.align === 'center' ? -w0 / 2 : (o.align === 'right' ? -w0 : 0);
  const parts = str.split(' ');
  for (let i = 0; i < parts.length; i++){
    if (i) px += size * spaceEm;
    if (parts[i]){ ctx.fillText(parts[i], px, 0); px += ctx.measureText(parts[i]).width; }
  }
  ctx.restore();
  return w0 * scale;
}

function fill(ctx, x0, y0, x1, y1, color){
  ctx.fillStyle = color;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
}

function band(ctx, x0, x1, y0, y1, color, txt, size, o){
  fill(ctx, x0, y0, x1, y1, color);
  if (txt) paint(ctx, txt, (x0 + x1) / 2, (y0 + y1) / 2, Object.assign({
    size: size, color: '#fff', family: 'PlateEnglish', weight: 'bold', align: 'center',
    maxWidth: (x1 - x0) - 4, spaceEm: 0.3
  }, o || {}));
}

function emblem(ctx, idx, x, y, size){
  const arr = R.IMG.plateEmblems || [];
  const img = arr[idx] || arr[0];
  if (img) ctx.drawImage(img, x, y, size, size);
}

function levelOf(s){ return LEVELS[s.level] || LEVELS[0]; }
function levelText(s){ const l = levelOf(s); return l.n || (s.custom || ''); }

/* 路徽两侧的等级字 */
function levelSplit(ctx, text, leftX, rightX, top, size, scale){
  const t = String(text || '').trim();
  if (!t) return;
  const chars = Array.from(t);
  const mid = Math.ceil(chars.length / 2);
  const cy = top + size * 0.55;
  const l = chars.slice(0, mid).join(''), r = chars.slice(mid).join('');
  if (l) paint(ctx, l, leftX, cy, {size: size, family: 'PlateLevel', align: 'right', scale: scale || 1.15, color: '#000'});
  if (r) paint(ctx, r, rightX, cy, {size: size, family: 'PlateLevel', align: 'left', scale: scale || 1.15, color: '#000'});
}

/* 多行车次 */
function numberLines(ctx, xs, cx, cyMid, size, o){
  const lines = xs.filter(s => s && String(s).trim());
  const n = lines.length;
  if (!n) return;
  const pitch = size * (n >= 3 ? 1.05 : 1.26);
  lines.forEach((s, i) => {
    const cy = cyMid + (i - (n - 1) / 2) * pitch;
    paint(ctx, s, cx, cy, Object.assign({size: size, family: 'PlateNum', weight: 'bold', align: 'center'}, o || {}));
  });
}

/* 一对站名（左名 — 右名），中间红色横杠 */
function dashPair(ctx, x0, x1, cy, start, end, size, scale){
  const DW = 14, G = 5;
  const half = (x1 - x0 - DW - G * 2) / 2;
  paint(ctx, start, x0 + half / 2, cy, {size: size, scale: scale, align: 'center', maxWidth: half, spaceEm: 0.25});
  paint(ctx, end, x0 + half + DW + G * 2 + half / 2, cy, {size: size, scale: scale, align: 'center', maxWidth: half, spaceEm: 0.25});
  fill(ctx, x0 + half + G, cy - 2, x0 + half + G + DW, cy + 2, '#cf4a53');
}

/* 左右留白（“拼音栏贴边”关闭时）：整块内容横向缩进 pad，宽度按 360−2pad 折算 */
function inset(ctx, pad, fn){
  if (!pad){ fn(); return; }
  ctx.save();
  ctx.translate(pad, 0);
  ctx.scale((CW - 2 * pad) / CW, 1);
  fn();
  ctx.restore();
}

/* 走马灯：文字比可视区宽时循环滚动 */
function marquee(ctx, text, x0, x1, cy, o){
  text = String(text || '').trim();
  if (!text) return;
  const w = textWidth(ctx, text, o.size, o.family || 'PlateSong', o.weight || '', o.spaceEm);
  const boxW = x1 - x0;
  if (w <= boxW){
    paint(ctx, text, (x0 + x1) / 2, cy, Object.assign({}, o, {align: 'center'}));
    return;
  }
  const gap = o.gap === undefined ? o.size * 1.6 : o.gap;
  const span = w + gap;
  const off = scrollT % span;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, cy - o.size * 0.85, boxW, o.size * 1.7);
  ctx.clip();
  paint(ctx, text, x0 - off, cy, Object.assign({}, o, {align: 'left'}));
  paint(ctx, text, x0 - off + span, cy, Object.assign({}, o, {align: 'left'}));
  ctx.restore();
}

/* ---------- 10 套模板 ---------- */
const DRAW = {};

/* 0 标准/套跑  360×72 */
DRAW[0] = function(ctx, s){
  inset(ctx, s.alignSides ? 0 : 5, function(){
    const lv = levelOf(s);
    const bandTop = s.thinBand ? 47.26 : 47.42;
    const bandBot = s.thinBand ? 62.3 : 66.46;
    const nameTop = s.thinBand ? 11.5 : 9;
    band(ctx, 0, 144.865, bandTop, bandBot, lv.c, s.startEn, 13);
    band(ctx, 215.135, 360, bandTop, bandBot, lv.c, s.endEn, 13);
    emblem(ctx, s.emblem_idx, 153.865, 6.23, 52.27);
    levelSplit(ctx, levelText(s), 157.865, 202.135, 6.5, 10, 1.15);

    const doubleL = !!String(s.start2 || '').trim();
    const doubleR = !!String(s.end2 || '').trim();
    const sc = s.oblate ? 1.6 : 1.1;
    const mw = (s.oblate ? 4.5 : 6.2) * 18;

    if (doubleL){
      paint(ctx, s.start, 72.43, bandTop - 2 - 18 - 3 - 9, {size: 18, scale: sc, align: 'center', maxWidth: mw});
      paint(ctx, s.start2, 72.43, bandTop - 2 - 9, {size: 18, scale: sc, align: 'center', maxWidth: mw});
    } else {
      paint(ctx, s.start, 72.43, nameTop + 16, {size: 32, align: 'center', maxWidth: 138.865});
    }
    if (doubleR){
      paint(ctx, s.end, 287.57, bandTop - 2 - 18 - 3 - 9, {size: 18, scale: sc, align: 'center', maxWidth: mw});
      paint(ctx, s.end2, 287.57, bandTop - 2 - 9, {size: 18, scale: sc, align: 'center', maxWidth: mw});
    } else {
      paint(ctx, s.end, 287.57, nameTop + 16, {size: 32, align: 'center', maxWidth: 138.865});
    }

    if (s.numBelow){
      /* 站名下方显示车次：中央车次隐藏，两侧站名与色带之间各一行 */
      if (s.nl) paint(ctx, s.nl, 72.43, bandTop - 5, {size: 8, family: 'PlateNum', weight: 'bold', align: 'center', maxWidth: 138});
      if (s.nr) paint(ctx, s.nr, 287.57, bandTop - 5, {size: 8, family: 'PlateNum', weight: 'bold', align: 'center', maxWidth: 138});
    } else {
      numberLines(ctx, [s.n1, s.n2, s.n3], 180, 65.25, 6);
    }
  });
};

/* 1 套跑1  360×66.13：左右各 始发—终到，中间车次 */
DRAW[1] = function(ctx, s){
  inset(ctx, s.alignSides ? 0 : 4, function(){
    const lv = levelOf(s), H = 66.13;
    emblem(ctx, s.emblem_idx, 156.535, 6.23, 46.93);
    levelSplit(ctx, levelText(s), 160.035, 199.965, 7.5, 9, 1.15);

    dashPair(ctx, 4, 147.535, 24.5, s.s1, s.e1, 27, 0.9);
    dashPair(ctx, 212.465, 356, 24.5, s.s2, s.e2, 27, 0.9);

    [[4, 147.535, [s.n11, s.n12, s.n13]], [212.465, 356, [s.n21, s.n22, s.n23]]].forEach(function(g){
      const x0 = g[0], x1 = g[1];
      const half = (x1 - x0 - 25) / 2;
      const y0 = H - 6.4 - 16.29, y1 = H - 6.4;
      band(ctx, x0, x0 + half, y0, y1, lv.c, x0 < 180 ? s.s1En : s.s2En, 9.5);
      band(ctx, x0 + half + 25, x1, y0, y1, lv.c, x0 < 180 ? s.e1En : s.e2En, 9.5);
      numberLines(ctx, g[2], x0 + half + 12.5, (y0 + y1) / 2, 5);
    });
  });
};

/* 2 套跑2  360×72：左双站名，右单站名 */
DRAW[2] = function(ctx, s){
  const lv = levelOf(s);
  const sc = s.oblate ? 1.6 : 1.2;
  const mw = (s.oblate ? 4.5 : 6.2) * 18;
  inset(ctx, s.alignSides ? 0 : 6, function(){
    emblem(ctx, s.emblem_idx, 153.865, 6.23, 52.27);
    levelSplit(ctx, levelText(s), 156.865, 203.135, 6.5, 10, 1.15);
    numberLines(ctx, [s.n1, s.n2, s.n3], 180, 65.25, 6);

    [[s.a1, s.a1En], [s.a2, s.a2En]].forEach(function(row, i){
      const top = i * 33.225, bottom = top + 33.225;
      const bandTop = bottom - 12.5;
      paint(ctx, row[0], 72.43, bandTop - 9.2, {size: 18, scale: sc, align: 'center', maxWidth: mw});
      band(ctx, 0, 144.865, bandTop, bottom, lv.c, row[1], 10.5);
    });

    paint(ctx, s.end, 287.57, 25, {size: 32, align: 'center', maxWidth: 138.865});
    band(ctx, 215.135, 360, 47.41, 66.45, lv.c, s.endEn, 13);
  });
};

/* 3 套跑3  360×72：左单站名，右双站名（拼音在右） */
DRAW[3] = function(ctx, s){
  const lv = levelOf(s);
  emblem(ctx, s.emblem_idx, 153.865, 6.23, 52.27);
  levelSplit(ctx, levelText(s), 156.865, 203.135, 6.5, 10, 1.15);
  numberLines(ctx, [s.n1, s.n2, s.n3], 180, 65.25, 6);

  if (!s.swapSides){
    /* 左单：站名在上、拼音带在下 */
    paint(ctx, s.start, 72.43, 25, {size: 32, align: 'center', maxWidth: 138.865});
    band(ctx, 0, 144.865, 47.41, 66.45, lv.c, s.startEn, 13);
    /* 右双：站名 + 右侧拼音带 */
    [[s.b1, s.b1En, 18], [s.b2, s.b2En, 54]].forEach(function(row){
      paint(ctx, row[0], 289.8, row[2], {size: 24, scale: 0.8, align: 'right', maxWidth: 74});
      fill(ctx, 291.6, row[2] - 7.35, 349, row[2] + 7.35, lv.c);
      paint(ctx, row[1], 320.3, row[2], {size: 8.73, color: '#fff', family: 'PlateEnglish', weight: 'bold', align: 'center', maxWidth: 55, spaceEm: 0.3});
    });
  } else {
    /* 交换：左双（拼音带在左、站名在右），右单（站名在上、拼音带在下） */
    [[s.b1, s.b1En, 18], [s.b2, s.b2En, 54]].forEach(function(row){
      paint(ctx, row[0], 70.2, row[2], {size: 24, scale: 0.8, align: 'left', maxWidth: 74});
      fill(ctx, 11, row[2] - 7.35, 68.4, row[2] + 7.35, lv.c);
      paint(ctx, row[1], 39.7, row[2], {size: 8.73, color: '#fff', family: 'PlateEnglish', weight: 'bold', align: 'center', maxWidth: 55, spaceEm: 0.3});
    });
    paint(ctx, s.start, 287.57, 25, {size: 32, align: 'center', maxWidth: 138.865});
    band(ctx, 215.135, 360, 47.41, 66.45, lv.c, s.startEn, 13);
  }
};

/* 4 套跑4  360×69.5：三站两路徽 */
DRAW[4] = function(ctx, s){
  inset(ctx, s.alignSides ? 0 : 6, function(){
    const H = 69.5;
    const b1 = [6, 88.67], ic1 = [72.17, 155.17], b2 = [138.67, 221.33], ic2 = [204.83, 287.83], b3 = [271.33, 354];
    const lv1 = LEVELS[s.level1] || LEVELS[0], lv2 = LEVELS[s.level2] || LEVELS[0];

    [[b1, s.start, s.startEn, lv1], [b2, s.mid, s.midEn, lv1], [b3, s.end, s.endEn, lv2]].forEach(function(g){
      const x0 = g[0][0], x1 = g[0][1];
      paint(ctx, g[1], (x0 + x1) / 2, 26, {size: 30, scale: 0.9, align: 'center', maxWidth: x1 - x0});
      band(ctx, x0, x1, H - 7.78 - 17.37, H - 7.78, g[3].c, g[2], 13);
    });

    [[ic1, s.level1, [s.n11, s.n12, s.n13]], [ic2, s.level2, [s.n21, s.n22, s.n23]]].forEach(function(g){
      const x0 = g[0][0], x1 = g[0][1], cx = (x0 + x1) / 2;
      emblem(ctx, s.emblem_idx, cx - 22, 7.79, 44);
      const lv = LEVELS[g[1]] || LEVELS[0];
      levelSplit(ctx, lv.n || s.custom, cx - 17, cx + 17, 5.5, 10, 1.15);
      numberLines(ctx, g[2], cx, 60.65, 6);
    });
  });

  if (s.extra && (s.exStart || s.exEnd || s.exNum)){
    const parts = [s.exStart, s.exEnd, s.exNum].filter(function(x){ return x && String(x).trim(); });
    paint(ctx, parts.join('　'), 180, 67.5, {size: 8, align: 'center', maxWidth: 340});
  }
};

/* 5 套跑5  360×64.5：左右各 两站夹车次，底部拼音合成一条 */
DRAW[5] = function(ctx, s){
  const dy = s.showAbove ? 15 : 0;
  const lv = levelOf(s), H = 64.5;
  inset(ctx, s.alignSides ? 0 : 3, function(){
    ctx.save();
    ctx.translate(0, dy);
    emblem(ctx, s.emblem_idx, 158.1, 9, 43.8);
    levelSplit(ctx, levelText(s), 161.1, 198.9, 3, 10, 1.15);

    [[2, 144.6, s.ls, s.le, [s.ln1, s.ln2], s.lsEn, s.leEn, 0],
     [213.4, 360, s.rs, s.re, [s.rn1, s.rn2], s.rsEn, s.reEn, 1]].forEach(function(g){
      const x0 = g[0], x1 = g[1];
      const bandTop = H - 4.5 - 16.95;
      const nums = g[4].filter(function(x){ return x && x.trim(); });
      let nw = 0;
      nums.forEach(function(t){ nw = Math.max(nw, textWidth(ctx, t, 6, 'PlateNum', 'bold', .25)); });
      nw += 7;
      const half = (x1 - x0 - nw) / 2;
      const cyText = bandTop - 15.5;
      paint(ctx, g[2], x0 + half, cyText, {size: 31, scale: 0.8, align: 'right', maxWidth: half});
      paint(ctx, g[3], x1 - half, cyText, {size: 31, scale: 0.8, align: 'left', maxWidth: half});
      numberLines(ctx, nums, (x0 + x1) / 2, cyText, 6);
      band(ctx, x0, x1 + (g[7] ? 0 : 2), bandTop, H - 4.5, lv.c,
           (g[5] || '') + ' ' + (g[6] || ''), 12);
    });
    ctx.restore();
  });
  if (s.showAbove){
    const t = levelText(s);
    paint(ctx, t, 90, 8, {size: 10, family: 'PlateLevel', align: 'center', scale: 1.1, color: '#000'});
    paint(ctx, t, 270, 8, {size: 10, family: 'PlateLevel', align: 'center', scale: 1.1, color: '#000'});
  }
};

/* 6 套跑6  360×70：四站三路徽 */
DRAW[6] = function(ctx, s){
  inset(ctx, s.alignSides ? 0 : 3, function(){
    const H = 70;
    const blocks = [[0, 66.02], [97.5, 163.52], [194.99, 260.99], [291.5, 357.5]];
    const icons = [[46.02, 116.02], [143.52, 213.52], [241, 311]];
    const st = [[s.s1, s.s1En], [s.s2, s.s2En], [s.s3, s.s3En], [s.s4, s.s4En]];
    const lvs = [LEVELS[s.level1] || LEVELS[0], LEVELS[s.level2] || LEVELS[0], LEVELS[s.level3] || LEVELS[0]];
    const nums = [[s.n11, s.n12, s.n13], [s.n21, s.n22, s.n23], [s.n31, s.n32, s.n33]];

    blocks.forEach(function(b, i){
      paint(ctx, st[i][0], (b[0] + b[1]) / 2, 24.5, {size: 28.3, scale: 0.9, align: 'center', maxWidth: b[1] - b[0]});
      band(ctx, b[0], b[1], H - 5 - 18.68, H - 5, [lvs[0].c, lvs[1].c, lvs[1].c, lvs[2].c][i], st[i][1], 11.08);
    });

    icons.forEach(function(ic, i){
      const cx = (ic[0] + ic[1]) / 2;
      emblem(ctx, s.emblem_idx, cx - 15.72, 9.72, 31.44);
      levelSplit(ctx, lvs[i].n || s.custom, cx - 13.35, cx + 13.35, 2.08, 8.31, 1.15);
      numberLines(ctx, nums[i], cx, 55.6, 6.52);
    });
  });
};

/* 7 套跑7  360×72：三站 + 两组车次 */
DRAW[7] = function(ctx, s){
  inset(ctx, s.alignSides ? 0 : 3, function(){
    emblem(ctx, s.emblem_idx, 170.1, 4.5, 19.8);
    levelSplit(ctx, levelText(s), 167.85, 192.15, 6.75, 8.25, 1.2);

    const blocks = [[0, 103.8], [127.8, 231.6], [255.9, 359.7]];
    const numCols = [[80.8, 151.1], [208.6, 278.9]];
    const st = [[s.start, s.startEn], [s.mid, s.midEn], [s.end, s.endEn]];

    blocks.forEach(function(b, i){
      paint(ctx, st[i][0], (b[0] + b[1]) / 2, 36.6, {size: 25.9, align: 'center', maxWidth: b[1] - b[0]});
      band(ctx, b[0], b[1], 49.85, 63.9, levelOf(s).c, st[i][1], 10.85);
    });
    numberLines(ctx, [s.n11, s.n12, s.n13], (numCols[0][0] + numCols[0][1]) / 2, 50.5, 6.75);
    numberLines(ctx, [s.n21, s.n22, s.n23], (numCols[1][0] + numCols[1][1]) / 2, 50.5, 6.75);
  });
};

/* 8 电子水牌1  360×72 */
DRAW[8] = function(ctx, s){
  const H = 72;
  fill(ctx, 0, 0, 360, H, '#fff');
  const c = LED_COLORS[s.color] ? LED_COLORS[s.color][0] : LED_COLORS[0][0];
  fill(ctx, 0, 10, 50, 61.7, '#000');
  const car = String(s.car || '').trim();
  if (car.length >= 2){
    /* 两位车厢号：两格并排，第二格向左压 2dp */
    const wa = textWidth(ctx, car[0], 47, 'LedCar');
    const wb = textWidth(ctx, car[1], 47, 'LedCar');
    const total = wa + wb - 2;
    const x = (50 - total) / 2;
    paint(ctx, car[0], x, 36, {size: 47, family: 'LedCar', color: c, align: 'left'});
    paint(ctx, car[1], x + wa - 2, 36, {size: 47, family: 'LedCar', color: c, align: 'left'});
  } else if (car){
    paint(ctx, car, 25, 36, {size: 47, family: 'LedCar', color: c, align: 'center'});
  }
  fill(ctx, 96, 0, 360, H, '#000');
  paint(ctx, String(s.trip || '').toUpperCase(), 228, 16.6, {size: 37, family: 'LedTrain', color: '#a0ab69', align: 'center', maxWidth: 250});
  marquee(ctx, s.station, 98, 358, 51.5, {size: 36, family: 'LedStation', color: c});
};

/* 9 电子水牌2  360×106 */
DRAW[9] = function(ctx, s){
  const H = 106;
  fill(ctx, 0, 0, 360, H, '#000');
  const c = LED_LINE_COLORS[s.color] ? LED_LINE_COLORS[s.color][0] : LED_LINE_COLORS[0][0];
  paint(ctx, String(s.car || '').trim(), 47.2, 53, {size: 55, family: 'LedStation', color: c, align: 'center'});
  marquee(ctx, s.line1, 106, 358, 33, {size: 39, family: 'LedStation', color: c});
  marquee(ctx, s.line2, 106, 358, 74.3, {size: 39, family: 'LedStation', color: c});
};

/* ---------- 画布 ---------- */
const TPL = [
  {h: 72, form: 't0'},
  {h: 66.13, form: 't1'},
  {h: 72, form: 't2'},
  {h: 72, form: 't3'},
  {h: 69.5, form: 't4'},
  {h: 64.5, form: 't5'},
  {h: 70, form: 't6'},
  {h: 72, form: 't7'},
  {h: 72, form: 't8'},
  {h: 106, form: 't9'}
];
const TPL_NAMES = ['标准/套跑', '套跑1', '套跑2', '套跑3', '套跑4', '套跑5', '套跑6', '套跑7', '电子水牌1', '电子水牌2'];

let canvas;
let scrollT = 0, rafId = null, lastTs = 0;

function plateH(idx){
  const s = S[TPL[idx].form];
  let h = TPL[idx].h;
  if (idx === 4 && s.extra) h += 4;
  if (idx === 5 && s.showAbove) h += 15;
  return h;
}

function drawPlate(ctx, idx){
  const t = S[TPL[idx].form];
  t.emblem_idx = S.emblem;
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, CW, plateH(idx));
  DRAW[idx](ctx, t);
  ctx.restore();
}

function renderNow(){
  if (!canvas) return;
  const idx = S.tpl, h = plateH(idx);
  const wantW = CW * DPX, wantH = Math.round(h * DPX);
  if (canvas.width !== wantW || canvas.height !== wantH){ canvas.width = wantW; canvas.height = wantH; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(DPX, 0, 0, DPX, 0, 0);
  ctx.clearRect(0, 0, CW, h);
  drawPlate(ctx, idx);
}

let measureCtx = null;
function needScroll(idx){
  if (idx !== 8 && idx !== 9) return false;
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.setTransform(DPX, 0, 0, DPX, 0, 0);
  const t = S[TPL[idx].form];
  if (idx === 8) return textWidth(measureCtx, t.station, 36, 'LedStation') > 260;
  return textWidth(measureCtx, t.line1, 39, 'LedStation') > 252 || textWidth(measureCtx, t.line2, 39, 'LedStation') > 252;
}

function tick(ts){
  if (lastTs) scrollT += (ts - lastTs) / 1000 * 30;   // 30 dp/s
  lastTs = ts;
  renderNow();
  rafId = requestAnimationFrame(tick);
}

function syncScroll(){
  const need = needScroll(S.tpl);
  if (need && rafId === null){
    lastTs = 0;
    rafId = requestAnimationFrame(tick);
  } else if (!need && rafId !== null){
    cancelAnimationFrame(rafId);
    rafId = null; lastTs = 0; scrollT = 0;
  }
}

function refresh(){
  if (!canvas) return;
  renderNow();
  const idx = S.tpl;
  const h = plateH(idx);
  const meta = $('#plaque-meta');
  if (meta) meta.textContent = TPL_NAMES[idx];
  const sz = $('#plaque-size');
  if (sz) sz.textContent = (CW * DPX) + ' × ' + Math.round(h * DPX);
  syncScroll();
}

/* ---------- 表单 ---------- */
function levelField(key){ return {key: key, label: '列车等级与颜色', type: 'select', options: LEVEL_OPTS}; }
function cb(key, label){ return {key: key, label: label, type: 'checkbox'}; }

function buildFormUI(){
  const host = $('#plaque-form');
  host.innerHTML = '';

  /* 模板选择 */
  const pick = el('div', {class: 'card'});
  pick.append(el('div', {class: 'card-head'}, el('span', {text: '水牌模板'})));
  const sel = el('select', {class: 'select', id: 'plaque-tpl'});
  TPL_NAMES.forEach(function(n, i){
    sel.append(el('option', {value: String(i), text: n}));
  });
  sel.value = String(S.tpl);
  sel.addEventListener('change', function(){
    S.tpl = Number(sel.value);
    scrollT = 0;
    buildFormUI();
    refresh();
  });
  pick.append(sel);
  pick.append(el('p', {class: 'hint', text: '10 套模板：标准/套跑、套跑 1–7、电子水牌 1、电子水牌 2。'}));
  host.append(pick);

  const idx = S.tpl;
  const st = S[TPL[idx].form];
  let blocks;

  if (idx === 0){
    blocks = [
      {title: '站名', fields: [
        {key: 'start', label: '始发站', list: 'stationList'},
        {key: 'end', label: '终到站', list: 'stationList'},
        {key: 'startEn', label: '始发站拼音'},
        {key: 'endEn', label: '终到站拼音'}
      ]},
      {title: '双站名（选填，填了第二站即改为双行）', fields: [
        {key: 'start2', label: '左侧第二站', list: 'stationList'},
        {key: 'end2', label: '右侧第二站', list: 'stationList'},
        {key: 'start2En', label: '左侧第二站拼音'},
        {key: 'end2En', label: '右侧第二站拼音'}
      ]},
      {title: '车次（可填 1–3 行）', fields: [
        {key: 'n1', label: '车次第一行'}, {key: 'n2', label: '车次第二行'},
        {key: 'n3', label: '车次第三行'}
      ]},
      {title: '站名下方车次（勾选“站名下方显示车次”时用）', fields: [
        {key: 'nl', label: '左侧车次'}, {key: 'nr', label: '右侧车次'}
      ]},
      {title: '等级与路徽', fields: [levelField('level'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [
        cb('alignSides', '拼音栏贴边'),
        cb('thinBand', '使用窄拼音栏'),
        cb('numBelow', '站名下方显示车次'),
        cb('oblate', '中文双站名使用扁长字体')
      ]}
    ];
  } else if (idx === 1){
    blocks = [
      {title: '左侧：始发 — 终到', fields: [
        {key: 's1', label: '始发站', list: 'stationList'}, {key: 'e1', label: '终到站', list: 'stationList'},
        {key: 's1En', label: '始发站拼音'}, {key: 'e1En', label: '终到站拼音'},
        {key: 'n11', label: '车次 1'}, {key: 'n12', label: '车次 2（可选）'}, {key: 'n13', label: '车次 3（可选）'}
      ]},
      {title: '右侧：始发 — 终到', fields: [
        {key: 's2', label: '始发站', list: 'stationList'}, {key: 'e2', label: '终到站', list: 'stationList'},
        {key: 's2En', label: '始发站拼音'}, {key: 'e2En', label: '终到站拼音'},
        {key: 'n21', label: '车次 1'}, {key: 'n22', label: '车次 2（可选）'}, {key: 'n23', label: '车次 3（可选）'}
      ]},
      {title: '等级与路徽', fields: [levelField('level'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('alignSides', '拼音栏贴边')]}
    ];
  } else if (idx === 2){
    blocks = [
      {title: '左侧：双站名', fields: [
        {key: 'a1', label: '第一站', list: 'stationList'}, {key: 'a2', label: '第二站', list: 'stationList'},
        {key: 'a1En', label: '第一站拼音'}, {key: 'a2En', label: '第二站拼音'}
      ]},
      {title: '右侧：终到站', fields: [
        {key: 'end', label: '终到站', list: 'stationList'}, {key: 'endEn', label: '终到站拼音'}
      ]},
      {title: '车次（可填 1–3 行）', fields: [
        {key: 'n1', label: '车次第一行'}, {key: 'n2', label: '车次第二行'}, {key: 'n3', label: '车次第三行'}
      ]},
      {title: '等级与路徽', fields: [levelField('level'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('oblate', '中文双站名使用扁长字体'), cb('alignSides', '拼音栏贴边')]}
    ];
  } else if (idx === 3){
    blocks = [
      {title: '左侧：始发站', fields: [
        {key: 'start', label: '始发站', list: 'stationList'}, {key: 'startEn', label: '始发站拼音'}
      ]},
      {title: '右侧：双终到站', fields: [
        {key: 'b1', label: '第一终到站', list: 'stationList'}, {key: 'b2', label: '第二终到站', list: 'stationList'},
        {key: 'b1En', label: '第一站拼音'}, {key: 'b2En', label: '第二站拼音'}
      ]},
      {title: '车次（可填 1–3 行）', fields: [
        {key: 'n1', label: '车次第一行'}, {key: 'n2', label: '车次第二行'}, {key: 'n3', label: '车次第三行'}
      ]},
      {title: '等级与路徽', fields: [levelField('level'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('swapSides', '交换站名和拼音栏位置')]}
    ];
  } else if (idx === 4){
    blocks = [
      {title: '三站', fields: [
        {key: 'start', label: '始发站', list: 'stationList'}, {key: 'mid', label: '中间站', list: 'stationList'},
        {key: 'end', label: '终到站', list: 'stationList'},
        {key: 'startEn', label: '始发站拼音'}, {key: 'midEn', label: '中间站拼音'}, {key: 'endEn', label: '终到站拼音'}
      ]},
      {title: '左侧车次（可填 3 行）', fields: [
        {key: 'n11', label: '车次 1'}, {key: 'n12', label: '车次 2'}, {key: 'n13', label: '车次 3'}
      ]},
      {title: '右侧车次（可填 3 行）', fields: [
        {key: 'n21', label: '车次 1'}, {key: 'n22', label: '车次 2'}, {key: 'n23', label: '车次 3'}
      ]},
      {title: '附加车次（勾选“开启附加车次编辑”后显示在底部）', fields: [
        {key: 'exStart', label: '附加始发站'}, {key: 'exEnd', label: '附加终到站'}, {key: 'exNum', label: '附加车次'}
      ]},
      {title: '等级与路徽', fields: [levelField('level1'), levelField('level2'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('alignSides', '拼音栏贴边'), cb('extra', '开启附加车次编辑')]}
    ];
  } else if (idx === 5){
    blocks = [
      {title: '左侧：始发 / 终到（车次夹在中间）', fields: [
        {key: 'ls', label: '始发站', list: 'stationList'}, {key: 'le', label: '终到站', list: 'stationList'},
        {key: 'lsEn', label: '始发站拼音'}, {key: 'leEn', label: '终到站拼音'},
        {key: 'ln1', label: '车次上行'}, {key: 'ln2', label: '车次下行'}
      ]},
      {title: '右侧：始发 / 终到（车次夹在中间）', fields: [
        {key: 'rs', label: '始发站', list: 'stationList'}, {key: 're', label: '终到站', list: 'stationList'},
        {key: 'rsEn', label: '始发站拼音'}, {key: 'reEn', label: '终到站拼音'},
        {key: 'rn1', label: '车次上行'}, {key: 'rn2', label: '车次下行'}
      ]},
      {title: '等级与路徽', fields: [levelField('level'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('showAbove', '列车等级分别显示在站名上方'), cb('alignSides', '拼音栏贴边')]}
    ];
  } else if (idx === 6){
    blocks = [
      {title: '四站', fields: [
        {key: 's1', label: '第一站', list: 'stationList'}, {key: 's2', label: '第二站', list: 'stationList'},
        {key: 's3', label: '第三站', list: 'stationList'}, {key: 's4', label: '第四站', list: 'stationList'},
        {key: 's1En', label: '第一站拼音'}, {key: 's2En', label: '第二站拼音'},
        {key: 's3En', label: '第三站拼音'}, {key: 's4En', label: '第四站拼音'}
      ]},
      {title: '车次（三组，各 3 行）', fields: [
        {key: 'n11', label: '第一组 1'}, {key: 'n12', label: '第一组 2'}, {key: 'n13', label: '第一组 3'},
        {key: 'n21', label: '第二组 1'}, {key: 'n22', label: '第二组 2'}, {key: 'n23', label: '第二组 3'},
        {key: 'n31', label: '第三组 1'}, {key: 'n32', label: '第三组 2'}, {key: 'n33', label: '第三组 3'}
      ]},
      {title: '等级与路徽', fields: [levelField('level1'), levelField('level2'), levelField('level3'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('alignSides', '拼音栏贴边')]}
    ];
  } else if (idx === 7){
    blocks = [
      {title: '三站', fields: [
        {key: 'start', label: '始发站', list: 'stationList'}, {key: 'mid', label: '中间站', list: 'stationList'},
        {key: 'end', label: '终到站', list: 'stationList'},
        {key: 'startEn', label: '始发站拼音'}, {key: 'midEn', label: '中间站拼音'}, {key: 'endEn', label: '终到站拼音'}
      ]},
      {title: '车次（两组，各 3 行）', fields: [
        {key: 'n11', label: '左侧车次 1'}, {key: 'n12', label: '左侧车次 2'}, {key: 'n13', label: '左侧车次 3'},
        {key: 'n21', label: '右侧车次 1'}, {key: 'n22', label: '右侧车次 2'}, {key: 'n23', label: '右侧车次 3'}
      ]},
      {title: '等级与路徽', fields: [levelField('level'), {key: 'custom', label: '自定义等级文字'}]},
      {title: '选项', fields: [cb('alignSides', '拼音栏贴边')]}
    ];
  } else if (idx === 8){
    blocks = [
      {title: '电子水牌 1', fields: [
        {key: 'car', label: '车厢号（1–2 位）', maxlength: 2},
        {key: 'trip', label: '车次'},
        {key: 'station', label: '站名显示内容'},
        {key: 'color', label: '文字颜色', type: 'select', options: LED_COLORS.map(function(c, i){ return [String(i), c[1]]; })}
      ]}
    ];
  } else {
    blocks = [
      {title: '电子水牌 2', fields: [
        {key: 'car', label: '车厢号（1–2 位）', maxlength: 2},
        {key: 'line1', label: '第一行显示内容'},
        {key: 'line2', label: '第二行显示内容'},
        {key: 'color', label: '文字颜色', type: 'select', options: LED_LINE_COLORS.map(function(c, i){ return [String(i), c[1]]; })}
      ]}
    ];
  }

  if (idx < 8){
    blocks.push({title: '路徽', fields: [{key: 'emblemSel', label: '路徽样式', type: 'select',
      options: Array.from({length: 14}, function(_, i){ return [String(i), '路徽 ' + (i + 1)]; })}]});
  }

  const formObj = Object.assign({}, st);
  if (idx < 8) formObj.emblemSel = String(S.emblem);

  const wrap = el('div');
  host.append(wrap);
  const inputs = R.buildForm(wrap, blocks, formObj, function(key){
    if (key === 'emblemSel'){ S.emblem = Number(formObj.emblemSel); }
    else { st[key] = formObj[key]; }
    if (key === 'color') st.color = Number(formObj.color);
    if (key === 'level' || key === 'level1' || key === 'level2' || key === 'level3') st[key] = Number(formObj[key]);
    if (key === 'car' || key === 'station' || key === 'line1' || key === 'line2' || key === 'trip') scrollT = 0;
    refresh();
  });

  /* 站名 → 拼音自动填入 */
  const pairs = [['start','startEn'], ['end','endEn'], ['s1','s1En'], ['e1','e1En'], ['s2','s2En'], ['e2','e2En'],
                 ['a1','a1En'], ['a2','a2En'], ['b1','b1En'], ['b2','b2En'], ['mid','midEn'],
                 ['ls','lsEn'], ['le','leEn'], ['rs','rsEn'], ['re','reEn'],
                 ['s3','s3En'], ['s4','s4En'], ['start2','start2En'], ['end2','end2En']];
  st._auto = st._auto || {};
  pairs.forEach(function(k){
    const zh = inputs[k[0]], en = inputs[k[1]];
    if (!zh || !en) return;
    zh.addEventListener('input', function(){
      const auto = R.pinyinWords(zh.value);
      if (!en.value.trim() || en.value.trim() === st._auto[k[1]]){
        en.value = auto; st[k[1]] = auto; st._auto[k[1]] = auto;
        refresh();
      }
    });
  });
}

/* ---------- 初始化 ---------- */
function init(){
  canvas = document.getElementById('plaque-canvas');
  if (!canvas) return;
  buildFormUI();
  refresh();
  const btn = $('#plaque-export');
  if (btn) btn.addEventListener('click', async function(){
    const idx = S.tpl, h = plateH(idx);
    const out = document.createElement('canvas');
    out.width = CW * DPX; out.height = Math.round(h * DPX);
    const c = out.getContext('2d');
    c.setTransform(DPX, 0, 0, DPX, 0, 0);
    drawPlate(c, idx);
    const t = S[TPL[idx].form];
    const name = '水牌-' + TPL_NAMES[idx].replace('/', '-') + '-' + (t.start || t.s1 || t.a1 || t.trip || t.car || '') + '.png';
    await R.canvasToPng(out, name.replace(/[\\/:*?"<>|]+/g, '_'));
  });
}

window.PlaqueTool = { init: init, state: S, refresh: refresh, LEVELS: LEVELS };
})();
