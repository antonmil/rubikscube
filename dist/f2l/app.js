const $=id=>document.getElementById(id);
const {N,C,E,eq,parse,move,run,target,solve,directions,selectPiece}=Engine;
const colors={blue:{name:'Blau',hex:'#2674c9'},red:{name:'Rot',hex:'#dd4946'},green:{name:'Grün',hex:'#239f69'},orange:{name:'Orange',hex:'#f18b32'}};
const direction={U:'oben',D:'unten',F:'vorne',R:'rechts',B:'hinten',L:'links'};
let front='blue',right='red',cfg={cp:0,ep:1,cw:'R',ea:'R'};
let learning=false;
let solution=null,flat=[],index=0,frames=[],playing=false,animating=false,epoch=0,pose=null;
let yaw=Math.PI/5.5,elevation=Math.PI/7.3;
let hitPolygons=[],hoverPiece=null;
const canvas=$('cube'),ctx=canvas.getContext('2d');
const mk=(tag,cls,txt)=>{let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
function colorFor(c){return c==='W'?'#fbfcfc':c==='Y'?'#f4d43e':c==='A'?colors[front].hex:c==='B'?colors[right].hex:'#aeb9bd'}
function swatches(id,v,other,cb){let el=$(id);el.replaceChildren();Object.entries(colors).forEach(([k,col])=>{let b=mk('button','swatch'+(k===v?' active':''));
  b.title=col.name;b.setAttribute('aria-label',col.name);b.setAttribute('aria-pressed',k===v);b.style.background=col.hex;b.disabled=k===other;
  if(k===v)b.append(mk('span','mark','✓'));b.onclick=()=>cb(k);el.append(b)})}
function positionText(p){let a=[];if(p[1]===1)a.push('Oben');if(p[1]===-1)a.push('Unten');if(p[1]===0)a.push('Mitte');if(p[2]===1)a.push('vorne');if(p[2]===-1)a.push('hinten');if(p[0]===1)a.push('rechts');if(p[0]===-1)a.push('links');return a.join(' ')}
function grid(kind,level,active,onSelect){const pList=kind==='c'?C:E;let wrapper=mk('div','posblock'),label=mk('span','',level===1?'Oben':level===-1?'Unten':'Mitte');wrapper.append(label);let g=mk('div','position-grid');for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
  let p=[x,level,z],i=pList.findIndex(o=>eq(o,p));if(i<0){let a=mk('div',x===0&&z===0?'pos center':'');if(x===0&&z===0)a.textContent=level===1?'U':level===-1?'D':'M';g.append(a);continue}
  let l=(z===-1?'H':z===1?'V':'')+(x===-1?'L':x===1?'R':'');let b=mk('button','pos'+(i===active?' active':''),l);b.title=positionText(p);b.setAttribute('aria-label',positionText(p));b.setAttribute('aria-pressed',i===active);b.onclick=()=>onSelect(i);g.append(b);
 }wrapper.append(g);return wrapper}
function renderConfig(){
 swatches('front',front,right,k=>{front=k;recalculate()});swatches('right',right,front,k=>{right=k;recalculate()});
 $('cornerPos').replaceChildren(grid('c',1,cfg.cp,i=>{cfg.cp=i;if(!directions(C[i]).includes(cfg.cw))cfg.cw=directions(C[i])[0];recalculate()}),grid('c',-1,cfg.cp,i=>{cfg.cp=i;if(!directions(C[i]).includes(cfg.cw))cfg.cw=directions(C[i])[0];recalculate()}));
 $('edgePos').replaceChildren(grid('e',1,cfg.ep,i=>{cfg.ep=i;if(!directions(E[i]).includes(cfg.ea))cfg.ea=directions(E[i])[0];recalculate()}),grid('e',0,cfg.ep,i=>{cfg.ep=i;if(!directions(E[i]).includes(cfg.ea))cfg.ea=directions(E[i])[0];recalculate()}));
 let c=$('cornerOri');c.replaceChildren();directions(C[cfg.cp]).sort((a,b)=>['U','D','F','B','R','L'].indexOf(a)-['U','D','F','B','R','L'].indexOf(b)).forEach(f=>{let b=mk('button','choice'+(cfg.cw===f?' active':''),direction[f]);b.setAttribute('aria-pressed',cfg.cw===f);b.onclick=()=>{cfg.cw=f;recalculate()};c.append(b)});
 let e=$('edgeOri');e.replaceChildren();if(cfg.ep<4){$('edgeQuestion').textContent='Welche Farbe zeigt nach oben?';[['A',front],['B',right]].forEach(([ab,k])=>{let f=ab==='A'?'U':directions(E[cfg.ep]).find(f=>f!=='U');let b=mk('button','choice'+(cfg.ea===f?' active':''),colors[k].name);b.setAttribute('aria-pressed',cfg.ea===f);b.onclick=()=>{cfg.ea=f;recalculate()};e.append(b)})}
 else{$('edgeQuestion').textContent='Wohin zeigt '+colors[front].name+'?';directions(E[cfg.ep]).forEach(f=>{let b=mk('button','choice'+(cfg.ea===f?' active':''),direction[f]);b.setAttribute('aria-pressed',cfg.ea===f);b.onclick=()=>{cfg.ea=f;recalculate()};e.append(b)})}
 $('cornerLocation').textContent=positionText(C[cfg.cp]); $('edgeLocation').textContent=positionText(E[cfg.ep]);
 $('cornerDirection').textContent='Weiß zeigt '+direction[cfg.cw]; $('edgeDirection').textContent=colors[front].name+' zeigt '+direction[cfg.ea];
 $('pairText').textContent=colors[front].name+' vorne · '+colors[right].name+' rechts';
 $('legend').replaceChildren();[['A',colors[front].name+' (vorne)'],['B',colors[right].name+' (rechts)'],['W','Weiß'],['Y','Gelb'],['X','Egal']].forEach(([col,name])=>{let s=mk('span');let dot=mk('i');dot.style.background=colorFor(col);s.append(dot,document.createTextNode(name));$('legend').append(s)});
}
function allStickers(pair){let cells=[];for(let [f,n] of Object.entries(N)){let a=n.findIndex(x=>x);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  let p=[0,0,0];p[a]=n[a];let inds=[0,1,2].filter(v=>v!==a);p[inds[0]]=i;p[inds[1]]=j;
  let col='X';let piece=pair.find(v=>eq(v.p,p)&&eq(v.n,n));if(piece)col=piece.c;
  else if(i===0&&j===0)col={U:'Y',D:'W',F:'A',R:'B'}[f]??'X';
  else if(p[1]===-1&&p.filter(v=>v!==0).length===2){if(f==='D')col='W';else if(f==='F')col='A';else if(f==='R')col='B'}
  cells.push({p,n,c:col,k:piece?.k??''})
 }}return cells}
function recalculate(){epoch++;playing=false;animating=false;pose=null;renderConfig();solution=solve(cfg);flat=solution?.path.flat()??[];index=0;frames=solution?[allStickers(solution.s)]:[];for(let m of flat)frames.push(move(frames.at(-1),m));
 $('count').textContent=flat.length+' '+(flat.length===1?'Zug':'Züge');
 $('explain').textContent=flat.length===0?'Das Paar ist bereits richtig eingesetzt.':cfg.cp>=4||cfg.ep>=4?'Die Zugfolge holt die Steine heraus und setzt das Paar ein. Das Kreuz und die übrigen unbeteiligten Schächte bleiben am Ende erhalten.':'Die Zugfolge verbindet und setzt beide Zielsteine ein. Bereits gelöste andere Paare bleiben erhalten.';
 let nodes=$('moves');nodes.replaceChildren();let j=0;for(let chunk of solution?.path??[]){let g=mk('div','chunk');for(let m of chunk){let k=j++;let b=mk('button','move',m);b.title='Bis zu diesem Zug anzeigen';b.onclick=()=>jump(k+1);b.dataset.index=k;g.append(b)}nodes.append(g)}
 if(!flat.length)nodes.append(mk('div','noMoves','✓ Fertig'));update();draw()
}
const descr=m=>{if(!m)return 'Paar fertig';let f=direction[m[0]],v=m.endsWith('2')?'180°':m.endsWith("'")?'90° gegen den Uhrzeigersinn':'90° im Uhrzeigersinn';return f[0].toUpperCase()+f.slice(1)+' · '+v}
function update(){$('editHelp').textContent=learning?'Finde die Lösung im Kopf oder am echten Würfel. Ziehen dreht nur die Ansicht.':index===0&&!animating?'Stein anklicken: Position wählen. Erneut klicken: Farbe drehen. Ziehen: Ansicht drehen.':'Zur Eingabe zurück: Start drücken. Ziehen dreht weiterhin die Ansicht.';$('cubeHint').textContent=!learning&&index===0&&!animating?'Klicken zum Auswählen · ziehen zum Drehen':'Ziehen zum Drehen';document.querySelectorAll('.move').forEach(b=>{let k=Number(b.dataset.index);b.classList.toggle('done',k<index);b.classList.toggle('current',k===index)});$('progress').textContent=index+' / '+flat.length+' Züge';$('nextText').textContent=descr(flat[index]);$('next').disabled=animating||index>=flat.length;$('prev').disabled=animating||index===0;$('reset').disabled=index===0&&!animating;$('play').disabled=!playing&&(animating||index>=flat.length);$('play').innerHTML=playing?'Ⅱ <span>Pause</span>':'▶ <span>Abspielen</span>';$('solved').hidden=index!==flat.length}
function jump(i){epoch++;playing=false;animating=false;pose=null;index=Math.max(0,Math.min(flat.length,i));update();draw()}
function animate(dir){if(animating||index+dir<0||index+dir>flat.length)return;let ticket=epoch;let m=dir>0?flat[index]:flat[index-1],r=parse(m),start=performance.now(),duration=400;animating=true;update();
 function tick(now){if(ticket!==epoch)return;let frac=Math.min(1,(now-start)/duration);let ease=frac*frac*(3-2*frac);pose={...r,t:r.t*ease*dir};draw();if(frac<1)requestAnimationFrame(tick);else{index+=dir;pose=null;animating=false;update();draw();if(playing&&index<flat.length)setTimeout(()=>{if(ticket===epoch&&playing)animate(1)},220);else if(playing){playing=false;update()}}}
 requestAnimationFrame(tick)
}
$('next').onclick=()=>animate(1);$('prev').onclick=()=>animate(-1);$('reset').onclick=()=>jump(0);$('play').onclick=()=>{if(playing){playing=false;update()}else{playing=true;update();animate(1)}};
$('demo').onclick=()=>{front='blue';right='red';cfg={cp:0,ep:1,cw:'R',ea:'R'};recalculate()};
function view(y,e,id){yaw=y;elevation=e;document.querySelectorAll('.view-controls button').forEach(b=>b.classList.toggle('selected',b.id===id));draw()}
$('defaultView').onclick=()=>view(Math.PI/5.5,Math.PI/7.3,'defaultView');$('topView').onclick=()=>view(0,Math.PI/2-.01,'topView');$('backView').onclick=()=>view(Math.PI+Math.PI/5.5,Math.PI/7.3,'backView');
function inspectPiece(k,id){let p=frames[index]?.find(v=>v.k===k)?.p;if(!p)return;let y=Math.atan2(p[0],p[2]),e=p[1]===-1?-.61:p[1]===1?.7:.32;view(y,e,id)}
$('cornerView').onclick=()=>inspectPiece('c','cornerView');$('edgeView').onclick=()=>inspectPiece('e','edgeView');
// Pointer selection uses the projected sticker polygons, in the same order as rendering.
function pointerPosition(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function inside(q,x,y){let s=0;for(let i=0;i<q.length;i++){let a=q[i],b=q[(i+1)%q.length],v=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(v)<.00001)continue;let sign=Math.sign(v);if(s&&s!==sign)return false;s=sign}return true}
function hitAt(x,y){for(let i=hitPolygons.length-1;i>=0;i--){let h=hitPolygons[i];if(inside(h.q,x,y))return h.piece}return null}
function assignPiece(h){if(learning||!h||index!==0||animating)return;cfg=selectPiece(cfg,h.kind,h.i);recalculate()}
let drag=null;
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{
 if(!drag){if(!learning&&index===0&&!animating){let h=hitAt(...pointerPosition(e));let next=h? h.kind+h.i:null;if(next!==hoverPiece){hoverPiece=next;canvas.style.cursor=h?'pointer':'grab';draw()}}return}
 if(!drag.moved && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;
 drag.moved=true;yaw+=(e.clientX-drag.x)*.012;elevation=Math.max(-1.35,Math.min(1.56,elevation+(e.clientY-drag.y)*.012));drag.x=e.clientX;drag.y=e.clientY;hoverPiece=null;canvas.style.cursor='grabbing';document.querySelectorAll('.view-controls button').forEach(b=>b.classList.remove('selected'));draw()
});
canvas.addEventListener('pointerup',e=>{if(!drag)return;const wasDrag=drag.moved || Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>=6;drag=null;let h=hitAt(...pointerPosition(e));if(!wasDrag)assignPiece(h);canvas.style.cursor=!learning&&h&&index===0&&!animating?'pointer':'grab'});
canvas.addEventListener('pointercancel',()=>{drag=null;hoverPiece=null;canvas.style.cursor='grab';draw()});
canvas.addEventListener('pointerleave',()=>{if(!drag){hoverPiece=null;canvas.style.cursor='grab';draw()}});
function draw(){hitPolygons=[];if(!frames[index])return;let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;let dpr=Math.min(window.devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 let sy=Math.sin(yaw),cy=Math.cos(yaw),se=Math.sin(elevation),ce=Math.cos(elevation),scale=Math.min(w,h)*.198;let camera=[sy*ce,se,cy*ce];
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),proj=p=>[w/2+scale*(cy*p[0]-sy*p[2]),h/2-scale*(ce*p[1]-se*(sy*p[0]+cy*p[2]))];
 const trans=(p,v)=>pose&&p[pose.a]===pose.layer?Engine.rotate(v,pose.a,pose.t):v;
 // All visible cubie surfaces, including interior faces revealed during layer rotation.
 let polygons=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
  let p=[x,y,z];for(let n of Object.values(N)){let axis=n.findIndex(v=>v),outer=p[axis]===n[axis];let norm=trans(p,n);if(dot(norm,camera)<.015)continue;let a=[0,1,2].filter(i=>i!==axis);let center=p.map((v,i)=>v+.48*n[i]);let depth=dot(trans(p,center),camera);let sticker=outer?frames[index].find(v=>eq(v.p,p)&&eq(v.n,n)):null;
   function quad(t,offset){return [[-t,-t],[t,-t],[t,t],[-t,t]].map(([u,v])=>{let q=p.map((v,i)=>v+offset*n[i]);q[a[0]]+=u;q[a[1]]+=v;return proj(trans(p,q))})}
   let cp=C.findIndex(v=>eq(v,p)),ep=E.findIndex(v=>eq(v,p));let piece=cp>=0?{kind:'c',i:cp}:ep>=0?{kind:'e',i:ep}:null;
   polygons.push({depth,q:quad(.48,.48),st:sticker?quad(.418,.489):null,c:sticker?.c,k:sticker?.k,piece:outer?piece:null})
  }
 }
 polygons.sort((a,b)=>a.depth-b.depth);
 function poly(q,col,stroke){ctx.beginPath();q.forEach((v,i)=>i?ctx.lineTo(...v):ctx.moveTo(...v));ctx.closePath();ctx.fillStyle=col;ctx.fill();if(stroke){ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke()}}
 for(let v of polygons){poly(v.q,'#26343a','#17272e');if(v.st){let editable=!learning&&index===0&&!animating&&v.piece;let hovered=editable&&hoverPiece===v.piece.kind+v.piece.i;
   let fill=v.c==='X'&&editable?'#d1d9db':colorFor(v.c);
   poly(v.st,fill,hovered?'#087568':v.k?'#fdfefe88':'#0002');
   if(hovered){ctx.lineWidth=2;ctx.strokeStyle='#087568';ctx.stroke()}
   // Include neutral surfaces to block picking through foreground stickers.
   if(!learning&&index===0&&!animating)hitPolygons.push({q:v.q,piece:v.piece});
 }}
}
new ResizeObserver(draw).observe(canvas);recalculate();
