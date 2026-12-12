const TEACHER_KEY='art-workshop-teacher-v1';

export function loadTeacherData(){
  try{
    const value=JSON.parse(localStorage.getItem(TEACHER_KEY)||'{"version":1,"classes":[],"assignments":[],"lessons":[]}');
    if(!value||value.version!==1)return {version:1,classes:[],assignments:[],lessons:[]};
    return {
      version:1,
      classes:Array.isArray(value.classes)?value.classes.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string').map(x=>({...x,students:Array.isArray(x.students)?x.students.filter(s=>s&&typeof s.id==='string'&&typeof s.name==='string'):[]})):[],
      assignments:Array.isArray(value.assignments)?value.assignments.filter(x=>x&&typeof x.id==='string'&&typeof x.classId==='string'&&typeof x.missionId==='string'):[],
      lessons:Array.isArray(value.lessons)?value.lessons.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'):[]
    };
  }catch{return {version:1,classes:[],assignments:[],lessons:[]};}
}
export function saveTeacherData(data){
  try{localStorage.setItem(TEACHER_KEY,JSON.stringify(data));return true;}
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
