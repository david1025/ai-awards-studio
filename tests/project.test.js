import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateProject} from '../src/core/project.js';
import {buildTimeline,frameAt,subtitles} from '../src/core/timeline.js';
import {exportSpec} from '../src/core/export-plan.js';
const fixture=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const team=fixture('../examples/team-awards.json'),ai=fixture('../examples/2026-ai-awards.json');
test('both examples validate, including all 14 final awards and 70 seats',()=>{
 assert.equal(validateProject(team).awards.length,2);
 const a=validateProject(ai).awards;assert.equal(a.length,14);assert.equal(a.reduce((n,x)=>n+x.nominees.length+1,0),70);
 assert.equal(a.find(x=>x.id==='a02').title,'年度最佳个人 AI 助理奖');
 assert.equal(a.find(x=>x.id==='a15').winner,'Claude');
});
test('arbitrary number/order of awards and no nominees',()=>{
 const p=structuredClone(team);p.awards=[p.awards[1]];p.awards[0].nominees=[];
 const t=buildTimeline(validateProject(p));assert.equal(t.length,6);assert.ok(!t.some(x=>x.kind==='nominees'));assert.equal(t.at(-1).end,t.reduce((a,x)=>a+x.duration,0));
});
test('duplicate ids or nominee/winner collision rejected',()=>{
 const p=structuredClone(team);p.awards[1].id=p.awards[0].id;assert.throws(()=>validateProject(p));
 const n=structuredClone(team);n.awards[0].nominees=[n.awards[0].winner];assert.throws(()=>validateProject(n));
});
test('audio longer than default extends real timeline without speed change',()=>{
 const p=validateProject(team),id=p.awards[0].id+':reason',base=buildTimeline(p),clip={[id]:{duration:29.3}},extended=buildTimeline(p,clip),s=extended.find(x=>x.id===id);
 assert.ok(s.duration>=30.4);assert.ok(extended.at(-1).end>base.at(-1).end);assert.equal(frameAt(extended,s.start+1).id,id);
 const sub=subtitles(extended,clip);assert.ok(sub.includes(s.text));assert.ok(!sub.includes('NaN'));
});
test('frame count exact at 60 fps',()=>assert.equal(exportSpec(2,60).frames,120));
test('validation discards non-schema fields',()=>{const p=structuredClone(team);p.key='example';p.awards[0].untrusted='example';const v=validateProject(p);assert.equal(v.key,undefined);assert.equal(v.awards[0].untrusted,undefined);});
test('separate spoken name and visible subtitle, stale overrides ignored',()=>{
 const p=validateProject(ai),t=buildTimeline(p),s=t.find(x=>x.id==='a08:winner');assert.match(s.text,/千问/);assert.match(s.caption,/Qwen/);
 p.awards.find(x=>x.id==='a08').winner='新获奖者';assert.match(buildTimeline(p).find(x=>x.id==='a08:winner').text,/新获奖者/);
});
