import { artworkStore, makeRecord } from '../storage.js';
import { readFileAsDataURL, showToast, escapeHTML } from '../shared.js';

const GUIDES=[
 {id:'collage',title:'کلاژ کاغذی',time:'۳۰ تا ۴۰ دقیقه',goal:'ساخت ترکیب‌بندی با شکل، رنگ و بافت کاغذ.',materials:['کاغذ رنگی یا مجلهٔ باطلهٔ تمیز','کاغذ پایه','چسب ماتیکی','قیچی دانش‌آموزی'],alternatives:['کاغذهای بسته‌بندی تمیز','چسب کاغذی در صورت نبود چسب ماتیکی'],steps:['موضوعی آزاد انتخاب کن؛ مانند باغ، شهر یا جانور خیالی.','کاغذها را به شکل‌های ساده و متنوع ببر یا با دست جدا کن.','قطعه‌ها را پیش از چسباندن جابه‌جا کن و چند ترکیب را امتحان کن.','قطعه‌ها را بچسبان و با خط یا نقطه جزئیات اضافه کن.','برای اثر عنوان بگذار و دربارهٔ انتخاب رنگ‌ها توضیح بده.'],safety:'از قیچی دانش‌آموزی استفاده کن. برش‌های دشوار را با کمک بزرگسال انجام بده.',supervision:'نظارت متناسب بزرگسال برای استفاده از قیچی'},
 {id:'texture',title:'چاپ بافت با مواد طبیعی',time:'۲۰ تا ۳۰ دقیقه',goal:'مشاهده و ثبت تفاوت بافت‌ها و ساخت ترکیب تصویری.',materials:['برگ پهن و تمیز','کاغذ','مدادشمعی یا مداد رنگی','سطح صاف و بدون لبهٔ تیز'],alternatives:['پارچهٔ بافت‌دار تمیز','مقوای موج‌دار و تمیز'],steps:['چند سطح با بافت متفاوت و بی‌خطر انتخاب کن.','کاغذ را روی سطح قرار بده و ثابت نگه دار.','مدادشمعی را آرام و یک‌جهت روی کاغذ حرکت بده.','چند بافت را کنار هم قرار بده و از آن‌ها تصویر تازه بساز.','بافت‌ها را از نظر نظم، زبری و نرمی مقایسه کن.'],safety:'از سطوح تمیز، خشک و بدون لبهٔ تیز استفاده کن. مواد ناشناس، کپک‌زده یا آلوده را لمس نکن.',supervision:'بدون ابزار خطرناک؛ انتخاب مواد با نظارت بزرگسال'},
 {id:'fold',title:'نقش‌سازی با تا و تقارن',time:'۲۰ تا ۳۰ دقیقه',goal:'کشف تقارن و ساخت نقش با تا کردن کاغذ.',materials:['کاغذ سبک','مداد','مداد رنگی','قیچی دانش‌آموزی'],alternatives:['کاغذ دفتر باطلهٔ تمیز','تا کردن بدون برش برای نسخهٔ ساده‌تر'],steps:['کاغذ را از وسط تا کن و خط تا را مشخص کن.','نیمی از یک فرم ساده را نزدیک خط تا بکش.','در صورت نیاز، فرم را با قیچی دانش‌آموزی جدا کن.','کاغذ را باز کن و تفاوت دو سوی نقش را ببین.','با رنگ و خط، نقش را به طرحی تازه تبدیل کن.'],safety:'قیچی باید مخصوص دانش‌آموز باشد. از برش‌های ریز و پیچیده پرهیز کن.',supervision:'نظارت متناسب بزرگسال برای استفاده از قیچی'},
 {id:'paper-structure',title:'سازهٔ ایستادهٔ کاغذی',time:'۳۰ تا ۴۵ دقیقه',goal:'تجربهٔ تعادل، پایه و اتصال در ساخت حجم ساده.',materials:['مقوای نازک','کاغذ','خط‌کش','مداد','چسب ماتیکی'],alternatives:['جعبهٔ مقوایی تمیز و سبک','نوارهای کاغذی تاخورده'],steps:['موضوع سازه را انتخاب و یک طرح کوچک بکش.','یک نوار مقوایی را تا کن تا پایه‌ای ایستاده بسازی.','اجزای اصلی را جداگانه طراحی کن.','با تا و چسب، اجزا را به پایه متصل کن.','سازه را روی سطح صاف بگذار و تعادل آن را اصلاح کن.'],safety:'از کاتر، تیغ، منگنه و ابزار حرارتی استفاده نکن. برش‌های دشوار را به بزرگسال بسپار.',supervision:'نظارت بزرگسال برای برش قطعات مقوا'},
 {id:'recycle',title:'ساخت با بسته‌بندی‌های بازیافتی',time:'۳۰ تا ۴۵ دقیقه',goal:'تبدیل مواد دورریختنی تمیز به یک شیء یا مجسمهٔ کوچک.',materials:['جعبه و مقوای تمیز و خشک','لولهٔ مقوایی دستمال کاغذی','کاغذ باطله','چسب ماتیکی','ماژیک یا مداد رنگی'],alternatives:['بسته‌بندی کاغذی تمیز','قطعه‌های مقوایی از جعبه‌های کوچک'],steps:['فقط بسته‌بندی‌های تمیز، خشک و بی‌بو را انتخاب کن.','سه یا چهار جزء اصلی سازه را طراحی کن.','قطعات را بدون چسب کنار هم بچین و شکل را بررسی کن.','با تا کردن و چسب ماتیکی، اجزا را متصل کن.','به سازه نام بده و توضیح بده کدام ماده را دوباره استفاده کردی.'],safety:'از قوطی فلزی، شیشه، بسته‌بندی مواد شوینده، مواد غذایی فاسد، باتری و قطعات تیز استفاده نکن.',supervision:'مواد اولیه باید پیش از فعالیت توسط بزرگسال بررسی شوند'},
 {id:'paper-volume',title:'حجم‌سازی با نوارهای کاغذی',time:'۲۵ تا ۳۵ دقیقه',goal:'ساخت فرم سه‌بعدی با خم‌کردن، حلقه‌کردن و اتصال کاغذ.',materials:['نوارهای کاغذی','مقوای پایه','چسب ماتیکی','مداد رنگی'],alternatives:['کاغذ روزنامهٔ تمیز','کاغذهای رنگی باطله'],steps:['نوارهای کاغذی هم‌اندازه آماده کن.','بعضی نوارها را حلقه و بعضی را موج‌دار یا تاخورده کن.','فرم‌ها را روی پایه بچین و ترکیب را تغییر بده.','نوارها را با چسب ماتیکی متصل کن.','از زاویه‌های مختلف به حجم نگاه کن و نامی برای آن انتخاب کن.'],safety:'از چسب حلال‌دار یا ابزار حرارتی استفاده نکن. نوارها را دور گردن یا انگشتان محکم نپیچ.',supervision:'نظارت عادی بزرگسال'}
];

export function craftStudioMarkup(){return `
 <section class="craft-studio-v2"><div class="craft-intro"><div><p class="eyebrow">کارگاه ساخت واقعی</p><h2>از ایده تا یک اثر ملموس</h2><p>راهنماها با مواد ساده و کم‌هزینه طراحی شده‌اند. جایگزین‌ها را ببین و فقط از مواد تمیز و ایمن استفاده کن.</p></div><div class="craft-mark" aria-hidden="true">✂</div></div>
 <div class="craft-layout-v2"><aside class="craft-catalog"><h3>فعالیت‌ها</h3><div id="craft-guide-list">${GUIDES.map((g,i)=>`<button data-guide-id="${g.id}" class="${i===0?'is-active':''}"><strong>${g.title}</strong><small>${g.time}</small></button>`).join('')}</div></aside><article id="craft-guide-detail" class="craft-guide-detail"></article></div></section>`;}

export function mountCraftStudio(root,initialData,callbacks={}){
 let guideId=initialData?.guideId||GUIDES[0].id,notes=initialData?.notes||'',photo=initialData?.photo||null,recordId=initialData?.id||null,createdAt=initialData?.createdAt||null;
 const setDirty=()=>callbacks.onDirty?.();
 const guide=()=>GUIDES.find(g=>g.id===guideId)||GUIDES[0];
 function render(){
  const g=guide();root.querySelectorAll('[data-guide-id]').forEach(b=>b.classList.toggle('is-active',b.dataset.guideId===guideId));
  root.querySelector('#craft-guide-detail').innerHTML=`
   <div class="guide-top"><div><p class="eyebrow">راهنمای فعالیت · زمان پیشنهادی ${g.time}</p><h2>${g.title}</h2><p>${g.goal}</p></div><span class="supervision-tag">${g.supervision}</span></div>
   <div class="guide-columns"><section><h3>مواد لازم</h3><ul>${g.materials.map(m=>`<li>${m}</li>`).join('')}</ul><h3>جایگزین‌های ساده</h3><ul>${g.alternatives.map(m=>`<li>${m}</li>`).join('')}</ul></section><section><h3>مراحل انجام</h3><ol class="guide-steps">${g.steps.map(s=>`<li>${s}</li>`).join('')}</ol></section></div>
   <div class="safety-box"><strong>نکتهٔ ایمنی</strong><p>${g.safety}</p></div>
   <section class="craft-reflection"><h3>ثبت تجربهٔ من</h3><label for="craft-notes">چه چیزی ساختی؟ چه تصمیمی گرفتی؟ دفعهٔ بعد چه چیزی را تغییر می‌دهی؟</label><textarea id="craft-notes" rows="4" maxlength="1200" placeholder="یادداشت کوتاه دربارهٔ فرایند ساخت...">${escapeHTML(notes)}</textarea><div class="photo-row"><label class="small-button photo-pick">افزودن عکس اثر<input id="craft-photo" type="file" accept="image/*" hidden/></label><button id="craft-remove-photo" class="text-button" ${photo?'':'disabled'}>حذف عکس</button><span class="help-text">عکس فقط در حافظهٔ همین مرورگر ذخیره می‌شود.</span></div><div id="craft-photo-preview">${photo?`<img src="${photo}" alt="پیش‌نمایش اثر ساخته‌شده"/>`:''}</div><div class="craft-actions"><button id="craft-save" class="primary-button">ذخیرهٔ فعالیت</button><button id="craft-print" class="small-button">چاپ راهنما / PDF</button></div></section>`;
  root.querySelector('#craft-notes').addEventListener('input',e=>{notes=e.target.value;setDirty();});
  root.querySelector('#craft-photo').addEventListener('change',handlePhoto);
  root.querySelector('#craft-remove-photo').addEventListener('click',()=>{photo=null;render();setDirty();});
  root.querySelector('#craft-save').addEventListener('click',save);
  root.querySelector('#craft-print').addEventListener('click',printGuide);
 }
 async function handlePhoto(event){
  const file=event.target.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')){showToast('فقط فایل تصویری انتخاب کن.','error');return;}
  if(file.size>12*1024*1024){showToast('حجم عکس باید کمتر از ۱۲ مگابایت باشد.','error');return;}
  try{
   const data=await readFileAsDataURL(file),img=new Image();img.src=data;
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});
   const ratio=Math.min(1,1200/img.width),canvas=document.createElement('canvas');canvas.width=Math.round(img.width*ratio);canvas.height=Math.round(img.height*ratio);
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);photo=canvas.toDataURL('image/webp',.78);
   root.querySelector('#craft-photo-preview').innerHTML=`<img src="${photo}" alt="پیش‌نمایش عکس اثر"/>`;root.querySelector('#craft-remove-photo').disabled=false;setDirty();
  }catch{showToast('خواندن عکس انجام نشد.','error');}
 }
 async function save(){
  try{
   const record=makeRecord({id:recordId,title:guide().title,studio:'craft',data:{guideId,notes,photo},thumbnail:photo,createdAt});
   await artworkStore.save(record);recordId=record.id;createdAt=record.createdAt;callbacks.onSaved?.(record);showToast('فعالیت در همین مرورگر ذخیره شد.','success');
  }catch(error){showToast(error.message,'error');}
 }
 function printGuide(){
  const g=guide();const w=window.open('','_blank');if(!w){showToast('اجازهٔ بازشدن پنجرهٔ چاپ را فعال کن.','error');return;}
  w.document.write(`<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>${escapeHTML(g.title)}</title><style>body{font-family:Tahoma,sans-serif;line-height:2;color:#202b2a;margin:24px}h1{font-size:24px}li{margin:6px 0}.safety{border:1px solid #b8793e;padding:12px;margin-top:18px}</style><h1>${escapeHTML(g.title)}</h1><p>${escapeHTML(g.goal)}</p><p><b>زمان پیشنهادی:</b> ${g.time}</p><h2>مواد لازم</h2><ul>${g.materials.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul><h2>جایگزین‌ها</h2><ul>${g.alternatives.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul><h2>مراحل</h2><ol>${g.steps.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ol><div class="safety"><b>نکتهٔ ایمنی:</b> ${escapeHTML(g.safety)}<br/>${escapeHTML(g.supervision)}</div><script>window.onload=()=>window.print()<\/script></html>`);w.document.close();
 }
 root.querySelectorAll('[data-guide-id]').forEach(b=>b.addEventListener('click',()=>{guideId=b.dataset.guideId;notes='';photo=null;render();setDirty();}));
 render();
 return {getData:()=>({guideId,notes,photo}),getTitle:()=>guide().title,getThumbnail:()=>photo,setRecord:record=>{recordId=record.id;createdAt=record.createdAt;},destroy(){}};
}
