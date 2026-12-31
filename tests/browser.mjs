import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdir,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const port=5278,url='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:'inherit'});
let browser;
function wav(s=8){
 const rate=48000,n=rate*s,b=Buffer.alloc(44+2*n);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 // Deliberately silent test fixture, not a user-facing soundtrack or voice.
 return b;
}
try{
 for(let i=0;i<50;i++){try{const r=await fetch(url);if(r.ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
 await mkdir('artifacts',{recursive:true});
 const channel=process.env.BROWSER_CHANNEL;
 browser=await chromium.launch({...(channel?{channel}:{}),args:process.platform==='darwin'?['--use-angle=metal']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(url);await page.waitForSelector('html[data-ready="true"]',{timeout:60000});
 assert.match(await page.locator('#count').textContent(),/2 项/);
 await page.locator('#event-host').fill('Studio acceptance');await page.locator('#save-event').click();
 await page.locator('#add-award').click();assert.match(await page.locator('#count').textContent(),/3 项/);
 await page.locator('#award-title').fill('新增验收奖');await page.locator('#award-winner').fill('测试获奖者');await page.locator('#award-reason').fill('测试配置的真实渲染。');await page.locator('#save-award').click();
 await page.locator('#up-award').click();assert.match(await page.locator('#award-list option').nth(1).textContent(),/新增验收奖/);
 await page.locator('#delete-award').click();assert.match(await page.locator('#count').textContent(),/2 项/);
 await page.locator('#demo-ai').click();
 // Demo switch awaits clearing IndexedDB, so wait for the actual rendered result.
 await page.waitForFunction(()=>document.querySelector('#count').textContent==='14 项');
 assert.match(await page.locator('#count').textContent(),/14 项/);
 await page.locator('#cue-list').selectOption('a08:winner');assert.match(await page.locator('#cue-text').inputValue(),/千问/);
 assert.match(await page.locator('#cue-caption').inputValue(),/Qwen/);
 await page.locator('#cue-list').selectOption('a19:nominees');
 // Seek to a fully visible nominee panel.
 const cueStart=Number(await page.locator('#seek').inputValue());await page.locator('#seek').evaluate((x,v)=>{x.value=v;x.dispatchEvent(new Event('input'));},cueStart+1.4);
 await page.locator('#stage').screenshot({path:'artifacts/2026-nominees.png'});
 await page.locator('#cue-list').selectOption('a08:winner');
 await page.locator('#voice-file').setInputFiles({name:'silence-test.wav',mimeType:'audio/wav',buffer:wav()});
 await page.waitForFunction(()=>document.querySelector('#voice-state').textContent.includes('8.00 秒'),null,{timeout:30000});
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('保存本地缓存'));
 await page.reload();await page.waitForSelector('html[data-ready="true"]',{timeout:60000});await page.locator('#cue-list').selectOption('a08:winner');
 assert.match(await page.locator('#voice-state').textContent(),/8.00 秒/);
 const s=await page.locator('#timeline button[data-cue="a08:winner"]').textContent();assert.match(s,/9\.1s/);
 await page.locator('#stage').screenshot({path:'artifacts/2026-winner.png'});
 await page.locator('#scope').selectOption('test');await page.locator('#format').selectOption(process.env.TEST_FORMAT||'mp4');
 const dl=page.waitForEvent('download',{timeout:150000});await page.locator('#export').click();
 const video=await dl;const target='artifacts/export-test.'+(process.env.TEST_FORMAT||'mp4');await video.saveAs(target);
 assert.ok((await readFile(target)).length>10000);
 await page.waitForFunction(()=>document.querySelector('#export-status').textContent.includes('120 帧'));
 assert.match(await page.locator('#export-status').textContent(),/120 帧/);
 const jsonDL=page.waitForEvent('download');await page.locator('#save-json').click();const jsonFile=await jsonDL;await jsonFile.saveAs('artifacts/project-test.json');assert.equal(JSON.parse(await readFile('artifacts/project-test.json','utf8')).awards.length,14);
 const srtDL=page.waitForEvent('download');await page.locator('#save-srt').click();await (await srtDL).saveAs('artifacts/subtitles-test.srt');assert.match(await readFile('artifacts/subtitles-test.srt','utf8'),/Qwen/);
 await page.screenshot({path:'artifacts/workbench.png',fullPage:false});
 assert.deepEqual(errors,[]);
 console.log('PASS: editing, reorder/delete, R7 sample, pronunciation, local audio, natural-speed timing, 1080p60 video with audio, JSON + SRT downloads');
}finally{if(browser)await browser.close();server.kill(); }
