import {createStage} from './stage.js';
import {laurel} from './laurel.js';
import {frameAt} from '../core/timeline.js';
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const font=(n,w=600)=>w+' '+n+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
function text(c,s,x,y,w,n,color='#fff1da',weight=600,align='center'){
 c.save();c.font=font(n,weight);while(c.measureText(s).width>w&&n>12){n-=1;c.font=font(n,weight);}
 c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y,w);c.restore();
}
function wrap(c,s,width,n,max=8){
 c.font=font(n,500);
 let lines=[],line='';
 for(const ch of s){if(c.measureText(line+ch).width>width&&line){lines.push(line);line=ch;}else line+=ch;}
 if(line)lines.push(line);
 return lines.length>max&&n>12?wrap(c,s,width,n-2,max):{lines,size:n};
}
function panel(c,x,y,w,h,bg='#160e09',stroke='#8c6b40'){
 c.beginPath();c.roundRect(x,y,w,h,13);c.fillStyle=bg;c.fill();c.strokeStyle=stroke;c.lineWidth=1;c.stroke();
}
function band(c,x,y,w,h,e){c.fillStyle=e;c.fillRect(x,y,w,h);}
function background(c,t,accent){
 c.fillStyle='#080605';c.fillRect(0,0,960,540);
 const radial=c.createRadialGradient(690,460,10,490,230,660);
 radial.addColorStop(0,'#402917');radial.addColorStop(.45,'#17100c');radial.addColorStop(1,'#060506');
 c.fillStyle=radial;c.fillRect(0,0,960,540);
 c.save();c.translate(730,478);c.scale(1,.28);
 for(let i=0;i<6;i++){c.beginPath();c.arc(0,0,95+i*35,0,Math.PI*2);c.strokeStyle=accent+(i%3===0?'9b':'39');c.lineWidth=i%3===0?2:1;c.stroke();}
 for(let i=0;i<70;i++){const a=i*Math.PI/35+.012*t;c.beginPath();c.moveTo(Math.cos(a)*255,Math.sin(a)*255);c.lineTo(Math.cos(a)*269,Math.sin(a)*269);c.strokeStyle=accent+'66';c.stroke();}
 c.restore();
 for(let i=0;i<58;i++){const x=(i*89.332+43)%960,y=(i*31.122+26)%490;const a=.1+.14*(1+Math.sin(i+t*.16))/2;c.fillStyle='rgba(235,199,144,'+a+')';c.fillRect(x,y,i%5===0?1.7:.65,i%5===0?1.7:.65);}
}
function dial(c,t,accent){c.save();c.translate(480,270);c.rotate(.025*t);for(let i=0;i<2;i++){c.beginPath();c.arc(0,0,222+i*9,0,Math.PI*2);c.strokeStyle=accent+'3e';c.stroke();}
 for(let i=0;i<80;i++){c.rotate(Math.PI/40);c.fillStyle=accent+(i%5===0?'78':'32');c.fillRect(-.5,231,1,i%5===0?10:4);}c.restore();}
function heading(c,e,s,idx,total){text(c,'AWARD  '+String(idx+1).padStart(2,'0')+'  /  '+String(total).padStart(2,'0'),480,148,500,19,e.accent,600); text(c,s,480,211,635,43,'#fff1da',700);band(c,298,225,364,1,e.accent);}
function fitLogo(c,im,x,y,w,h){if(!im)return;const r=Math.min(w/im.width,h/im.height);c.drawImage(im,x+(w-im.width*r)/2,y+(h-im.height*r)/2,im.width*r,im.height*r);}
export function createRenderer(canvas){
 const c=canvas.getContext('2d',{alpha:false}),stage=createStage();
 function trophy(t,p,x=453,y=-15,size=560){stage.render(t,p);c.drawImage(stage.canvas,x,y,size,size);}
 return function render(project,segments,time,{logos={},subtitles=false,audio={}}={}){
  const e=project.event,s=frameAt(segments,time),a=s.award,p=s.local/s.duration,accent=e.accent;
  c.setTransform(canvas.width/960,0,0,canvas.height/540,0,0);c.globalAlpha=1;
  background(c,time,accent);
  if(s.kind==='opening'){
   trophy(time,ease(p*3));const x=270;
   c.globalAlpha=ease(s.local/.9);
   text(c,e.host+'  /  PRESENTS',x,100,440,21,accent);
   text(c,e.year,x,220,425,116,'#fff0d7',700);band(c,80,244,380,1.4,accent);
   const {lines,size}=wrap(c,e.name,428,50,2);
   lines.forEach((v,i)=>text(c,v,x,310+i*54,430,size,'#fff0d7',700));
   text(c,e.english,x,437,450,22,accent);
  }else if(s.kind==='intro'||s.kind==='closing'){
   dial(c,time,accent);c.globalAlpha=ease(s.local/.8);
   text(c,e.host+'  /  '+e.year+' '+e.english,480,90,830,24,accent);
   band(c,421,110,118,1,accent);
   text(c,s.kind==='intro'?project.awards.length+' 个值得记住的时刻':e.closing,480,260,850,55,'#fff1da',700);
   if(s.kind==='intro'){const {lines,size}=wrap(c,e.intro,770,24,4);lines.forEach((v,i)=>text(c,v,480,330+i*33,800,size,'#e0bd84',500));}
   else text(c,'THANK YOU',480,355,500,23,accent);
  }else if(s.kind==='title'||s.kind==='nominees'){
   dial(c,time,accent);
   c.globalAlpha=ease(s.local/.55);
   laurel(c,64,270,1,.8);laurel(c,895,270,-1,.8);
   panel(c,110,118,740,318);
   heading(c,e,a.title,s.index,project.awards.length);
   if(s.kind==='title'){
    text(c,'年度荣誉  /  AWARD',480,294,640,26,accent);
    text(c,'即将揭晓',480,357,640,24,'#ecd4a9');
   }else{
    text(c,'获得提名  /  NOMINEES',480,259,640,19,accent);
    a.nominees.forEach((v,i)=>{
     const n=a.nominees.length,x=n===1?480:n===3&&i===2?480:313+334*(i%2),y=300+63*Math.floor(i/2);
     c.save();c.globalAlpha*=ease((s.local-.20-i*.25)/.55);
     panel(c,x-151,y-26,302,51,'#342417','#85653e');text(c,v,x,y+8,280,27,'#fff1da');c.restore();
    });
   }
   text(c,e.host+'  ·  '+e.year+' '+e.english,480,416,690,16,accent,500);
  }else{
   trophy(time,ease(s.local/.8));const x=260;
   c.globalAlpha=ease(s.local/.55);
   if(s.kind==='winner'){
    text(c,a.title,x,125,440,28,accent,700);
    band(c,110,151,300,1,accent);
    text(c,'获奖者  /  AWARD WINNER',x,200,430,19,accent);
    text(c,a.winner,x,281,355,67,'#fff1da',700);
    fitLogo(c,logos[a.id],196,306,128,86);
    laurel(c,60,300,1,.43);laurel(c,460,300,-1,.43);
   }else{
    text(c,'获奖理由  /  CITATION',x,112,440,24,accent);
    band(c,175,132,170,1,accent);
    const wrapped=wrap(c,a.reason,400,30,4),size=wrapped.size;
    const pages=Math.ceil(wrapped.lines.length/4),page=Math.min(pages-1,Math.floor(p*pages)),lines=wrapped.lines.slice(page*4,page*4+4);
    const y=a.metrics.length?210-(lines.length-1)*10:260-(lines.length-1)*16;
    lines.forEach((v,i)=>text(c,v,x,y+i*(size+5),420,size,'#fff1da',500));
    const my=410;
    if(a.metrics.length){a.metrics.forEach((m,i)=>{const mx=60+400*(i+.5)/a.metrics.length;const w=380/a.metrics.length;text(c,m.value,mx,my,w,29,accent,700);text(c,m.label,mx,my+28,w,14,'#ead4b0',500);});}
   }
  }
  c.globalAlpha=1;
  if(subtitles&&s.local>=.35&&s.local<Math.min(s.duration-.35,.35+(audio[s.id]?.duration??s.duration-.7))){
   const wrapped=wrap(c,s.caption,840,22,3),size=wrapped.size;const pages=Math.ceil(wrapped.lines.length/3),part=Math.min(pages-1,Math.floor(p*pages)),lines=wrapped.lines.slice(part*3,part*3+3);
   c.fillStyle='rgba(0,0,0,.72)';c.fillRect(50,510-lines.length*27,860,lines.length*27+12);
   lines.forEach((v,i)=>text(c,v,480,510-(lines.length-1-i)*27,840,size,'#ffffff',500));
  }
  // Soft edges preserve readable holds while avoiding hard cuts.
  const fade=Math.min(ease(s.local/.25),ease((s.duration-s.local)/.30));
  if(fade<1){c.fillStyle='rgba(5,4,3,'+(1-fade)+')';c.fillRect(0,0,960,540);}
  return s;
 }
}
