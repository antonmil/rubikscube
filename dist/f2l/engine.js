const Engine = (() => {
 const N={R:[1,0,0],L:[-1,0,0],U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1]};
 const C=[[1,1,1],[-1,1,1],[-1,1,-1],[1,1,-1],[1,-1,1],[-1,-1,1],[-1,-1,-1],[1,-1,-1]];
 const E=[[0,1,1],[1,1,0],[0,1,-1],[-1,1,0],[1,0,1],[-1,0,1],[-1,0,-1],[1,0,-1]];
 const eq=(a,b)=>a.every((v,i)=>v===b[i]);
 const rotate=(v,a,t)=>{let [x,y,z]=v, c=Math.cos(t),s=Math.sin(t);return a===0?[x,c*y-s*z,s*y+c*z]:a===1?[c*x+s*z,y,-s*x+c*z]:[c*x-s*y,s*x+c*y,z]};
 const rot=(v,a,t)=>rotate(v,a,t).map(Math.round);
 const parse=m=>{let n=N[m[0]],a=n.findIndex(x=>x);return {a,layer:n[a],t:(m.includes("'")?1:-1)*n[a]*Math.PI/2*(m.endsWith('2')?2:1)}};
 const move=(s,m)=>{let {a,layer,t}=parse(m);return s.map(v=>v.p[a]===layer?{...v,p:rot(v.p,a,t),n:rot(v.n,a,t)}:v)};
 const run=(s,m)=>m.reduce(move,s);
 const inverse=m=>m.slice().reverse().map(v=>v.endsWith('2')?v:v.endsWith("'")?v[0]:v+"'");
 const target=[{p:C[4],n:N.D,c:'W',k:'c'},{p:C[4],n:N.F,c:'A',k:'c'},{p:C[4],n:N.R,c:'B',k:'c'},{p:E[4],n:N.F,c:'A',k:'e'},{p:E[4],n:N.R,c:'B',k:'e'}];
 const key=s=>s.map(v=>v.p.join('')+'/'+v.n.join('')).join('|');
 const macro=(j,l)=>l.map(m=>{let d=rot(N[m[0]],1,-j*Math.PI/2), f=Object.keys(N).find(f=>eq(d,N[f]));return f+m.slice(1)});
 const base=[["R","U","R'"],["R","U'","R'"],["R","U2","R'"],["F'","U","F"],["F'","U'","F"],["F'","U2","F"]];
 const cache={};
 function build(mask){
   if(cache[mask])return cache[mask];
   const moves=[['U'],["U'"],['U2']];
   for(let j=0;j<4;j++) if(mask&(1<<j)) moves.push(...base.map(m=>macro(j,m)));
   const best=new Map([[key(target),{s:target,cost:0,path:[]}]]),queue=[best.get(key(target))];
   while(queue.length){queue.sort((a,b)=>a.cost-b.cost);let q=queue.shift();if(q!==best.get(key(q.s)))continue;
     for(let m of moves){let s=run(q.s,inverse(m)),k=key(s),cost=q.cost+m.length;
       if(cost<(best.get(k)?.cost??Infinity)){let v={s,cost,path:[m,...q.path]};best.set(k,v);queue.push(v)}
     }
   }cache[mask]=best;return best;
 }
 const all=build(15);
 const config=s=>({cp:C.findIndex(p=>eq(p,s[0].p)),ep:E.findIndex(p=>eq(p,s[3].p)),cw:Object.keys(N).find(f=>eq(N[f],s[0].n)),ea:Object.keys(N).find(f=>eq(N[f],s[3].n))});
 const ck=o=>[o.cp,o.ep,o.cw,o.ea].join('/');
 const configMap=new Map([...all.values()].map(v=>[ck(config(v.s)),v.s]));
 function solve(o){let s=configMap.get(ck(o));if(!s)return null;let mask=1;if(o.cp>=4)mask|=1<<(o.cp-4);if(o.ep>=4)mask|=1<<(o.ep-4);let r=build(mask).get(key(s));return {s,path:r?.path??[],cost:r?.cost??0,solved:!!r};}
 const directions=p=>Object.keys(N).filter(f=>N[f].every((v,i)=>!v||p[i]===v));
 // A new position selects a cubie; clicking its current position cycles its legal orientations.
 function selectPiece(o,kind,i){
   const ps=kind==='c'?C:E, pk=kind==='c'?'cp':'ep', ok=kind==='c'?'cw':'ea';
   if(!ps[i])return {...o};
   const ds=directions(ps[i]);
   const ori=o[pk]===i?ds[(ds.indexOf(o[ok])+1)%ds.length]:ds.includes(o[ok])?o[ok]:ds[0];
   return {...o,[pk]:i,[ok]:ori};
 }
 if(typeof module!=='undefined') module.exports={N,C,E,eq,rotate,parse,move,run,target,key,config,solve,directions,selectPiece,all};
 return {N,C,E,eq,rotate,parse,move,run,target,key,config,solve,directions,selectPiece,all};
})();
