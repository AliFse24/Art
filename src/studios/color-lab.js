import { artworkStore, makeRecord } from '../storage.js';
import { downloadPresentationPNG, safeFilename, showToast, escapeHTML } from '../shared.js';

const hueColors=['#E53935','#EF6C00','#F9A825','#9E9D24','#43A047','#00897B','#00ACC1','#1E88E5','#3949AB','#5E35B1','#8E24AA','#D81B60'];
const hueNames=['قرمز','قرمز-نارنجی','نارنجی','زرد-نارنجی','زرد','زرد-سبز','سبز','آبی-سبز','آبی','آبی-بنفش','بنفش','قرمز-بنفش'];
const initialPalette=['#E53935','#F9A825','#43A047','#1E88E5','#8E24AA'];
function hexToRgb(hex){return {r:parseInt(hex.slice(1,3),16),g:parseInt(hex.slice(3,5),16),b:parseInt(hex.slice(5,7),16)};}
function rgbToHex({r,g,b}){return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('').toUpperCase();}
function rgbToHsl(hex){
  const {r:rr,g:gg,b:bb}=hexToRgb(hex);let r=rr/255,g=gg/255,b=bb/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b);let h=0,s=0,l=(max+min)/2;
  if(max!==min){const d=max-min;s=l>.5?d/(2-max-min):d/(max+min);switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;}
  return [h,s*100,l*100];
}
function hslToHex(h,s,l){
  h=((h%360)+360)%360;s=Math.max(0,Math.min(100,s))/100;l=Math.max(0,Math.min(100,l))/100;
  const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;const c=l-a*Math.max(-1,Math.min(k-3,Math.min(9-k,1)));return Math.round(255*c).toString(16).padStart(2,'0');};
  return '#'+f(0)+f(8)+f(4);
}
function harmonyColors(base,mode){
  const [h,s,l]=rgbToHsl(base);
  const hues={similar:[h-30,h,h+30,h+60],complementary:[h,h+180],triadic:[h,h+120,h+240],split:[h,h+150,h+210],mono:[h,h,h,h]}[mode]||[h,h+180];
  return hues.map((v,i)=>hslToHex(v,s,mode==='mono'?[25,43,61,79][i]:l));
}
function mixRGB(a,b){const x=hexToRgb(a),y=hexToRgb(b);return rgbToHex({r:(x.r+y.r)/2,g:(x.g+y.g)/2,b:(x.b+y.b)/2});}

export function colorLabMarkup(){
  return `
    <div class="color-studio">
      <section class="color-wheel-card"><div class="wheel-wrap"><div class="color-wheel-v2" role="img" aria-label="چرخهٔ دوازده‌گانهٔ رنگ"></div><div class="wheel-center">چرخهٔ<br/>رنگ</div></div><div><p class="eyebrow">آزمایشگاه رنگ</p><h2>رنگ‌ها را کشف کن؛ رابطه‌شان را ببین.</h2><p>رنگ پایه را انتخاب کن، هارمونی بساز و تفاوت روشنایی، دما و ترکیب نور را مشاهده کن.</p><div class="color-categories"><span><i class="primary-dot"></i> رنگ‌های اصلی سنتی: قرمز، زرد، آبی</span><span><i class="secondary-dot"></i> رنگ‌های فرعی: نارنجی، سبز، بنفش</span></div></div></section>
      <div class="color-grid">
        <section class="studio-card-panel"><div class="panel-heading"><h3>۱. چرخه و رنگ پایه</h3><span class="muted">انتخاب و مشاهده</span></div><div class="wheel-swatches" id="wheel-swatches">${hueColors.map((c,i)=>`<button data-wheel-color="${c}" title="${hueNames[i]}" aria-label="${hueNames[i]}" style="background:${c}"></button>`).join('')}</div><label class="field-label" for="base-color-v2">رنگ دلخواه</label><div class="color-input-row"><input id="base-color-v2" type="color" value="#315C58"/><code id="base-hex">#315C58</code><span id="temperature-label" class="temperature-pill">سنجش دما</span></div><p class="help-text" id="temperature-note">رنگ‌های گرم و سرد در یک طیف قرار می‌گیرند و بعضی رنگ‌ها بسته به همسایگی‌شان می‌توانند حس متفاوتی ایجاد کنند.</p></section>
        <section class="studio-card-panel"><div class="panel-heading"><h3>۲. هارمونی رنگ</h3><span class="muted">رنگ‌های هماهنگ</span></div><div class="harmony-buttons"><button data-harmony="similar" class="is-active">مشابه</button><button data-harmony="complementary">مکمل</button><button data-harmony="triadic">سه‌گانه</button><button data-harmony="split">مکمل شکسته</button><button data-harmony="mono">تک‌رنگ</button></div><div id="harmony-preview" class="harmony-preview"></div><p class="help-text" id="harmony-description">رنگ‌های مشابه در چرخه کنار یکدیگر قرار می‌گیرند.</p></section>
        <section class="studio-card-panel"><div class="panel-heading"><h3>۳. روشنایی و تیرگی</h3><span class="muted">طیف یک رنگ</span></div><label class="field-label" for="lightness-v2">تغییر روشنایی</label><input id="lightness-v2" type="range" min="-55" max="55" value="0"/><div id="lightness-strip" class="lightness-strip"></div><div class="lightness-labels"><span>تیره‌تر</span><span>رنگ پایه</span><span>روشن‌تر</span></div></section>
        <section class="studio-card-panel"><div class="panel-heading"><h3>۴. آزمایش ترکیب نور</h3><span class="muted">مدل دیجیتال RGB</span></div><div class="mix-controls"><label>رنگ اول<input id="mix-a" type="color" value="#E53935"/></label><span>+</span><label>رنگ دوم<input id="mix-b" type="color" value="#1E88E5"/></label></div><div class="mix-result"><span id="mix-result-swatch"></span><div><strong id="mix-result-hex">#8F3E8A</strong><small>میانگین سادهٔ کانال‌های نور RGB</small></div></div><p class="help-text">این شبیه‌سازی، میانگین عددی نورهای قرمز، سبز و آبی است؛ نتیجهٔ مخلوط‌کردن گواش یا رنگ‌دانه‌ها نیست.</p></section>
      </div>
      <section class="studio-card-panel palette-builder"><div class="panel-heading"><div><h3>۵. پالت شخصی من</h3><p class="help-text">رنگ‌ها را اضافه کن، حذف کن و ترتیبشان را تغییر بده.</p></div><div class="palette-actions"><button id="palette-from-harmony" class="small-button">افزودن هارمونی فعلی</button><button id="palette-export" class="small-button">خروجی کارت پالت</button></div></div><div id="editable-palette" class="editable-palette"></div><div class="palette-add-row"><label class="field-label" for="palette-new-color">رنگ تازه</label><input id="palette-new-color" type="color" value="#B8793E"/><input id="palette-name" maxlength="60" placeholder="نام پالت (مثلاً رنگ‌های پاییز)" value="پالت من"/><button id="palette-save" class="primary-button">ذخیرهٔ پالت</button></div></section>
      <section class="studio-card-panel"><div class="panel-heading"><h3>پالت‌های ذخیره‌شده</h3><span class="muted">فقط در همین مرورگر</span></div><div id="saved-palettes-v2" class="saved-palette-grid"></div></section>
      <p class="note-strip">یادآوری آموزشی: در نقاشی سنتی، قرمز، زرد و آبی معمولاً به‌عنوان رنگ‌های اصلی معرفی می‌شوند؛ در نمایشگرها از نور RGB استفاده می‌شود. نتیجهٔ ترکیب رنگ‌دانه‌ها به نوع رنگ و مقدار آن‌ها وابسته است.</p>
    </div>`;
}

export function mountColorLab(root, initialData, callbacks={}){
  let base=initialData?.base||'#315C58',mode=initialData?.mode||'similar',palette=initialData?.palette||[...initialPalette],paletteName=initialData?.name||'پالت من';
  const baseInput=root.querySelector('#base-color-v2');
  const setDirty=()=>callbacks.onDirty?.();
  const render=()=>{
    baseInput.value=base;root.querySelector('#base-hex').textContent=base.toUpperCase();
    const [h,s,l]=rgbToHsl(base);
    const warm=h<70||h>330, cool=h>160&&h<290;
    const label=warm?'گرم':cool?'سرد':'میانه';
    root.querySelector('#temperature-label').textContent=label;
    root.querySelector('#temperature-note').textContent=warm?'این رنگ در محدودهٔ گرم چرخه قرار دارد؛ قرمز، نارنجی و زرد نمونه‌های رایج‌اند.':cool?'این رنگ در محدودهٔ سرد چرخه قرار دارد؛ آبی، سبز و برخی بنفش‌ها نمونه‌های رایج‌اند.':'این رنگ نزدیک محدودهٔ میانی چرخه است؛ حس گرم یا سرد آن می‌تواند به رنگ‌های کناری وابسته باشد.';
    const colors=harmonyColors(base,mode);
    root.querySelector('#harmony-preview').innerHTML=colors.map(c=>`<button class="harmony-chip" data-copy-color="${c}" style="background:${c}" title="${c}" aria-label="رنگ ${c}"></button>`).join('');
    root.querySelectorAll('[data-harmony]').forEach(b=>b.classList.toggle('is-active',b.dataset.harmony===mode));
    const descriptions={similar:'رنگ‌های مشابه در چرخه کنار یکدیگر قرار می‌گیرند.',complementary:'دو رنگ مکمل در چرخه روبه‌روی یکدیگر قرار دارند.',triadic:'سه رنگ سه‌گانه با فاصلهٔ زاویه‌ای تقریباً برابر انتخاب می‌شوند.',split:'یک رنگ با دو همسایهٔ رنگ مکمل خود همراه می‌شود.',mono:'از یک فام، چند درجه روشنایی و تیرگی ساخته می‌شود.'};
    root.querySelector('#harmony-description').textContent=descriptions[mode];
    const offset=Number(root.querySelector('#lightness-v2').value);
    root.querySelector('#lightness-strip').innerHTML=[-45,-22,0,22,45].map(n=>`<span style="background:${hslToHex(h,s,l+n+offset)}"></span>`).join('');
    root.querySelector('#editable-palette').innerHTML=palette.length?palette.map((c,i)=>`<div class="editable-swatch"><span style="background:${c}"></span><code>${c}</code><div><button data-palette-up="${i}" aria-label="انتقال رنگ به قبل" ${i===0?'disabled':''}>↑</button><button data-palette-down="${i}" aria-label="انتقال رنگ به بعد" ${i===palette.length-1?'disabled':''}>↓</button><button data-palette-remove="${i}" aria-label="حذف رنگ">×</button></div></div>`).join(''):'<p class="empty-note">هنوز رنگی در پالت نیست.</p>';
    root.querySelector('#palette-name').value=paletteName;
  };
  const renderSaved=async()=>{
    const items=(await artworkStore.all()).filter(x=>x.studio==='color').sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
    root.querySelector('#saved-palettes-v2').innerHTML=items.length?items.map(item=>`<article class="saved-palette-card"><strong>${escapeHTML(item.title)}</strong><div class="saved-color-row">${(item.data.palette||item.data.colors||[]).map(c=>`<span style="background:${c}"></span>`).join('')}</div><div class="saved-card-actions"><button data-palette-open="${item.id}">بازکردن</button><button data-palette-delete="${item.id}">حذف</button></div></article>`).join(''):'<p class="empty-note">هنوز پالتی ذخیره نشده است.</p>';
  };
  root.querySelectorAll('[data-wheel-color]').forEach(b=>b.addEventListener('click',()=>{base=b.dataset.wheelColor;render();setDirty();}));
  baseInput.addEventListener('input',e=>{base=e.target.value;render();setDirty();});
  root.querySelectorAll('[data-harmony]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.harmony;render();setDirty();}));
  root.querySelector('#lightness-v2').addEventListener('input',render);
  root.querySelector('#mix-a').addEventListener('input',renderMix);
  root.querySelector('#mix-b').addEventListener('input',renderMix);
  function renderMix(){const c=mixRGB(root.querySelector('#mix-a').value,root.querySelector('#mix-b').value);root.querySelector('#mix-result-swatch').style.background=c;root.querySelector('#mix-result-hex').textContent=c;}
  root.querySelector('#palette-new-color').addEventListener('input',()=>{});
  root.querySelector('#palette-name').addEventListener('input',e=>{paletteName=e.target.value;setDirty();});
  root.querySelector('#harmony-preview').addEventListener('click',e=>{const b=e.target.closest('[data-copy-color]');if(!b)return;if(!palette.includes(b.dataset.copyColor)){palette.push(b.dataset.copyColor);render();setDirty();}});
  root.querySelector('#editable-palette').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const i=Number(Object.values(b.dataset)[0]);
    if(b.dataset.paletteRemove!==undefined)palette.splice(i,1);
    if(b.dataset.paletteUp!==undefined&&i>0)[palette[i-1],palette[i]]=[palette[i],palette[i-1]];
    if(b.dataset.paletteDown!==undefined&&i<palette.length-1)[palette[i+1],palette[i]]=[palette[i],palette[i+1]];
    render();setDirty();
  });
  root.querySelector('#palette-from-harmony').addEventListener('click',()=>{palette=[...new Set([...palette,...harmonyColors(base,mode)])];render();setDirty();});
  root.querySelector('#palette-new-color').addEventListener('change',e=>{if(!palette.includes(e.target.value))palette.push(e.target.value);render();setDirty();});
  root.querySelector('#palette-save').addEventListener('click',async()=>{
    try{const record=makeRecord({title:paletteName,studio:'color',data:{base,mode,palette:[...palette]}});await artworkStore.save(record);await renderSaved();callbacks.onSaved?.(record);showToast('پالت ذخیره شد.','success');}
    catch(error){showToast(error.message,'error');}
  });
  root.querySelector('#saved-palettes-v2').addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    const id=b.dataset.paletteOpen||b.dataset.paletteDelete;if(!id)return;
    if(b.dataset.paletteDelete){if(confirm('این پالت حذف شود؟')){await artworkStore.remove(id);renderSaved();}}
    else{const record=await artworkStore.get(id);if(record){base=record.data.base;mode=record.data.mode;palette=[...record.data.palette];paletteName=record.title;render();setDirty();}}
  });
  root.querySelector('#palette-export').addEventListener('click',()=>exportPalette());
  async function exportPalette(){
    const studentName=callbacks.getStudentName?.();if(!studentName)return;
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=420;const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fffefa';ctx.fillRect(0,0,1200,420);ctx.fillStyle='#202b2a';ctx.font='bold 34px Tahoma';ctx.fillText(paletteName||'پالت من',80,85);
    const width=Math.min(170,(1040-((palette.length-1)*12))/Math.max(1,palette.length));
    palette.forEach((c,i)=>{const x=80+i*(width+12);ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,130,width,180,18);ctx.fill();ctx.fillStyle='#202b2a';ctx.font='18px Arial';ctx.fillText(c,x,345);});
    await downloadPresentationPNG(canvas.toDataURL('image/png'),safeFilename(paletteName+'-'+studentName)+'.png',paletteName,studentName);
  }
  render();renderMix();renderSaved();
  return {getData:()=>({base,mode,palette:[...palette],name:paletteName}),getTitle:()=>paletteName,getThumbnail:()=>{const cv=document.createElement('canvas');cv.width=320;cv.height=100;const cx=cv.getContext('2d');palette.forEach((v,i)=>{cx.fillStyle=v;cx.fillRect(i*320/Math.max(1,palette.length),0,320/Math.max(1,palette.length),100);});return cv.toDataURL('image/webp',.6);},destroy(){}};
}
