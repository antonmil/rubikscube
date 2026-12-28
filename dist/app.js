const C=window.Cube,$=id=>document.getElementById(id);
const COLORS={W:{hex:'#f9fafb',name:'Weiß'},Y:{hex:'#ffd438',name:'Gelb'},R:{hex:'#e64b45',name:'Rot'},O:{hex:'#f39a38',name:'Orange'},G:{hex:'#2fb77d',name:'Grün'},B:{hex:'#388cdf',name:'Blau'}},DEFAULT={U:'Y',D:'W',F:'G',R:'O',B:'B',L:'R'},NAMES={U:'Oben',D:'Unten',F:'Vorne',B:'Hinten',R:'Rechts',L:'Links'},NETPOS={U:[1,2],L:[2,1],F:[2,2],R:[2,3],B:[2,4],D:[3,2]},INVERSE=Object.fromEntries(Object.entries(DEFAULT).map(([k,v])=>[v,k]));
const empty=()=>C.stickers.map(x=>x.r===1&&x.c===1?DEFAULT[x.f]:null),color=c=>COLORS[c]?.hex||'#c8d1cf',rawFrom=s=>s.map(f=>DEFAULT[f]),normalize=a=>a.map(c=>INVERSE[c]),isValid=a=>!C.validate(normalize(a));
let raw=empty(),selected='W',editing=false,mode='setup',plan=[],steps=[],frames=[],pointer=0,busy=false;
let sequenceMode=false,front='F',lastBlock=-1;try{sequenceMode=localStorage.getItem('cubeTrainerView')==='sequence';let savedFront=localStorage.getItem('cubeTrainerFront');if(C.ring.includes(savedFront))front=savedFront}catch{}
let orientation=CubeOrientation.create(front);
const viewRaw=s=>orientation.state(rawFrom(s)), viewCenters=()=>Object.fromEntries(C.faces.map(f=>[f,DEFAULT[orientation.inverse[f]]]));
function renderOrientation(){
 const options=$('front-options');options.replaceChildren();
 for(const f of C.ring){let button=document.createElement('button'),c=COLORS[DEFAULT[f]];button.className='front-option'+(f===front?' active':'');button.setAttribute('aria-pressed',String(f===front));button.disabled=busy;let sw=document.createElement('i');sw.style.background=c.hex;button.append(sw,document.createTextNode(c.name));button.onclick=()=>setFront(f);options.append(button)}
 let legend=$('orientation-legend');legend.replaceChildren();let centers=viewCenters();
 for(const [f,direction] of [['U','oben'],['F','vorne'],['R','rechts']]){let span=document.createElement('span'),c=COLORS[centers[f]],sw=document.createElement('i');sw.style.background=c.hex;span.append(sw,document.createTextNode(c.name+' '+direction));legend.append(span)}
}
function setFront(f){if(busy||!C.ring.includes(f))return;front=f;orientation=CubeOrientation.create(f);try{localStorage.setItem('cubeTrainerFront',f)}catch{}render()}
function renderGuide(b){
 let panel=$('guide-hold');panel.hidden=!b;if(!b)return;
 let suggested=COLORS[DEFAULT[b.front]].name, instruction='';
 const cases={
 'Kante ins erste Kreuz bringen':'Weiße Kante direkt unter ihren passenden Mittelstein bringen.',
 'Falsche Ecke nach oben holen':'Falsche Ecke unten vorne rechts halten.',
 'Ecke über ihren Zielplatz drehen':'Zielplatz unten vorne rechts halten.',
 'Ecke einsetzen':'Ecke oben vorne rechts, Zielplatz direkt darunter.',
 'Seitenfarbe mit der Mitte ausrichten':'Seitenfarbe der oberen Kante zur vorderen Mitte drehen.',
 'Kante nach rechts einsetzen':'Passende Kante vorne oben; Zielplatz rechts.',
 'Kante nach links einsetzen':'Passende Kante vorne oben; Zielplatz links.',
 'Verdrehte oder falsche Kante nach oben holen':'Falsche Kante vorne rechts halten.',
 'Punkt zum L entwickeln':'Nur die gelben Kanten oben zählen; Vorderseite beliebig.',
 'L zur Linie machen':'Gelbes L hinten und links halten.',
 'Linie zum Kreuz machen':'Gelbe Linie waagerecht: links und rechts.',
 'Obere Ebene ausrichten':'Oben drehen, bis möglichst viele Kanten zu den Seitenmitten passen.',
 'Gegenüberliegende Kanten':'Richtige Kanten vorne und hinten halten.',
 'Benachbarte Kanten tauschen':'Richtige Kanten hinten und rechts halten.',
 'Drei falsche Ecken umsetzen':'Richtig platzierte Ecke oben vorne rechts halten.',
 'Erst eine richtige Ecke finden':'Keine Ecke richtig platziert; Vorderseite beliebig.',
 'Ecke am Arbeitsplatz drehen':'Ecke oben vorne rechts drehen. Würfel bis zum Ende dieser Stufe nicht umorientieren.',
 'Nächste Ecke zum Arbeitsplatz':'Nur oben drehen; Vorderseite nicht wechseln.'
 };
 instruction=cases[b.title]||'';
 // Setup hints refer to the beginning of a sequence, not intermediate states.
 $('guide-text').textContent=(front===b.front?'Halte '+suggested+' vorne · Gelb oben. ':'PDF-Haltung: '+suggested+' vorne · Gelb oben. ')+(steps[pointer]?.mi===0?instruction: b.stage===6?'Würfel nicht umorientieren.':'Zugfolge fortsetzen.');
 $('recommended-front').hidden=front===b.front;
 $('recommended-front').disabled=busy;
 $('recommended-front').onclick=()=>setFront(b.front);
}
function positionName(p){return [...orientation.position(p)].map(f=>NAMES[f]).join(' · ')}
function lessonTitle(b){if(b.stage===2&&b.front!==front&&b.title.startsWith('Kante nach'))return 'Kante in die mittlere Ebene einsetzen';return b.title}
function lessonWhy(b){
 if(b.stage===2&&b.title.startsWith('Kante nach'))return 'Die beiden Farben bestimmen den Zielplatz zwischen den passenden Mittelsteinen. Die Zugfolge setzt die Kante dort ein.';
 if(b.stage===3)return 'Für das obere Kreuz zählt nur Gelb oben. Die seitlichen Farben werden erst danach sortiert. Orientiere dich am gezeigten Startmuster.';
 if(b.stage===4&&b.moves.length>1)return 'Die gelben Kanten werden so verschoben, dass ihre Seitenfarben zu den Mittelsteinen passen. Die markierten Steine zeigen die Positionsänderungen.';
 if(b.stage===5&&b.title==='Drei falsche Ecken umsetzen'){let workplace='U'+b.front+C.ring[(C.ring.indexOf(b.front)+1)%4];return 'Die richtige Ecke bleibt an ihrem Platz ('+positionName(workplace)+'). Die übrigen drei wechseln die Plätze, auch wenn ihre gelbe Farbe noch seitlich zeigt.'}
 if(b.stage===6&&b.title==='Ecke am Arbeitsplatz drehen')return 'Der Arbeitsplatz ist '+positionName('UFR')+'. Führe die komplette Zugfolge aus. Andere Teile sehen vorübergehend falsch aus – das ist normal.';
 if(b.stage===6)return 'Drehe nur die obere Ebene, um die nächste Ecke zum Arbeitsplatz ('+positionName('UFR')+') zu bringen.';
 return b.why;
}
let stream=null,scanToken=0,cameraToken=0,scanning=false,uploading=false,observations={},snapshots=[],requests=new Map(),seq=0,worker;
let orientationPending=false,assemblyReason='',queue=[],processing=false,photoId=0,lastAuto=null,lastAutoAt=0,flashTimer=0;
const inputView=cubeView($('input-cube')),mainView=cubeView($('main-cube'));
function save(){try{localStorage.setItem('cubeTrainerV2',JSON.stringify({raw:mode==='training'?rawFrom(frames[pointer]):raw,mode,orientationPending}))}catch{}}
function error(msg){$('error').hidden=!msg;$('error').textContent=msg||''}
function net(el,arr,edit=false,marks=null){el.innerHTML='';for(let f of C.faces){let face=document.createElement('div');face.className='face';face.style.gridRow=NETPOS[f][0];face.style.gridColumn=NETPOS[f][1];let cap=document.createElement('div');cap.className='face-caption';cap.textContent=NAMES[f];face.append(cap);let grid=document.createElement('div');grid.className='face-grid';for(let j=0;j<9;j++){let i=C.faces.indexOf(f)*9+j,c=arr[i],b=document.createElement(edit&&j!==4?'button':'div');b.className='sticker'+(!c?' empty':'')+(j===4?' center':'');b.style.background=color(c);b.textContent=j===4?f:!c?'·':'';if(marks){if(marks.has(i)){b.classList.add('goal');b.textContent=marks.get(i);b.setAttribute('aria-label',NAMES[f]+' '+(COLORS[c]?.name||'')+' – Stein '+marks.get(i))}else b.classList.add('dim')}if(edit&&j!==4){b.setAttribute('aria-label',NAMES[f]+' '+(j+1)+': '+(COLORS[c]?.name||'leer'));b.onclick=()=>{raw[i]=selected;orientationPending=false;observations={};refresh();save()}}grid.append(b)}face.append(grid);el.append(face)}}
function palette(){let el=$('palette');el.innerHTML='';for(let k of ['W','Y','G','O','B','R',null]){let b=document.createElement('button');b.className='color-btn'+(selected===k?' selected':'');b.style.background=color(k);b.textContent=k===null?'×':selected===k?'✓':'';b.setAttribute('aria-label',COLORS[k]?.name||'Feld löschen');b.onclick=()=>{selected=k;palette()};el.append(b)}}
function coverage(){return C.faces.filter(f=>raw.slice(C.faces.indexOf(f)*9,C.faces.indexOf(f)*9+9).every(Boolean)).length}
function refresh(){net($('net'),raw,editing);inputView.setState(raw,DEFAULT);$('coverage').textContent=coverage()+' / 6 Seiten';$('start').disabled=raw.some(c=>!c)||scanning||uploading||processing||orientationPending;$('analyze').disabled=!snapshots.length||uploading||processing;let err=raw.every(Boolean)&&!orientationPending?C.validate(normalize(raw)):'';error(err);$('orientation-note').hidden=!orientationPending;$('orientation-note').textContent=coverage()<6?'Seiten erkannt – Drehung wird nach allen sechs Seiten bestimmt.':assemblyReason==='ambiguous'?'Mehrere Ausrichtungen möglich – weitere Aufnahme machen oder Farben korrigieren.':'Farben oder Drehungen passen noch nicht zusammen. Weitere Ansicht aufnehmen.';$('palette').hidden=!editing;$('edit').textContent=editing?'Fertig':'Farben korrigieren';$('edit').disabled=scanning||uploading||processing}
function status(s){$('scan-status').textContent=s}
function setMode(m){mode=m;$('setup').hidden=m!=='setup';$('training').hidden=m!=='training';$('nav-input').classList.toggle('active',m==='setup');$('nav-learn').classList.toggle('active',m==='training');$('nav-learn').disabled=!frames.length;window.scrollTo(0,0)}
function start(){if(scanning||uploading||processing||orientationPending)return;let e=C.validate(normalize(raw));if(e){error(e);return}try{plan=C.solve(normalize(raw));frames=[normalize(raw)];steps=[];for(let [bi,b] of plan.entries())for(let [mi,move] of b.moves.entries()){steps.push({bi,mi,move});frames.push(C.turn(frames.at(-1),move))}pointer=0;lastBlock=-1;editing=false;setMode('training');render();save()}catch(e){error(e.message)}}
function renderNotation(b,st){
 const panel=$('notation-panel');panel.hidden=!st;
 if(!st)return;
 $('block-title').textContent=lessonTitle(b);
 $('move-counter').textContent=sequenceMode?(b.moves.length-st.mi)+' '+(b.moves.length-st.mi===1?'Zug':'Züge'):(st.mi+1)+' / '+b.moves.length;
 const remaining=sequenceMode?b.moves.slice(st.mi):b.moves;
 $('sequence').replaceChildren(...remaining.map((m,i)=>{
  let token=document.createElement('span');token.className='token '+(sequenceMode?'block-token':i<st.mi?'past':i===st.mi?'current':'');token.textContent=orientation.move(m);return token;
 }));
}
function render(){let done=pointer===steps.length,st=steps[pointer],b=done?null:plan[st.bi],stage=done?7:b.stage,s=frames[pointer];if(st&&lastBlock!==st.bi){lastBlock=st.bi;front=b.front;orientation=CubeOrientation.create(front)}$('stage-number').textContent=done?'7 / 7 Stufen':'Stufe '+(stage+1)+' / 7';$('stage-title').textContent=done?'Würfel gelöst':C.stageNames[stage];$('total-status').textContent=pointer+' / '+steps.length+' Züge';$('stage-bars').innerHTML=Array.from({length:7},(_,i)=>'<i class="'+(i<stage?'done':i===stage?'current':'')+'"></i>').join('');$('move-area').hidden=done;$('finished').hidden=!done;$('mode-single').classList.toggle('active',!sequenceMode);$('mode-sequence').classList.toggle('active',sequenceMode);$('mode-single').setAttribute('aria-pressed',String(!sequenceMode));$('mode-sequence').setAttribute('aria-pressed',String(sequenceMode));$('mode-single').disabled=busy;$('mode-sequence').disabled=busy;$('main-cube').hidden=sequenceMode&&!done;$('sequence-visual').hidden=!sequenceMode||done;$('move-area').classList.toggle('sequence-mode',sequenceMode);$('show-move').hidden=sequenceMode;document.querySelector('.current-move').hidden=sequenceMode;renderNotation(b,st);renderOrientation();renderGuide(b);$('complete-sequence').hidden=sequenceMode||done;$('complete-sequence').disabled=busy;if(!sequenceMode||done){mainView.reset();mainView.setState(viewRaw(s),viewCenters(),st?orientation.move(st.move):null,st?.mi===0?b.focus.map(i=>orientation.indices[i]):[]);}if(!$('inspect-net').hidden)net($('inspect-net'),viewRaw(s));if(done)return;if(sequenceMode){renderSequence(b,st);return}let m=orientation.move(st.move),f=m[0];$('move-letter').textContent=m;$('move-name').textContent=NAMES[f]+' · '+COLORS[viewCenters()[f]].name;$('direction').textContent=(m.endsWith('2')?'180° drehen':m.endsWith("'")?'90° gegen den Uhrzeigersinn':'90° im Uhrzeigersinn')+' – auf diese Seite schauen';$('why').textContent=lessonWhy(b);let local=viewRaw(s).slice(C.faces.indexOf(f)*9,C.faces.indexOf(f)*9+9);$('face-turn').innerHTML='<div class="turn-face"><div class="face-grid">'+local.map(c=>'<div class="sticker" style="background:'+color(c)+'"></div>').join('')+'</div><div class="turn-icon">'+(m.endsWith('2')?'↻²':m.endsWith("'")?'↺':'↻')+'</div></div>';$('back').disabled=pointer===0;$('next').textContent='Zug gemacht →';$('next').disabled=false;$('show-move').disabled=false;$('back').title='Einen Zug zurück'}
function renderSequence(b,st){
 const model=CubeSequence.remaining(b,st.mi),from=new Map(),to=new Map();
 model.goals.forEach((g,i)=>{g.from.forEach(j=>from.set(orientation.indices[j],i+1));g.to.forEach(j=>to.set(orientation.indices[j],i+1))});
 net($('sequence-before'),viewRaw(model.before),false,from.size?from:null);
 net($('sequence-after'),viewRaw(model.after),false,to.size?to:null);
 const loc=positionName;
 $('piece-goals').replaceChildren();
 for(const [i,g] of model.goals.entries()){
  let item=document.createElement('span');item.className='piece-goal';
  let badge=document.createElement('span');badge.className='goal-id';badge.textContent=i+1;item.append(badge);
  let colors=document.createElement('span');colors.className='piece-colors';for(let f of g.colors){let sw=document.createElement('i');sw.style.background=color(DEFAULT[f]);sw.title=COLORS[DEFAULT[f]].name;colors.append(sw)}item.append(colors);
  let label=document.createElement('span');label.textContent=g.start===g.end?loc(g.start)+' · drehen':loc(g.start)+' → '+loc(g.end);item.append(label);$('piece-goals').append(item)
 }
 $('why').textContent=lessonWhy(b);$('next').textContent='Zugfolge gemacht';$('next').disabled=false;$('back').disabled=pointer===0;$('back').title='Zur vorherigen Zugfolge';
}
function selectView(value){if(busy)return;sequenceMode=value;try{localStorage.setItem('cubeTrainerView',value?'sequence':'single')}catch{}render()}
function advanceSequence(){if(busy||!steps[pointer])return;let bi=steps[pointer].bi;do{pointer++}while(steps[pointer]?.bi===bi);render();save()}
function goBack(){if(busy||!pointer)return;if(!sequenceMode){pointer--}else{let base=steps[pointer];if(base&&base.mi>0)pointer-=base.mi;else{let previous=steps[pointer-1];pointer-=previous.mi+1}}render();save()}
function animate(advance){if(busy||!steps[pointer])return;busy=true;$('front-options').querySelectorAll('button').forEach(b=>b.disabled=true);$('mode-single').disabled=true;$('mode-sequence').disabled=true;$('next').disabled=true;$('complete-sequence').disabled=true;$('recommended-front').disabled=true;$('show-move').disabled=true;mainView.animate(orientation.move(steps[pointer].move),()=>{if(advance)pointer++;busy=false;render();save()})}
function beginCorrection(){if(busy)return;if(mode==='training'){raw=rawFrom(frames[pointer]);orientationPending=false;snapshots=[];observations={};photoId=0;renderPhotos()}frames=[];steps=[];setMode('setup');editing=true;palette();refresh();save()}
function workerCall(kind,image,geometry){if(!worker){worker=new Worker('scan-worker.js?v=4');worker.onmessage=e=>{let p=requests.get(e.data.id);if(!p)return;requests.delete(e.data.id);e.data.error?p.reject(Error(e.data.error)):p.resolve(e.data.found??e.data.result??null)};worker.onerror=e=>{for(let p of requests.values())p.reject(Error('Bildanalyse fehlgeschlagen'));requests.clear();worker.terminate();worker=null}}let id=++seq;return new Promise((resolve,reject)=>{requests.set(id,{resolve,reject});worker.postMessage({id,kind,image,geometry})})}
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
function take(source,w,h){let scale=Math.min(1,720/Math.max(w,h));canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx.drawImage(source,0,0,canvas.width,canvas.height);return ctx.getImageData(0,0,canvas.width,canvas.height)}
function merge(result){CubeAssembly.merge(observations,result)}
function rebuild(){let r=CubeAssembly.assemble(raw,observations);raw=r.raw;orientationPending=r.pending;assemblyReason=r.reason;refresh();save()}
// A photograph is captured immediately, independently of recognition.
function thumbnail(image){let c=document.createElement('canvas'),x=c.getContext('2d');c.width=image.width;c.height=image.height;x.putImageData(image,0,0);let t=document.createElement('canvas');t.width=160;t.height=Math.round(160*c.height/c.width);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.72)}
function renderPhotos(){
 const strip=$('photos-strip');strip.hidden=!snapshots.length;strip.innerHTML='';
 for(let p of snapshots.slice().reverse()){let card=document.createElement('div');card.className='photo-card '+(p.state==='good'?'good':p.state==='failed'?'failed':'pending');let im=document.createElement('img');im.src=p.thumb;im.alt='Foto '+p.id;card.append(im);let t=document.createElement('div');t.className='photo-state';t.textContent=p.state==='good'?p.faces.map(f=>COLORS[DEFAULT[f]].name).join(' · '):p.state==='failed'?'Nicht erkannt':p.state==='processing'?'Analysiere …':'Wartet …';let label=document.createElement('span');label.className='photo-label';label.textContent='Foto '+p.id+' · '+(p.source==='auto'?'Auto':p.source==='file'?'Datei':'Manuell');t.append(label);card.append(t);strip.append(card)}
 $('camera-count').textContent=photoId+' Foto'+(photoId===1?'':'s');
}
function summary(){let good=snapshots.filter(p=>p.state==='good').length, pending=snapshots.filter(p=>['queued','processing'].includes(p.state)).length;if(pending)status(pending+' Foto'+(pending===1?' wird':'s werden')+' analysiert · '+coverage()+'/6 Seiten');else if(coverage()===6&&!orientationPending&&isValid(raw))status('Alle sechs Seiten erkannt und geprüft.');else if(good)status(good+' Foto'+(good===1?'':'s')+' erkannt · '+coverage()+'/6 Seiten. Weitere Ansicht zeigen.');else if(snapshots.length)status('Noch keine Flächen erkannt. Näher heran, ruhig halten, eine ganze Seite zeigen.');else status('Eine oder mehrere Seiten vollständig zeigen.')}
function addPhoto(image,source){
 if(snapshots.length>=32){let i=snapshots.findIndex(p=>p.source==='auto'&&p.state==='failed');if(i<0)i=snapshots.findIndex(p=>p.state==='failed');if(i>=0)snapshots.splice(i,1);else{status('32 Aufnahmen gespeichert. Bitte zuerst auswerten oder neu erfassen.');return false}}
 let p={id:++photoId,source,image,thumb:thumbnail(image),state:'queued',faces:[],result:null};snapshots.push(p);queue.push(p);renderPhotos();summary();pump();return true
}
async function pump(){if(processing||!queue.length)return;processing=true;refresh();let token=scanToken;
 try{while(queue.length&&token===scanToken){let p=queue.shift();p.state='processing';renderPhotos();summary();
 try{let result=await workerCall('scan',p.image);if(token!==scanToken)return;p.result=result?.length?result:null;p.faces=p.result?.map(o=>o.face)||[];p.state=p.faces.length?'good':'failed';if(p.result){merge(p.result);rebuild()}}
 catch(e){if(token!==scanToken)return;p.state='failed';p.error=e.message}
 renderPhotos();summary();
 }}finally{processing=false;if(token===scanToken){refresh();summary();if(scanning&&coverage()===6&&!orientationPending&&isValid(raw))stopCamera();}if(queue.length)pump();else refresh()}
}
function stopCamera(){cameraToken++;scanning=false;if(stream){stream.getTracks().forEach(x=>x.stop());stream=null}$('video').srcObject=null;$('camera-start').hidden=false;$('live-hint').hidden=true;$('stop-camera').hidden=true;$('camera-controls').hidden=true;refresh()}
function capture(source='manual'){let v=$('video');if(!scanning||v.readyState<2||!v.videoWidth){status('Die Kamera ist noch nicht bereit.');return}if(addPhoto(take(v,v.videoWidth,v.videoHeight),source)&&source==='manual'){$('flash').hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>$('flash').hidden=true,130)}}
const tiny=document.createElement('canvas');tiny.width=tiny.height=24;const tc=tiny.getContext('2d',{willReadFrequently:true});
function autoSample(v){tc.drawImage(v,0,0,24,24);return tc.getImageData(0,0,24,24).data}
function difference(a,b){if(!a||!b)return Infinity;let d=0;for(let i=0;i<a.length;i+=4)d+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);return d/(a.length*.75)}
let previous=null,stable=0;
function loop(token){if(token!==cameraToken||!scanning)return;let v=$('video');
 if(v.readyState>=2&&v.videoWidth&&$('auto-capture').checked){let cur=autoSample(v);stable=difference(cur,previous)<13?stable+1:0;previous=cur;let now=Date.now();if(stable>=1&&!processing&&!queue.length&&now-lastAutoAt>2200&&(!lastAuto||difference(cur,lastAuto)>12||now-lastAutoAt>10000)){
  // Auto saves a stable, changed view before recognition. Do not endlessly save identical failures.
  lastAutoAt=now;lastAuto=cur;capture('auto');
 }}
 if(token===cameraToken&&scanning)setTimeout(()=>loop(token),400)
}
async function startCamera(){if(scanning||uploading)return;let token=++cameraToken;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('Kamera in diesem Browser nicht verfügbar. Fotos können ausgewählt werden.');let acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});if(token!==cameraToken){acquired.getTracks().forEach(t=>t.stop());return}stream=acquired;scanning=true;editing=false;lastAuto=null;previous=null;stable=0;lastAutoAt=0;$('camera-start').hidden=true;$('live-hint').hidden=false;$('stop-camera').hidden=false;$('camera-controls').hidden=false;$('video').srcObject=stream;await $('video').play();status('Würfel kurz ruhig halten oder den Auslöser drücken.');refresh();loop(token)}catch(e){stopCamera();status('Kamera nicht verfügbar. Verwende Fotos.');error(e.message)}}
async function upload(files){if(!files.length)return;stopCamera();let token=scanToken;uploading=true;refresh();for(let file of files){try{let bitmap=await createImageBitmap(file);if(token!==scanToken){bitmap.close();return}let im=take(bitmap,bitmap.width,bitmap.height);bitmap.close();addPhoto(im,'file')}catch(e){status('Bild konnte nicht geöffnet werden.')}}if(token!==scanToken)return;uploading=false;refresh();summary();$('files').value=''}
function analyze(){if(processing||uploading)return;stopCamera();let failed=snapshots.filter(p=>p.state==='failed');if(!failed.length){summary();return}for(let p of failed){p.state='queued';queue.push(p)}renderPhotos();summary();pump()}
function reset(){stopCamera();scanToken++;queue=[];snapshots=[];observations={};photoId=0;orientationPending=false;assemblyReason='';raw=empty();editing=false;frames=[];steps=[];setMode('setup');status('Eine oder mehrere Seiten vollständig zeigen.');renderPhotos();refresh();save()}
$('start-camera').onclick=startCamera;$('stop-camera').onclick=()=>{stopCamera();summary()};$('shutter').onclick=()=>capture();$('auto-capture').onchange=()=>{previous=null;stable=0;lastAuto=null;status($('auto-capture').checked?'Automatisch aktiv – Würfel ruhig halten.':'Automatisch aus – Auslöser verwenden.')};$('photos').onclick=()=>$('files').click();$('files').onchange=e=>upload([...e.target.files]);$('analyze').onclick=analyze;$('edit').onclick=()=>{editing=!editing;palette();refresh()};$('clear').onclick=reset;$('start').onclick=start;$('demo').onclick=()=>{if(processing||uploading)return;stopCamera();raw=rawFrom(C.scramble());orientationPending=false;start()};$('nav-input').onclick=()=>{if(mode==='training')beginCorrection()};$('nav-learn').onclick=()=>{if(frames.length){stopCamera();setMode('training');render()}};$('mode-single').onclick=()=>selectView(false);$('mode-sequence').onclick=()=>selectView(true);$('next').onclick=()=>sequenceMode?advanceSequence():animate(true);$('show-move').onclick=()=>animate(false);$('complete-sequence').onclick=advanceSequence;$('back').onclick=goBack;$('correct').onclick=beginCorrection;$('again').onclick=reset;$('show-net').onclick=()=>{let e=$('inspect-net');e.hidden=!e.hidden;$('show-net').textContent=e.hidden?'Alle Seiten':'Seiten ausblenden';if(!e.hidden)net(e,viewRaw(frames[pointer]))};
try{let saved=JSON.parse(localStorage.getItem('cubeTrainerV2'));if(saved?.raw?.length===54){raw=saved.raw;orientationPending=!!saved.orientationPending;if(orientationPending){for(let f of C.faces){let a=raw.slice(C.faces.indexOf(f)*9,C.faces.indexOf(f)*9+9);if(a.every(Boolean))CubeAssembly.merge(observations,[{face:f,colors:a,quality:80,unoriented:true}])}}if(saved.mode==='training'&&isValid(raw))start()}}catch{}refresh();
