(function(root){
const V={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]}, faces=['U','R','F','D','L','B'], ring=['F','R','B','L'];
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,k)=>a.map(x=>x*k), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], rot=(v,a)=>add(mul(a,dot(v,a)),mul(cross(a,v),-1));
const axes={U:[[1,0,0],[0,0,1]],D:[[1,0,0],[0,0,-1]],F:[[1,0,0],[0,-1,0]],B:[[-1,0,0],[0,-1,0]],R:[[0,0,-1],[0,-1,0]],L:[[0,0,1],[0,-1,0]]};
const stickers=[], lookup={}; const key=(p,n)=>p.join(',')+'|'+n.join(',');
for(const f of faces)for(let r=0;r<3;r++)for(let c=0;c<3;c++){let n=V[f],p=add(add(n,mul(axes[f][0],c-1)),mul(axes[f][1],r-1));lookup[key(p,n)]=stickers.length;stickers.push({f,p,n,r,c});}
const center=f=>faces.indexOf(f)*9+4, solved=()=>stickers.map(x=>x.f), at=(p,f)=>lookup[key(p,V[f])], idx=(letters)=>{let p=letters.split('').map(f=>V[f]).reduce(add,[0,0,0]);return letters.split('').map(f=>at(p,f))};
const edgeNames=['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'], cornerNames=['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'], edges=edgeNames.map(idx), corners=cornerNames.map(idx), edgeSticker=edges.flat(), edgeIndex=new Map(edgeSticker.map((i,j)=>[i,j]));
const moves=faces.flatMap(f=>[f,f+"'",f+'2']), perm={};
for(const m of moves){const a=V[m[0]],count=m.endsWith('2')?2:m.endsWith("'")?3:1;perm[m]=stickers.map(({p,n})=>{if(dot(p,a)===1)for(let i=0;i<count;i++){p=rot(p,a);n=rot(n,a)}return lookup[key(p,n)]})}
function turn(s,m){let n=Array(54);perm[m].forEach((j,i)=>n[j]=s[i]);return n}
function apply(s,seq){for(const m of typeof seq==='string'?seq.split(/\s+/).filter(Boolean):seq)s=turn(s,m);return s}
function yaw(seq,front){let k=ring.indexOf(front);return seq.split(/\s+/).filter(Boolean).map(m=>ring.includes(m[0])?ring[(ring.indexOf(m[0])+k)%4]+m.slice(1):m)}
const groupKey=(s,arr)=>arr.map(i=>s[i]).sort().join(''), same=(s,arr)=>arr.every(i=>s[i]===stickers[i].f), locate=(s,arr,pool)=>pool.findIndex(a=>groupKey(s,a)===groupKey(solved(),arr));
function validate(s){
 if(s.length!==54||s.some(v=>!faces.includes(v)))return 'Bitte alle 54 Felder färben.';
 for(let f of faces)if(s.filter(v=>v===f).length!==9)return 'Jede Farbe muss genau neunmal vorhanden sein.';
 let ep=[],cp=[],eo=0,co=0;
 for(let a of edges){let j=locate(s,a,edges); // locate uses target arr, not current arr; identify actual piece instead
 j=edges.findIndex(b=>groupKey(s,a)===groupKey(solved(),b));if(j<0||ep.includes(j))return 'Eine Kante fehlt, ist doppelt oder hat eine unmögliche Farbkombination.';ep.push(j);eo+=s[a[0]]===stickers[edges[j][0]].f?0:1;}
 for(let a of corners){let j=corners.findIndex(b=>groupKey(s,a)===groupKey(solved(),b));if(j<0||cp.includes(j))return 'Eine Ecke fehlt, ist doppelt oder hat eine unmögliche Farbkombination.';cp.push(j);let target=corners[j].map(i=>stickers[i].f), actual=a.map(i=>s[i]);let shift=[0,1,2].find(k=>actual.every((v,i)=>v===target[(i+k)%3]));if(shift==null)return 'Eine Ecke ist spiegelverkehrt eingetragen.';co+=shift;}
 if(eo%2)return 'Eine ungerade Anzahl verdrehter Kanten ist unmöglich. Prüfe die Eingabe.';
 if(co%3)return 'Die Eckdrehungen passen nicht zusammen. Prüfe die Eingabe.';
 const parity=a=>a.reduce((t,v,i)=>t+a.slice(i+1).filter(w=>w<v).length,0)%2;
 if(parity(ep)!==parity(cp))return 'Ecken und Kanten haben eine unmögliche Vertauschung. Prüfe die Eingabe.';
 return null
}
const stageNames=['Weißes Kreuz','Weiße Ecken','Mittlere Ebene','Gelbes Kreuz','Gelbe Kanten sortieren','Ecken an ihre Plätze','Ecken richtig drehen'];
const A="R U R' U'", MR="U R U' R' U' F' U F", ML="U' L' U L U F U' F'", X="F R U R' U' F'", P="R U R' U R U2 R' U", C="U R U' L' U R' U' L", T="R' D' R D";
const lowerEdges=edges.slice(4,8), lowerCorners=corners.slice(4), midEdges=edges.slice(8), upperEdges=edges.slice(0,4), upperCorners=corners.slice(0,4);
const sideOf=a=>stickers[a.find(i=>ring.includes(stickers[i].f))].f;
const cornerFront=a=>ring.find(f=>a.some(i=>stickers[i].f===f)&&a.some(i=>stickers[i].f===ring[(ring.indexOf(f)+1)%4]));
const edgeTrans=moves.map(m=>edgeSticker.map(i=>edgeIndex.get(perm[m][i])));
function crossRoute(s,targets){
 let start=targets.map(a=>edgeIndex.get(edges[locate(s,a,edges)].find(i=>s[i]==='D'))), goal=targets.map(a=>edgeIndex.get(a[0]));
 let enc=a=>a.reduce((v,n,i)=>v+n*24**i,0), a0=enc(start),ag=enc(goal);if(a0===ag)return [];
 let N=24**targets.length, prev=new Int32Array(N);prev.fill(-2);let via=new Int8Array(N), queue=new Int32Array(N), head=0,tail=0;queue[tail++]=a0;prev[a0]=-1;
 while(head<tail){let a=queue[head++];if(a===ag)break;let digits=[];for(let j=0,v=a;j<targets.length;j++,v=Math.floor(v/24))digits.push(v%24);
 for(let mi=0;mi<moves.length;mi++){let b=enc(digits.map(n=>edgeTrans[mi][n]));if(prev[b]!==-2)continue;prev[b]=a;via[b]=mi;queue[tail++]=b;}}
 if(prev[ag]===-2)throw Error('Kreuz nicht lösbar');let route=[];for(let x=ag;prev[x]!==-1;x=prev[x])route.push(moves[via[x]]);return route.reverse()
}
function solve(initial){
 let error=validate(initial);if(error)throw Error(error);
 let s=initial.slice(), blocks=[], guard=0;
 function block(stage,title,why,seq,focus=[],front='F',track=[]){
 let ms=typeof seq==='string'?seq.split(/\s+/).filter(Boolean):seq;if(!ms.length)return;
 if(++guard>100)throw Error('Zu viele Teilschritte – Eingabe überprüfen.');
 let before=s.slice();s=apply(s,ms);blocks.push({stage,title,why,moves:ms,before,after:s.slice(),focus,front,track});
 }
 // direct cross: account for already solved pieces, find shortest route for another edge preserving them at end
 while(!lowerEdges.every(a=>same(s,a))){
 let fixed=lowerEdges.filter(a=>same(s,a)), remaining=lowerEdges.filter(a=>!same(s,a));
 let candidates=remaining.map(a=>({a,route:crossRoute(s,[...fixed,a])})).sort((a,b)=>a.route.length-b.route.length), {a,route}=candidates[0], pos=edges[locate(s,a,edges)];
 let preferred=[sideOf(a),...ring.filter(f=>f!==sideOf(a))].sort((f,g)=>route.filter(m=>m[0]===ring[(ring.indexOf(f)+2)%4]).length-route.filter(m=>m[0]===ring[(ring.indexOf(g)+2)%4]).length)[0];
 block(0,'Kante ins erste Kreuz bringen','Suche die Kante mit der unteren Farbe und der passenden Seitenfarbe. Wir bringen sie an ihren Zielplatz; die bereits fertigen Kreuzkanten bleiben am Ende richtig.',route,[...pos,...a],preferred,[pos]);
 }
 for(let a of lowerCorners){
 if(same(s,a))continue;
 let j=locate(s,a,corners);
 if(j>=4){let pos=corners[j],f=cornerFront(pos);block(1,'Falsche Ecke nach oben holen','Die gesuchte Ecke sitzt unten, aber falsch. Hole sie zunächst nach oben, ohne das Kreuz zu verlieren.',yaw(A,f),pos,f,[pos]);}
 let f=cornerFront(a), dest=idx('U'+f+ring[(ring.indexOf(f)+1)%4]);let n=0,ss=s;
 while(groupKey(ss,dest)!==groupKey(solved(),a)&&n<4){ss=turn(ss,'U');n++}
 if(n===4)throw Error('Ecke nicht gefunden');
 if(n)block(1,'Ecke über ihren Zielplatz drehen','Die drei Farben bestimmen, zwischen welche Mittelsteine die Ecke gehört. Drehe nur oben, bis sie genau darüber liegt.',[n===3?"U'":n===2?'U2':'U'],[...dest,...a],f,[corners[locate(s,a,corners)]]);
 let seq=yaw(A,f),reps=0,ss2=s;
 while(!same(ss2,a)&&reps<6){ss2=apply(ss2,seq);reps++}
 if(!same(ss2,a))throw Error('Ecke nicht einsetzbar');
 block(1,'Ecke einsetzen', 'Wiederhole den Viererzug, bis die Ecke richtig sitzt. Je nachdem, wohin die untere Farbe zeigt, sind '+reps+' Wiederholung(en) nötig.',Array.from({length:reps},()=>seq).flat(),[...dest,...a],f,[corners[locate(s,a,corners)]]);
 }
 while(!midEdges.every(a=>same(s,a))){
 let found=upperEdges.find(a=>!a.some(i=>['U','D'].includes(s[i])));
 if(!found){let target=midEdges.find(a=>!same(s,a)),f=cornerFront(target);block(2,'Verdrehte oder falsche Kante nach oben holen','Oben ist keine geeignete Kante. Hole eine falsch sitzende mittlere Kante heraus, dann setze sie korrekt ein.',yaw(MR,f),target,f,[target]);continue}
 let sideSticker=found.find(i=>stickers[i].f!=='U'), f=s[sideSticker], top=s[found.find(i=>stickers[i].f==='U')], dest=idx('U'+f), n=0,ss=s;
 while(groupKey(ss,dest)!==groupKey(s,found)&&n<4){ss=turn(ss,'U');n++}
 if(n)block(2,'Seitenfarbe mit der Mitte ausrichten','Drehe nur die obere Ebene, bis die seitliche Kantenfarbe zum Mittelstein passt.',[n===3?"U'":n===2?'U2':'U'],[...found,...dest],f,[found]);
 let right=ring[(ring.indexOf(f)+1)%4]===top;
 block(2,right?'Kante nach rechts einsetzen':'Kante nach links einsetzen','Die zweite Farbe der Kante zeigt auf den Ziel-Mittelstein '+(right?'rechts':'links')+'. Nutze die passende Einsetzfolge.',yaw(right?MR:ML,f),[...dest,...idx(f+top)],f,[dest])
 }
 const oriented=()=>upperEdges.filter(a=>s[a[0]]==='U').map(a=>sideOf(a));
 while(oriented().length<4){let o=oriented(), f='F',title='Punkt zum L entwickeln';if(o.length===2){let opp=(ring.indexOf(o[0])+2)%4===ring.indexOf(o[1]);title=opp?'Linie zum Kreuz machen':'L zur Linie machen';f=ring.find(ff=>{let k=ring.indexOf(ff);return opp?(o.includes(ring[(k+1)%4])&&o.includes(ring[(k+3)%4])):(o.includes(ring[(k+2)%4])&&o.includes(ring[(k+3)%4]))});}block(3,title,'Nur die Farbe oben ist wichtig. Die seitlichen Farben werden erst danach sortiert. Halte die Form wie in der angegebenen Vorderansicht.',yaw(X,f),upperEdges.flat(),f,upperEdges)}
 while(!upperEdges.every(a=>same(s,a))){
 let options=[0,1,2,3].map(n=>({n,ss:n?apply(s,Array(n).fill('U')):s})).map(x=>({...x,ok:upperEdges.filter(a=>same(x.ss,a)).map(sideOf)})).sort((a,b)=>b.ok.length-a.ok.length);
 let {n,ok}=options[0];if(n)block(4,'Obere Ebene ausrichten','Drehe U, bis möglichst viele Seitenfarben mit ihren Mittelsteinen übereinstimmen.',[n===3?"U'":n===2?'U2':'U'],upperEdges.flat(),'F',upperEdges);
 if(ok.length===4)break;
 let opposite=(ring.indexOf(ok[0])+2)%4===ring.indexOf(ok[1]);let f=ring.find(ff=>{let k=ring.indexOf(ff);return opposite?(ok.includes(ff)&&ok.includes(ring[(k+2)%4])):(ok.includes(ring[(k+2)%4])&&ok.includes(ring[(k+1)%4]))});
 block(4,opposite?'Gegenüberliegende Kanten':'Benachbarte Kanten tauschen',opposite?'Zwei richtige Kanten stehen gegenüber. Die Folge schafft einen benachbarten Fall; danach neu ausrichten.':'Die richtigen Kanten liegen hinten und rechts. Tausche die beiden falschen Kanten vorne und links.',yaw(P,f),upperEdges.flat(),f,upperEdges)
 }
 const cornersCorrect=()=>upperCorners.filter(a=>groupKey(s,a)===groupKey(solved(),a));
 while(cornersCorrect().length<4){let good=cornersCorrect(),f=good.length?cornerFront(good[0]):'F';block(5,good.length?'Drei falsche Ecken umsetzen':'Erst eine richtige Ecke finden',good.length?'Die richtige Ecke bleibt vorne rechts. Die übrigen drei wechseln ihre Plätze, auch wenn ihre obere Farbe noch seitlich zeigt.':'Keine Ecke sitzt richtig. Einmal die Folge ausführen; danach gibt es eine richtig platzierte Ecke.',yaw(C,f),upperCorners.flat(),f,upperCorners)}
 if(!upperCorners.every(a=>same(s,a))){
 let pos=idx('UFR');for(let i=0;i<4;i++){let ss=s,reps=0;while(ss[pos[0]]!=='U'&&reps<5){ss=apply(ss,T);reps++}if(reps)block(6,'Ecke am Arbeitsplatz drehen','Die Ecke vorne rechts bleibt unser Arbeitsplatz. Führe die komplette Viererfolge '+reps+'-mal aus. Andere Teile sehen vorübergehend falsch aus – das ist normal.',Array(reps).fill(T).join(' '),pos,'F',[pos]);block(6,'Nächste Ecke zum Arbeitsplatz','Nur die obere Ebene drehen. Den Würfel dabei nicht umorientieren. Auch bereits richtig gedrehte Ecken werden so weitergeschoben.','U',pos,'F',[upperCorners.find(a=>a.every(i=>pos.includes(perm.U[i])))])}
 }
 if(!s.every((v,i)=>v===stickers[i].f))throw Error('Lösung konnte nicht vollständig berechnet werden.');
 return blocks
}
function scramble(n=24){let s=solved(),last='';for(let i=0;i<n;i++){let choices=moves.filter(m=>m[0]!==last),m=choices[Math.floor(Math.random()*choices.length)];s=turn(s,m);last=m[0]}return s}
const api={faces,ring,V,axes,stickers,center,edges,corners,stageNames,solved,turn,apply,validate,solve,scramble,perm};
if(typeof module!=='undefined')module.exports=api;else root.Cube=api
})(typeof window!=='undefined'?window:globalThis);
