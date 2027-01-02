/* Flashcard deck, progress scheduling, and independent solution validation. */
const F2LStudy = (() => {
 const e=typeof module!=='undefined'&&module.exports?require('./engine.js'):Engine;
 const names={paired:'Fertige Paare',white:'Weiß oben',same:'Gleiche Farbe oben',different:'Unterschiedliche Farben oben',lower:'Steine unten / in der Mitte'};
 const id=o=>[o.cp,o.ep,o.cw,o.ea].join('/');
 const sticker=(s,k,n)=>s.find(v=>v.k===k&&e.eq(v.n,n))?.c;
 const inverse=ms=>ms.slice().reverse().map(v=>v.endsWith('2')?v:v.endsWith("'")?v[0]:v+"'");
 function category(s){
   let o=e.config(s);if(o.cp>=4||o.ep>=4)return 'lower';
   if(o.cw==='U')return 'white';
   let topC=sticker(s,'c',e.N.U),topE=sticker(s,'e',e.N.U);
   if(topC!==topE)return 'different';
   const cp=e.C[o.cp],ep=e.E[o.ep],side=e.directions(ep).find(f=>f!=='U');
   let adjacent=cp.reduce((a,v,i)=>a+Math.abs(v-ep[i]),0)===1;
   return adjacent&&sticker(s,'c',e.N[side])===sticker(s,'e',e.N[side])?'paired':'same';
 }
 function normalize(s){let o=e.config(s);if(o.cp>=4||o.ep>=4)return s;for(let i=0;i<4;i++){if(e.config(s).cp===0)return s;s=e.move(s,'U')}return s}
 const byKey=new Map();
 for(const {s} of e.all.values()){
   if(e.key(s)===e.key(e.target))continue;
   const canonical=normalize(s),cfg=e.config(canonical),k=id(cfg);
   if(!byKey.has(k))byKey.set(k,{key:k,cfg,group:category(canonical),variants:[]});
   byKey.get(k).variants.push(e.config(s));
 }
 const deck=[...byKey.values()];
 const filter=group=>deck.filter(c=>group==='all'||group==='upper'&&c.group!=='lower'||c.group===group);
 const fresh=()=>({turn:0,records:{}});
 function grade(stats,key,rating,now=Date.now()){
   const old=stats.records[key]||{attempts:0,good:0,streak:0};
   const turn=stats.turn+1,streak=rating==='good'?old.streak+1:0;
   const gap=rating==='again'?2:rating==='hard'?4:999999;
   const delay=rating==='good'?[1,3,7,14,30][Math.min(4,streak-1)]*86400000:rating==='again'?60000:300000;
   return {turn,records:{...stats.records,[key]:{attempts:old.attempts+1,good:old.good+(rating==='good'?1:0),streak,rating,dueTurn:turn+gap,dueAt:now+delay}}};
 }
 function pick(pool,stats,last=null,now=Date.now(),random=Math.random){
   let candidates=pool.length>1?pool.filter(c=>c.key!==last):pool.slice();if(!candidates.length)return null;
   let due=candidates.filter(c=>{let r=stats.records[c.key];return r&&r.rating!=='good'&&(r.dueTurn<=stats.turn||r.dueAt<=now)});
   if(!due.length)due=candidates.filter(c=>{let r=stats.records[c.key];return r&&r.dueAt<=now});
   if(!due.length)due=candidates.filter(c=>!stats.records[c.key]);
   if(!due.length){let min=Math.min(...candidates.map(c=>stats.records[c.key]?.dueAt??0));due=candidates.filter(c=>(stats.records[c.key]?.dueAt??0)===min)}
   return due[Math.min(due.length-1,Math.floor(random()*due.length))];
 }
 function counts(pool,stats){let seen=0,known=0,attempts=0;for(let c of pool){let r=stats.records[c.key];if(r){seen++;attempts+=r.attempts;if(r.streak>=2)known++}}return {seen,known,attempts,total:pool.length}}
 function parseMoves(raw){let cleaned=raw.replace(/[’′]/g,"'").replace(/\s+/g,'').toUpperCase();if(!cleaned)return [];let moves=cleaned.match(/[URFLBD](?:2|')?/g)||[];if(moves.join('')!==cleaned||moves.length>100)return null;return moves}
 function verify(cfg,moves){
   const sol=e.solve(cfg);if(!sol||!moves)return {pair:false,preserve:false};
   let pair=e.key(e.run(sol.s,moves))===e.key(e.target);
   const slots=new Set([0]);if(cfg.cp>=4)slots.add(cfg.cp-4);if(cfg.ep>=4)slots.add(cfg.ep-4);
   const protectedCells=[];
   for(let n of Object.values(e.N)){let axis=n.findIndex(Boolean),dims=[0,1,2].filter(v=>v!==axis);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){let p=[...n];p[dims[0]]=a;p[dims[1]]=b;if(p[1]<=0&&![...slots].some(s=>e.eq(p,e.C[s+4])||e.eq(p,e.E[s+4])))protectedCells.push({p,n,c:'x'})}}
   return {pair,preserve:e.key(e.run(protectedCells,moves))===e.key(protectedCells)};
 }
 const api={names,deck,filter,fresh,grade,pick,counts,parseMoves,verify,inverse,category};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 return api;
})();