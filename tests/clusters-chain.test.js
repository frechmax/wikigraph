// Smoke test: five unrelated topics glued together by a reading chain + 4 loose articles; they should come out as separate islands.
const {JSDOM}=require('jsdom'); const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://frechmax.github.io/wikigraph/#search',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,p)=>p==='measureText'?()=>({width:40}):(typeof p==='string'?(t[p]!==undefined?t[p]:()=>{}):undefined), set:(t,p,v)=>{t[p]=v;return true;}}); w.matchMedia=()=>({matches:false,addEventListener(){}}); w.requestAnimationFrame=f=>setTimeout(()=>f(Date.now()),5); w.onerror=(m,s,l)=>console.log('ERR',m,l); w.fetch=async()=>({ok:false,json:async()=>({})}); }});
const w=dom.window, T=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{ try{
 w.eval(`db.onboarded=1; db.tips={_off:1}; const t0=Date.now()-30*864e5; let i=0; db.nodes={}; db.edges=[];
  const hub=['Deutschland','Englische Sprache','Vereinigte Staaten','Griechische Sprache'];
  const T={oly:{a:['Olympische Spiele','Olympisches Dorf','Münchner Olympia-Attentat','Olympisches Dorf (München)'],s:['Olympische Sommerspiele 1972','München','IOC','Sport']},
   phil:{a:['Thales','Anaximander','Anaximenes','Empedokles','Parmenides','Archimedes'],s:['Vorsokratiker','Antike Philosophie','Milet','Hellmut Flashar','Aristoteles','Platon']},
   law:{a:['Akoma Ntoso','European Legislation Identifier','OASIS'],s:['XML','Gesetzgebung','Rechtsinformatik']},
   ship:{a:['Schiffshebewerk','Schiffshebewerk Niederfinow','Schrägaufzug von Blackhill','Schiffshebewerk Strépy-Thieu'],s:['Kanal','Binnenschifffahrt','Schleuse']},
   web:{a:['GRPC','HTTP/2','Hypertext Transfer Protocol','Cross-Origin Resource Sharing'],s:['Internet','Webbrowser','Protokoll (Informatik)','JSON']}};
  const all=[]; for (const [k,v] of Object.entries(T)) v.a.forEach(a=>{ const out=[...v.s.filter(()=>Math.random()<.7), ...v.a.filter(x=>x!==a&&Math.random()<.35), ...hub.filter(()=>Math.random()<.6)]; const f=t0+(i++)*3600e3; db.nodes['de:'+a]={title:a,lang:'de',visits:[f],first:f,last:f,out}; all.push(a); });
  for (const x of ['Big Five (Psychologie)','Serendipität','Berghain','Polyneuropathie']) { const f=t0+(i++)*3600e3; db.nodes['de:'+x]={title:x,lang:'de',visits:[f],first:f,last:f,out:hub.slice(0,2)}; all.push(x); }
  for (let j=0;j<all.length-1;j++) if (Math.random()<.6) db.edges.push({f:'de:'+all[j],t:'de:'+all[j+1],ts:t0+j*1e5});   // reading chain across topics
  db.nodes['de:Akoma Ntoso'].out.push('Hypertext Transfer Protocol'); db.nodes['de:Thales'].out.push('Olympische Spiele');
  db.view={start:'all'}; save(); G.dirty=true; location.hash='#graph';`);
 await T(500);
 console.log(w.eval(`G.clusters.map(c=>c.name+': '+c.members.map(m=>m.title).join(', ')).join('\\n')`));
 console.log('unclustered:', w.eval(`G.nodes.filter(n=>!n.ghost&&n.cl<0).map(n=>n.title).join(', ')`));
 }catch(e){console.log('EXC',e.stack)} process.exit(0);},500);
