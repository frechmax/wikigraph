// Smoke test: builds a synthetic 60-article graph and runs the layouts (net, relayout, time, back to net).
// Run: npm test   (needs `npm i` once for jsdom)
const {JSDOM}=require('jsdom'); const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://frechmax.github.io/wikigraph/#search',
 beforeParse(w){ w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({}, {get:(t,p)=>p==='measureText'?()=>({width:40}):(typeof p==='string'?(t[p]!==undefined?t[p]:()=>{}):undefined), set:(t,p,v)=>{t[p]=v;return true;}});
  w.matchMedia=()=>({matches:false,addEventListener(){}}); w.fetch=async()=>({ok:false,json:async()=>({})}); w.requestAnimationFrame=f=>setTimeout(()=>f(Date.now()),5); w.onerror=(m,s,l)=>console.log('ERR',m,l); }});
const w=dom.window;
setTimeout(async()=>{ try{
 w.eval(`(()=>{const now=Date.now(),D=864e5; db.onboarded=1; db.tips={_off:1}; db.nodes={}; db.edges=[];
  for(let g=0;g<4;g++) for(let i=0;i<15;i++){ const t='G'+g+'_'+i; const out=[]; for(let j=0;j<15;j++) if(j!==i && Math.random()<.4) out.push('G'+g+'_'+j); if(Math.random()<.15) out.push('G'+((g+1)%4)+'_'+Math.floor(Math.random()*15)); out.push('Ext'+g+'_'+(i%3));
   const f=now-(g*15+i)*D; db.nodes['de:'+t]={title:t,lang:'de',visits:[f],first:f,last:f,out}; }
  for(let i=0;i<40;i++){ const a='G'+(i%4)+'_'+(i%15), b='G'+(i%4)+'_'+((i+1)%15); db.edges.push({f:'de:'+a,t:'de:'+b,ts:now}); }
  db.view={start:'all'}; current=null; save(); G.dirty=true; location.hash='#graph'; })()`);
 await new Promise(r=>setTimeout(r,500));
 const sep=()=>w.eval(`(()=>{ const cs=new Map(); G.nodes.filter(n=>!n.ghost&&n.cl>=0).forEach(n=>{ if(!cs.has(n.cl)) cs.set(n.cl,[]); cs.get(n.cl).push(n); }); let intra=0,ni=0; const cen=[]; for(const m of cs.values()){ const cx=m.reduce((s,n)=>s+n.x,0)/m.length, cy=m.reduce((s,n)=>s+n.y,0)/m.length; cen.push([cx,cy]); m.forEach(n=>{intra+=Math.hypot(n.x-cx,n.y-cy); ni++;}); } let inter=0,nn=0; for(let i=0;i<cen.length;i++) for(let j=i+1;j<cen.length;j++){ inter+=Math.hypot(cen[i][0]-cen[j][0],cen[i][1]-cen[j][1]); nn++; } let ov=0; const N=G.nodes; for(let i=0;i<N.length;i++) for(let j=i+1;j<N.length;j++) if(Math.hypot(N[i].x-N[j].x,N[i].y-N[j].y)<N[i].r+N[j].r) ov++; return JSON.stringify({clusters:cs.size, intra:Math.round(intra/ni), inter:Math.round(inter/Math.max(1,nn)), overlaps:ov}); })()`);
 w.eval(`for(let i=0;i<300;i++) tick();`); console.log('before (no islands sim):', sep());
 w.eval(`untangle(true); for(let i=0;i<600;i++) tick();`); console.log('after relayout:', sep(), 'boost', w.eval('G.boost.toFixed(2)'));
 w.eval(`setLayout('time'); for(let i=0;i<200;i++) tick(); draw();`); console.log('time lanes', w.eval('JSON.stringify(G.lanes.map(l=>l.name))'), 'ticks', w.eval('G.ticks.length'), sep());
 w.eval(`document.getElementById('gUntangle').click(); for(let i=0;i<50;i++) tick(); document.getElementById('gFilter').click(); console.log(document.getElementById('popbody').querySelectorAll('.chip').length); document.querySelector('[data-t="v:ghostLines"]').click(); document.querySelector('[data-t="v:layout:net"]').click(); db.view.layout='radial'; console.log('vw',VW().layout); for(let i=0;i<100;i++) tick(); draw(); select(G.nodes.find(n=>!n.ghost)); draw();`); console.log('net back ok', sep());
 // time window: 12 h span (seed spans 60 days, so it is offered)
 w.eval(`TW.span=.5; TW.v=1000; twApply();`); console.log('12h:', w.eval(`document.getElementById('tspan').textContent+' | '+document.getElementById('tlab').textContent+' | nodes '+G.nodes.filter(n=>!n.ghost).length`));
 w.eval(`TW.span=0; TW.v=1000; twApply();`);
 // focus: empty tap with sheet open only closes the sheet, the next empty tap leaves focus; a double tap keeps focus
 const st=()=>w.eval(`JSON.stringify({focus:!!G.focus, sheet:!!G.sel})`);
 w.eval(`closeSheet(); const f=G.nodes.find(n=>!n.ghost); setFocus(f.key); select(f); tap(5,5,null);`); await new Promise(r=>setTimeout(r,400)); console.log('focus tap1 (sheet open)', st());
 w.eval(`lastTap=null; tap(5,5,null);`); await new Promise(r=>setTimeout(r,400)); console.log('focus tap2 (empty)', st());
 w.eval(`setFocus(G.nodes.find(n=>!n.ghost).key); lastTap=null; tap(5,5,null); tap(6,6,null);`); await new Promise(r=>setTimeout(r,400)); console.log('focus double tap', st());
 // drag on a faded node pans the view instead of moving it; a lit node still drags
 console.log('faded drag', w.eval(`(()=>{ setFocus(null); const s=G.nodes.find(n=>!n.ghost&&n.adj.size); select(s); const f=G.nodes.find(n=>!n.ghost&&n!==s&&!s.adj.has(n)); const ev=(t,x,y)=>{ const e=new MouseEvent(t,{bubbles:true}); Object.defineProperties(e,{pointerId:{value:1},pointerType:{value:'touch'},offsetX:{value:x},offsetY:{value:y}}); cv.setPointerCapture=()=>{}; cv.dispatchEvent(e); };
  const drag=n=>{ const sx=n.x*G.cam.k+G.cam.x+G.W/2, sy=n.y*G.cam.k+G.cam.y+G.H/2, x0=n.x, c0=G.cam.x; ev('pointerdown',sx,sy); ev('pointermove',sx+60,sy); ev('pointermove',sx+80,sy); ev('pointerup',sx+80,sy); return {moved:Math.round(n.x-x0), cam:Math.round(G.cam.x-c0)}; };
  return JSON.stringify({faded:drag(f), lit:drag(s.adj.values().next().value)}); })()`));
}catch(e){console.log('EXC',e.stack)} process.exit(0); },700);
