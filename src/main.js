import 'vazirmatn/Vazirmatn-Variable-font-face.css';
import './styles.css';
import { artworkStore, makeRecord } from './storage.js';
import { downloadBlob, safeFilename, showToast, escapeHTML, formatDate } from './shared.js';
import { canvasStudioMarkup, mountCanvasStudio } from './studios/canvas-studio.js';
import { colorLabMarkup, mountColorLab } from './studios/color-lab.js';
import { storyStudioMarkup, mountStoryStudio } from './studios/story-studio.js';
import { craftStudioMarkup, mountCraftStudio } from './studios/craft-studio.js';
import { MISSIONS } from './data/missions.js';
import { loadTeacherData, saveTeacherData, localId, findStudent, studentList } from './teacher.js';

const STUDIOS=[
 {id:'drawing',icon:'✎',title:'استودیوی طراحی و نقاشی',description:'با قلم، رنگ، شکل و لایه‌ها ایده‌ات را به تصویر تبدیل کن.',kind:'canvas'},
 {id:'color',icon:'◉',title:'آزمایشگاه رنگ',description:'چرخهٔ رنگ، هارمونی، روشنایی و ساخت پالت را تجربه کن.',kind:'color'},
 {id:'geometry',icon:'⌁',title:'کارگاه خط و شکل',description:'با نقطه، خط، هندسه، تکرار، شبکه و تقارن ترکیب بساز.',kind:'canvas'},
 {id:'illustration',icon:'▤',title:'کارگاه تصویرسازی و روایت',description:'داستانت را در دو تا شش قاب مستقل روایت کن.',kind:'story'},
 {id:'completion',icon:'✧',title:'کارگاه تکمیل تصویر',description:'از لکه، خط یا فرم ناتمام شروع کن و چند پاسخ بساز.',kind:'canvas'},
 {id:'craft',icon:'✂',title:'کارگاه هنرهای دستی و ساخت',description:'با مواد ساده و در دسترس، یک اثر واقعی بساز.',kind:'craft'}
];
const app=document.querySelector('#app');
let currentStudio=null,currentModule=null,currentRecord=null,dirty=false,portfolioFilter='all',portfolioQuery='',activeMissionId=null;
let teacherData=loadTeacherData();
let currentStudentId=localStorage.getItem('art-workshop-current-student')||'';
const activeStudent=()=>findStudent(teacherData,currentStudentId);
function getStudentNameForExport(){
 const suggested=activeStudent()?.name||'';
 const entered=window.prompt('نام دانش‌آموز برای درج روی خروجی اثر:',suggested);
 if(entered===null)return null;
 const name=entered.trim().replace(/\s+/g,' ').slice(0,60);
 if(!name){showToast('برای ساخت نسخهٔ اختصاصی، نام دانش‌آموز را وارد کن.','error');return null;}
 return name;
}
const persistTeacherData=()=>{if(!saveTeacherData(teacherData))showToast('ذخیرهٔ اطلاعات معلم در این مرورگر انجام نشد.','error');};
const MISSION_STATE_KEY='art-workshop-missions-v1';
function loadMissionState(){try{const value=JSON.parse(localStorage.getItem(MISSION_STATE_KEY)||'{"version":1,"items":{}}');if(!value||value.version!==1||!value.items||typeof value.items!=='object')return {version:1,items:{}};for(const mission of MISSIONS){if(value.items[mission.id]&&!value.items['guest::'+mission.id])value.items['guest::'+mission.id]=value.items[mission.id];}return value;}catch{return {version:1,items:{}};}}
let missionState=loadMissionState();
function persistMissionState(){try{localStorage.setItem(MISSION_STATE_KEY,JSON.stringify(missionState));}catch{showToast('ذخیرهٔ پیشرفت در این مرورگر ممکن نشد.','error');}}
function missionProgress(id){const key=(currentStudentId||'guest')+'::'+id;return missionState.items[key]||{stepIndex:0,hintsShown:[],reflection:'',startedAt:null,completedAt:null};}
function setMissionProgress(id,value){missionState.items[(currentStudentId||'guest')+'::'+id]=value;persistMissionState();}
function earnedBadges(){const count=MISSIONS.filter(m=>missionProgress(m.id).completedAt).length;return [{at:1,title:'جرئت آغاز',detail:'نخستین مأموریت را به پایان رساندی.'},{at:3,title:'جست‌وجوگر خلاق',detail:'سه تجربهٔ هنری را کامل کردی.'},{at:6,title:'آفرینندهٔ پیگیر',detail:'همهٔ شش مأموریت را تجربه کردی.'}].filter(b=>count>=b.at);}

function shell(content){
 app.innerHTML=`
  <header class="topbar"><a href="#" class="brand" data-home><span class="brand-mark">ک</span><span><strong>کارگاه هنر</strong><small>یادگیری، تجربه، آفرینش</small></span></a><nav class="topnav"><button data-home>خانه</button><button data-missions>مأموریت‌ها</button><button data-portfolio>پوشهٔ آثار</button><button data-teacher>بخش معلم</button><button data-backup>پشتیبان‌گیری</button></nav></header>
  <main class="page-wrap">${content}</main><footer class="footer">کارگاه هنر <span>محیط تجربه و آفرینش هنری</span><span class="footer-note">داده‌ها به‌صورت محلی در همین مرورگر نگهداری می‌شوند.</span></footer>`;
 app.querySelectorAll('[data-home]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();goHome();}));
 app.querySelectorAll('[data-portfolio]').forEach(b=>b.addEventListener('click',showPortfolio));
 app.querySelectorAll('[data-missions]').forEach(b=>b.addEventListener('click',showMissions));
 app.querySelectorAll('[data-backup]').forEach(b=>b.addEventListener('click',backupAll));
 app.querySelectorAll('[data-teacher]').forEach(b=>b.addEventListener('click',showTeacherWorkspace));
}

function showMissions(){
 if(dirty&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره به مأموریت‌ها بروی؟'))return;
 disposeModule();currentStudio=null;currentRecord=null;dirty=false;activeMissionId=null;
 const done=MISSIONS.filter(m=>missionProgress(m.id).completedAt).length;
 const badges=earnedBadges();
 shell(`
  <section class="mission-hub">
   <div class="mission-hub-intro"><div><p class="eyebrow">یادگیری با تجربه</p><h1>مأموریت‌های هنری</h1><p>هر مأموریت یک دعوت برای مشاهده، تجربه و ساختن است. لازم نیست همه شبیه هم کار کنند؛ مسیر و انتخاب‌های خودت را پیدا کن.</p></div><div class="mission-total"><strong>${done} / ${MISSIONS.length}</strong><span>مأموریت تکمیل‌شده</span></div></div>
   <div class="mission-badges"><strong>نشان‌های تجربه</strong>${badges.length?badges.map(b=>`<span class="earned-badge" title="${b.detail}">✦ ${b.title}</span>`).join(''):'<span class="muted-note">با تکمیل مأموریت‌ها نشان‌های تازه می‌گیری؛ این نشان‌ها برای مقایسه یا رتبه‌بندی نیستند.</span>'}</div>
   <div class="mission-grid">${MISSIONS.map(m=>{const p=missionProgress(m.id),complete=!!p.completedAt,started=!!p.startedAt,progress=Math.min(100,Math.round((p.stepIndex/m.steps.length)*100));return `<article class="mission-card ${complete?'is-complete':''}"><div class="mission-card-top"><span class="mission-symbol">${m.icon}</span><span class="mission-status">${complete?'تکمیل‌شده':started?'در حال انجام':'آمادهٔ شروع'}</span></div><p class="eyebrow">${m.domain} · ${m.duration}</p><h2>${m.title}</h2><p>${m.summary}</p><div class="mission-progress"><span style="width:${complete?100:progress}%"></span></div><div class="mission-card-foot"><small>${complete?'اثر این مأموریت ثبت شده':p.stepIndex+' از '+m.steps.length+' گام'}</small><button class="small-button" data-open-mission="${m.id}">${complete?'بازبینی':'ادامه'} ←</button></div></article>`;}).join('')}</div>
   <p class="mission-privacy">پیشرفت مأموریت‌ها فقط در همین مرورگر ذخیره می‌شود. نام یا اطلاعات شخصی دریافت نمی‌شود.</p>
  </section>`);
 app.querySelectorAll('[data-open-mission]').forEach(b=>b.addEventListener('click',()=>openMission(b.dataset.openMission)));
}
function openMission(id){
 const mission=MISSIONS.find(m=>m.id===id);if(!mission)return;
 const p=missionProgress(id);if(!p.startedAt){p.startedAt=new Date().toISOString();setMissionProgress(id,p);}
 const done=!!p.completedAt;
 shell(`
  <section class="mission-detail">
   <button class="back-button" data-mission-back>← بازگشت به مأموریت‌ها</button>
   <div class="mission-detail-hero"><div><p class="eyebrow">${mission.domain} · ${mission.duration}</p><h1>${mission.title}</h1><p>${mission.summary}</p></div><span class="mission-symbol large">${mission.icon}</span></div>
   <div class="mission-goal"><strong>هدف یادگیری</strong><p>${mission.goal}</p><div class="mission-meta"><span>مواد و ابزار: ${mission.materials}</span><span>استودیو: ${mission.studioLabel}</span></div></div>
   <div class="mission-steps"><div class="panel-heading"><h2>مسیر تجربه</h2><span>${Math.min(p.stepIndex,mission.steps.length)} از ${mission.steps.length} گام</span></div>
    ${mission.steps.map((step,i)=>{const passed=i<p.stepIndex,active=i===p.stepIndex&&!done,shown=p.hintsShown.includes(i);return `<article class="mission-step ${passed?'is-passed':''} ${active?'is-active':''}"><div class="step-number">${passed?'✓':i+1}</div><div class="step-content"><h3>${step.title}</h3><p>${step.instruction}</p>${shown?`<div class="step-hint"><strong>سرنخ:</strong> ${step.hint}</div>`:''}<div class="step-actions">${!shown&&!passed?`<button class="text-button" data-hint-step="${i}">یک سرنخ بده</button>`:''}${active?`<button class="small-button action-primary" data-step-done="${i}">این گام را انجام دادم</button>`:''}</div></div></article>`;}).join('')}
   </div>
   <div class="mission-work-panel"><div><h2>حالا دست به کار شو</h2><p>وقتی آماده‌ای، وارد استودیوی مربوط شو و اثر خودت را بساز. می‌توانی آزادانه مسیر را تغییر بدهی.</p></div><button class="primary-button" data-start-studio>رفتن به ${mission.studioLabel} ←</button></div>
   <div class="mission-reflection"><h2>فکر کن و توضیح بده</h2><p>${mission.reflectionPrompt}</p><textarea id="mission-reflection" rows="3" placeholder="چند جمله دربارهٔ انتخاب‌ها و تجربه‌ات بنویس...">${escapeHTML(p.reflection||'')}</textarea><div class="reflection-actions"><span class="muted-note">پاسخ تو فقط روی همین دستگاه ذخیره می‌شود.</span><button class="small-button" data-save-reflection>ذخیرهٔ تأمل</button></div></div>
   <div class="mission-finish"><div><strong>${done?'این مأموریت تکمیل شده است':'پایان مأموریت'}</strong><p>${done?'می‌توانی اثر و توضیحت را دوباره ببینی یا مأموریت دیگری را انتخاب کنی.':'پس از ذخیرهٔ اثر در استودیو، می‌توانی مأموریت را تکمیل کنی.'}</p></div><button class="primary-button" data-complete-mission ${done?'disabled':''}>${done?'تکمیل‌شده ✓':'ثبت تکمیل مأموریت'}</button></div>
  </section>`);
 app.querySelector('[data-mission-back]').addEventListener('click',showMissions);
 app.querySelector('[data-start-studio]').addEventListener('click',()=>openStudio(mission.studio,null,mission.id));
 app.querySelectorAll('[data-hint-step]').forEach(b=>b.addEventListener('click',()=>{const index=Number(b.dataset.hintStep);const next=missionProgress(id);if(!next.hintsShown.includes(index))next.hintsShown.push(index);setMissionProgress(id,next);openMission(id);}));
 app.querySelectorAll('[data-step-done]').forEach(b=>b.addEventListener('click',()=>{const index=Number(b.dataset.stepDone),next=missionProgress(id);next.stepIndex=Math.max(next.stepIndex,index+1);setMissionProgress(id,next);openMission(id);}));
 app.querySelector('[data-save-reflection]').addEventListener('click',()=>{const next=missionProgress(id);next.reflection=app.querySelector('#mission-reflection').value.slice(0,1200);setMissionProgress(id,next);showToast('تأمل تو ذخیره شد.','success');});
 app.querySelector('[data-complete-mission]').addEventListener('click',()=>completeMission(id));
}
async function completeMission(id){
 const mission=MISSIONS.find(m=>m.id===id);if(!mission)return;
 const records=await artworkStore.all();const learner=activeStudent();const linked=records.some(r=>r.missionId===id&&(r.studentId||null)===(learner?.id||null));
 if(!linked){showToast('ابتدا اثر خودت را در استودیوی این مأموریت ذخیره کن.','error');return;}
 const p=missionProgress(id);p.completedAt=p.completedAt||new Date().toISOString();p.reflection=app.querySelector('#mission-reflection')?.value.slice(0,1200)||p.reflection||'';p.stepIndex=mission.steps.length;setMissionProgress(id,p);
 showToast('مأموریت تکمیل شد؛ یک تجربهٔ تازه ثبت کردی.','success');showMissions();
}


function showTeacherWorkspace(){
 if(import.meta.env.VITE_STUDENT_RELEASE==='true'){
  if(dirty&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره خارج می‌شوی؟'))return;
  disposeModule();currentStudio=null;currentRecord=null;dirty=false;activeMissionId=null;
  shell(`
   <section class="teacher-lock-screen">
    <div class="teacher-lock-emblem" aria-hidden="true">⌑</div>
    <p class="eyebrow">دسترسی محدود</p>
    <h1>فضای معلم قفل است</h1>
    <p>این بخش در نسخهٔ تحویلیِ دانش‌آموزی غیرفعال شده است. ابزارهای مدیریتی فقط در نسخهٔ توسعهٔ پروژه نگهداری می‌شوند.</p>
    <div class="teacher-lock-signature">ویژهٔ طراح و مدرس پروژه · علی فروزنده هفشجانی</div>
    <button class="primary-button" data-lock-home>بازگشت به کارگاه</button>
   </section>`);
  app.querySelector('[data-lock-home]').addEventListener('click',()=>goHome(true));
  return;
 }

 if(dirty&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره به بخش معلم بروی؟'))return;
 disposeModule();currentStudio=null;currentRecord=null;dirty=false;activeMissionId=null;
 const students=studentList(teacherData),recordsCache=[];
 artworkStore.all().then(records=>{recordsCache.push(...records);renderTeacherWorks(recordsCache);});
 shell(`
  <section class="teacher-hub">
   <div class="teacher-hero"><div><p class="eyebrow">مدیریت آموزشی محلی</p><h1>فضای معلم</h1><p>مدیریت کلاس‌ها، تعریف فعالیت، مشاهدهٔ آثار و ثبت بازخورد. اطلاعات فقط در همین مرورگر نگهداری می‌شود.</p></div><div class="teacher-count"><strong>${teacherData.classes.length}</strong><span>کلاس</span><strong>${students.length}</strong><span>دانش‌آموز</span></div></div>
   <div class="teacher-warning">این نسخه حساب کاربری یا همگام‌سازی ابری ندارد و بخش معلم با رمز محافظت نمی‌شود. روی دستگاه مشترک، اطلاعات دانش‌آموزان را با نام مستعار ثبت کن.</div>
   <div class="teacher-columns">
    <section class="teacher-panel"><h2>کلاس‌ها و دانش‌آموزان</h2><form id="class-form" class="teacher-form"><label>نام کلاس<input name="className" maxlength="60" required placeholder="مثلاً پایه ششم ـ گروه الف"/></label><button class="small-button action-primary">افزودن کلاس</button></form>
    <div class="teacher-class-list">${teacherData.classes.map(c=>`<article class="teacher-class"><div><strong>${escapeHTML(c.name)}</strong><small>${c.students.length} دانش‌آموز</small></div><div class="teacher-item-actions"><button class="small-button" data-edit-class="${c.id}">ویرایش نام</button><button class="text-button is-danger" data-delete-class="${c.id}">حذف کلاس</button></div><form class="student-add-form" data-add-student="${c.id}"><input name="studentName" maxlength="50" required placeholder="نام مستعار دانش‌آموز"/><button class="small-button">افزودن</button></form><div class="student-chip-list">${c.students.map(st=>`<span>${escapeHTML(st.name)} <button data-edit-student="${c.id}|${st.id}" aria-label="ویرایش نام دانش‌آموز">✎</button><button data-delete-student="${c.id}|${st.id}" aria-label="حذف دانش‌آموز">×</button></span>`).join('')}</div></article>`).join('')||'<p class="empty-state">هنوز کلاسی تعریف نشده است.</p>'}</div></section>
    <section class="teacher-panel"><h2>واگذاری مأموریت</h2><form id="assignment-form" class="teacher-form"><label>کلاس<select name="classId" required>${teacherData.classes.map(c=>`<option value="${c.id}">${escapeHTML(c.name)}</option>`).join('')}</select></label><label>مأموریت<select name="missionId" required>${MISSIONS.map(m=>`<option value="${m.id}">${escapeHTML(m.title)}</option>`).join('')}</select></label><label>عنوان فعالیت<input name="title" maxlength="90" placeholder="اختیاری"/></label><label>مهلت انجام<input name="dueDate" type="date"/></label><label>توضیح معلم<textarea name="instructions" rows="3" maxlength="500" placeholder="راهنمایی یا انتظار ویژه برای این فعالیت"></textarea></label><button class="primary-button" ${teacherData.classes.length?'':'disabled'}>واگذاری به کلاس</button></form><div class="assignment-list">${teacherData.assignments.map(a=>{const c=teacherData.classes.find(x=>x.id===a.classId),m=MISSIONS.find(x=>x.id===a.missionId);return `<article><div><strong>${escapeHTML(a.title||m?.title||'فعالیت')}</strong><small>${escapeHTML(c?.name||'کلاس حذف‌شده')} · ${a.dueDate?'مهلت: '+escapeHTML(a.dueDate):'بدون مهلت'}</small></div><div class="teacher-item-actions"><button class="small-button" data-edit-assignment="${a.id}">ویرایش</button><button class="text-button is-danger" data-delete-assignment="${a.id}">حذف</button></div></article>`;}).join('')||'<p class="muted-note">هنوز فعالیتی واگذار نشده است.</p>'}</div></section>
   </div>
   <section class="teacher-panel"><div class="panel-heading"><h2>پوشهٔ کار و بازخورد</h2><button class="small-button" id="teacher-report">خروجی گزارش JSON</button></div><div id="teacher-work-list" class="teacher-work-list"><p class="muted-note">در حال بارگذاری آثار…</p></div></section>
   <section class="teacher-panel"><h2>محتوای آموزشی شخصی</h2><form id="lesson-form" class="teacher-form"><label>عنوان درس یا فعالیت<input name="title" maxlength="90" required/></label><label>هدف یادگیری<input name="objective" maxlength="240" required/></label><label>متن و راهنمای تدریس<textarea name="content" rows="4" maxlength="4000" required></textarea></label><label>پیوند منبع (اختیاری)<input name="resourceUrl" type="url" placeholder="https://..."/></label><button class="small-button action-primary">ذخیرهٔ محتوا</button></form><div class="lesson-list">${teacherData.lessons.map(l=>`<article><div><strong>${escapeHTML(l.title)}</strong><p>${escapeHTML(l.objective)}</p><small>${escapeHTML(l.content.slice(0,240))}</small>${l.resourceUrl?`<a href="${escapeHTML(l.resourceUrl)}" target="_blank" rel="noopener noreferrer">مشاهدهٔ منبع</a>`:''}</div><div class="lesson-actions"><button class="small-button" data-edit-lesson="${l.id}">ویرایش</button><button class="text-button is-danger" data-delete-lesson="${l.id}">حذف</button></div></article>`).join('')||'<p class="muted-note">هنوز محتوایی ثبت نشده است.</p>'}</div></section>
  </section>`);
 const renderTeacherWorks=records=>{
  const list=app.querySelector('#teacher-work-list');if(!list)return;
  const tagged=records.filter(r=>r.studentId);
  list.innerHTML=tagged.length?tagged.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(r=>{const student=findStudent(teacherData,r.studentId);return `<article class="teacher-work"><div><strong>${escapeHTML(r.title)}</strong><small>${escapeHTML(student?.name||'دانش‌آموز حذف‌شده')} · ${escapeHTML(student?.className||'')} · ${formatDate(r.updatedAt)}</small><p>${escapeHTML(r.teacherFeedback||'هنوز بازخوردی ثبت نشده است')}</p></div><button class="small-button" data-feedback-work="${r.id}">ثبت بازخورد</button></article>`;}).join(''):'<p class="empty-state">هنوز اثری با پروفایل دانش‌آموز ذخیره نشده است. دانش‌آموز باید ابتدا در صفحهٔ خانه پروفایل خود را انتخاب کند.</p>';
  list.querySelectorAll('[data-feedback-work]').forEach(b=>b.addEventListener('click',async()=>{const record=records.find(x=>x.id===b.dataset.feedbackWork);if(!record)return;const value=prompt('بازخورد معلم برای این اثر:',record.teacherFeedback||'');if(value===null)return;record.teacherFeedback=value.trim().slice(0,1500);record.feedbackAt=new Date().toISOString();await artworkStore.save(record);renderTeacherWorks(records);showToast('بازخورد ذخیره شد.','success');}));
 };
 app.querySelector('#class-form').addEventListener('submit',e=>{e.preventDefault();const name=new FormData(e.currentTarget).get('className').trim();if(!name)return;teacherData.classes.push({id:localId('class'),name,students:[]});persistTeacherData();showTeacherWorkspace();});
 app.querySelectorAll('[data-add-student]').forEach(form=>form.addEventListener('submit',e=>{e.preventDefault();const group=teacherData.classes.find(c=>c.id===form.dataset.addStudent);const name=new FormData(form).get('studentName').trim();if(!group||!name)return;group.students.push({id:localId('student'),name});persistTeacherData();showTeacherWorkspace();}));
 app.querySelectorAll('[data-edit-class]').forEach(b=>b.addEventListener('click',()=>{const group=teacherData.classes.find(c=>c.id===b.dataset.editClass);if(!group)return;const name=prompt('نام کلاس',group.name);if(name===null||!name.trim())return;group.name=name.trim().slice(0,60);persistTeacherData();showTeacherWorkspace();}));
 app.querySelectorAll('[data-delete-class]').forEach(b=>b.addEventListener('click',()=>{if(!confirm('کلاس و فهرست دانش‌آموزان آن حذف شود؟ آثار قبلی حذف نمی‌شوند.'))return;teacherData.classes=teacherData.classes.filter(c=>c.id!==b.dataset.deleteClass);teacherData.assignments=teacherData.assignments.filter(a=>a.classId!==b.dataset.deleteClass);persistTeacherData();showTeacherWorkspace();}));
 app.querySelectorAll('[data-edit-student]').forEach(b=>b.addEventListener('click',()=>{const [cid,sid]=b.dataset.editStudent.split('|');const group=teacherData.classes.find(c=>c.id===cid),student=group?.students.find(x=>x.id===sid);if(!student)return;const name=prompt('نام مستعار دانش‌آموز',student.name);if(name===null||!name.trim())return;student.name=name.trim().slice(0,50);persistTeacherData();showTeacherWorkspace();}));
 app.querySelectorAll('[data-delete-student]').forEach(b=>b.addEventListener('click',()=>{const [cid,sid]=b.dataset.deleteStudent.split('|');const group=teacherData.classes.find(c=>c.id===cid);if(!group)return;group.students=group.students.filter(st=>st.id!==sid);if(currentStudentId===sid){currentStudentId='';localStorage.removeItem('art-workshop-current-student');}persistTeacherData();showTeacherWorkspace();}));
 app.querySelector('#assignment-form').addEventListener('submit',e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));teacherData.assignments.push({id:localId('assignment'),classId:data.classId,missionId:data.missionId,title:data.title.trim().slice(0,90),dueDate:data.dueDate,instructions:data.instructions.trim().slice(0,500),active:true,createdAt:new Date().toISOString()});persistTeacherData();showTeacherWorkspace();});
 app.querySelectorAll('[data-edit-assignment]').forEach(b=>b.addEventListener('click',()=>{const item=teacherData.assignments.find(a=>a.id===b.dataset.editAssignment);if(!item)return;const title=prompt('عنوان فعالیت',item.title||'');if(title===null)return;const instructions=prompt('توضیح معلم',item.instructions||'');if(instructions===null)return;const dueDate=prompt('مهلت انجام به شکل YYYY-MM-DD (خالی = بدون مهلت)',item.dueDate||'');if(dueDate===null)return;if(dueDate&&!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))return showToast('قالب تاریخ معتبر نیست.','error');Object.assign(item,{title:title.trim().slice(0,90),instructions:instructions.trim().slice(0,500),dueDate});persistTeacherData();showTeacherWorkspace();}));
 app.querySelectorAll('[data-delete-assignment]').forEach(b=>b.addEventListener('click',()=>{teacherData.assignments=teacherData.assignments.filter(a=>a.id!==b.dataset.deleteAssignment);persistTeacherData();showTeacherWorkspace();}));
 app.querySelector('#lesson-form').addEventListener('submit',e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));if(data.resourceUrl&&!/^https:\/\//i.test(data.resourceUrl))return showToast('پیوند منبع باید با https شروع شود.','error');teacherData.lessons.push({id:localId('lesson'),title:data.title.trim(),objective:data.objective.trim(),content:data.content.trim(),resourceUrl:data.resourceUrl.trim(),updatedAt:new Date().toISOString()});persistTeacherData();showTeacherWorkspace();});
 app.querySelectorAll('[data-edit-lesson]').forEach(b=>b.addEventListener('click',()=>{const lesson=teacherData.lessons.find(l=>l.id===b.dataset.editLesson);if(!lesson)return;const title=prompt('عنوان درس یا فعالیت',lesson.title);if(title===null)return;const objective=prompt('هدف یادگیری',lesson.objective);if(objective===null)return;const content=prompt('متن و راهنمای تدریس',lesson.content);if(content===null)return;const resourceUrl=prompt('پیوند منبع (اختیاری)',lesson.resourceUrl||'');if(resourceUrl===null)return;if(resourceUrl&&!/^https:\/\//i.test(resourceUrl))return showToast('پیوند منبع باید با https شروع شود.','error');Object.assign(lesson,{title:title.trim().slice(0,90),objective:objective.trim().slice(0,240),content:content.trim().slice(0,4000),resourceUrl:resourceUrl.trim(),updatedAt:new Date().toISOString()});persistTeacherData();showTeacherWorkspace();}));
 app.querySelectorAll('[data-delete-lesson]').forEach(b=>b.addEventListener('click',()=>{teacherData.lessons=teacherData.lessons.filter(l=>l.id!==b.dataset.deleteLesson);persistTeacherData();showTeacherWorkspace();}));
 app.querySelector('#teacher-report').addEventListener('click',()=>{const report={format:'art-workshop-teacher-report',version:1,exportedAt:new Date().toISOString(),classes:teacherData.classes,assignments:teacherData.assignments,lessons:teacherData.lessons,artworks:recordsCache.map(r=>({id:r.id,title:r.title,studentId:r.studentId,classId:r.classId,studio:r.studio,updatedAt:r.updatedAt,teacherFeedback:r.teacherFeedback||''})),missionProgress:missionState};downloadBlob(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'art-workshop-teacher-report.json');});
}

function goHome(skipConfirm=false){
 if(dirty&&!skipConfirm&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره به خانه بازمی‌گردی؟'))return;
 disposeModule();currentStudio=null;currentRecord=null;dirty=false;activeMissionId=null;
 shell(`
  <section class="hero"><div><p class="eyebrow">فضای تجربه و آفرینش</p><h1>ایده‌ات را به اثر تبدیل کن.</h1><p>یک استودیو انتخاب کن، ابزارها را امتحان کن و نتیجه را در پوشهٔ آثار همین دستگاه نگه دار.</p><div class="hero-actions"><button class="primary-button" data-portfolio>مشاهدهٔ آثار من</button><span>۶ فضای خلق و تجربه</span></div></div><div class="hero-art" aria-hidden="true"><span></span><i></i><b></b><em></em></div></section>
  <section class="learner-panel"><div><p class="eyebrow">فضای دانش‌آموز</p><strong>پروفایل فعال</strong><p>برای ثبت آثار و پیشرفت مأموریت‌ها، نام مستعار خودت را انتخاب کن.</p></div><select id="active-student-select"><option value="">استفادهٔ بدون پروفایل</option>${studentList(teacherData).map(st=>`<option value="${st.id}" ${currentStudentId===st.id?'selected':''}>${escapeHTML(st.name)} ـ ${escapeHTML(st.className)}</option>`).join('')}</select></section>
  ${activeStudent()?'<section class="assigned-missions"><p class="eyebrow">فعالیت‌های واگذارشده</p><div class="assigned-mission-list">'+teacherData.assignments.filter(a=>a.classId===activeStudent().classId&&a.active!==false).map(a=>{const m=MISSIONS.find(x=>x.id===a.missionId);return m?`<article><strong>${escapeHTML(a.title||m.title)}</strong><small>${escapeHTML(a.instructions||m.summary)}${a.dueDate?' · مهلت: '+escapeHTML(a.dueDate):''}</small><button class="small-button" data-assigned-mission="${m.id}">شروع فعالیت ←</button></article>`:''}).join('')+'</div></section>':''}
  ${teacherData.lessons.length?'<section class="student-resources"><p class="eyebrow">منابع و محتوای معلم</p><div>'+teacherData.lessons.map(l=>`<article><strong>${escapeHTML(l.title)}</strong><p>${escapeHTML(l.objective)}</p><small>${escapeHTML(l.content)}</small>${l.resourceUrl&&/^https:\/\//i.test(l.resourceUrl)?`<a href="${escapeHTML(l.resourceUrl)}" target="_blank" rel="noopener noreferrer">مشاهدهٔ منبع</a>`:''}</article>`).join('')+'</div></section>':''}
  <section class="section-head"><div><p class="eyebrow">شش فضای خلق</p><h2>از کجا شروع می‌کنی؟</h2></div><p>می‌توانی آزادانه تجربه کنی؛ در فعالیت‌های خلاق، یک پاسخ تصویری درست و یگانه وجود ندارد.</p></section>
  <section class="studio-grid">${STUDIOS.map(s=>`<button class="studio-card" data-open-studio="${s.id}"><span class="studio-icon">${s.icon}</span><strong>${s.title}</strong><span>${s.description}</span><i>ورود به استودیو ←</i></button>`).join('')}</section>
  <section class="note-strip"><strong>حفظ آثار:</strong> آثار روی همین مرورگر ذخیره می‌شوند و خودکار به دستگاه دیگری منتقل نمی‌شوند. از «پشتیبان‌گیری» فایل JSON بگیر و آن را در جای امن نگه دار.</section>
 `);
 app.querySelectorAll('[data-open-studio]').forEach(b=>b.addEventListener('click',()=>openStudio(b.dataset.openStudio)));
 app.querySelector('#active-student-select')?.addEventListener('change',e=>{currentStudentId=e.target.value;localStorage.setItem('art-workshop-current-student',currentStudentId);goHome(true);});
 app.querySelectorAll('[data-assigned-mission]').forEach(b=>b.addEventListener('click',()=>openMission(MISSIONS.find(m=>m.id===b.dataset.assignedMission)?.id)));
}
function disposeModule(){currentModule?.destroy?.();currentModule=null;}
function setDirty(){dirty=true;const el=document.querySelector('#studio-save-state');if(el)el.textContent='تغییرات ذخیره نشده';}
function openStudio(id,record=null,missionId=null){
 disposeModule();currentStudio=id;currentRecord=record;dirty=false;activeMissionId=missionId||record?.missionId||null;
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
 const callbacks={onDirty:setDirty,onSaved:record=>{currentRecord=record;dirty=false;setSavedStatus('ذخیره شد');},onSaveCopy:(data,title,thumbnail)=>saveCopy(data,title,thumbnail),getStudentName:getStudentNameForExport};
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
 try{if(currentStudio==='illustration'&&data.stage)data.legacyCanvas=true;const record=makeRecord({title:(title||'اثر هنری')+' ـ نسخهٔ جداگانه',studio:currentStudio,data,thumbnail});record.missionId=activeMissionId||currentRecord?.missionId||null;const learner=activeStudent();record.studentId=currentRecord?.studentId||learner?.id||null;record.classId=currentRecord?.classId||learner?.classId||null;await artworkStore.save(record);currentRecord=record;setSavedStatus('نسخهٔ جداگانه ذخیره شد');showToast('نسخهٔ تازه به‌صورت مستقل ذخیره شد.','success');}
 catch(error){showToast(error.message||'ذخیرهٔ نسخه انجام نشد.','error');}
}
async function saveCurrent(){
 if(!currentModule)return;
 try{
  const data=currentModule.getData();
  if(currentStudio==='illustration'&&data.stage)data.legacyCanvas=true;
  const title=(currentModule.getTitle?.()||document.querySelector('#art-title')?.value||document.querySelector('#story-title')?.value||currentRecord?.title||STUDIOS.find(s=>s.id===currentStudio).title).trim();
  const record=makeRecord({id:currentRecord?.id,title,studio:currentStudio,data,createdAt:currentRecord?.createdAt,thumbnail:currentModule.getThumbnail?.()||currentRecord?.thumbnail||null});
  record.missionId=activeMissionId||currentRecord?.missionId||null;const learner=activeStudent();record.studentId=currentRecord?.studentId||learner?.id||null;record.classId=currentRecord?.classId||learner?.classId||null;await artworkStore.save(record);currentRecord=record;currentModule.setRecord?.(record);setSavedStatus('ذخیره شد');showToast('اثر در همین مرورگر ذخیره شد.','success');
 }catch(error){showToast(error.message||'ذخیره‌سازی انجام نشد.','error');}
}
async function showPortfolio(){
 if(dirty&&!confirm('تغییرات ذخیره نشده‌اند. بدون ذخیره به پوشهٔ آثار بروی؟'))return;
 disposeModule();currentStudio=null;currentRecord=null;dirty=false;activeMissionId=null;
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
 try{if(dirty)await saveCurrent();const items=await artworkStore.all();const payload={format:'art-workshop-backup',version:2,exportedAt:new Date().toISOString(),items,teacherData,missionState};downloadBlob(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),'art-workshop-backup-'+new Date().toISOString().slice(0,10)+'.json');showToast('نسخهٔ پشتیبان آماده شد.','success');}
 catch(error){showToast(error.message,'error');}
}
async function importBackup(event){
 const file=event.target.files?.[0];if(!file)return;
 try{
  if(file.size>30*1024*1024)throw new Error('حجم فایل پشتیبان بیش از ۳۰ مگابایت است.');
  const payload=JSON.parse(await file.text());
  if(payload.format!=='art-workshop-backup'||!Array.isArray(payload.items))throw new Error('ساختار فایل پشتیبان معتبر نیست.');
  const allowed=new Set(STUDIOS.map(s=>s.id));
  const now=new Date().toISOString();
  const records=payload.items.filter(item=>item&&typeof item.id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(item.id)&&allowed.has(item.studio)&&item.data&&typeof item.data==='object').map(item=>({...item,title:typeof item.title==='string'?item.title.slice(0,100):'اثر بازیابی‌شده',createdAt:item.createdAt||now,updatedAt:item.updatedAt||now,documentVersion:2}));
  if(!records.length)throw new Error('اثر قابل بازیابی در فایل پیدا نشد.');
  if(!confirm(records.length+' اثر به پوشهٔ فعلی اضافه یا به‌روزرسانی شود؟'))return;
  await artworkStore.saveMany(records);
  if(payload.teacherData&&payload.teacherData.version===1&&Array.isArray(payload.teacherData.classes)&&Array.isArray(payload.teacherData.assignments)&&Array.isArray(payload.teacherData.lessons)){teacherData=payload.teacherData;persistTeacherData();teacherData=loadTeacherData();if(currentStudentId&&!findStudent(teacherData,currentStudentId)){currentStudentId='';localStorage.removeItem('art-workshop-current-student');}}
  if(payload.missionState&&payload.missionState.version===1&&payload.missionState.items&&typeof payload.missionState.items==='object'){missionState=payload.missionState;persistMissionState();}
  showToast(records.length+' اثر بازیابی شد.','success');showPortfolio();
 }catch(error){showToast(error.message||'بازیابی انجام نشد.','error');}
 finally{event.target.value='';}
}
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
goHome();
