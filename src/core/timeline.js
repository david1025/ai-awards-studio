// Each cue owns its complete visual time. Imported audio may extend it, never stretch it.
export function buildTimeline(project, audio={}){
 let time=0;const result=[];
 function add(id,kind,label,text,minimum,award=null,index=-1){
  const clip=audio[id];const duration=Math.ceil(Math.max(minimum,(clip?.duration||0)+1.1)*60)/60;
  const overridden=project.speech?.[id];const basis=text;if(overridden?.basis===basis)text=overridden.text;const caption=overridden?.basis===basis?overridden.caption:text;
  const start=time;time+=duration;result.push({id,kind,label,text,caption,basis,start,end:time,duration,award,index});
 }
 const e=project.event;
 add('opening','opening','盛典开场','欢迎来到'+e.year+' '+e.name+'。',6);
 if(e.intro)add('intro','intro','评选说明',e.intro,5);
 project.awards.forEach((a,i)=>{
  add(a.id+':title','title','奖名：'+a.title,a.title,3.5,a,i);
  if(a.nominees.length)add(a.id+':nominees','nominees','提名：'+a.title,'获得提名的有，'+a.nominees.join('，')+'。',5.5,a,i);
  add(a.id+':winner','winner','揭晓：'+a.title,'获奖者，'+a.winner+'。',5,a,i);
  add(a.id+':reason','reason','理由：'+a.title,a.narration,a.reasonSeconds,a,i);
 });
 add('closing','closing','盛典闭幕',e.closing,6);
 return result;
}
export function frameAt(segments,t){
 const time=Math.min(Math.max(0,Number(t)||0),segments.at(-1).end-.00001);
 const seg=segments.find(s=>time<s.end)||segments.at(-1);return {...seg,local:time-seg.start};
}
export function formatTime(t){const s=Math.max(0,Math.floor(t));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function stamp(t){const n=Math.round(t*1000);return [Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+','+String(n%1000).padStart(3,'0');}
export function subtitles(segments,audio={}){
 const rows=segments.map((s,i)=>{const start=s.start+.35,end=Math.min(s.end-.35,start+(audio[s.id]?.duration??s.duration-.7));return (i+1)+'\n'+stamp(start)+' --> '+stamp(end)+'\n'+s.caption+'\n';});
 return rows.join('\n');
}
