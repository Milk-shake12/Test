// IndexedDB wrapper básico (exemplo). O app atual ainda usa LocalStorage.
// Este arquivo é um ponto de partida caso queira migrar para IndexedDB.
(function(){
  const DB_NAME='sma_idb';
  const DB_VER=1;
  const STORES=['meta','users','alunos','professores','turmas','livros','emprestimos','chamadas','protocolos','licencas','documentos'];
  function open(){
    return new Promise((res,rej)=>{
      const r=indexedDB.open(DB_NAME,DB_VER);
      r.onupgradeneeded=()=>{
        const db=r.result;
        STORES.forEach(s=> db.objectStoreNames.contains(s)||db.createObjectStore(s,{keyPath:'id'}));
        if(!db.objectStoreNames.contains('meta_kv')) db.createObjectStore('meta_kv');
      };
      r.onsuccess=()=>res(r.result);
      r.onerror=()=>rej(r.error);
    });
  }
  window.IDB = {
    async put(store,obj){
      const db=await open();
      return new Promise((res,rej)=>{
        const tx=db.transaction(store,'readwrite');
        tx.objectStore(store).put(obj);
        tx.oncomplete=()=>res(true);
        tx.onerror=()=>rej(tx.error);
      });
    },
    async all(store){
      const db=await open();
      return new Promise((res,rej)=>{
        const tx=db.transaction(store,'readonly');
        const req=tx.objectStore(store).getAll();
        req.onsuccess=()=>res(req.result||[]);
        req.onerror=()=>rej(req.error);
      });
    },
    async clear(store){
      const db=await open();
      return new Promise((res,rej)=>{
        const tx=db.transaction(store,'readwrite');
        tx.objectStore(store).clear();
        tx.oncomplete=()=>res(true);
        tx.onerror=()=>rej(tx.error);
      });
    }
  };
})();
