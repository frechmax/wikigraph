// Smoke test: three topics with shared links + hub articles; prints islands and their names, then renames one.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://frechmax.github.io/wikigraph/#search',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,p)=>p==='measureText'?()=>({width:40}):(typeof p==='string'?(t[p]!==undefined?t[p]:()=>{}):undefined), set:(t,p,v)=>{t[p]=v;return true;}}); w.matchMedia=()=>({matches:false,addEventListener(){}}); w.requestAnimationFrame=f=>setTimeout(()=>f(Date.now()),5); w.onerror=(m,s,l)=>console.log('ERR',m,l); w.fetch=async()=>({ok:false,json:async()=>({})}); }});
const w=dom.window, T=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{ try{
 w.eval(`db.onboarded=1; db.tips={_off:1}; const t0=Date.now()-30*864e5; let i=0; db.nodes={}; db.edges=[];
  const hub=['Berlin','Deutschland','Englische Sprache','1919','Vereinigte Staaten'];
  const T={
   math:{a:['Leonhard Euler','Königsberger Brückenproblem','Knoten (Graphentheorie)','Kante (Graphentheorie)','Baum (Graphentheorie)','Eulerkreisproblem'],s:['Graphentheorie','Mathematik','Diskrete Mathematik','Graph (Graphentheorie)','Topologie (Mathematik)','Kombinatorik']},
   bau:{a:['Walter Gropius','Ludwig Mies van der Rohe','Bauhaus Dessau','Neues Bauen','Marcel Breuer'],s:['Bauhaus','Architektur','Klassische Moderne','Dessau','Weimar','Funktionalismus (Architektur)']},
   viet:{a:['Hanoi','Ha-Long-Bucht','Vietnamkrieg','Ho Chi Minh','Hội An'],s:['Vietnam','Südostasien','Kommunistische Partei Vietnams','Vietnamesische Sprache','Mekong']}};
  for (const [k,v] of Object.entries(T)) v.a.forEach((a,j)=>{ const out=[...v.s.filter(()=>Math.random()<.75), ...v.a.filter(x=>x!==a&&Math.random()<.4), ...hub.filter(()=>Math.random()<.7)]; const f=t0+(i++)*3600e3; db.nodes['de:'+a]={title:a,lang:'de',visits:k==='bau'&&j==0?[f,f+1e7,f+2e7,f+3e7]:[f],first:f,last:f,out}; });
  db.nodes['de:Berlin']={title:'Berlin',lang:'de',visits:[t0,t0+1e8,t0+2e8,t0+3e8,t0+4e8],first:t0-1,last:t0+4e8,out:['Deutschland','Walter Gropius','Bauhaus','Spree','Brandenburger Tor','Leonhard Euler']};
  db.edges.push({f:'de:Leonhard Euler',t:'de:Berlin',ts:t0+1e5},{f:'de:Berlin',t:'de:Walter Gropius',ts:t0+2e5},{f:'de:Ho Chi Minh',t:'de:Berlin',ts:t0+3e5},{f:'de:Königsberger Brückenproblem',t:'de:Hanoi',ts:t0+4e5});
  const D={'Walter Gropius':'deutscher Architekt, Gründer des Bauhauses','Marcel Breuer':'Architekt und Designer am Bauhaus','Hanoi':'Hauptstadt Vietnams','Ha-Long-Bucht':'Bucht in Vietnam','Hội An':'Stadt in Vietnam','Leonhard Euler':'Schweizer Mathematiker','Eulerkreisproblem':'Problem der Graphentheorie'}; for(const k in D) db.nodes['de:'+k].desc=D[k];
  db.view={start:'all'}; save(); G.dirty=true; location.hash='#graph';`);
 await T(500);
 console.log(w.eval(`G.clusters.map(c=>c.name+': '+c.members.map(m=>m.title).join(', ')).join('\\n')`));
 console.log('unclustered:', w.eval(`G.nodes.filter(n=>!n.ghost&&n.cl<0).map(n=>n.title).join(', ')`));
 // rename
 w.eval(`renameCluster(1)`); const pb=w.document.getElementById('popbody'); pb.querySelector('input').value='Moderne Architektur'; pb.querySelector('form').dispatchEvent(new w.Event('submit')); await T(50);
 w.eval(`db.nodes['de:Mies-Haus']={title:'Mies-Haus',lang:'de',visits:[Date.now()],first:Date.now(),last:Date.now(),out:['Bauhaus','Architektur','Ludwig Mies van der Rohe','Klassische Moderne']}; save(); G.dirty=true; rebuild();`);
 console.log('after rename + new article:', w.eval(`G.clusters.map(c=>c.name+(c.own?'*':'')+' ('+c.members.length+')').join(' | ')`));
 w.eval(`select(G.nodes.find(n=>n.cl===0)); document.querySelector('[data-clren]').click()`); console.log('sheet rename opens:', !!w.document.querySelector('#clForm'));
}catch(e){console.log('EXC',e.stack)} process.exit(0);},500);
