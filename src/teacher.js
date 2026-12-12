const TEACHER_KEY='art-workshop-teacher-v1';
const validId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(value);
const cleanText=(value,max)=>String(value??'').trim().slice(0,max);
function normalizeTeacherData(value){
  if(!value||value.version!==1)return {version:1,classes:[],assignments:[],lessons:[]};
  const classes=Array.isArray(value.classes)?value.classes.filter(x=>x&&validId(x.id)).map(x=>({
    id:x.id,name:cleanText(x.name,60),students:Array.isArray(x.students)?x.students.filter(st=>st&&validId(st.id)).map(st=>({id:st.id,name:cleanText(st.name,50)})).filter(st=>st.name):[]
  })).filter(x=>x.name):[];
  const classIds=new Set(classes.map(x=>x.id));
  const assignments=Array.isArray(value.assignments)?value.assignments.filter(x=>x&&validId(x.id)&&classIds.has(x.classId)&&validId(x.missionId)).map(x=>({
    id:x.id,classId:x.classId,missionId:x.missionId,title:cleanText(x.title,90),instructions:cleanText(x.instructions,500),
    dueDate:/^\d{4}-\d{2}-\d{2}$/.test(x.dueDate||'')?x.dueDate:'',active:x.active!==false,createdAt:cleanText(x.createdAt,40)
  })):[];
  const lessons=Array.isArray(value.lessons)?value.lessons.filter(x=>x&&validId(x.id)).map(x=>({
    id:x.id,title:cleanText(x.title,90),objective:cleanText(x.objective,240),content:cleanText(x.content,4000),
    resourceUrl:typeof x.resourceUrl==='string'&&/^https:\/\//i.test(x.resourceUrl)?x.resourceUrl.slice(0,1000):'',updatedAt:cleanText(x.updatedAt,40)
  })).filter(x=>x.title&&x.objective&&x.content):[];
  return {version:1,classes,assignments,lessons};
}
export function loadTeacherData(){
  try{return normalizeTeacherData(JSON.parse(localStorage.getItem(TEACHER_KEY)||'{"version":1,"classes":[],"assignments":[],"lessons":[]}'));}
  catch{return {version:1,classes:[],assignments:[],lessons:[]};}
}
export function saveTeacherData(data){
  try{localStorage.setItem(TEACHER_KEY,JSON.stringify(normalizeTeacherData(data)));return true;}
  catch{return false;}
}
export function localId(prefix='local'){
  return prefix+'-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8));
}
export function findStudent(data,id){
  for(const group of data.classes){const student=group.students.find(s=>s.id===id);if(student)return {...student,classId:group.id,className:group.name};}
  return null;
}
export function studentList(data){
  return data.classes.flatMap(group=>group.students.map(student=>({...student,classId:group.id,className:group.name})));
}
