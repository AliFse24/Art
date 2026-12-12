import Konva from 'konva';
import { artworkStore } from './storage.js';
import './styles.css';

const studios = [
  { id: 'drawing', icon: '✎', title: 'استودیوی طراحی و نقاشی', desc: 'با قلم، رنگ و شکل‌ها ایده‌ات را به تصویر تبدیل کن.' },
  { id: 'color', icon: '◉', title: 'آزمایشگاه رنگ', desc: 'رنگ‌ها را کشف کن، کنار هم بگذار و پالت بساز.' },
  { id: 'geometry', icon: '⌁', title: 'کارگاه خط و شکل', desc: 'با نقطه، خط، هندسه، تکرار و تقارن ترکیب بساز.' },
  { id: 'illustration', icon: '▤', title: 'کارگاه تصویرسازی و روایت', desc: 'ایده یا داستانت را در چند قاب تصویری روایت کن.' },
  { id: 'completion', icon: '✧', title: 'کارگاه تکمیل تصویر', desc: 'از یک فرم ساده شروع کن و مسیر تازه‌ای بساز.' },
  { id: 'craft', icon: '✂', title: 'کارگاه هنرهای دستی و ساخت', desc: 'با مواد ساده و در دسترس، چیزی واقعی بساز.' }
];

const craftGuides = [
  { title: 'کلاژ با کاغذهای رنگی', time: '۳۰ تا ۴۰ دقیقه', materials: 'کاغذ رنگی یا مجلهٔ باطلهٔ تمیز، کاغذ پایه، چسب ماتیکی، قیچی دانش‌آموزی', steps: ['یک موضوع انتخاب کن؛ مثلاً باغ، شهر یا جانور خیالی.', 'کاغذها را به شکل‌های ساده و متنوع ببر یا با دست جدا کن.', 'پیش از چسباندن، قطعه‌ها را روی کاغذ جابه‌جا کن تا ترکیب دلخواه پیدا شود.', 'قطعه‌ها را بچسبان و با خط یا نقطه جزئیات تازه اضافه کن.', 'برای اثرت یک عنوان انتخاب کن و توضیح بده چرا این ترکیب را ساختی.'], safety: 'از قیچی دانش‌آموزی استفاده کن. برش‌های دشوار را با کمک بزرگسال انجام بده.' },
  { title: 'نقش‌سازی با بافت', time: '۲۰ تا ۳۰ دقیقه', materials: 'کاغذ، مدادشمعی یا مداد، برگ پهن یا سطح برجستهٔ تمیز و بی‌خطر', steps: ['چند سطح با بافت متفاوت پیدا کن.', 'کاغذ را روی سطح قرار بده.', 'مدادشمعی را آرام و یک‌جهت روی کاغذ حرکت بده تا بافت نمایان شود.', 'چند بافت را کنار هم قرار بده و از آن‌ها یک تصویر تازه بساز.', 'بافت‌ها را از نظر زبری، نرمی و نظم با هم مقایسه کن.'], safety: 'از سطوح تمیز، خشک و بدون لبهٔ تیز استفاده کن؛ مواد ناشناس را لمس نکن.' },
  { title: 'سازهٔ کاغذی ایستاده', time: '۳۰ تا ۴۵ دقیقه', materials: 'مقوای نازک، کاغذ، خط‌کش، مداد، چسب ماتیکی و قیچی دانش‌آموزی', steps: ['موضوع سازه را انتخاب و یک طرح کوچک بکش.', 'برای پایه، یک نوار مقوایی را تا کن تا شکل ایستاده پیدا کند.', 'اجزای اصلی را جداگانه طراحی و برش بزن.', 'با شکاف‌های کوتاه یا چسب، اجزا را به پایه متصل کن.', 'سازه را روی سطح صاف قرار بده و در صورت نیاز تعادل آن را اصلاح کن.'], safety: 'از کاتر، تیغ و ابزار حرارتی استفاده نکن. برای برش‌های دشوار از بزرگسال کمک بگیر.' }
];

let currentStudio = null;
let stage = null;
let paperLayer = null;
let layer = null;
let artLayers = [];
let activeLayerIndex = 0;
let mirrorNode = null;
let selectedTool = 'pen';
let selectedColor = '#315C58';
let brushSize = 6;
let history = [];
let redoStack = [];
let currentTitle = 'اثر بدون عنوان';
let currentArtworkId = null;
let dirty = false;
let activeGuide = 0;
let storyFrames = 3;

const app = document.querySelector('#app');

function shell(content) {
  app.innerHTML = `
    <header class="topbar">
      <a class="brand" href="#" data-home><span class="brand-mark">ک</span><span><strong>کارگاه هنر</strong><small>یادگیری، تجربه، آفرینش</small></span></a>
      <nav class="topnav" aria-label="ناوبری اصلی">
        <button data-home>خانه</button><button data-portfolio>پوشهٔ آثار</button>
      </nav>
    </header>
    <main class="page-wrap">${content}</main>
    <footer class="footer">کارگاه هنر <span>محیط خلق و تجربهٔ هنری</span></footer>`;
  app.querySelectorAll('[data-home]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); goHome(); }));
  app.querySelectorAll('[data-portfolio]').forEach(el => el.addEventListener('click', showPortfolio));
}

function goHome() {
  disposeStage();
  currentStudio = null;
  shell(`
    <section class="hero">
      <div><p class="eyebrow">فضای تجربه و آفرینش</p><h1>ایده‌ات را به اثر تبدیل کن.</h1><p>یک استودیو انتخاب کن، ابزارها را امتحان کن و نتیجه را در پوشهٔ آثار همین دستگاه نگه دار.</p></div>
      <div class="hero-art" aria-hidden="true"><span></span><i></i><b></b><em></em></div>
    </section>
    <section class="section-head"><div><p class="eyebrow">شش فضای خلق</p><h2>از کجا شروع می‌کنی؟</h2></div><p>می‌توانی آزادانه تجربه کنی؛ یک پاسخ تصویری درست و یگانه وجود ندارد.</p></section>
    <section class="studio-grid">${studios.map(s => `
      <button class="studio-card" data-studio="${s.id}">
        <span class="studio-icon">${s.icon}</span><strong>${s.title}</strong><span>${s.desc}</span><i>ورود به استودیو ←</i>
      </button>`).join('')}</section>
    <section class="note-strip"><strong>یادآوری:</strong> آثار در حافظهٔ همین مرورگر ذخیره می‌شوند؛ با پاک‌کردن داده‌های مرورگر ممکن است از دست بروند. برای نگهداری مطمئن‌تر، از خروجی پروژه استفاده کن.</section>
  `);
  app.querySelectorAll('[data-studio]').forEach(el => el.addEventListener('click', () => openStudio(el.dataset.studio)));
}

function studioHeader(studio, subtitle) {
  return `
    <div class="studio-heading">
      <button class="back-button" data-back>← بازگشت</button>
      <div><p class="eyebrow">کارگاه هنر / استودیو</p><h1>${studio.title}</h1><p>${subtitle || studio.desc}</p></div>
      <button class="outline-button" data-save>ذخیرهٔ اثر</button>
    </div>`;
}

function openStudio(id) {
  disposeStage();
  currentStudio = id;
  currentTitle = studios.find(s => s.id === id)?.title || 'اثر هنری';
  currentArtworkId = null;
  dirty = false;
  const studio = studios.find(s => s.id === id);
  if (!studio) return goHome();
  let body = '';
  if (id === 'color') body = colorLabMarkup();
  else if (id === 'craft') body = craftMarkup();
  else body = canvasMarkup(id);
  shell(studioHeader(studio) + body);
  app.querySelector('[data-back]').addEventListener('click', confirmExit);
  app.querySelector('[data-save]').addEventListener('click', saveCurrent);
  if (id === 'color') initColorLab();
  else if (id === 'craft') initCraft();
  else initCanvasStudio(id);
}

function canvasMarkup(id) {
  const toolbar = id === 'drawing'
    ? [['pen','قلم'],['eraser','پاک‌کن'],['line','خط'],['rect','مستطیل'],['ellipse','بیضی'],['triangle','مثلث'],['select','انتخاب']]
    : id === 'geometry'
    ? [['pen','خط آزاد'],['dot','نقطه'],['line','خط'],['rect','مستطیل'],['ellipse','دایره'],['triangle','مثلث'],['symmetry','تقارن']]
    : [['select','انتخاب'],['pen','قلم'],['line','خط'],['rect','قاب'],['ellipse','بیضی'],['triangle','شکل']];
  return `
    <section class="workspace">
      <aside class="tool-panel">
        <div class="panel-title">ابزارها</div>
        <div class="tool-list">${toolbar.map(([tool,label]) => `<button class="tool-button ${tool==='pen'?'active':''}" data-tool="${tool}">${label}</button>`).join('')}</div>
        <label class="control-label">رنگ قلم</label><input id="brush-color" class="color-input" type="color" value="${selectedColor}" /><label class="control-label">رنگ پس‌زمینه</label><input id="paper-color" class="color-input" type="color" value="#fffefa" /><button id="toggle-paper" class="soft-button">نمایش / شفافیت پس‌زمینه</button>
        <label class="control-label" for="brush-size">اندازهٔ قلم <output id="size-value">${brushSize}</output></label>
        <input id="brush-size" type="range" min="1" max="36" value="${brushSize}" />
        <div class="panel-actions"><button id="undo">واگردانی</button><button id="redo">ازنو</button><button id="clear-canvas" class="danger-soft">پاک‌کردن لایه</button></div><div class="layers-panel"><div class="layers-head"><strong>لایه‌ها</strong><button id="add-layer" class="soft-button">+ لایه</button></div><div id="layer-list"></div></div>
        ${id==='illustration' ? `<label class="control-label" for="frame-count">تعداد قاب‌ها</label><select id="frame-count"><option>2</option><option selected>3</option><option>4</option><option>5</option><option>6</option></select><button id="add-story-frame" class="soft-button">ساخت چیدمان قاب‌ها</button>` : ''}
        ${id==='completion' ? `<div class="prompt-box"><strong>شروع خلاقانه</strong><p>یک شکل ساده انتخاب کن و آن را به چیزی تبدیل کن که دیگران انتظارش را ندارند.</p><button id="add-starter" class="soft-button">افزودن فرم آغازین</button></div>` : ''}
        ${id==='geometry' ? `<div class="prompt-box"><strong>آزمایش تقارن</strong><p>یک فرم بساز و ببین با تکرار یا آینه‌سازی چه ترکیب تازه‌ای شکل می‌گیرد.</p><button id="make-pattern" class="soft-button">ساخت نقش شعاعی</button></div>` : ''}
      </aside>
      <section class="canvas-column">
        <div class="canvas-toolbar"><input id="art-title" value="${currentTitle}" aria-label="عنوان اثر" /><span id="save-state" role="status">تغییرات ذخیره نشده</span><button id="export-png" class="soft-button">دریافت PNG</button><button id="export-json" class="soft-button">پشتیبان پروژه</button><label class="soft-button import-label">بازیابی پروژه<input id="import-json" type="file" accept="application/json,.json" hidden /></label></div>
        <div class="canvas-frame"><div id="canvas-host" aria-label="بوم خلق اثر؛ ابزارهای اصلی از نوار کناری در دسترس‌اند"></div></div>
        <p class="canvas-hint">برای شروع روی بوم بکش یا یکی از شکل‌ها را انتخاب کن. اثر را می‌توانی ذخیره یا به‌صورت تصویر دریافت کنی.</p>
      </section>
    </section>`;
}

function colorLabMarkup() {
  return `
    <section class="color-lab">
      <div class="color-intro"><div class="color-wheel" aria-label="چرخهٔ رنگ دوازده بخشی"></div><div><h2>رنگ‌ها چه رابطه‌ای با هم دارند؟</h2><p>رنگ پایه را انتخاب کن و تغییرات هارمونی، روشنایی و دمای رنگ را مشاهده کن.</p></div></div>
      <div class="color-panels">
        <article class="panel-card"><h3>رنگ پایه</h3><input id="base-color" type="color" value="#315C58" class="large-color"/><p class="muted">رنگ انتخابی: <code id="hex-value">#315C58</code></p><div class="harmony-list"><button data-harmony="analogous" class="active">مشابه</button><button data-harmony="complementary">مکمل</button><button data-harmony="triadic">سه‌گانه</button><button data-harmony="mono">تک‌رنگ</button></div><div id="palette-preview" class="palette-preview"></div><button id="save-palette" class="primary-button">ذخیرهٔ این پالت</button></article>
        <article class="panel-card"><h3>روشنایی و تیرگی</h3><label for="lightness">روشن‌تر / تیره‌تر</label><input id="lightness" type="range" min="-60" max="60" value="0"/><div id="lightness-preview" class="lightness-preview"></div><h3>دمای رنگ</h3><div class="temperature-row"><div><span class="warm-swatch"></span><strong>گرم</strong><small>مانند قرمز، نارنجی و زرد</small></div><div><span class="cool-swatch"></span><strong>سرد</strong><small>مانند آبی، سبز و بنفش</small></div></div></article>
      </div>
      <p class="note-strip">نکتهٔ علمی: نمایشگر با نورهای RGB کار می‌کند. ترکیب نور دیجیتال دقیقاً مانند ترکیب رنگ‌دانه‌های فیزیکی نیست؛ برای تجربهٔ واقعی ترکیب رنگ، از رنگ‌های آموزشی و کاغذ استفاده کن.</p>
      <div class="panel-card"><h3>پالت‌های ذخیره‌شده</h3><div id="saved-palettes" class="saved-palettes">هنوز پالتی ذخیره نشده است.</div></div>
    </section>`;
}

function craftMarkup() {
  return `
    <section class="craft-layout">
      <div class="craft-sidebar"><p class="eyebrow">راهنمای ساخت</p><h2>با مواد ساده خلق کن.</h2><p>یکی از فعالیت‌ها را انتخاب کن. مراحل و نکات ایمنی در کنار آن نمایش داده می‌شود.</p><div id="craft-list" class="craft-list">${craftGuides.map((g,i)=>`<button data-guide="${i}" class="${i===0?'active':''}"><strong>${g.title}</strong><small>${g.time}</small></button>`).join('')}</div></div>
      <article id="craft-detail" class="craft-detail"></article>
    </section>`;
}

function disposeStage() {
  if (stage) stage.destroy();
  stage = null;
  layer = null;
  paperLayer = null;
  artLayers = [];
  activeLayerIndex = 0;
  mirrorNode = null;
  history = [];
  redoStack = [];
}

function initCanvasStudio(id) {
  selectedTool = 'pen';
  const host = document.getElementById('canvas-host');
  const width = Math.max(320, host.clientWidth || 900);
  const height = Math.max(340, Math.min(620, Math.round(width * 0.62)));
  stage = new Konva.Stage({ container: host, width, height });
  paperLayer = new Konva.Layer({ listening:false });
  paperLayer.add(new Konva.Rect({x:0,y:0,width,height,fill:'#fffefa',listening:false,name:'paper'}));
  layer = new Konva.Layer({name:'لایه ۱'});
  artLayers = [layer]; activeLayerIndex = 0;
  stage.add(paperLayer);
  stage.add(layer);
  renderLayerList();
  pushHistory();
  stage.on('mousedown touchstart', onPointerDown);
  stage.on('mousemove touchmove', onMove);
  stage.on('mouseup touchend', onPointerUp);
  stage.on('click tap', event => {
    if (selectedTool === 'select' && event.target !== stage && event.target.name() !== 'paper') {
      selectNode(event.target);
    }
  });
  app.querySelectorAll('[data-tool]').forEach(btn => btn.addEventListener('click', () => {
    selectedTool = btn.dataset.tool;
    app.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b===btn));
    stage.container().style.cursor = selectedTool === 'select' ? 'default' : 'crosshair';
  }));
  document.getElementById('brush-color').addEventListener('input', e => selectedColor = e.target.value);\n  document.getElementById('paper-color').addEventListener('input', e => { const paper=paperLayer.findOne('.paper'); paper.fill(e.target.value); paperLayer.batchDraw(); markDirty(); });\n  document.getElementById('toggle-paper').addEventListener('click', () => { paperLayer.visible(!paperLayer.visible()); markDirty(); });
  document.getElementById('brush-size').addEventListener('input', e => {
    brushSize = Number(e.target.value);
    document.getElementById('size-value').textContent = brushSize;
  });
  document.getElementById('add-layer').addEventListener('click', addArtLayer);
  document.getElementById('layer-list').addEventListener('click', handleLayerAction);
  document.getElementById('undo').addEventListener('click', undo);
  document.getElementById('redo').addEventListener('click', redo);
  document.getElementById('clear-canvas').addEventListener('click', () => {
    if (confirm('تمام محتوای بوم پاک شود؟')) {
      remember(); layer.destroyChildren(); layer.draw(); markDirty();
    }
  });
  document.getElementById('export-png').addEventListener('click', exportPNG);\n  document.getElementById('export-json').addEventListener('click', exportProjectJSON);\n  document.getElementById('import-json').addEventListener('change', importProjectJSON);
  document.getElementById('art-title').addEventListener('input', e => { currentTitle = e.target.value; markDirty(); });
  if (id==='geometry') document.getElementById('make-pattern').addEventListener('click', makeRadialPattern);
  if (id==='completion') document.getElementById('add-starter').addEventListener('click', addStarter);
  if (id==='illustration') {
    document.getElementById('add-story-frame').addEventListener('click', makeStoryFrames);
    document.getElementById('frame-count').addEventListener('change', e => storyFrames = Number(e.target.value));
  }
}

let drawingNode = null;
function onPointerDown(e) {
  if (!stage || selectedTool === 'select' || layer?.getAttr('locked')) return;
  const pos = stage.getPointerPosition();
  if (!pos) return;
  remember();
  const common = { stroke:selectedColor, strokeWidth:brushSize, lineCap:'round', lineJoin:'round', draggable:false };
  if (selectedTool==='pen' || selectedTool==='eraser' || selectedTool==='dot' || selectedTool==='symmetry') {
    drawingNode = new Konva.Line({
      points:[pos.x,pos.y], ...common,
      stroke:selectedTool==='dot'?'#202B2A':selectedColor,
      strokeWidth:selectedTool==='dot'?Math.max(3,brushSize):brushSize,
      globalCompositeOperation:selectedTool==='eraser'?'destination-out':'source-over',
      tension:0.35
    });
  } else if (selectedTool==='line') {
    drawingNode = new Konva.Line({points:[pos.x,pos.y,pos.x,pos.y],...common});
  } else if (selectedTool==='rect') {
    drawingNode = new Konva.Rect({x:pos.x,y:pos.y,width:0,height:0,stroke:selectedColor,strokeWidth:brushSize});
  } else if (selectedTool==='ellipse') {
    drawingNode = new Konva.Ellipse({x:pos.x,y:pos.y,radiusX:0,radiusY:0,stroke:selectedColor,strokeWidth:brushSize});
  } else if (selectedTool==='triangle') {
    drawingNode = new Konva.RegularPolygon({x:pos.x,y:pos.y,sides:3,radius:2,rotation:-90,stroke:selectedColor,strokeWidth:brushSize});
  }
  if (drawingNode) {
    drawingNode.setAttr('startX',pos.x); drawingNode.setAttr('startY',pos.y);
    layer.add(drawingNode);\n    if (selectedTool==='symmetry') { mirrorNode = new Konva.Line({points:[stage.width()-pos.x,pos.y],stroke:selectedColor,strokeWidth:brushSize,lineCap:'round',lineJoin:'round',tension:.35}); layer.add(mirrorNode); }\n    layer.draw();
  }
}
function onPointerUp() {
  if (drawingNode) { drawingNode = null; mirrorNode = null; markDirty(); }
}
function onMove(e) {
  if (!drawingNode || !stage) return;
  const pos = stage.getPointerPosition();
  if (!pos) return;
  const sx=drawingNode.getAttr('startX'), sy=drawingNode.getAttr('startY');
  if (drawingNode.className==='Line') {
    const points=drawingNode.points();
    if (selectedTool==='pen'||selectedTool==='eraser'||selectedTool==='dot'||selectedTool==='symmetry') { drawingNode.points([...points,pos.x,pos.y]); if(mirrorNode) mirrorNode.points([...mirrorNode.points(),stage.width()-pos.x,pos.y]); }
    else drawingNode.points([sx,sy,pos.x,pos.y]);
  } else if (drawingNode.className==='Rect') {
    drawingNode.setAttrs({x:Math.min(sx,pos.x),y:Math.min(sy,pos.y),width:Math.abs(pos.x-sx),height:Math.abs(pos.y-sy)});
  } else if (drawingNode.className==='Ellipse') {
    drawingNode.setAttrs({x:(sx+pos.x)/2,y:(sy+pos.y)/2,radiusX:Math.abs(pos.x-sx)/2,radiusY:Math.abs(pos.y-sy)/2});
  } else if (drawingNode.className==='RegularPolygon') {
    drawingNode.radius(Math.max(4,Math.hypot(pos.x-sx,pos.y-sy)));
  }
  layer.batchDraw();
}

function selectNode(node) {
  if (!node || node.name()==='paper') return;
  const tr = layer.findOne('.selection-transformer');
  if (tr) tr.destroy();
  const transformer = new Konva.Transformer({nodes:[node],rotateEnabled:true,enabledAnchors:['top-left','top-right','bottom-left','bottom-right'],name:'selection-transformer'});
  layer.add(transformer); layer.draw();
  node.draggable(true);
  node.on('dragend transformend', markDirty);
}
function pushHistory() {
  if (!layer) return;
  history.push(layer.getChildren().map(node => node.clone({ listening:node.listening() })));
  if (history.length>60) history.shift();
  redoStack=[];
}
function remember() { pushHistory(); }
function restoreSnapshot(snapshot) {
  layer.destroyChildren();
  snapshot.forEach(node => layer.add(node.clone()));
  layer.draw();
}
function undo() {
  if (history.length<2) return;
  redoStack.push(layer.getChildren().map(node=>node.clone()));
  history.pop();
  restoreSnapshot(history[history.length-1]);
  markDirty();
}
function redo() {
  if (!redoStack.length) return;
  const snap=redoStack.pop();
  history.push(snap.map(node=>node.clone()));
  restoreSnapshot(snap);
  markDirty();
}
function markDirty() {
  dirty=true;
  const status=document.getElementById('save-state');
  if(status) status.textContent='تغییرات ذخیره نشده';
}
function resizeStage() {
  const host=document.getElementById('canvas-host');
  if (!host||!stage) return;
  const w=Math.max(320,host.clientWidth);
  const h=Math.max(340,Math.min(620,Math.round(w*.62)));
  stage.size({width:w,height:h});
  const paper=paperLayer?.findOne('.paper');
  if(paper) paper.size({width:w,height:h});
  paperLayer?.batchDraw();
  layer?.batchDraw();
}
function exportProjectJSON() {\n  if(!stage) return;\n  const payload={documentVersion:1,studio:currentStudio,title:currentTitle,createdAt:new Date().toISOString(),data:{konva:stage.toJSON()}};\n  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});\n  const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=safeFilename(currentTitle)+'.artwork.json'; a.click(); URL.revokeObjectURL(url);\n}\nasync function importProjectJSON(event) {\n  const file=event.target.files?.[0]; if(!file) return;\n  try { const payload=JSON.parse(await file.text());\n    if(payload.documentVersion!==1 || !payload.data?.konva || !['drawing','geometry','illustration','completion'].includes(payload.studio)) throw new Error('ساختار پروژه پشتیبانی نمی‌شود.');\n    const now=new Date().toISOString(); const record={id:crypto.randomUUID(),title:payload.title||'پروژهٔ بازیابی‌شده',studio:payload.studio,createdAt:now,updatedAt:now,documentVersion:1,data:payload.data};\n    await artworkStore.save(record); await openSavedArtwork(record.id);\n  } catch(error) { alert('بازیابی پروژه انجام نشد: '+error.message); }\n  event.target.value='';\n}\nfunction exportPNG() {
  if (!stage) return;
  const uri=stage.toDataURL({pixelRatio:2,mimeType:'image/png'});
  downloadData(uri, safeFilename(currentTitle)+'.png');
}
function downloadData(uri,name) {
  const a=document.createElement('a'); a.href=uri; a.download=name; a.click();
}
function safeFilename(value) { return (value||'artwork').trim().replace(/[^\p{L}\p{N}-]+/gu,'-').slice(0,60)||'artwork'; }
function makeRadialPattern() {
  remember();
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6, cx=stage.width()/2, cy=stage.height()/2;
    layer.add(new Konva.Ellipse({x:cx+Math.cos(angle)*70,y:cy+Math.sin(angle)*70,radiusX:25,radiusY:10,rotation:i*30,stroke:selectedColor,strokeWidth:2}));
  }
  layer.draw(); markDirty();
}
function addStarter() {
  remember();
  const cx=stage.width()/2,cy=stage.height()/2;
  layer.add(new Konva.Line({points:[cx-100,cy-50,cx-30,cy-100,cx+20,cy-15,cx+90,cy-65],stroke:selectedColor,strokeWidth:8,lineCap:'round',lineJoin:'round',tension:.4}));
  layer.add(new Konva.Ellipse({x:cx,y:cy+50,radiusX:75,radiusY:38,stroke:'#B8793E',strokeWidth:3}));
  layer.draw(); markDirty();
}
function makeStoryFrames() {
  remember();
  layer.destroyChildren();
  const w=stage.width(),h=stage.height(), gap=12, cols=storyFrames<=3?storyFrames:3, rows=Math.ceil(storyFrames/cols);
  const cellW=(w-gap*(cols+1))/cols, cellH=(h-gap*(rows+1))/rows;
  for(let i=0;i<storyFrames;i++){
    const col=i%cols,row=Math.floor(i/cols);
    layer.add(new Konva.Rect({x:gap+col*(cellW+gap),y:gap+row*(cellH+gap),width:cellW,height:cellH,fill:'#fffefa',stroke:'#68736E',strokeWidth:2}));
    layer.add(new Konva.Text({x:gap+col*(cellW+gap)+8,y:gap+row*(cellH+gap)+8,text:String(i+1),fontSize:14,fill:'#68736E'}));
  }
  layer.draw(); markDirty();
}

function hexToHsl(hex) {
  let r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b); let h,s,l=(max+min)/2;
  if(max===min) h=s=0; else {
    const d=max-min; s=l>.5?d/(2-max-min):d/(max+min);
    switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}
    h*=60;
  }
  return [h,s*100,l*100];
}
function hslToHex(h,s,l) {
  h=((h%360)+360)%360;s=Math.max(0,Math.min(100,s))/100;l=Math.max(0,Math.min(100,l))/100;
  const a=s*Math.min(l,1-l);
  const f=n=>{const k=(n+h/30)%12;const c=l-a*Math.max(-1,Math.min(k-3,Math.min(9-k,1)));return Math.round(255*c).toString(16).padStart(2,'0');};
  return '#'+f(0)+f(8)+f(4);
}
let currentHarmony='analogous';
function initColorLab() {
  const base=document.getElementById('base-color');
  const render=()=>{
    const hex=base.value.toUpperCase(),[h,s,l]=hexToHsl(hex);
    document.getElementById('hex-value').textContent=hex;
    let hues=[];
    if(currentHarmony==='analogous') hues=[h-30,h,h+30,h+60];
    if(currentHarmony==='complementary') hues=[h,h+180];
    if(currentHarmony==='triadic') hues=[h,h+120,h+240];
    if(currentHarmony==='mono') hues=[h,h,h,h];
    const colors=hues.map((v,i)=>hslToHex(v,s,currentHarmony==='mono'?[28,45,62,78][i]:l));
    document.getElementById('palette-preview').innerHTML=colors.map(c=>`<button class="palette-chip" title="${c}" style="background:${c}" data-color="${c}"></button>`).join('');
    document.getElementById('palette-preview').querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{base.value=b.dataset.color;render();}));
    const offset=Number(document.getElementById('lightness').value);
    document.getElementById('lightness-preview').innerHTML=[-45,-20,0,20,45].map(n=>`<span style="background:${hslToHex(h,s,l+n+offset)}"></span>`).join('');
  };
  base.addEventListener('input',render);
  document.getElementById('lightness').addEventListener('input',render);
  app.querySelectorAll('[data-harmony]').forEach(b=>b.addEventListener('click',()=>{currentHarmony=b.dataset.harmony;app.querySelectorAll('[data-harmony]').forEach(x=>x.classList.toggle('active',x===b));render();}));
  document.getElementById('save-palette').addEventListener('click',async()=>{
    const chips=[...document.querySelectorAll('#palette-preview [data-color]')].map(b=>b.dataset.color);
    await artworkStore.save({id:crypto.randomUUID(),title:'پالت '+new Date().toLocaleDateString('fa-IR'),studio:'color',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),documentVersion:1,data:{colors:chips,harmony:currentHarmony,base:base.value}});
    renderSavedPalettes(); alert('پالت در همین مرورگر ذخیره شد.');
  });
  render(); renderSavedPalettes();
}
async function renderSavedPalettes() {
  const target=document.getElementById('saved-palettes'); if(!target)return;
  const items=(await artworkStore.all()).filter(a=>a.studio==='color');
  target.innerHTML=items.length?items.map(item=>`<div class="saved-palette"><strong>${item.title}</strong><div>${item.data.colors.map(c=>`<span style="background:${c}"></span>`).join('')}</div></div>`).join(''):'هنوز پالتی ذخیره نشده است.';
}

function initCraft() {
  app.querySelectorAll('[data-guide]').forEach(b=>b.addEventListener('click',()=>{activeGuide=Number(b.dataset.guide);app.querySelectorAll('[data-guide]').forEach(x=>x.classList.toggle('active',x===b));renderCraftGuide();}));
  renderCraftGuide();
}
function renderCraftGuide() {
  const g=craftGuides[activeGuide],target=document.getElementById('craft-detail');
  target.innerHTML=`<p class="eyebrow">فعالیت پیشنهادی</p><h2>${g.title}</h2><div class="guide-meta"><span>زمان: ${g.time}</span><span>مواد: ${g.materials}</span></div><h3>مراحل انجام</h3><ol class="steps">${g.steps.map(s=>`<li>${s}</li>`).join('')}</ol><div class="safety-note"><strong>نکتهٔ ایمنی</strong><p>${g.safety}</p></div><label class="control-label" for="craft-reflection">ایده یا توضیح کوتاه دربارهٔ اثرت</label><textarea id="craft-reflection" rows="3" placeholder="چه چیزی ساختی؟ چه تصمیمی گرفتی؟"></textarea><button id="save-craft-note" class="primary-button">ذخیرهٔ یادداشت فعالیت</button>`;
  document.getElementById('save-craft-note').addEventListener('click',async()=>{
    const note=document.getElementById('craft-reflection').value.trim();
    await artworkStore.save({id:crypto.randomUUID(),title:g.title,studio:'craft',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),documentVersion:1,data:{guide:activeGuide,note}});
    alert('یادداشت فعالیت در همین مرورگر ذخیره شد.');
  });
}

async function saveCurrent() {
  if(currentStudio==='craft'||currentStudio==='color') return;
  if(!stage) return;
  const data=stage.toJSON();
  const now=new Date().toISOString();
  const record={id:currentArtworkId||crypto.randomUUID(),title:currentTitle||'اثر بدون عنوان',studio:currentStudio,createdAt:now,updatedAt:now,documentVersion:1,thumbnail:stage.toDataURL({pixelRatio:.35}),data:{konva:data}};
  await artworkStore.save(record);
  currentArtworkId=record.id; dirty=false;
  const state=document.getElementById('save-state'); if(state) state.textContent='ذخیره شد';
}
function confirmExit() {
  if(dirty && !confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره خارج می‌شوی؟')) return;
  goHome();
}
async function showPortfolio() {
  disposeStage();
  const items=(await artworkStore.all()).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  shell(`<section class="portfolio-head"><p class="eyebrow">فضای شخصی همین مرورگر</p><h1>پوشهٔ آثار</h1><p>آثار و پالت‌هایی که روی این دستگاه ذخیره کرده‌ای.</p></section><section class="portfolio-grid">${items.length?items.map(item=>`<article class="portfolio-card"><div class="portfolio-thumb">${item.thumbnail?`<img src="${item.thumbnail}" alt="پیش‌نمایش ${item.title}"/>`:item.studio==='color'?item.data.colors.map(c=>`<i style="background:${c}"></i>`).join(''):'✂'}</div><div><strong>${item.title}</strong><small>${item.studio} · ${new Date(item.updatedAt).toLocaleDateString('fa-IR')}</small></div><div class="portfolio-actions"><button data-open="${item.id}" class="soft-button">بازکردن</button><button data-delete="${item.id}" class="danger-text">حذف</button></div></article>`).join(''):'<div class="empty-state">هنوز اثری ذخیره نکرده‌ای. از یکی از استودیوها شروع کن.</div>'}</section>`);
  app.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openSavedArtwork(b.dataset.open)));
  app.querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',async()=>{if(confirm('این اثر از حافظهٔ همین مرورگر حذف شود؟')){await artworkStore.remove(b.dataset.delete);showPortfolio();}}));
}

goHome();

async function openSavedArtwork(id) {
  const item = await artworkStore.get(id);
  if (!item) return;
  if (item.studio === 'color') {
    openStudio('color');
    const base = document.getElementById('base-color');
    if (base && item.data.base) {
      base.value = item.data.base;
      base.dispatchEvent(new Event('input'));
    }
    const harmony = document.querySelector('[data-harmony="' + item.data.harmony + '"]');
    if (harmony) harmony.click();
    return;
  }
  if (item.studio === 'craft') {
    openStudio('craft');
    const guide = document.querySelector('[data-guide="' + item.data.guide + '"]');
    if (guide) guide.click();
    const note = document.getElementById('craft-reflection');
    if (note) note.value = item.data.note || '';
    return;
  }
  openStudio(item.studio);
  if (!item.data?.konva) return;
  const host = document.getElementById('canvas-host');
  if (stage) stage.destroy();
  host.innerHTML = '';
  stage = Konva.Node.create(item.data.konva, host);
  const layers = stage.getLayers();
  paperLayer = layers[0] || null;
  layer = layers[1] || null;
  stage.on('mousedown touchstart', onPointerDown);
  stage.on('mousemove touchmove', onMove);
  stage.on('mouseup touchend', onPointerUp);
  stage.on('click tap', event => {
    if (selectedTool === 'select' && event.target !== stage && event.target.name() !== 'paper') selectNode(event.target);
  });
  currentArtworkId = item.id;
  currentTitle = item.title;
  dirty = false;
  const title = document.getElementById('art-title');
  if (title) title.value = item.title;
  const status = document.getElementById('save-state');
  if (status) status.textContent = 'اثر ذخیره‌شده باز شد';
  const paperColor=document.getElementById('paper-color');
  const paperShape=paperLayer?.findOne('.paper');
  if(paperColor && paperShape) paperColor.value=paperShape.fill();
  resizeStage();
}

function addArtLayer() {
  const next = new Konva.Layer({name:'لایه ' + (artLayers.length + 1)});
  stage.add(next);
  artLayers.push(next);
  activeLayerIndex = artLayers.length - 1;
  layer = next;
  history=[]; redoStack=[]; pushHistory(); renderLayerList(); markDirty();
}
function renderLayerList() {
  const target=document.getElementById('layer-list');
  if(!target) return;
  target.innerHTML=artLayers.map((item,index)=>`<div class="layer-row ${index===activeLayerIndex?'active':''}">
    <button class="layer-select" data-layer-select="${index}">${item.name() || 'لایه '+(index+1)}</button>
    <button title="نمایش/پنهان" aria-label="نمایش یا پنهان کردن لایه" data-layer-visible="${index}">${item.visible()?'◉':'○'}</button>
    <button title="قفل/بازکردن" aria-label="قفل یا بازکردن لایه" data-layer-lock="${index}">${item.getAttr('locked')?'قفل':'باز'}</button>
    <button title="انتقال به بالا" aria-label="انتقال لایه به بالا" data-layer-up="${index}">↑</button>
    <button title="تغییر نام" aria-label="تغییر نام لایه" data-layer-rename="${index}">…</button>
    <button title="حذف لایه" aria-label="حذف لایه" data-layer-delete="${index}">×</button>
  </div>`).join('');
}
function handleLayerAction(event) {
  const b=event.target.closest('button'); if(!b) return;
  const idx=Number(Object.keys(b.dataset).map(k=>b.dataset[k])[0]);
  if(b.dataset.layerSelect!==undefined) {
    activeLayerIndex=idx; layer=artLayers[idx]; history=[]; redoStack=[]; pushHistory(); renderLayerList(); return;
  }
  if(b.dataset.layerVisible!==undefined) { const n=artLayers[idx]; n.visible(!n.visible()); n.draw(); renderLayerList(); markDirty(); return; }
  if(b.dataset.layerLock!==undefined) { const n=artLayers[idx], locked=!n.getAttr('locked'); n.setAttr('locked',locked); n.listening(!locked); renderLayerList(); markDirty(); return; }
  if(b.dataset.layerRename!==undefined) { const n=artLayers[idx], name=prompt('نام تازهٔ لایه',n.name()); if(name?.trim()){n.name(name.trim());renderLayerList();markDirty();} return; }
  if(b.dataset.layerDelete!==undefined) { if(artLayers.length===1){alert('حداقل یک لایه باید باقی بماند.');return;} if(confirm('این لایه حذف شود؟')){artLayers[idx].destroy();artLayers.splice(idx,1);activeLayerIndex=Math.min(activeLayerIndex,artLayers.length-1);layer=artLayers[activeLayerIndex];history=[];redoStack=[];pushHistory();renderLayerList();markDirty();} return; }
  if(b.dataset.layerUp!==undefined && idx<artLayers.length-1) { const n=artLayers[idx]; n.moveToTop(); artLayers.splice(idx,1); artLayers.push(n); activeLayerIndex=artLayers.length-1; layer=n; renderLayerList();markDirty(); }
}

window.addEventListener('resize', resizeStage, { passive:true });
