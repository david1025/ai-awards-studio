import { defineConfig } from 'vite';
const target='http://127.0.0.1:8765';
const proxy={'/api/voice':{target,changeOrigin:true,configure(p){p.on('proxyReq',(out,req)=>{
 const host=req.headers.host||'';
 if(/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host)&&req.headers.origin==='http://'+host) out.setHeader('Origin',target);
 else out.removeHeader('Origin');
});}}};
export default defineConfig({base:'./',server:{host:'127.0.0.1',proxy},preview:{host:'127.0.0.1',proxy}});
