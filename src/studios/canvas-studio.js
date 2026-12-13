import Konva from 'konva';
import { downloadPresentationPNG, safeFilename, showToast } from '../shared.js';

const TOOLSETS = {
  drawing: [['pen','قلم آزاد'],['eraser','پاک‌کن'],['line','خط مستقیم'],['rect','مستطیل'],['ellipse','بیضی'],['triangle','مثلث'],['select','انتخاب']],
  geometry: [['pen','خط آزاد'],['dot','نقطه'],['line','خط مستقیم'],['curve','خط منحنی'],['wave','خط موجی'],['spiral','مارپیچ'],['rect','مستطیل'],['ellipse','دایره'],['triangle','مثلث'],['symmetry','تقارن']],
  completion: [['select','انتخاب'],['pen','قلم'],['eraser','پاک‌کن'],['line','خط'],['rect','مستطیل'],['ellipse','بیضی'],['triangle','مثلث']]
};
const STARTERS = [
  {id:'blob',name:'لکهٔ خیال',hint:'لکه را به جانور، گیاه یا وسیله‌ای خیالی تبدیل کن.'},
  {id:'half-face',name:'نیمهٔ چهره',hint:'نیمهٔ دیگر را با ویژگی‌های تازه کامل کن.'},
  {id:'arches',name:'قوس‌های ناتمام',hint:'قوس‌ها را به منظره، بنا یا الگویی تازه تبدیل کن.'},
  {id:'dots',name:'نقطه‌های پراکنده',hint:'نقطه‌ها را به هم پیوند بده یا به تصویر تبدیل کن.'},
  {id:'zigzag',name:'خط شکسته',hint:'خط شکسته را ادامه بده و از آن یک فرم بساز.'},
  {id:'window',name:'پنجرهٔ باز',hint:'بیرون پنجره چه چیزی می‌تواند باشد؟'}
];

export function canvasStudioMarkup(studio) {
  const tools = TOOLSETS[studio] || TOOLSETS.drawing;
  return `
    <div class="studio-workspace">
      <aside class="studio-tools">
        <section class="tool-section"><h3>ابزار ترسیم</h3><div class="tool-grid">${tools.map(([id,label])=>`<button class="tool-choice ${id==='pen'?'is-active':''}" data-tool="${id}" aria-pressed="${id==='pen'}">${label}</button>`).join('')}</div></section>
        <section class="tool-section"><h3>تنظیم قلم</h3>
          <label class="field-label" for="tool-color">رنگ</label><input id="tool-color" type="color" value="#315C58" class="color-field"/>
          <div class="field-row"><label class="field-label" for="tool-size">ضخامت</label><output id="tool-size-value">6</output></div><input id="tool-size" type="range" min="1" max="40" value="6"/><div class="field-row"><label class="field-label" for="tool-opacity">شفافیت قلم</label><output id="tool-opacity-value">100٪</output></div><input id="tool-opacity" type="range" min="10" max="100" value="100"/><div class="field-row"><label class="field-label" for="tool-softness">نرمی لبه</label><output id="tool-softness-value">۰</output></div><input id="tool-softness" type="range" min="0" max="24" value="0"/><div class="recent-colors" id="recent-colors" aria-label="رنگ‌های اخیر"></div>
          <label class="check-line"><input id="tool-fill" type="checkbox"/> شکل توپر</label>
        </section>
        <section class="tool-section"><h3>لایه‌ها</h3><div class="layer-toolbar"><button id="layer-add" class="small-button">افزودن لایه</button><button id="layer-clear" class="small-button is-danger">پاک‌کردن لایه</button></div><div id="layers-list" class="layers-list"></div></section>
        <section class="tool-section"><h3>نمای بوم</h3><div class="button-pair"><button id="zoom-out" class="small-button">− بزرگ‌نمایی</button><button id="zoom-in" class="small-button">+ بزرگ‌نمایی</button></div><div class="button-pair"><button id="zoom-reset" class="small-button">اندازهٔ مناسب</button><button id="grid-toggle" class="small-button" aria-pressed="false">نمایش شبکه</button></div>
          <label class="field-label" for="paper-color">پس‌زمینه</label><input id="paper-color" type="color" value="#fffefa" class="color-field"/>
          <label class="check-line"><input id="paper-transparent" type="checkbox"/> پس‌زمینهٔ شفاف در خروجی</label>
        </section>
        ${studio==='geometry'?`<section class="tool-section"><h3>ساخت الگو</h3><label class="field-label" for="pattern-count">تعداد تکرار</label><input id="pattern-count" type="range" min="3" max="24" value="12"/><button id="pattern-radial" class="small-button is-wide">ساخت نقش شعاعی</button><button id="pattern-grid" class="small-button is-wide">ساخت شبکهٔ نقطه‌ای</button></section>`:''}
        ${studio==='completion'?`<section class="tool-section"><h3>نقطهٔ شروع</h3><div class="starter-list">${STARTERS.map(s=>`<button class="starter-choice" data-starter="${s.id}"><strong>${s.name}</strong><small>${s.hint}</small></button>`).join('')}</div></section>`:''}
      </aside>
      <section class="canvas-area">
        <div class="canvas-actions"><label class="title-field">عنوان اثر<input id="art-title" maxlength="100" value="${studio==='completion'?'ایدهٔ تازه':'اثر بدون عنوان'}"/></label><span id="canvas-status" role="status">آمادهٔ خلق</span><div class="action-group"><button id="history-undo" class="action-button">واگردانی</button><button id="history-redo" class="action-button">ازنو</button><button id="canvas-export" class="action-button action-primary">دریافت PNG</button><button id="canvas-save-copy" class="action-button">ذخیره نسخهٔ جداگانه</button></div></div>
        <div class="canvas-outer"><div id="konva-host" class="konva-host" role="img" aria-label="بوم ترسیم؛ برای کار با آن از ابزارهای نام‌گذاری‌شده استفاده کن."></div></div>
        <div class="canvas-foot"><span>میانبرها: Ctrl+Z واگردانی، Ctrl+Y ازنو، Delete حذف شیء انتخاب‌شده.</span><button id="canvas-new" class="text-button">شروع اثر تازه</button></div>
      </section>
    </div>`;
}

export function mountCanvasStudio(root, studio, initialData, callbacks = {}) {
  const host = root.querySelector('#konva-host');
  const W = 1000, H = 620;
  let stage, paperLayer, guideLayer, artLayers = [], activeLayer = 0;
  let tool = 'pen', color = '#315C58', size = 6, opacity = 1, softness = 0, filled = false, drawing = null, mirror = null, recentColors=['#315C58','#B8793E','#D95B4B','#4778B8'];
  let undoStack = [], redoStack = [], selectedNode = null, scale = 1, title = studio==='completion'?'ایدهٔ تازه':'اثر بدون عنوان';
  const notifyDirty = () => { callbacks.onDirty?.(); setStatus('تغییرات ذخیره نشده'); };
  const setStatus = value => { const el=root.querySelector('#canvas-status'); if(el) el.textContent=value; };
  const active = () => artLayers[activeLayer] || artLayers[0];
  const snapshot = () => {
    if (!stage) return;
    const tr = stage.findOne('.selection-transformer');
    tr?.destroy();
    const json = stage.toJSON();
    if (selectedNode && selectedNode.getStage()) attachTransformer(selectedNode);
    return JSON.stringify(json);
  };
  function remember() {
    const current=snapshot();
    if (!current) return;
    undoStack.push(current);
    if (undoStack.length>80) undoStack.shift();
    redoStack=[];
    updateHistoryButtons();
  }
  function updateHistoryButtons() {
    root.querySelector('#history-undo').disabled = undoStack.length===0;
    root.querySelector('#history-redo').disabled = redoStack.length===0;
  }
  function setStatusSafe() { updateHistoryButtons(); }
  function findLayers() {
    let layers=stage.getLayers();
    paperLayer=layers.find(l=>l.name()==='paper-layer');
    guideLayer=layers.find(l=>l.name()==='guide-layer');
    if(!paperLayer){
      paperLayer=new Konva.Layer({name:'paper-layer',listening:false});
      const oldPaper=stage.findOne('.paper');
      if(oldPaper){oldPaper.moveTo(paperLayer);oldPaper.listening(false);}
      else paperLayer.add(new Konva.Rect({x:0,y:0,width:W,height:H,fill:'#fffefa',name:'paper',listening:false}));
      stage.add(paperLayer);paperLayer.moveToBottom();
    }
    if(!guideLayer){
      guideLayer=new Konva.Layer({name:'guide-layer',listening:false});
      stage.add(guideLayer);guideLayer.moveToBottom();guideLayer.moveUp();
    }
    layers=stage.getLayers();
    artLayers=layers.filter(l=>l!==paperLayer&&l!==guideLayer);
    artLayers.forEach((item,index)=>{if(!item.name().startsWith('art-layer'))item.name('art-layer-'+(index+1));});
    if(!artLayers.length){const fresh=new Konva.Layer({name:'art-layer-1'});stage.add(fresh);artLayers=[fresh];}
    activeLayer=Math.max(0,artLayers.length-1);
  }
  let pointerHandlers = null;
  function attachEvents() {
    stage.off('pointerdown pointermove pointerup pointercancel');
    if(pointerHandlers) {
      host.removeEventListener('pointerdown', pointerHandlers.down);
      host.removeEventListener('pointermove', pointerHandlers.move);
      host.removeEventListener('pointerup', pointerHandlers.up);
      host.removeEventListener('pointercancel', pointerHandlers.cancel);
    }
    const updatePointer = event => {
      if(event.cancelable) event.preventDefault();
    };
    pointerHandlers = {
      down: event => {
        updatePointer(event);
        try { host.setPointerCapture(event.pointerId); } catch {}
        onPointerDown({evt:event, point:getCanvasPoint(event)});
      },
      move: event => { updatePointer(event); onPointerMove(event); },
      up: event => {
        updatePointer(event);
        onPointerUp();
        try { if(host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId); } catch {}
      },
      cancel: event => {
        updatePointer(event);
        onPointerUp();
        try { if(host.hasPointerCapture(event.pointerId)) host.releasePointerCapture(event.pointerId); } catch {}
      }
    };
    host.addEventListener('pointerdown', pointerHandlers.down, {passive:false});
    host.addEventListener('pointermove', pointerHandlers.move, {passive:false});
    host.addEventListener('pointerup', pointerHandlers.up, {passive:false});
    host.addEventListener('pointercancel', pointerHandlers.cancel, {passive:false});
    stage.on('click tap', event=>{
      if(tool==='select' && event.target!==stage && !['paper','grid'].includes(event.target.name())) {
        selectedNode=event.target;
        attachTransformer(selectedNode);
      }
    });
  }
  function attachTransformer(node) {
    if(!node || !node.getStage()) return;
    stage.find('.selection-transformer').forEach(t=>t.destroy());
    const owner=node.getLayer()||active();
    const tr=new Konva.Transformer({nodes:[node],name:'selection-transformer',rotateEnabled:true,keepRatio:false,enabledAnchors:['top-left','top-right','bottom-left','bottom-right','middle-left','middle-right','top-center','bottom-center'],anchorSize:12,borderStroke:'#B8793E',anchorStroke:'#315C58',anchorFill:'#FFFEFA'});
    owner.add(tr);
    node.draggable(true);
    node.off('dragstart dragend');
    node.on('dragstart',remember);
    node.on('dragend',notifyDirty);
    tr.on('transformstart',remember);
    tr.on('transformend',notifyDirty);
    owner.batchDraw();
  }
  function makeStage(json=null) {
    if(stage) stage.destroy();
    selectedNode=null;drawing=null;mirror=null;
    host.innerHTML='';
    if(json) {
      stage=Konva.Node.create(json,host);
      findLayers();
    } else {
      stage=new Konva.Stage({container:host,width:W,height:H});
      paperLayer=new Konva.Layer({name:'paper-layer',listening:false});
      paperLayer.add(new Konva.Rect({x:0,y:0,width:W,height:H,fill:'#fffefa',name:'paper',listening:false}));
      guideLayer=new Konva.Layer({name:'guide-layer',listening:false});
      guideLayer.visible(false);
      const first=new Konva.Layer({name:'art-layer-1'});
      stage.add(paperLayer,guideLayer,first);
      artLayers=[first]; activeLayer=0;
    }
    stage.scale({x:1,y:1});
    stage.size({width:W,height:H});
    applyScale();
    attachEvents();
    renderLayers();
    updateHistoryButtons();
  }
  function resizeView() {
    const available=Math.max(280,root.querySelector('.canvas-outer').clientWidth-24);
    scale=Math.min(1,available/W);
    applyScale();
  }
  function setTool(next) {
    tool=next;
    root.querySelectorAll('[data-tool]').forEach(button=>{
      const activeButton=button.dataset.tool===tool;
      button.classList.toggle('is-active',activeButton);
      button.setAttribute('aria-pressed',String(activeButton));
    });
    stage.container().style.cursor=tool==='select'?'default':'crosshair';
  }
  function getCanvasPoint(event) {
    if(!stage || !event) return null;
    stage.setPointersPositions(event);
    return stage.getRelativePointerPosition();
  }
  function onPointerDown(event) {
    if(event.evt?.pointerType==='mouse' && event.evt.button!==0) return;
    if(tool==='select' || active().getAttr('locked')) return;
    const p=event.point || getCanvasPoint(event.evt);
    if(!p) return;
    const x=p.x,y=p.y;
    remember();
    const common={stroke:color,strokeWidth:size,opacity,lineCap:'round',lineJoin:'round',fill:filled?color:undefined,shadowColor:color,shadowBlur:tool==='eraser'?0:softness,shadowOpacity:.35,shadowEnabled:softness>0,shadowForStrokeEnabled:true};
    if(tool==='dot') { drawing=new Konva.Circle({x,y,radius:Math.max(2,size/2),fill:color,opacity}); }
    else if(['pen','eraser','symmetry'].includes(tool)) {
      drawing=new Konva.Line({points:[x,y],...common,stroke:color,strokeWidth:size,globalCompositeOperation:tool==='eraser'?'destination-out':'source-over',tension:.25});
      active().add(drawing);
      if(tool==='symmetry') {
        mirror=new Konva.Line({points:[W-x,y],...common});
        active().add(mirror);
      }
    } else if(tool==='line') drawing=new Konva.Line({points:[x,y,x,y],...common});
    else if(tool==='rect') drawing=new Konva.Rect({x,y,width:0,height:0,...common});
    else if(tool==='ellipse') drawing=new Konva.Ellipse({x,y,radiusX:0,radiusY:0,...common});
    else if(tool==='triangle') drawing=new Konva.Line({points:[x,y,x,y,x,y],...common,closed:true,fill:filled?color:undefined,lineJoin:'round'});
    else if(tool==='curve' || tool==='wave' || tool==='spiral') {
      drawing=new Konva.Line({points:[x,y,x,y],...common,tension:tool==='wave'?.65:.45});
    }
    if(drawing) { drawing.setAttr('originX',x); drawing.setAttr('originY',y); if(!drawing.getParent()) active().add(drawing); active().batchDraw(); }
  }
  function onPointerMove(event) {
    if(!drawing || !stage) return;
    const p=getCanvasPoint(event); if(!p)return;
    const x=p.x,y=p.y,ox=drawing.getAttr('originX'),oy=drawing.getAttr('originY');
    if(drawing.className==='Line') {
      const points=drawing.points();
      if(tool==='triangle') {
        const left=Math.min(ox,x),right=Math.max(ox,x),top=Math.min(oy,y),bottom=Math.max(oy,y);
        drawing.points([(left+right)/2,top,left,bottom,right,bottom]);
      } else
      if(['pen','eraser','dot','symmetry'].includes(tool)) {
        drawing.points([...points,x,y]);
        if(mirror) mirror.points([...mirror.points(),W-x,y]);
      } else if(tool==='line') drawing.points([ox,oy,x,y]);
      else if(tool==='curve') drawing.points([ox,oy,(ox+x)/2,(oy+y)/2-55,x,y]);
      else if(tool==='wave'){
        const points=[];const distance=x-ox;const steps=Math.max(8,Math.min(60,Math.abs(Math.round(distance/10))));
        for(let i=0;i<=steps;i++){const t=i/steps;points.push(ox+distance*t,oy+Math.sin(t*Math.PI*4)*18+(y-oy)*t);}
        drawing.points(points);
      } else if(tool==='spiral'){
        const points=[];const radius=Math.max(12,Math.hypot(x-ox,y-oy));
        for(let i=0;i<150;i++){const t=i/149,a=t*Math.PI*5,r=radius*t;points.push(ox+Math.cos(a)*r,oy+Math.sin(a)*r);}
        drawing.points(points);
      }
    } else if(drawing.className==='Rect') drawing.setAttrs({x:Math.min(ox,x),y:Math.min(oy,y),width:Math.abs(x-ox),height:Math.abs(y-oy)});
    else if(drawing.className==='Ellipse') drawing.setAttrs({x:(ox+x)/2,y:(oy+y)/2,radiusX:Math.abs(x-ox)/2,radiusY:Math.abs(y-oy)/2});
    active().batchDraw();
  }
  function onPointerUp() {
    if(!drawing)return;
    if(tool==='triangle'){
      const pts=drawing.points();
      const width=Math.abs(pts[2]-pts[4]),height=Math.abs(pts[1]-pts[3]);
      if(width<4||height<4)drawing.destroy();
    }
    drawing=null;mirror=null;active().batchDraw();notifyDirty();
  }
  function renderLayers() {
    const list=root.querySelector('#layers-list'); if(!list)return;
    list.innerHTML=artLayers.map((item,index)=>`<div class="layer-item ${index===activeLayer?'is-active':''}">
      <button class="layer-name" data-layer-select="${index}" aria-pressed="${index===activeLayer}">${item.name()||'لایه '+(index+1)}</button>
      <button data-layer-visible="${index}" aria-label="تغییر نمایش لایه">${item.visible()?'نمایش':'پنهان'}</button>
      <button data-layer-lock="${index}" aria-label="قفل یا بازکردن لایه">${item.getAttr('locked')?'قفل':'باز'}</button>
      <button data-layer-up="${index}" aria-label="انتقال لایه به بالا" ${index===artLayers.length-1?'disabled':''}>↑</button>
      <button data-layer-rename="${index}" aria-label="تغییر نام لایه">…</button>
      <button data-layer-delete="${index}" aria-label="حذف لایه">×</button>
    </div>`).join('');
  }
  function renderRecentColors(){const target=root.querySelector('#recent-colors');if(target)target.innerHTML=recentColors.map(c=>'<button type="button" data-recent-color="'+c+'" title="'+c+'" style="background:'+c+'"></button>').join('');}
  function addLayer() {
    remember();
    const next=new Konva.Layer({name:'art-layer-'+(artLayers.length+1)});
    stage.add(next);artLayers.push(next);activeLayer=artLayers.length-1;
    renderLayers();notifyDirty();
  }
  function layerAction(event) {
    const button=event.target.closest('button');if(!button)return;
    const index=Number(Object.values(button.dataset)[0]);const item=artLayers[index];if(!item)return;
    remember();
    if(button.dataset.layerSelect!==undefined){activeLayer=index;selectedNode=null;stage.find('.selection-transformer').forEach(t=>t.destroy());}
    if(button.dataset.layerVisible!==undefined)item.visible(!item.visible());
    if(button.dataset.layerLock!==undefined){const locked=!item.getAttr('locked');item.setAttr('locked',locked);item.listening(!locked);}
    if(button.dataset.layerRename!==undefined){const name=prompt('نام لایه',item.name());if(name?.trim())item.name(name.trim());}
    if(button.dataset.layerDelete!==undefined){
      if(artLayers.length===1){showToast('حداقل یک لایه باید باقی بماند.');return;}
      if(!confirm('این لایه حذف شود؟'))return;
      item.destroy();artLayers.splice(index,1);activeLayer=Math.min(activeLayer,artLayers.length-1);
    }
    if(button.dataset.layerUp!==undefined && index<artLayers.length-1){item.moveToTop();artLayers.splice(index,1);artLayers.push(item);activeLayer=artLayers.length-1;}
    renderLayers();notifyDirty();
  }
  function addGrid() {
    guideLayer.destroyChildren();
    for(let x=0;x<=W;x+=40)guideLayer.add(new Konva.Line({points:[x,0,x,H],stroke:'#D9E1DA',strokeWidth:1,listening:false,name:'grid'}));
    for(let y=0;y<=H;y+=40)guideLayer.add(new Konva.Line({points:[0,y,W,y],stroke:'#D9E1DA',strokeWidth:1,listening:false,name:'grid'}));
    guideLayer.visible(root.querySelector('#grid-toggle').getAttribute('aria-pressed')==='true');
    guideLayer.batchDraw();
  }
  function addRadialPattern() {
    remember();
    const count=Number(root.querySelector('#pattern-count').value),cx=W/2,cy=H/2;
    for(let i=0;i<count;i++){
      const angle=Math.PI*2*i/count;
      const group=new Konva.Group({x:cx+Math.cos(angle)*115,y:cy+Math.sin(angle)*115,rotation:i*360/count});
      group.add(new Konva.Ellipse({x:0,y:0,radiusX:34,radiusY:12,stroke:color,strokeWidth:2,fill:filled?color:undefined}));
      group.add(new Konva.Circle({x:0,y:0,radius:4,fill:color}));
      active().add(group);
    }
    active().batchDraw();notifyDirty();
  }
  function addDotPattern() {
    remember();
    const count=Number(root.querySelector('#pattern-count').value);
    for(let row=0;row<Math.ceil(count/4);row++)for(let col=0;col<4;col++){
      if(row*4+col>=count)continue;
      active().add(new Konva.Circle({x:W/2-120+col*80,y:H/2-100+row*80,radius:5+(row+col)%3*3,fill:color}));
    }
    active().batchDraw();notifyDirty();
  }
  function addStarter(id) {
    remember();
    const cx=W/2,cy=H/2;
    const stroke='#B8793E';
    if(id==='blob') active().add(new Konva.Ellipse({x:cx,y:cy,radiusX:130,radiusY:80,rotation:-18,fill:'#E8EEE8',stroke,strokeWidth:4}));
    if(id==='half-face') active().add(new Konva.Arc({x:cx,y:cy,innerRadius:0,outerRadius:110,angle:180,rotation:90,stroke,strokeWidth:5}));
    if(id==='arches') for(let i=0;i<4;i++)active().add(new Konva.Arc({x:cx,y:cy+70-i*20,innerRadius:50+i*25,outerRadius:53+i*25,angle:180,rotation:180,stroke,strokeWidth:3}));
    if(id==='dots') for(let i=0;i<16;i++)active().add(new Konva.Circle({x:cx-140+(i%4)*90,y:cy-90+Math.floor(i/4)*60,radius:5+(i%3)*3,fill:stroke}));
    if(id==='zigzag') active().add(new Konva.Line({points:[cx-170,cy-40,cx-110,cy+35,cx-50,cy-40,cx+10,cy+35,cx+70,cy-40],stroke,strokeWidth:7,lineCap:'round',lineJoin:'round'}));
    if(id==='window') {active().add(new Konva.Rect({x:cx-110,y:cy-100,width:220,height:200,stroke,strokeWidth:7}));active().add(new Konva.Line({points:[cx,cy-100,cx,cy+100,cx-110,cy,cx+110,cy],stroke,strokeWidth:4}));}
    active().batchDraw();notifyDirty();
  }
  function removeSelected() {
    if(!selectedNode || selectedNode.name()==='paper')return;
    remember();stage.find('.selection-transformer').forEach(t=>t.destroy());selectedNode.destroy();selectedNode=null;stage.batchDraw();notifyDirty();
  }
  function bindControls() {
    root.querySelectorAll('[data-tool]').forEach(button=>button.addEventListener('click',()=>setTool(button.dataset.tool)));
    root.querySelector('#tool-color').addEventListener('input',e=>{color=e.target.value;recentColors=[color,...recentColors.filter(c=>c!==color)].slice(0,7);renderRecentColors();});
    root.querySelector('#tool-size').addEventListener('input',e=>{size=Number(e.target.value);root.querySelector('#tool-size-value').textContent=size;});
    root.querySelector('#tool-opacity').addEventListener('input',e=>{opacity=Number(e.target.value)/100;root.querySelector('#tool-opacity-value').textContent=e.target.value+'٪';});
    root.querySelector('#tool-softness').addEventListener('input',e=>{softness=Number(e.target.value);root.querySelector('#tool-softness-value').textContent=String(softness);});
    root.querySelector('#recent-colors').addEventListener('click',e=>{const b=e.target.closest('[data-recent-color]');if(!b)return;color=b.dataset.recentColor;root.querySelector('#tool-color').value=color;});
    root.querySelector('#tool-fill').addEventListener('change',e=>filled=e.target.checked);
    root.querySelector('#layer-add').addEventListener('click',addLayer);
    root.querySelector('#layers-list').addEventListener('click',layerAction);
    root.querySelector('#layer-clear').addEventListener('click',()=>{if(confirm('محتوای لایهٔ فعال پاک شود؟')){remember();active().destroyChildren();selectedNode=null;active().batchDraw();notifyDirty();}});
    root.querySelector('#paper-color').addEventListener('input',e=>{remember();paperLayer.findOne('.paper').fill(e.target.value);paperLayer.batchDraw();notifyDirty();});
    root.querySelector('#paper-transparent').addEventListener('change',e=>{remember();paperLayer.visible(!e.target.checked);notifyDirty();});
    root.querySelector('#zoom-in').addEventListener('click',()=>{scale=Math.min(1.5,scale+.1);applyScale();});
    root.querySelector('#zoom-out').addEventListener('click',()=>{scale=Math.max(.35,scale-.1);applyScale();});
    root.querySelector('#zoom-reset').addEventListener('click',()=>{scale=Math.min(1,(root.querySelector('.canvas-outer').clientWidth-24)/W);applyScale();});
    root.querySelector('#grid-toggle').addEventListener('click',e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(on));addGrid();});
    root.querySelector('#history-undo').addEventListener('click',undo);
    root.querySelector('#history-redo').addEventListener('click',redo);
    root.querySelector('#canvas-export').addEventListener('click',exportPNG);
    root.querySelector('#canvas-save-copy').addEventListener('click',()=>callbacks.onSaveCopy?.(getData(),title,getThumbnail()));
    root.querySelector('#canvas-new').addEventListener('click',()=>{if(confirm('اثر تازه‌ای آغاز شود؟ تغییرات ذخیره‌نشده از بین می‌روند.')){makeStage();undoStack=[];redoStack=[];remember();notifyDirty();}});
    root.querySelector('#art-title').addEventListener('input',e=>{title=e.target.value;callbacks.onTitle?.(title);notifyDirty();});
    root.querySelectorAll('[data-starter]').forEach(button=>button.addEventListener('click',()=>addStarter(button.dataset.starter)));
    root.querySelector('#pattern-radial')?.addEventListener('click',addRadialPattern);
    root.querySelector('#pattern-grid')?.addEventListener('click',addDotPattern);
    root.querySelectorAll('button[data-tool]').forEach(button=>button.setAttribute('type','button'));
    root.querySelectorAll('button').forEach(button=>button.setAttribute('type','button'));
  }
  function applyScale() {
    if(!stage) return;
    const safeScale=Math.max(.25,Math.min(1.5,scale));
    const viewWidth=Math.max(1,Math.round(W*safeScale));
    const viewHeight=Math.max(1,Math.round(H*safeScale));
    // Scale the Konva stage itself instead of CSS-transforming its canvas.
    // This keeps the visible canvas bounds, pointer coordinates and hit-testing
    // in the same coordinate system on touch screens and desktop browsers.
    stage.scale({x:safeScale,y:safeScale});
    stage.size({width:viewWidth,height:viewHeight});
    host.style.width=viewWidth+'px';
    host.style.height=viewHeight+'px';
    stage.batchDraw();
  }
  function undo() {
    if(!undoStack.length)return;
    const current=snapshot();if(current)redoStack.push(current);
    const previous=undoStack.pop();
    makeStage(JSON.parse(previous));selectedNode=null;setStatus('یک مرحله واگردانی شد');updateHistoryButtons();callbacks.onDirty?.();
  }
  function redo() {
    if(!redoStack.length)return;
    const current=snapshot();if(current)undoStack.push(current);
    const next=redoStack.pop();
    makeStage(JSON.parse(next));selectedNode=null;setStatus('تغییر دوباره اعمال شد');updateHistoryButtons();callbacks.onDirty?.();
  }
  async function exportPNG() {
    const studentName=callbacks.getStudentName?.();
    if(!studentName)return;
    const uri=withoutTransformer(()=>stage.toDataURL({pixelRatio:2,mimeType:'image/png'}));
    await downloadPresentationPNG(uri,safeFilename(title+'-'+studentName)+'.png',title,studentName);
  }
  function withoutTransformer(callback){
    const transformers=stage.find('.selection-transformer');transformers.forEach(node=>node.visible(false));stage.batchDraw();
    const result=callback();transformers.forEach(node=>node.visible(true));stage.batchDraw();return result;
  }
  function getThumbnail(){return withoutTransformer(()=>stage.toDataURL({pixelRatio:.25,mimeType:'image/png'}));}
  function getData() {
    return {stage:JSON.parse(snapshot()),title,studio,canvas:{width:W,height:H},version:2};
  }
  function loadData(data) {
    if(data?.stage)makeStage(data.stage);
    if(data?.title){title=data.title;root.querySelector('#art-title').value=title;}
    undoStack=[];redoStack=[];remember();setStatus('پروژهٔ ذخیره‌شده باز شد');
  }
  makeStage(initialData?.stage || null);
  const savedPaper=paperLayer?.findOne('.paper');if(savedPaper)root.querySelector('#paper-color').value=savedPaper.fill()||'#fffefa';root.querySelector('#paper-transparent').checked=!paperLayer.visible();
  if(initialData?.title){title=initialData.title;root.querySelector('#art-title').value=title;}
  addGrid();bindControls();renderRecentColors();resizeView();remember();
  const keyHandler=event=>{
    if(event.target.matches('input,textarea,select'))return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();event.shiftKey?redo():undo();}
    else if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){event.preventDefault();redo();}
    else if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();removeSelected();}
  };
  document.addEventListener('keydown',keyHandler);
  const resizeObserver=new ResizeObserver(resizeView);resizeObserver.observe(root.querySelector('.canvas-outer'));
  return {
    getData,
    getTitle:()=>title,
    setTitle:value=>{title=value;root.querySelector('#art-title').value=value;},
    exportPNG,
    getThumbnail,
    destroy:()=>{document.removeEventListener('keydown',keyHandler);resizeObserver.disconnect();stage?.destroy();}
  };
}
