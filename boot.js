/* 启动：载入字体与底图，初始化三个工具 */
(async function(){
  try {
    await window.Rail.loadFonts();
    await window.Rail.loadImages();
  } catch(e){ console.warn('assets load issue', e); }
  window.Rail.fillStationList();
  window.Rail.initTabs();
  try { window.TicketTool.init(); } catch(e){ console.error('ticket init', e); }
  try { window.PlaqueTool.init(); } catch(e){ console.error('plaque init', e); }
  try { window.DisplayTool.init(); } catch(e){ console.error('display init', e); }
  window.CR_READY = true;
  console.log('CR rail tools ready');
})();
