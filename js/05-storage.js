/* ===== storage (falls back quietly if the browser blocks it) ===== */
/** Storage wrapper: uses localStorage, but falls back to an in-memory object if the browser blocks it (private mode, file:// restrictions). */
const mem={};
const store={get(k){try{const v=localStorage.getItem(k);return v?JSON.parse(v):null;}catch(e){return mem[k]||null;}},
             set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){mem[k]=v;}},
             del(k){try{localStorage.removeItem(k);}catch(e){}delete mem[k];}};

