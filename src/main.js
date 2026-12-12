import './styles.css';
import { artworkStore, makeRecord } from './storage.js';
import { downloadBlob, safeFilename, showToast, escapeHTML, formatDate } from './shared.js';
import { canvasStudioMarkup, mountCanvasStudio } from './studios/canvas-studio.js';
import { colorLabMarkup, mountColorLab } from './studios/color-lab.js';
import { storyStudioMarkup, mountStoryStudio } from './studios/story-studio.js';
import { craftStudioMarkup, mountCraftStudio } from './studios/craft-studio.js';

const STUDIOS=[
 {id:'drawing',icon:'✎',title:'استودیوی طراحی و نقاشی',description:'با قلم، رنگ، شکل و لایه‌ها ایده‌ات را به تصویر تبدیل کن.',kind:'canvas'},
 {id:'color',icon:'◉',title:'آزمایشگاه رنگ',description:'چرخهٔ رنگ، هارمونی، روشنایی و ساخت پالت را تجربه کن.',kind:'color'},
 {id:'geometry',icon:'⌁',title:'کارگاه خط و شکل',description:'با نقطه، خط، هندسه، تکرار، شبکه و تقارن ترکیب بساز.',kind:'canvas'},
 {id:'illustration',icon:'▤',title:'کارگاه تصویرسازی و روایت',description:'داستانت را در دو تا شش قاب مستقل روایت کن.',kind:'story'},
 {id:'completion',icon:'✧',title:'کارگاه تکمیل تصویر',description:'از لکه، خط یا فرم ناتمام شروع کن و چند پاسخ بساز.',kind:'canvas'},
 {id:'craft',icon:'✂',title:'کارگاه هنرهای دستی و ساخت',description:'با مواد ساده و در دسترس، یک اثر واقعی بساز.',kind:'craft'}
];
const app=document.querySelector('#app');
let currentStudio=null,currentModule=null,currentRecord=null,dirty=false,portfolioFilter='all',portfolioQuery='';

function shell(content){
 app.innerHTML=`
  <header class="topbar"><a href="#" class="brand" data-home><span class="brand-mark">ک</span><span><strong>کارگاه هنر</strong><small>یادگیری، تجربه، آفرینش</small></span></a><nav class="topnav"><button data-home>خانه</button><button data-portfolio>پوشهٔ آثار</button><button data-backup>پشتیبان‌گیری</button></nav></header>
  <main class="page-wrap">${content}</main><footer class="footer">کارگاه هنر <span>محیط تجربه و آفرینش هنری</span><span class="footer-note">داده‌ها به‌صورت محلی در همین مرورگر نگهداری می‌شوند.</span></footer>`;
 app.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();goHome();}));
 app.querySelectorAll('[data-portfolio]').forEach(b=>b.addEventListener('click',showPortfolio));
 app.querySelectorAll('[data-backup]').forEach(b=>b.addEventListener('click',backupAll));
}
function goHome(skipConfirm=false){
 if(dirty&&!skipConfirm&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره به خانه بازمی‌گردی؟'))return;
 disposeModule();currentStudio=null;currentRecord=null;dirty=false;
 shell(`
  <section class="hero"><div><p class="eyebrow">فضای تجربه و آفرینش</p><h1>ایده‌ات را به اثر تبدیل کن.</h1><p>یک استودیو انتخاب کن، ابزارها را امتحان کن و نتیجه را در پوشهٔ آثار همین دستگاه نگه دار.</p><div class="hero-actions"><button class="primary-button" data-portfolio>مشاهدهٔ آثار من</button><span>۶ فضای خلق و تجربه</span></div></div><div class="hero-art" aria-hidden="true"><span></span><i></i><b></b><em></em></div></section>
  <section class="section-head"><div><p class="eyebrow">شش فضای خلق</p><h2>از کجا شروع می‌کنی؟</h2></div><p>می‌توانی آزادانه تجربه کنی؛ در فعالیت‌های خلاق، یک پاسخ تصویری درست و یگانه وجود ندارد.</p></section>
  <section class="studio-grid">${STUDIOS.map(s=>`<button class="studio-card" data-open-studio="${s.id}"><span class="studio-icon">${s.icon}</span><strong>${s.title}</strong><span>${s.description}</span><i>ورود به استودیو ←</i></button>`).join('')}</section>
  <section class="note-strip"><strong>حفظ آثار:</strong> آثار روی همین مرورگر ذخیره می‌شوند و خودکار به دستگاه دیگری منتقل نمی‌شوند. از «پشتیبان‌گیری» فایل JSON بگیر و آن را در جای امن نگه دار.</section>
 `);
 app.querySelectorAll('[data-open-studio]').forEach(b=>b.addEventListener('click',()=>openStudio(b.dataset.openStudio)));
}
function disposeModule(){currentModule?.destroy?.();currentModule=null;}
function setDirty(){dirty=true;const el=document.querySelector('#studio-save-state');if(el)el.textContent='تغییرات ذخیره نشده';}
function openStudio(id,record=null){
 disposeModule();currentStudio=id;currentRecord=record;dirty=false;
 const meta=STUDIOS.find(s=>s.id===id);if(!meta){goHome();return;}
 const data=record?normalizeRecord(record):null;
 let body='';
 if(meta.kind==='canvas')body=canvasStudioMarkup(id);
 if(meta.kind==='color')body=colorLabMarkup();
 if(meta.kind==='story')body=data?.legacyCanvas?canvasStudioMarkup('drawing'):storyStudioMarkup();
 if(meta.kind==='craft')body=craftStudioMarkup();
 shell(`
  <div class="studio-heading"><button class="back-button" data-back>← بازگشت</button><div><p class="eyebrow">کارگاه هنر / استودیو</p><h1>${meta.title}</h1><p>${meta.description}</p></div><div class="studio-save-wrap"><span id="studio-save-state" role="status">آمادهٔ خلق</span><button id="studio-save" class="primary-button">ذخیرهٔ اثر</button></div></div>
  ${body}`);
 app.querySelector('[data-back]').addEventListener('click',leaveStudio);
 app.querySelector('#studio-save').addEventListener('click',saveCurrent);
 const root=app.querySelector('.page-wrap');
 const callbacks={onDirty:setDirty,onSaved:record=>{currentRecord=record;dirty=false;setSavedStatus('ذخیره شد');},onSaveCopy:(data,title,thumbnail)=>saveCopy(data,title,thumbnail)};
 if(meta.kind==='canvas')currentModule=mountCanvasStudio(root,id,data,callbacks);
 if(meta.kind==='color')currentModule=mountColorLab(root,data,callbacks);
 if(meta.kind==='story') {
  if(data?.legacyCanvas)currentModule=mountCanvasStudio(root,'drawing',data,callbacks);
  else currentModule=mountStoryStudio(root,data,callbacks);
 }
 if(meta.kind==='craft')currentModule=mountCraftStudio(root,data,callbacks);
 if(record)setSavedStatus('اثر ذخیره‌شده باز شد');
}
function setSavedStatus(message){dirty=false;const el=document.querySelector('#studio-save-state');if(el)el.textContent=message;}
function normalizeRecord(record){
 const d=record.data||{};
 if(['drawing','geometry','completion'].includes(record.studio))return {...d,stage:d.stage||d.konva||null,title:record.title,id:record.id,createdAt:record.createdAt};
 if(record.studio==='illustration'&&(d.konva||d.legacyCanvas))return {...d,stage:d.stage||d.konva,title:record.title,legacyCanvas:true,id:record.id,createdAt:record.createdAt};
 if(record.studio==='color')return {base:d.base||'#315C58',mode:d.mode||({analogous:'similar',complementary:'complementary',triadic:'triadic',mono:'mono'}[d.harmony]||'similar'),palette:d.palette||d.colors||[],name:record.title,id:record.id,createdAt:record.createdAt};
 if(record.studio==='craft'){
  const legacy=['collage','texture','paper-structure'];
  return {guideId:d.guideId||legacy[d.guide]||'collage',notes:d.notes||d.note||'',photo:d.photo||null,id:record.id,createdAt:record.createdAt};
 }
 return {...d,title:record.title,id:record.id,createdAt:record.createdAt};
}
function leaveStudio(){if(dirty&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره خارج می‌شوی؟'))return;goHome(true);}
async function saveCopy(data,title,thumbnail){
 try{if(currentStudio==='illustration'&&data.stage)data.legacyCanvas=true;const record=makeRecord({title:(title||'اثر هنری')+' ـ نسخهٔ جداگانه',studio:currentStudio,data,thumbnail});await artworkStore.save(record);currentRecord=record;setSavedStatus('نسخهٔ جداگانه ذخیره شد');showToast('نسخهٔ تازه به‌صورت مستقل ذخیره شد.','success');}
 catch(error){showToast(error.message||'ذخیرهٔ نسخه انجام نشد.','error');}
}
async function saveCurrent(){
 if(!currentModule)return;
 try{
  const data=currentModule.getData();
  if(currentStudio==='illustration'&&data.stage)data.legacyCanvas=true;
  const title=(currentModule.getTitle?.()||document.querySelector('#art-title')?.value||document.querySelector('#story-title')?.value||currentRecord?.title||STUDIOS.find(s=>s.id===currentStudio).title).trim();
  const record=makeRecord({id:currentRecord?.id,title,studio:currentStudio,data,createdAt:currentRecord?.createdAt,thumbnail:currentModule.getThumbnail?.()||currentRecord?.thumbnail||null});
  await artworkStore.save(record);currentRecord=record;currentModule.setRecord?.(record);setSavedStatus('ذخیره شد');showToast('اثر در همین مرورگر ذخیره شد.','success');
 }catch(error){showToast(error.message||'ذخیره‌سازی انجام نشد.','error');}
}
async function showPortfolio(){
 if(dirty&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره به پوشهٔ آثار بروی؟'))return;
 disposeModule();currentStudio=null;currentRecord=null;dirty=false;
 const items=(await artworkStore.all()).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
 shell(`
  <section class="portfolio-heading"><p class="eyebrow">فضای شخصی همین مرورگر</p><h1>پوشهٔ آثار</h1><p>پروژه‌ها، پالت‌ها، روایت‌ها و فعالیت‌های ساخته‌شده روی این دستگاه.</p><div class="portfolio-controls"><input id="portfolio-search" placeholder="جست‌وجوی عنوان اثر..." value="${escapeHTML(portfolioQuery)}"/><select id="portfolio-filter"><option value="all">همهٔ آثار</option>${STUDIOS.map(s=>`<option value="${s.id}" ${portfolioFilter===s.id?'selected':''}>${s.title}</option>`).join('')}</select><label class="small-button import-backup-label">بازیابی پشتیبان<input id="portfolio-import" type="file" accept="application/json,.json" hidden/></label></div></section>
  <section id="portfolio-grid" class="portfolio-grid"></section>`);
 const render=()=>{
  const filtered=items.filter(item=>(portfolioFilter==='all'||item.studio===portfolioFilter)&&item.title.toLowerCase().includes(portfolioQuery.toLowerCase()));
  app.querySelector('#portfolio-grid').innerHTML=filtered.length?filtered.map(item=>{
   const meta=STUDIOS.find(s=>s.id===item.studio),preview=item.thumbnail?`<img src="${item.thumbnail}" alt="پیش‌نمایش ${escapeHTML(item.title)}"/>`:item.studio==='color'?`<div class="mini-swatches">${(item.data.palette||item.data.colors||[]).map(c=>`<i style="background:${c}"></i>`).join('')}</div>`:meta?.icon||'✎';
   return `<article class="portfolio-card"><div class="portfolio-thumb">${preview}</div><div class="portfolio-info"><strong>${escapeHTML(item.title)}</strong><small>${meta?.title||item.studio} · ${formatDate(item.updatedAt)}</small></div><div class="portfolio-actions"><button data-item-open="${item.id}" class="small-button">بازکردن</button><button data-item-export="${item.id}" class="small-button">پشتیبان</button><button data-item-delete="${item.id}" class="text-button is-danger">حذف</button></div></article>`;
  }).join(''):'<div class="empty-state">اثری با این مشخصات پیدا نشد.</div>';
 };
 app.querySelector('#portfolio-search').addEventListener('input',e=>{portfolioQuery=e.target.value;render();});
 app.querySelector('#portfolio-filter').addEventListener('change',e=>{portfolioFilter=e.target.value;render();});
 app.querySelector('#portfolio-grid').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const id=b.dataset.itemOpen||b.dataset.itemDelete||b.dataset.itemExport;if(!id)return;
  const item=items.find(x=>x.id===id);if(!item)return;
  if(b.dataset.itemOpen!==undefined){openStudio(item.studio,item);return;}
  if(b.dataset.itemExport!==undefined){downloadBlob(new Blob([JSON.stringify({format:'art-workshop-backup',version:2,items:[item]},null,2)],{type:'application/json'}),safeFilename(item.title)+'.artwork.json');return;}
  if(b.dataset.itemDelete!==undefined&&confirm('این اثر برای همیشه از حافظهٔ همین مرورگر حذف شود؟')){await artworkStore.remove(id);items.splice(items.findIndex(x=>x.id===id),1);render();}
 });
 app.querySelector('#portfolio-import').addEventListener('change',importBackup);
 render();
}
async function backupAll(){
 try{if(dirty)await saveCurrent();const items=await artworkStore.all();const payload={format:'art-workshop-backup',version:2,exportedAt:new Date().toISOString(),items};downloadBlob(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),'art-workshop-backup-'+new Date().toISOString().slice(0,10)+'.json');showToast('نسخهٔ پشتیبان آماده شد.','success');}
 catch(error){showToast(error.message,'error');}
}
async function importBackup(event){
 const file=event.target.files?.[0];if(!file)return;
 try{
  if(file.size>30*1024*1024)throw new Error('حجم فایل پشتیبان بیش از ۳۰ مگابایت است.');
  const payload=JSON.parse(await file.text());
  if(payload.format!=='art-workshop-backup'||!Array.isArray(payload.items))throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  const allowed=new Set(STUDIOS.map(s=>s.id));
  const now=new Date().toISOString();\n  const records=payload.items.filter(item=>item&&typeof item.id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(item.id)&&allowed.has(item.studio)&&item.data&&typeof item.data==='object').map(item=>({...item,title:typeof item.title==='string'?item.title.slice(0,100):'اثر بازیابی‌شده',createdAt:item.createdAt||now,updatedAt:item.updatedAt||now,documentVersion:2}));
  if(!records.length)throw new Error('اثر قابل بازیابی در فایل پیدا نشد.');
  if(!confirm(records.length+' اثر به پوشهٔ فعلی اضافه یا به‌روزرسانی شود؟'))return;
  await artworkStore.saveMany(records);showToast(records.length+' اثر بازیابی شد.','success');showPortfolio();
 }catch(error){showToast(error.message||'بازیابی انجام نشد.','error');}
 finally{event.target.value='';}
}
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
goHome();
