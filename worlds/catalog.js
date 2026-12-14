// Permanent book numbers and the 100 illustrated locations are independent.
function createWorldIndex(groups, other, total) {
  'use strict';
  const themes=groups.concat(other);
  const featured=groups.flatMap((g,gi)=>g.volumes.map((v,vi)=>({...v,gi,vi,featured:true})));
  const entries=Object.create(null);
  const byId=(a,b)=>a.id-b.id;
  const normalized=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  function prepare(v){
    const theme=themes[v.gi];
    v.host=new URL(v.url).hostname;
    v.handle=v.x?.split('/')[3]||'';
    v.search=normalized([v.zh,v.en,v.tags,v.kind,v.genre,v.host,theme.zh,theme.en,theme.code,
      v.handle&&v.handle!=='i'?'@'+v.handle:''].join(' '));
    entries[v.id]=v;
  }
  featured.forEach(prepare);
  let all=featured.slice().sort(byId);
  let pending=null;
  const ready=()=>all.length===total;
  // No external assets or requests to other people's worlds.
  function load(){
    if(ready())return Promise.resolve();
    if(pending)return pending;
    pending=new Promise((resolve,reject)=>{
      const accept=()=>{
        try{
          const records=window.STAR_EXTRA;
          if(!Array.isArray(records)||records.length+featured.length!==total||
              new Set([...featured,...records].map(v=>v.id)).size!==total)
            throw new Error('Directory and featured edition do not match');
          records.forEach(prepare);
          all=featured.concat(records).sort(byId);
          resolve();
        }catch(e){reject(e);}
      };
      if(window.STAR_EXTRA){accept();return;}
      const script=document.createElement('script');
      script.src='directory.js';
      script.onload=accept;
      script.onerror=()=>reject(new Error('The directory is unavailable'));
      document.head.append(script);
    }).catch(e=>{pending=null;window.STAR_EXTRA=null;throw e;});
    return pending;
  }
  function find(text,theme,bookmarks,newest){
    const key=normalized(text),terms=key.split(/\s+/);
    const id=/^#?\d+$/.test(key)?Number(key.replace('#',''))-1:null;
    const result=all.filter(v=>
      (!bookmarks||bookmarks.has(v.id))&&(theme===-1||(theme===-2?v.featured:theme===-3?v.kind==='game':v.gi===theme))&&
      (!key||(id!==null?v.id===id:terms.every(word=>v.search.includes(word)))));
    return newest?result.reverse():result;
  }
  return {themes,featured,entries,ready,load,find,total,slot:n=>featured[n].id,get all(){return all;}};
}
