const obj=(v)=>v&&typeof v==='object'&&!Array.isArray(v);
const str=(v,name,max=120,empty=false)=>{
 if(typeof v!=='string'||v.length>max||(!empty&&!v.trim()))throw Error(name+'：内容不能为空且不超过 '+max+' 字');
 return v.trim();
};
export function validateProject(x){
 if(!obj(x)||x.schemaVersion!==1||!obj(x.event)||!Array.isArray(x.awards)||x.awards.length<1||x.awards.length>40)throw Error('项目格式错误：schemaVersion 为 1，奖项数量 1–40');
 const e=x.event, event={name:str(e.name,'活动名',60),english:str(e.english,'英文副标题',70,true),year:str(e.year,'年份',12,true),host:str(e.host,'主办方',50,true),intro:str(e.intro,'评选说明',240,true),closing:str(e.closing,'片尾',120),accent:/^#[0-9a-f]{6}$/i.test(e.accent||'')?e.accent:'#d5ac6d'};
 const ids=new Set();
 const awards=x.awards.map((a,i)=>{
  if(!obj(a)||typeof a.id!=='string'||!/^[a-zA-Z0-9_-]{1,40}$/.test(a.id)||ids.has(a.id))throw Error('奖项 '+(i+1)+' ID 无效或重复');
  ids.add(a.id);
  if(!Array.isArray(a.nominees)||a.nominees.length>4)throw Error('每个奖项最多 4 个其他提名');
  const nominees=a.nominees.map(n=>str(n,'提名',60));
  const winner=str(a.winner,'获奖者',60);
  if(new Set(nominees).size!==nominees.length||nominees.includes(winner))throw Error('提名重复或与获奖者重复');
  const reasonSeconds=Number(a.reasonSeconds??8);
  if(!Number.isFinite(reasonSeconds)||reasonSeconds<3||reasonSeconds>90)throw Error('获奖理由基础时长为 3–90 秒');
  const metrics=(a.metrics??[]);if(!Array.isArray(metrics)||metrics.length>3)throw Error('最多 3 个事实指标');
  return {id:a.id,title:str(a.title,'奖项名称',60),winner,nominees,reason:str(a.reason,'获奖理由',280),narration:str(a.narration??a.reason,'旁白',800),reasonSeconds,metrics:metrics.map(m=>({value:str(m?.value,'指标值',30),label:str(m?.label,'指标说明',50)}))};
 });
 const speech={};
 if(x.speech!==undefined&&!obj(x.speech))throw Error('旁白覆盖配置无效');
 const allowed=new Set(['opening','intro','closing',...awards.flatMap(a=>['title','nominees','winner','reason'].map(k=>a.id+':'+k))]);
 for(const [k,v] of Object.entries(x.speech||{})){
  if(!allowed.has(k))continue;
  if(!obj(v))throw Error('旁白覆盖配置无效');
  speech[k]={basis:str(v.basis,'原始稿件',800),text:str(v.text,'旁白稿件',800),caption:str(v.caption??v.text,'字幕稿件',800)};
 }
 return {schemaVersion:1,event,awards,speech};
}
export function createAward(){
 return {id:'award-'+globalThis.crypto.randomUUID().slice(0,12),title:'新奖项',winner:'获奖者',nominees:[],reason:'请填写获奖理由。',narration:'请填写旁白。',reasonSeconds:8,metrics:[]};
}
export function readProject(fallback,storage=globalThis.localStorage){
 try{const v=storage.getItem('ai-awards-studio-v1');if(v)return validateProject(JSON.parse(v));}catch{}
 return validateProject(fallback);
}
export function saveProject(project,storage=globalThis.localStorage){
 const safe=validateProject(project);storage.setItem('ai-awards-studio-v1',JSON.stringify(safe));return safe;
}
