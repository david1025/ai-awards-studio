// The active project's user-provided media stays in this browser's IndexedDB.
// Never include media or keys in the portable JSON or network requests.
const DB='ai-awards-studio-assets-v1',STORE='assets';
function open(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function transaction(mode,fn){
 const db=await open();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode);const req=fn(tx.objectStore(STORE));
  tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('本地缓存事务取消'));
 });}finally{db.close();}
}
let queue=Promise.resolve();
function write(fn){const p=queue.catch(()=>{}).then(()=>transaction('readwrite',fn));queue=p;return p;}
export const storeAsset=record=>write(s=>s.put(record));
export const removeAsset=id=>write(s=>s.delete(id));
export const clearAssets=()=>write(s=>s.clear());
export const readAssets=async()=>{await queue.catch(()=>{});return transaction('readonly',s=>s.getAll());};
