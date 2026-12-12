import { downloadPresentationPNG, safeFilename, escapeHTML, showToast } from '../shared.js';

const COLORS=['#202B2A','#315C58','#B8793E','#D95B4B','#4778B8','#E2B94B','#8A5E9B','#FFFFFF'];
const makeFrame=()=>({id:'frame-'+Math.random().toString(36).slice(2),caption:'',background:'#fffefa',strokes:[]});
export function storyStudioMarkup(){return `
  <section class="story-studio">
    <div class="story-toolbar"><label>عنوان روایت<input id="story-title" maxlength="100" value="داستان تصویری من"/></label><div class="story-tools"><button data-story-tool="pen" class="is-active">قلم</button><button data-story-tool="eraser">پاک‌کن</button><button data-story-tool="line">خط</button><button data-story-tool="rect">مستطیل</button><button data-story-tool="ellipse">بیضی</button></div><label class="story-color-label">رنگ<input id="story-color" type="color" value="#315C58"/></label><label>اندازه<input id="story-size" type="range" min="1" max="24" value="5"/></label></div>
    <div class="story-actions"><button id="story-add-frame" class="small-button">افزودن قاب</button><button id="story-undo" class="small-button">واگردانی قاب فعال</button><button id="story-redo" class="small-button">ازنو</button><button id="story-export-png" class="small-button">خروجی PNG</button><button id="story-print" class="small-button">چاپ / PDF</button><span id="story-status" role="status">۲ تا ۶ قاب بساز و روایتت را شکل بده.</span></div>
    <div id="story-frames" class="story-frames"></div>
    <p class="help-text">هر قاب بوم مستقل دارد. عنوان یا جملهٔ کوتاه زیر قاب اختیاری است؛ می‌توانی روایتت را فقط با تصویر تعریف کنی.</p>
  </section>`;}

export function mountStoryStudio(root,initialData,callbacks={}){
  let frames=initialData?.frames?.length?initialData.frames: [makeFrame(),makeFrame(),makeFrame()];
  let activeFrame=0,tool='pen',color='#315C58',size=5,title=initialData?.title||'داستان تصویری من',redo=[];
  const setDirty=()=>callbacks.onDirty?.();
  const render=()=>{
    root.querySelector('#story-title').value=title;
    root.querySelector('#story-frames').innerHTML=frames.map((frame,index)=>`<article class="story-frame ${index===activeFrame?'is-active':''}" data-frame-card="${index}">
      <header><strong>قاب ${index+1}</strong><div><button data-frame-up="${index}" ${index===0?'disabled':''} aria-label="جابجایی قاب به قبل">↑</button><button data-frame-down="${index}" ${index===frames.length-1?'disabled':''} aria-label="جابجایی قاب به بعد">↓</button><button data-frame-delete="${index}" ${frames.length<=2?'disabled':''} aria-label="حذف قاب">×</button></div></header>
      <label class="frame-background">زمینه <input type="color" data-frame-bg="${index}" value="${frame.background||"#fffefa"}"/></label><canvas class="story-canvas" width="600" height="340" data-frame-canvas="${index}" aria-label="بوم قاب شماره ${index+1}"></canvas>
      <textarea data-frame-caption="${index}" maxlength="160" rows="2" placeholder="توضیح کوتاه یا گفت‌وگو (اختیاری)">${escapeHTML(frame.caption||'')}</textarea>
    </article>`).join('');
    frames.forEach((frame,index)=>drawFrame(index));
    root.querySelector('#story-status').textContent='قاب '+(activeFrame+1)+' از '+frames.length;
    root.querySelectorAll('.story-frame').forEach(card=>card.addEventListener('pointerdown',()=>{activeFrame=Number(card.dataset.frameCard);updateActive();}));
    root.querySelectorAll('[data-frame-caption]').forEach(input=>input.addEventListener('input',()=>{frames[Number(input.dataset.frameCaption)].caption=input.value;setDirty();}));
    root.querySelectorAll('[data-frame-bg]').forEach(input=>input.addEventListener('input',()=>{const i=Number(input.dataset.frameBg);frames[i].background=input.value;drawFrame(i);setDirty();}));
    root.querySelectorAll('[data-frame-canvas]').forEach(canvas=>bindCanvas(canvas));
  };
  function updateActive(){root.querySelectorAll('.story-frame').forEach((el,i)=>el.classList.toggle('is-active',i===activeFrame));root.querySelector('#story-status').textContent='قاب '+(activeFrame+1)+' از '+frames.length;}
  function drawFrame(index){
    const canvas=root.querySelector('[data-frame-canvas="'+index+'"]');if(!canvas)return;
    const ctx=canvas.getContext('2d');const frame=frames[index];
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle=frame.background||'#fffefa';ctx.fillRect(0,0,canvas.width,canvas.height);
    frame.strokes.forEach(stroke=>drawStroke(ctx,stroke));
  }
  function drawStroke(ctx,s){
    if(!s.points?.length)return;
    ctx.save();ctx.globalCompositeOperation=s.tool==='eraser'?'destination-out':'source-over';ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=s.size;ctx.lineCap='round';ctx.lineJoin='round';
    const p=s.points;ctx.beginPath();
    if(s.tool==='pen'||s.tool==='eraser'){ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke();}
    else if(s.tool==='line'){ctx.moveTo(p[0],p[1]);ctx.lineTo(p[2],p[3]);ctx.stroke();}
    else if(s.tool==='rect'){ctx.strokeRect(Math.min(p[0],p[2]),Math.min(p[1],p[3]),Math.abs(p[2]-p[0]),Math.abs(p[3]-p[1]));}
    else if(s.tool==='ellipse'){ctx.ellipse((p[0]+p[2])/2,(p[1]+p[3])/2,Math.abs(p[2]-p[0])/2,Math.abs(p[3]-p[1])/2,0,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }
  function bindCanvas(canvas){
    let current=null;
    const point=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};};
    canvas.addEventListener('pointerdown',e=>{
      e.preventDefault();activeFrame=Number(canvas.dataset.frameCanvas);updateActive();canvas.setPointerCapture(e.pointerId);
      const p=point(e);current={tool,color,size,points:[p.x,p.y]};redo=[];
    });
    canvas.addEventListener('pointermove',e=>{
      if(!current)return;const p=point(e);
      if(current.tool==='pen'||current.tool==='eraser')current.points.push(p.x,p.y);else current.points=[current.points[0],current.points[1],p.x,p.y];
      drawFrame(activeFrame);drawStroke(canvas.getContext('2d'),current);
    });
    const finish=()=>{if(!current)return;frames[activeFrame].strokes.push(current);current=null;drawFrame(activeFrame);setDirty();};
    canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);
  }
  root.querySelectorAll('[data-story-tool]').forEach(b=>b.addEventListener('click',()=>{tool=b.dataset.storyTool;root.querySelectorAll('[data-story-tool]').forEach(x=>x.classList.toggle('is-active',x===b));}));
  root.querySelector('#story-color').addEventListener('input',e=>color=e.target.value);
  root.querySelector('#story-size').addEventListener('input',e=>size=Number(e.target.value));
  root.querySelector('#story-title').addEventListener('input',e=>{title=e.target.value;setDirty();});
  root.querySelector('#story-add-frame').addEventListener('click',()=>{if(frames.length>=6){showToast('حداکثر ۶ قاب مجاز است.');return;}frames.push(makeFrame());activeFrame=frames.length-1;render();setDirty();});
  root.querySelector('#story-frames').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const i=Number(Object.values(b.dataset)[0]);
    if(b.dataset.frameDelete!==undefined&&frames.length>2){frames.splice(i,1);activeFrame=Math.min(activeFrame,frames.length-1);redo=redo.filter(item=>item.frameIndex!==i).map(item=>({...item,frameIndex:item.frameIndex>i?item.frameIndex-1:item.frameIndex}));}
    if(b.dataset.frameUp!==undefined&&i>0){[frames[i-1],frames[i]]=[frames[i],frames[i-1]];if(activeFrame===i)activeFrame=i-1;else if(activeFrame===i-1)activeFrame=i;}
    if(b.dataset.frameDown!==undefined&&i<frames.length-1){[frames[i+1],frames[i]]=[frames[i],frames[i+1]];if(activeFrame===i)activeFrame=i+1;else if(activeFrame===i+1)activeFrame=i;}
    render();setDirty();
  });
  root.querySelector('#story-undo').addEventListener('click',()=>{const f=frames[activeFrame];if(f.strokes.length){redo.push({frameIndex:activeFrame,stroke:f.strokes.pop()});drawFrame(activeFrame);setDirty();}});
  root.querySelector('#story-redo').addEventListener('click',()=>{const index=redo.findLastIndex(item=>item.frameIndex===activeFrame);if(index>=0){frames[activeFrame].strokes.push(redo.splice(index,1)[0].stroke);drawFrame(activeFrame);setDirty();}});
  root.querySelector('#story-export-png').addEventListener('click',exportPNG);
  root.querySelector('#story-print').addEventListener('click',printStory);
  async function exportPNG(){
    const studentName=callbacks.getStudentName?.();
    if(!studentName)return;
    const cols=frames.length>3?2:frames.length,rows=Math.ceil(frames.length/cols),cellW=600,cellH=390,gap=24;
    const out=document.createElement('canvas');out.width=cols*cellW+(cols+1)*gap;out.height=rows*cellH+(rows+1)*gap;
    const ctx=out.getContext('2d');ctx.fillStyle='#f6f3ed';ctx.fillRect(0,0,out.width,out.height);
    frames.forEach((frame,i)=>{const x=gap+(i%cols)*(cellW+gap),y=gap+Math.floor(i/cols)*(cellH+gap);ctx.fillStyle='#fffefa';ctx.fillRect(x,y,cellW,cellH);const source=root.querySelector('[data-frame-canvas="'+i+'"]');ctx.drawImage(source,x,y,cellW,340);ctx.fillStyle='#202b2a';ctx.font='16px Vazirmatn, Tahoma';ctx.direction='rtl';ctx.textAlign='right';ctx.fillText('قاب '+(i+1),x+cellW-12,y+360);ctx.font='14px Vazirmatn, Tahoma';ctx.fillText((frame.caption||'').slice(0,75),x+cellW-80,y+360);});
    await downloadPresentationPNG(out.toDataURL('image/png'),safeFilename(title+'-'+studentName)+'.png',title,studentName);
  }
  function printStory(){
    const studentName=callbacks.getStudentName?.();
    if(!studentName)return;
    const date=new Intl.DateTimeFormat('fa-IR',{dateStyle:'long'}).format(new Date());
    const html='<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapeHTML(title)+'</title><style>'+
      '@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:Vazirmatn,Tahoma,sans-serif;color:#202b2a;margin:0;background:#f1eee7}'+
      '.sheet{background:#fffefa;border:2px solid #d5c9b6;border-radius:18px;padding:24px;max-width:980px;margin:20px auto}'+
      '.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #315c58;padding-bottom:14px}'+
      '.brand{font-size:22px;font-weight:800}.sub{color:#8b765b;font-size:12px}.title{text-align:center;font-size:24px;margin:22px 0 6px}'+
      '.byline{text-align:center;color:#315c58;font-weight:700;margin-bottom:20px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}'+
      '.frame{border:1px solid #d5c9b6;padding:10px;border-radius:12px;break-inside:avoid}.frame img{width:100%;display:block;border-radius:7px}.caption{min-height:26px;margin:8px 0 0}'+
      '.rights{margin-top:22px;padding-top:12px;border-top:1px solid #d5c9b6;text-align:center;font-size:11px;font-weight:bold;color:#315c58}'+
      '@media print{body{background:white}.sheet{margin:0;border:1px solid #d5c9b6;max-width:none}.frame{break-inside:avoid}}'+
      '</style><div class="sheet"><header class="top"><div><div class="brand">کارگاه هنر</div><div class="sub">یادگیری، تجربه، آفرینش</div></div><div class="sub">'+date+'</div></header>'+
      '<h1 class="title">'+escapeHTML(title)+'</h1><div class="byline">آفریننده: '+escapeHTML(studentName)+'</div><div class="grid">'+
      frames.map((f,i)=>'<div class="frame"><img src="'+root.querySelector('[data-frame-canvas="'+i+'"]').toDataURL()+'"><p class="caption">'+escapeHTML(f.caption||'')+'</p></div>').join('')+
      '</div><p class="rights">حقوق مالکیت فکری پروژهٔ کارگاه هنر © ۱۴۰۵ ـ علی فروزنده هفشجانی</p></div><script>window.onload=()=>window.print()<\\/script></html>';
    const w=window.open('','_blank');if(!w){showToast('پنجرهٔ چاپ مسدود شد؛ اجازهٔ بازشدن پنجره را فعال کن.','error');return;}w.document.write(html);w.document.close();
  }
  render();
  return {getData:()=>({title,frames:frames.map(f=>({...f,strokes:f.strokes.map(s=>({...s,points:[...s.points]}))}))}),getTitle:()=>title,exportPNG,getThumbnail:()=>{const cv=root.querySelector('[data-frame-canvas="0"]');return cv?cv.toDataURL('image/webp',.55):null;},destroy(){}};
}
