import './style.css';
import teamDemo from '../examples/team-awards.json';
import aiDemo from '../examples/2026-ai-awards.json';
import {validateProject,readProject,saveProject,createAward} from './core/project.js';
import {buildTimeline,frameAt,formatTime,subtitles} from './core/timeline.js';
import {decodeAudio,scheduleAudio,mixRange} from './core/audio.js';
import {exportSpec,safeFilename} from './core/export-plan.js';
import {encodeMovie} from './core/movie-export.js';
import {createRenderer} from './scene/render.js';
import {storeAsset,removeAsset,clearAssets,readAssets} from './core/asset-store.js';
const $=id=>document.getElementById(id);
const clone=x=>structuredClone(x);
const report=(s)=>{$('status').textContent=s;};
let project=readProject(teamDemo),selected=project.awards[0].id,cue='opening',audio={},voiceBlobs={},logos={},music=null,segments=buildTimeline(project),time=0,playing=false,renderId=0,previewSound=null,playContext=null,voiceContext=null,voiceSource=null,exporting=false,abort=null,synthesizing=false,restoring=true;
const render=createRenderer($('stage'));
const total=()=>segments.at(-1).end;
const draw=()=>{render(project,segments,time,{logos,subtitles:$('subtitles').checked,audio});$('seek').value=time;$('time').textContent=formatTime(time)+' / '+formatTime(total());};
const current=()=>project.awards.find(a=>a.id===selected)||project.awards[0];
const currentCue=()=>segments.find(s=>s.id===cue)||segments[0];
const stop=()=>{playing=false;cancelAnimationFrame(renderId);previewSound?.stop();previewSound=null;try{voiceSource?.stop();}catch{}voiceSource=null;$('play').textContent='播放';};
function syncEvent(){for(const k of ['name','english','host','year','accent','intro','closing'])$('event-'+k).value=project.event[k];}
function syncAwards(){
 const sel=$('award-list');sel.replaceChildren();project.awards.forEach((a,i)=>sel.add(new Option(String(i+1).padStart(2,'0')+' · '+a.title+' / '+a.winner,a.id)));
 selected=current().id;sel.value=selected;$('count').textContent=project.awards.length+' 项';
 const a=current();for(const k of ['title','winner','reason','narration'])$('award-'+k).value=a[k];
 $('award-nominees').value=a.nominees.join('\n');$('award-seconds').value=a.reasonSeconds;$('award-metrics').value=a.metrics.map(m=>m.value+' | '+m.label).join('\n');
 $('delete-award').disabled=project.awards.length===1;$('up-award').disabled=project.awards[0].id===selected;$('down-award').disabled=project.awards.at(-1).id===selected;
}
function syncCue(){
 const s=currentCue();cue=s.id;$('cue-list').value=cue;$('cue-text').value=s.text;$('cue-caption').value=s.caption;
 $('voice-state').textContent=audio[cue]?'已导入 · '+audio[cue].duration.toFixed(2)+' 秒 · 原速':'未导入旁白 · 本段 '+s.duration.toFixed(1)+' 秒';
 $('voice-preview').disabled=!audio[cue];$('voice-download').disabled=!voiceBlobs[cue];$('voice-remove').disabled=!audio[cue];
 for(const el of $('timeline').children)el.classList.toggle('active',el.dataset.cue===cue);
}
function syncTimeline(){
 const oldStart=currentCue().start;segments=buildTimeline(project,audio);
 if(!segments.some(s=>s.id===cue))cue=segments[0].id;
 time=Math.max(0,Math.min(total()-.001,time+currentCue().start-oldStart));
 const select=$('cue-list');select.replaceChildren();const list=$('timeline');list.replaceChildren();
 for(const s of segments){
  select.add(new Option(formatTime(s.start)+' · '+s.label,s.id));
  const b=document.createElement('button');b.className='cue';b.dataset.cue=s.id;
  const label=document.createElement('span');label.textContent=s.label+(audio[s.id]?'  ✓':'');
  const stamp=document.createElement('span');stamp.className='stamp';stamp.textContent=formatTime(s.start)+'  ·  '+s.duration.toFixed(1)+'s';
  b.append(label,stamp);b.onclick=()=>selectCue(s.id,true);list.append(b);
 }
 $('seek').max=total();syncCue();draw();
}
function selectCue(id,seek){if(exporting)return;cue=id;syncCue();if(seek){stop();time=currentCue().start+.65;draw();}}
function persist(next){
 const validated=validateProject(next),old=segments.map(s=>[s.id,s.text]),newMap=Object.fromEntries(buildTimeline(validated).map(s=>[s.id,s.text]));let invalidated=0;
 for(const [id,text] of old){if(!(id in newMap)||newMap[id]!==text){if(audio[id]){delete audio[id];delete voiceBlobs[id];removeAsset('voice:'+id).catch(()=>{});invalidated++;}}}
 for(const id of Object.keys(logos))if(!validated.awards.some(a=>a.id===id)){logos[id].close?.();delete logos[id];removeAsset('logo:'+id).catch(()=>{});}
 project=saveProject(validated);stop();syncEvent();syncAwards();syncTimeline();report('已保存设置'+(invalidated?'；已清除 '+invalidated+' 段旧旁白，请按新稿重新导入':''));
}
async function loadDemo(demo){
 if(!confirm('切换示例将替换当前项目配置并清除本次会话的音频和Logo，继续？'))return;
 await clearAssets();stop();for(const im of Object.values(logos))im.close?.();audio={};voiceBlobs={};logos={};music=null;$('music-name').textContent='未导入，默认静音';selected=demo.awards[0].id;cue='opening';time=0;persist(clone(demo));
}
function error(e){report(e?.message||String(e));}
function protect(fn){return async (...args)=>{if(restoring){report('本地素材恢复中，请稍候。');return;}if(exporting){report('正在导出，请等待或取消。');return;}try{await fn(...args);}catch(e){error(e);}};}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
$('demo-team').onclick=protect(()=>loadDemo(teamDemo));$('demo-ai').onclick=protect(()=>loadDemo(aiDemo));
$('save-json').onclick=()=>download(new Blob([JSON.stringify(project,null,2)+'\n'],{type:'application/json'}),'awards-project.json');
$('import').onchange=protect(async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>1024*1024)throw Error('项目 JSON 文件过大');await loadDemo(validateProject(JSON.parse(await f.text())));});
$('save-event').onclick=protect(()=>{const n=clone(project);for(const k of ['name','english','host','year','accent','intro','closing'])n.event[k]=$('event-'+k).value;persist(n);});
$('award-list').onchange=protect(()=>{selected=$('award-list').value;syncAwards();});
$('save-award').onclick=protect(()=>{
 const n=clone(project),a=n.awards.find(x=>x.id===selected);for(const k of ['title','winner','reason','narration'])a[k]=$('award-'+k).value;
 a.nominees=$('award-nominees').value.split('\n').map(x=>x.trim()).filter(Boolean);a.reasonSeconds=Number($('award-seconds').value);
 a.metrics=$('award-metrics').value.split('\n').filter(x=>x.trim()).map(x=>{const [value,...label]=x.split('|');return {value:value.trim(),label:label.join('|').trim()};});persist(n);
});
$('add-award').onclick=protect(()=>{const n=clone(project),a=createAward();n.awards.push(a);selected=a.id;persist(n);});
$('delete-award').onclick=protect(()=>{if(!confirm('删除当前奖项及其本次会话的音频和Logo？'))return;const n=clone(project);n.awards=n.awards.filter(a=>a.id!==selected);selected=n.awards[0]?.id;persist(n);});
function reorder(d){const n=clone(project),i=n.awards.findIndex(a=>a.id===selected),j=i+d;if(j<0||j>=n.awards.length)return;[n.awards[i],n.awards[j]]=[n.awards[j],n.awards[i]];persist(n);}
$('up-award').onclick=protect(()=>reorder(-1));$('down-award').onclick=protect(()=>reorder(1));
$('logo').onchange=protect(async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>15*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('请选择小于 15MB 的 PNG、JPEG、WebP');const id=selected,img=await createImageBitmap(f);logos[id]?.close();logos[id]=img;await storeAsset({id:'logo:'+id,blob:f});report('Logo 已导入');draw();});
$('remove-logo').onclick=protect(async()=>{logos[selected]?.close();delete logos[selected];await removeAsset('logo:'+selected);draw();report('Logo 已移除');});
$('cue-list').onchange=protect(()=>selectCue($('cue-list').value,true));
$('save-cue').onclick=protect(()=>{const n=clone(project),s=currentCue();n.speech??={};n.speech[s.id]={basis:s.basis,text:$('cue-text').value,caption:$('cue-caption').value};persist(n);});
$('subtitles').onchange=()=>draw();
$('seek').oninput=()=>{if(exporting)return;stop();time=Number($('seek').value);cue=frameAt(segments,time).id;syncCue();draw();};
$('play').onclick=protect(async()=>{
 if(playing){stop();return;} if(time>=total()-.02)time=0;
 if(!playContext)playContext=new AudioContext({sampleRate:48000});await playContext.resume();
 const start=time;previewSound=scheduleAudio(playContext,playContext.destination,segments,audio,music,start,total());playing=true;$('play').textContent='暂停';
 function tick(){if(!playing)return;time=Math.min(total(),start+Math.max(0,playContext.currentTime-previewSound.when));draw();const id=frameAt(segments,time).id;if(id!==cue){cue=id;syncCue();}if(time>=total()-.005){stop();return;}renderId=requestAnimationFrame(tick);}tick();
});
$('voice-file').onchange=protect(async e=>{const f=e.target.files[0],id=cue,oldText=currentCue().text;e.target.value='';if(!f)return;const b=await decodeAudio(f);const found=segments.find(s=>s.id===id&&s.text===oldText);if(!found)throw Error('片段已更新，请重新选择');if(b.duration>180)throw Error('单段旁白不得超过 180 秒');audio[id]=b;voiceBlobs[id]=f;stop();syncTimeline();await cacheVoice(id,oldText,f);report('已导入原速旁白并保存本地缓存。时间轴自动延长。');});
$('voice-remove').onclick=protect(async()=>{delete audio[cue];delete voiceBlobs[cue];await removeAsset('voice:'+cue);stop();syncTimeline();});
$('voice-download').onclick=()=>{const b=voiceBlobs[cue];if(b)download(b,b.name||safeFilename(cue)+'.wav');};
async function cacheVoice(id,text,blob){try{await storeAsset({id:'voice:'+id,text,blob});}catch{throw Error('旁白已在内存就绪，但本地缓存失败；请点击下载原始录音，避免刷新丢失。');}}
$('voice-preview').onclick=protect(async()=>{stop();if(voiceContext)await voiceContext.close();const b=audio[cue];if(!b)throw Error('请先导入旁白');voiceContext=new AudioContext();await voiceContext.resume();const s=voiceContext.createBufferSource();s.buffer=b;s.connect(voiceContext.destination);s.start();voiceSource=s;report('正在试听原速旁白');});
$('music').onchange=protect(async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;music=await decodeAudio(f);stop();$('music-name').textContent=f.name;await storeAsset({id:'music',blob:f,name:f.name});report('已导入本地背景音乐');});
$('remove-music').onclick=protect(async()=>{music=null;await removeAsset('music');stop();$('music-name').textContent='未导入，默认静音';});
$('save-srt').onclick=()=>download(new Blob([subtitles(segments,audio)],{type:'text/plain;charset=utf-8'}),'awards.srt');
$('voice-generate').onclick=protect(async()=>{
 if(synthesizing)return;const id=cue,script=currentCue().text,key=$('api-key').value.trim();if(!key)throw Error('请输入 API Key');
 if(!confirm('将当前片段稿件和 API Key 发送给火山方舟生成真实配音，可能计费。是否继续？'))return;
 synthesizing=true;$('voice-generate').disabled=true;
 try{report('正在请求方舟，可能需要几分钟；勿重复提交。');const res=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,text:script,voice:$('voice-style').value,confirm:true})});
  if(!res.ok){const info=await res.json().catch(()=>({error:'本地配音服务未启动或连接失败'}));throw Error(info.error||'配音失败，请先查看供应商用量');}
  const blob=await res.blob(),b=await decodeAudio(blob);if(!segments.some(s=>s.id===id&&s.text===script))throw Error('片段已变更；未覆盖原音频');if(b.duration>180)throw Error('生成片段异常长');audio[id]=b;voiceBlobs[id]=blob;stop();syncTimeline();await cacheVoice(id,script,blob);report('真实配音已就绪并保存本地缓存，点击试听。');
 }finally{synthesizing=false;$('voice-generate').disabled=false;}
});
$('export').onclick=async()=>{
 if(restoring||exporting||synthesizing){report('有生成任务正在进行，请等待完成。');return;}stop();if(voiceContext){await voiceContext.close().catch(()=>{});voiceContext=null;}
 const format=$('format').value,fps=Number($('fps').value),scope=$('scope').value,seg=currentCue(),start=scope==='all'?0:seg.start,end=scope==='all'?total():scope==='test'?Math.min(seg.end,seg.start+2):seg.end;
 const bitrate=12000000,spec=exportSpec(end-start,fps,bitrate),name=safeFilename(project.event.year+'-'+project.event.name+'-'+(scope==='all'?'full':seg.id))+'.'+format;
 let handle=null;const status=$('export-status');let controls=[];
 try{
  exporting=true;abort=new AbortController();controls=[...document.querySelectorAll('button,input,textarea,select')].filter(e=>e.id!=='cancel'&&!e.disabled);controls.forEach(e=>e.disabled=true);$('cancel').disabled=false;
  if(spec.estimatedBytes>240*1024*1024){if(!window.showSaveFilePicker)throw Error('长视频需支持直接保存到磁盘的浏览器，请用 Chrome/Edge 或分段导出。');handle=await window.showSaveFilePicker({suggestedName:name});}
  status.textContent='正在准备音轨与编码器…';$('progress').value=0;
  const audioBuffer=await mixRange(segments,audio,music,start,end);
  const result=await encodeMovie({canvas:$('stage'),renderFrame:t=>render(project,segments,start+t,{logos,subtitles:$('subtitles').checked,audio}),seconds:end-start,fps,bitrate,format,audioBuffer,fileHandle:handle,signal:abort.signal,onProgress:(a,b,phase)=>{$('progress').value=a/b;status.textContent=phase==='finalizing'?'正在封装视频…':'逐帧导出 '+a+' / '+b;}});
  if(result.blob)download(result.blob,name);status.textContent='导出完成 · '+result.spec.frames+' 帧 · '+result.spec.duration.toFixed(2)+' 秒';
 }catch(e){status.textContent='导出未完成：'+e.message;}
 finally{exporting=false;abort=null;controls.forEach(e=>e.disabled=false);$('cancel').disabled=true;syncAwards();syncCue();draw();}
};
$('cancel').onclick=()=>abort?.abort();
syncEvent();syncAwards();syncTimeline();report('恢复本机媒体缓存…');
(async()=>{
 let count=0;
 try{
  const records=await readAssets();
  for(const r of records){try{
   if(r.id==='music'){music=await decodeAudio(r.blob);$('music-name').textContent=r.name||'本地背景音乐';}
   else if(r.id.startsWith('voice:')){const id=r.id.slice(6);if(segments.some(s=>s.id===id&&s.text===r.text)){audio[id]=await decodeAudio(r.blob);voiceBlobs[id]=r.blob;count++;}else await removeAsset(r.id);}
   else if(r.id.startsWith('logo:')){const id=r.id.slice(5);if(project.awards.some(a=>a.id===id))logos[id]=await createImageBitmap(r.blob);else await removeAsset(r.id);}
  }catch{await removeAsset(r.id).catch(()=>{});}}
  report('就绪 · 恢复 '+count+' 段旁白；素材仅在本机。');
 }catch{report('本地缓存不可用。请下载原始录音再关闭页面。');}
 finally{restoring=false;syncTimeline();document.documentElement.dataset.ready='true';}
})();
