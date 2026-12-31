export async function decodeAudio(blob){
 if(!blob||blob.size>100*1024*1024)throw Error('音频文件需小于100MB');
 const context=new AudioContext({sampleRate:48000});
 try{const audio=await context.decodeAudioData(await blob.arrayBuffer());if(!Number.isFinite(audio.duration)||audio.duration<=0||audio.duration>3600)throw Error('无效音频');return audio;}
 finally{await context.close();}
}
function connect(source,gain,context,output,volume){const node=context.createGain();node.gain.value=volume;source.connect(node).connect(output);return node;}
export function scheduleAudio(context,output,segments,audio,music,start=0,end=segments.at(-1).end,when=context.currentTime+.035){
 const sources=[];
 for(const s of segments){const b=audio[s.id];if(!b)continue;
  const at=s.start+.35,stop=at+b.duration,from=Math.max(at,start),to=Math.min(stop,end);
  if(to<=from)continue;
  const src=context.createBufferSource();src.buffer=b;connect(src,1,context,output,.84);src.start(when+from-start,from-at,to-from);sources.push(src);
 }
 if(music&&end>start){const src=context.createBufferSource();src.buffer=music;src.loop=true;connect(src,1,context,output,.13);src.start(when,start%music.duration,end-start);sources.push(src);}
 return {when,stop(){for(const src of sources)try{src.stop();}catch{}}};
}
export async function mixRange(segments,audio,music,start,end){
 if(!music&&!segments.some(s=>audio[s.id]&&s.start+.35<end&&s.start+.35+audio[s.id].duration>start))return null;
 const length=Math.ceil((end-start)*48000);
 const ctx=new OfflineAudioContext(2,length,48000);scheduleAudio(ctx,ctx.destination,segments,audio,music,start,end,0);return ctx.startRendering();
}
