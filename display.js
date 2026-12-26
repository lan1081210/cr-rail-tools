/* 列车屏显：内置电显模板（复用原版 SVG 渲染器），动态表单 + 播放 + 导出当前帧 */
(function(){
'use strict';
const R = window.Rail;
const { $, el } = R;

const RESTROOM_OPTIONS = [['blue','蓝色'],['green','绿色'],['red','红色'],['off','隐藏']];
const CAR_ORDER_OPTIONS = [['descending','从左到右递减'],['ascending','从左到右递增']];

const TEMPLATES = [
  {
    id:'classic-blue', name:'CR400BFZ/BFS/BFX', group:'车外电显', desc:'经典蓝、环形车厢号弧线，中英文区间滚动（1060×284）',
    w:1060, h:284,
    defaults:{ train:'G1', carriage:'1', rowStart:'1', rowEnd:'10', headerFontPercent:'100',
      zh:'北京南站—上海虹桥站', en:'Beijingnan Station—Shanghaihongqiao Station',
      zhSeconds:'5', enSeconds:'5', forceScroll:false, autoEn:true },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'rowStart', label:'起始排号', type:'text'},
      {key:'rowEnd', label:'结束排号', type:'text'},
      {key:'headerFontPercent', label:'首行字号（%）', type:'number', min:50, max:200, step:1},
      {key:'zh', label:'中文内容', type:'text', span:true, placeholder:'北京南站—上海虹桥站'},
      {key:'en', label:'英文内容', type:'text', span:true, placeholder:'Beijingnan Station—Shanghaihongqiao Station'},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'forceScroll', label:'中英文从右侧滚入、左侧滚出', type:'checkbox', span:true}
    ]
  },
  {
    id:'cr400af', name:'CR400AFZ/AFS/AFX', group:'车外电显', desc:'深蓝点阵风，复兴号 AF 车外区间屏（1060×284）',
    w:1060, h:284,
    defaults:{ train:'G2', carriage:'1', rowStart:'1', rowEnd:'10',
      zh:'上海虹桥—北京南', en:'Shanghaihongqiao—Beijingnan',
      zhSeconds:'5', enSeconds:'5', forceScroll:false, autoEn:true },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'rowStart', label:'起始排号', type:'text'},
      {key:'rowEnd', label:'结束排号', type:'text'},
      {key:'zh', label:'中文内容', type:'text', span:true, placeholder:'上海虹桥—北京南'},
      {key:'en', label:'英文内容', type:'text', span:true},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'forceScroll', label:'中英文从右侧滚入、左侧滚出', type:'checkbox', span:true}
    ]
  },
  {
    id:'led', name:'CR400AF/BF', group:'车外电显', desc:'琥珀色 16 行点阵 LED 车外屏（960×208）',
    w:960, h:208,
    defaults:{ train:'G7966', carriage:'06', rowStart:'01', rowEnd:'18',
      zh:'南阳东→郑州东', en:'Nanyangdong→Zhengdong',
      zhSeconds:'5', enSeconds:'5', forceScroll:false, autoEn:true },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号（保留前导零）', type:'text'},
      {key:'rowStart', label:'起始排号', type:'text'},
      {key:'rowEnd', label:'结束排号', type:'text'},
      {key:'zh', label:'中文内容', type:'text', span:true, placeholder:'南阳东→郑州东'},
      {key:'en', label:'英文内容', type:'text', span:true},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'forceScroll', label:'中英文从右侧滚入、左侧滚出', type:'checkbox', span:true}
    ]
  },
  {
    id:'coach-guide', name:'CR450AF-实验', group:'车外电显', desc:'车厢引导屏：车厢号、左右相邻车厢、席位排号与区间（1120×312）',
    w:1120, h:312,
    defaults:{ train:'016004', carriage:'6', coachCount:'17', carOrder:'descending',
      rowStart:'10F', rowEnd:'01A', zh:'郑州东—北京南', en:'Zhengzhoudong—Beijingnan',
      zhSeconds:'5', enSeconds:'5', forceScroll:false, autoEn:true },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'当前车厢号', type:'text'},
      {key:'coachCount', label:'编组辆数', type:'number', min:1, max:99, step:1},
      {key:'carOrder', label:'车厢顺序', type:'select', options:CAR_ORDER_OPTIONS},
      {key:'rowStart', label:'起始座位号', type:'text', placeholder:'09F'},
      {key:'rowEnd', label:'结束座位号', type:'text', placeholder:'01A'},
      {key:'zh', label:'中文内容', type:'text', span:true},
      {key:'en', label:'英文内容', type:'text', span:true},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'forceScroll', label:'中英文从右侧滚入、左侧滚出', type:'checkbox', span:true}
    ]
  },
  {
    id:'reference-one', name:'CRH2A/2B/380A/380AL', group:'车外电显', desc:'双行绿色/琥珀点阵屏：车次 + 滚动区间，并轮播车型车次（1024×256）',
    w:1024, h:256,
    defaults:{ train:'D302', carriage:'', modelZh:'和谐号380', modelEn:'CRH380',
      modelZhSeconds:'2.5', modelEnSeconds:'2.5',
      zh:'上海虹桥—南京南', en:'Shanghaihongqiao—Nanjingnan',
      zhSeconds:'3', enSeconds:'5', autoEn:true },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'modelZh', label:'中文车型车次', type:'text', placeholder:'和谐号380'},
      {key:'modelEn', label:'英文车型车次', type:'text', placeholder:'CRH380'},
      {key:'zh', label:'中文区间', type:'text', span:true},
      {key:'en', label:'英文区间', type:'text', span:true},
      {key:'zhSeconds', label:'中文区间时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文区间时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'modelZhSeconds', label:'中文车型时长（秒）', type:'number', min:0.1, max:120, step:0.1},
      {key:'modelEnSeconds', label:'英文车型时长（秒）', type:'number', min:0.1, max:120, step:0.1}
    ]
  },
  {
    id:'reference-two', name:'CRH3C/380B/380BL', group:'车外电显', desc:'黄色点阵双行屏：车次、车厢、时钟与滚动区间（768×360）',
    w:768, h:360,
    defaults:{ train:'G634', carriage:'7', clock:'12:25',
      zh:'上海虹桥站—北京南站', en:'Shanghaihongqiaozhan—Beijingnanzhan',
      zhSeconds:'5', enSeconds:'5', autoEn:true },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'clock', label:'起始时钟（HH:mm）', type:'text', placeholder:'12:25'},
      {key:'zh', label:'中文内容', type:'text', span:true},
      {key:'en', label:'英文内容', type:'text', span:true},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1}
    ]
  },
  {
    id:'cabin-bfz', name:'CR400BFZ速度定显', group:'车内电显', desc:'弧线速度环：车厢号、车次、时速、时钟与状态图标（1400×200）',
    w:1400, h:200,
    defaults:{ train:'G3136', carriage:'2', speed:'350', endSpeed:'', speedSeconds:'10', clock:'18:12', restroom:'blue' },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'speed', label:'起始时速（km/h）', type:'number', min:0, max:999, step:1},
      {key:'endSpeed', label:'结束时速（留空匀速）', type:'number', min:0, max:999, step:1},
      {key:'speedSeconds', label:'时速屏时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'clock', label:'起始时钟（HH:mm）', type:'text', placeholder:'18:12'},
      {key:'restroom', label:'卫生间图标', type:'select', options:RESTROOM_OPTIONS}
    ]
  },
  {
    id:'cabin-message', name:'CR400AFZ/S/X车内显示屏', group:'车内电显', desc:'车内中文/英文播报与温度、时钟显示（1400×200）',
    w:1400, h:200,
    defaults:{ train:'G3136', carriage:'15', zh:'欢迎乘坐本次列车！车次：{train}',
      en:'Welcome aboard this train! Train: {train}', zhSeconds:'5', enSeconds:'5',
      insideTemp:'25', outsideTemp:'27', clock:'11:59', restroom:'red', autoEn:false },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'zh', label:'中文播报（支持 {train}）', type:'textarea', span:true, rows:2},
      {key:'en', label:'英文播报（支持 {train}）', type:'textarea', span:true, rows:2},
      {key:'insideTemp', label:'车内温度（℃）', type:'number', min:-99, max:99, step:1},
      {key:'outsideTemp', label:'车外温度（℃）', type:'number', min:-99, max:99, step:1},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'clock', label:'起始时钟（HH:mm）', type:'text'},
      {key:'restroom', label:'卫生间图标', type:'select', options:RESTROOM_OPTIONS}
    ]
  },
  {
    id:'cabin-afz', name:'CR400AFZ速度定显', group:'车内电显', desc:'圆环速度定显：车厢号、时速、时钟与温度轮播（1400×200）',
    w:1400, h:200,
    defaults:{ train:'G842', carriage:'07', speed:'350', endSpeed:'', speedSeconds:'10', clock:'12:51', restroom:'green', insideTemp:'25', outsideTemp:'27' },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'speed', label:'起始时速（km/h）', type:'number', min:0, max:999, step:1},
      {key:'endSpeed', label:'结束时速（留空匀速）', type:'number', min:0, max:999, step:1},
      {key:'speedSeconds', label:'速度/温度时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'clock', label:'起始时钟（HH:mm）', type:'text'},
      {key:'insideTemp', label:'车内温度（℃）', type:'number', min:-99, max:99, step:1},
      {key:'outsideTemp', label:'车外温度（℃）', type:'number', min:-99, max:99, step:1},
      {key:'restroom', label:'卫生间图标', type:'select', options:RESTROOM_OPTIONS}
    ]
  },
  {
    id:'cabin-orange', name:'CR400标动系列车内显示屏', group:'车内电显', desc:'橙色点阵车内屏：车厢号 + 滚动欢迎语（1200×120）',
    w:1200, h:120,
    defaults:{ train:'G7', carriage:'7', zh:'欢迎乘坐复兴号动车组列车', en:'Welcome aboard Fuxing EMU',
      zhSeconds:'5', enSeconds:'5', autoEn:false },
    fields:[
      {key:'train', label:'车次', type:'text'},
      {key:'carriage', label:'车厢号', type:'text'},
      {key:'zh', label:'中文播报', type:'text', span:true},
      {key:'en', label:'英文播报', type:'text', span:true},
      {key:'zhSeconds', label:'中文时长（秒）', type:'number', min:1, max:120, step:1},
      {key:'enSeconds', label:'英文时长（秒）', type:'number', min:1, max:120, step:1}
    ]
  }
];

const states = {};
const players = {};
for (const t of TEMPLATES) states[t.id] = Object.assign({}, t.defaults);

let currentId = 'classic-blue';
let player = null;
let inputs = {};
let paused = false;
let debounceTimer = null;

function currentTemplate(){ return TEMPLATES.find(t => t.id === currentId); }

function configFor(def, s){
  const cfg = {};
  for (const f of def.fields){
    let v = s[f.key];
    if (f.key === 'forceScroll') cfg[f.key] = !!v;
    else if (/Seconds$/.test(f.key) || f.type === 'number'){
      const n = Number(v);
      cfg[f.key] = (v === '' || v === null || v === undefined || !isFinite(n)) ? (f.key === 'endSpeed' ? '' : 0) : n;
    } else cfg[f.key] = v;
  }
  // seconds need strings for some renderers? phaseAt uses Number() so numbers are fine.
  return cfg;
}

function mountFor(def, cfg){
  const host = document.getElementById('display-host');
  switch(def.id){
    case 'classic-blue': return window.TrainDisplay.mount(host, cfg);
    case 'cr400af': return window.RailAF.mount(host, cfg);
    case 'led': return window.RailTemplates.mount(host, window.CR_BUNDLE.ledSpec, cfg, window.RailSong);
    case 'coach-guide': return window.RailCoachGuide.mount(host, cfg);
    case 'reference-one': return window.RailReferenceOne.mount(host, cfg);
    case 'reference-two': return window.RailReferenceTwo.mount(host, cfg);
    case 'cabin-bfz': return window.RailCabin.bfz.mount(host, Object.assign({}, cfg, {cabinMode:'speed'}));
    case 'cabin-message': return window.RailCabin.bfz.mount(host, Object.assign({}, cfg, {cabinMode:'message'}));
    case 'cabin-afz': return window.RailCabin.afz.mount(host, cfg);
    case 'cabin-orange': return window.RailCabin.orange.mount(host, cfg);
  }
  throw new Error('unknown template ' + def.id);
}

function applyConfigSoon(immediate){
  clearTimeout(debounceTimer);
  const run = () => {
    if (!player) return;
    const def = currentTemplate();
    try { player.update(configFor(def, states[currentId])); } catch(e){ console.warn('update failed', e); }
  };
  if (immediate) run(); else debounceTimer = setTimeout(run, 60);
}

function mountCurrent(){
  if (player){ try { player.destroy(); } catch(e){} player = null; }
  const def = currentTemplate();
  const host = document.getElementById('display-host');
  host.innerHTML = '';
  host.style.setProperty('--screen-ratio', def.w + ' / ' + def.h);
  paused = false;
  document.getElementById('display-toggle').textContent = '暂停';
  try {
    player = mountFor(def, configFor(def, states[currentId]));
  } catch(e){
    console.error('mount failed', e);
    host.innerHTML = '<div style="color:#f88;padding:20px;font:13px sans-serif">模板渲染失败：' + String(e.message || e) + '</div>';
  }
}

function buildTemplateSelect(){
  const sel = document.getElementById('display-template');
  const groups = {};
  for (const t of TEMPLATES){ (groups[t.group] = groups[t.group] || []).push(t); }
  for (const [g, list] of Object.entries(groups)){
    const og = el('optgroup', {label:g});
    for (const t of list){ og.append(el('option', {value:t.id, text:t.name + ' · ' + t.group})); }
    sel.append(og);
  }
  sel.value = currentId;
  sel.addEventListener('change', () => {
    currentId = sel.value;
    buildFormForTemplate();
    mountCurrent();
  });
}

function buildFormForTemplate(){
  const def = currentTemplate();
  const s = states[currentId];
  const host = document.getElementById('display-form');
  inputs = R.buildForm(host, [{ title:'显示内容', fields:def.fields }], s, (key) => {
    if (key === 'zh' && s.autoEn){
      s.en = R.displayAutoEnglish(s.zh);
      if (inputs.en) inputs.en.value = s.en;
    }
    if (key === 'en' && inputs.zh){
      s.autoEn = (s.en || '') === R.displayAutoEnglish(s.zh || '');
    }
    applyConfigSoon();
  });
  document.getElementById('display-template-desc').textContent = def.desc;
}

function setBezel(on){
  const bez = document.getElementById('display-bezel');
  bez.classList.toggle('no-frame', !on);
  const cb = document.getElementById('display-bezel-toggle');
  cb.checked = on;
}

function init(){
  buildTemplateSelect();
  buildFormForTemplate();
  mountCurrent();
  setBezel(true);

  document.getElementById('display-toggle').addEventListener('click', () => {
    paused = !paused;
    if (player) player.setPaused(paused);
    document.getElementById('display-toggle').textContent = paused ? '继续' : '暂停';
  });
  document.getElementById('display-reset').addEventListener('click', () => {
    if (player){ player.reset(); if (paused){ player.setPaused(true); } }
  });
  document.getElementById('display-bezel-toggle').addEventListener('change', (e) => setBezel(e.target.checked));
  document.getElementById('display-fullscreen').addEventListener('click', () => {
    const stage = document.getElementById('display-stage');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.requestFullscreen) stage.requestFullscreen().catch(()=>{});
    else if (stage.webkitRequestFullscreen) stage.webkitRequestFullscreen();
  });
  document.getElementById('display-export').addEventListener('click', exportFrame);

  // if fonts arrive later, refresh players once
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => applyConfigSoon(true));
}

function exportFrame(){
  const host = document.getElementById('display-host');
  const svg = host.querySelector('svg');
  if (!svg) return;
  const def = currentTemplate();
  const scale = Math.max(1, Math.round(2160 / def.w));
  const vb = (svg.getAttribute('viewBox') || ('0 0 ' + def.w + ' ' + def.h)).trim().split(/[\s,]+/).map(Number);
  const w = (vb[2] || def.w), h = (vb[3] || def.h);
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(Math.round(w * scale)));
  clone.setAttribute('height', String(Math.round(h * scale)));
  clone.style.width = Math.round(w * scale) + 'px';
  clone.style.height = Math.round(h * scale) + 'px';
  const data = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([data], {type:'image/svg+xml;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.onload = () => {
    const out = document.createElement('canvas');
    out.width = Math.round(w * scale); out.height = Math.round(h * scale);
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(img, 0, 0, out.width, out.height);
    URL.revokeObjectURL(url);
    const s = states[currentId];
    R.canvasToPng(out, '列车屏显-' + def.name.replace(/[\\/:*?"<>|]/g,'_') + '-' + (s.train || 'frame') + '.png');
  };
  img.onerror = (e) => { console.warn('svg export failed', e); URL.revokeObjectURL(url); };
  img.src = url;
}

window.DisplayTool = { init, TEMPLATES, states, mountCurrent, applyConfigSoon, get player(){ return player; } };
})();
