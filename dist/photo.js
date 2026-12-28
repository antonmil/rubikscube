(function(){
const P=window.PhotoCore,dialog=$('scan-dialog'),canvas=$('scan-canvas'),ctx=canvas.getContext('2d'),order=['F','R','B','L','U','D'],top={F:'U',R:'U',B:'U',L:'U',U:'B',D:'F'},left={F:'L',R:'F',B:'R',L:'B',U:'L',D:'L'};
let face='F', img=null, imgData=null, q=null, result=[], selectedPhoto='W', drag=-1, refs={}, loadSerial=0;
const isFilled=f=>raw.slice(C.faces.indexOf(f)*9,C.faces.indexOf(f)*9+9).every(Boolean);
const marker=f=>{let k=raw[C.center(f)];return '<span class="dot" style="background:'+color(k)+'"></span> '+(COLORS[k]?.name||'noch offen')+' ('+f+')'};
function showError(s){$('scan-error').textContent=s;$('scan-error').hidden=!s}
function updateTabs(){
 $('scan-sides').innerHTML='';for(let f of order){let b=document.createElement('button');b.type='button';b.className='scan-side'+(f===face?' active':'');b.setAttribute('aria-pressed',f===face);b.innerHTML='<span class="done-icon">'+(isFilled(f)?'✓':'')+'</span><span class="dot" style="background:'+color(raw[C.center(f)])+'"></span><strong>'+f+'</strong><span>'+NAMES[f]+'</span>';b.onclick=()=>{if(f!==face){face=f;resetPhoto();updateTabs()}};$('scan-sides').append(b)}
 $('scan-orientation').innerHTML='<strong>Jetzt: '+NAMES[face]+'</strong><span>Mitte '+marker(face)+'</span><span>Obere Bildkante: '+marker(top[face])+'</span><span>Linke Bildkante: '+marker(left[face])+'</span>';
 let filled=order.filter(isFilled).length;$('scan-progress').textContent=filled+' von 6 Seiten vollständig erfasst';
}
function resetPhoto(){loadSerial++;img=null;imgData=null;q=null;result=[];drag=-1;showError('');$('scan-placeholder').hidden=false;$('scan-workspace').hidden=true;$('scan-camera-file').value='';$('scan-upload-file').value=''}
function open(){face=order.find(f=>!isFilled(f))||'F';resetPhoto();updateTabs();drawPalette();dialog.showModal()}
function close(){resetPhoto();if(dialog.open)dialog.close()}
$('open-scan').onclick=open;$('scan-close').onclick=close;$('scan-finish').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
$('scan-camera').onclick=()=>$('scan-camera-file').click();$('scan-upload').onclick=()=>$('scan-upload-file').click();
for(let id of ['scan-camera-file','scan-upload-file'])$(id).addEventListener('change',e=>{let file=e.target.files?.[0];if(file)loadPhoto(file);e.target.value=''});
async function loadPhoto(file){resetPhoto();let serial=loadSerial;if(file.size>35*1024*1024){showError('Das Bild ist zu groß. Bitte ein Foto unter 35 MB auswählen.');return}
 let url=URL.createObjectURL(file),source=new Image();try{source.src=url;await source.decode();if(serial!==loadSerial||!dialog.open)return;let scale=Math.min(1,850/Math.max(source.naturalWidth,source.naturalHeight));let w=Math.round(source.naturalWidth*scale),h=Math.round(source.naturalHeight*scale);if(w<80||h<80)throw Error('Das Foto ist zu klein. Bitte ein größeres wählen.');
 img=document.createElement('canvas');img.width=w;img.height=h;let ic=img.getContext('2d',{willReadFrequently:true});ic.drawImage(source,0,0,w,h);imgData=ic.getImageData(0,0,w,h);canvas.width=w;canvas.height=h;q=P.fit(imgData);$('scan-placeholder').hidden=true;$('scan-workspace').hidden=false;evaluate();drawOverlay();
 }catch(e){if(serial===loadSerial)showError('Das Bild konnte nicht gelesen werden. Bitte ein JPG, PNG oder WebP verwenden.')}finally{URL.revokeObjectURL(url)}
}
function drawOverlay(){if(!img||!q)return;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0);let project=P.homography(q);
 ctx.fillStyle='rgba(10,25,40,.44)';ctx.beginPath();ctx.rect(0,0,canvas.width,canvas.height);q.slice().reverse().forEach((a,i)=>i?ctx.lineTo(...a):ctx.moveTo(...a));ctx.closePath();ctx.fill('evenodd');let lineWidth=Math.max(2,canvas.width/300);
 function line(a,b,stroke,w){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}
 q.forEach((a,i)=>line(a,q[(i+1)%4],'#fff',lineWidth*1.35));
 for(let k=1;k<3;k++){line(project(k/3,0),project(k/3,1),'#fff',lineWidth);line(project(0,k/3),project(1,k/3),'#fff',lineWidth)}
 for(let i=0;i<9;i++){let p=project((i%3+.5)/3,(Math.floor(i/3)+.5)/3),a=result[i];if(!a)continue;let r=Math.max(7,Math.min(canvas.width,canvas.height)*.018);ctx.beginPath();ctx.arc(...p,r,0,2*Math.PI);ctx.fillStyle=color(a.color);ctx.fill();ctx.strokeStyle='#142d40';ctx.lineWidth=2;ctx.stroke()}
 for(let p of q){let size=Math.max(7,Math.max(canvas.width,canvas.height)*.013);ctx.beginPath();ctx.arc(...p,size,0,2*Math.PI);ctx.fillStyle='#22c7a2';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()}
}
function evaluate(){if(!imgData||!q)return;try{result=P.sample(imgData,q,refs);renderResult();showError('')}catch(e){showError(e.message);$('scan-apply').disabled=true}}
function drawPalette(){let el=$('scan-palette');el.innerHTML='';for(let k of colorOrder){let b=document.createElement('button');b.type='button';b.className='color-btn'+(selectedPhoto===k?' selected':'');b.style.background=color(k);b.setAttribute('aria-label',COLORS[k].name);b.setAttribute('aria-pressed',selectedPhoto===k);b.title=COLORS[k].name;b.textContent=k===selectedPhoto?'✓':'';b.onclick=()=>{selectedPhoto=k;drawPalette()};el.append(b)}}
function renderResult(){
 let grid=$('scan-result-grid');grid.innerHTML='';for(let i=0;i<9;i++){let a=result[i];let b=document.createElement('button');b.type='button';b.className='sticker'+(i===4?' center':'')+(a.confidence<.60?' uncertain':'');b.style.background=color(a.color);b.textContent=a.confidence<.60?'?':i===4?face:'';b.setAttribute('aria-label','Reihe '+(Math.floor(i/3)+1)+', Spalte '+(i%3+1)+': '+COLORS[a.color].name+(a.confidence<.60?', unsicher':''));b.title=COLORS[a.color].name;b.onclick=()=>{result[i]={...a,color:selectedPhoto,confidence:1,corrected:true};renderResult();drawOverlay()};grid.append(b)}
 let n=result.filter(a=>a.confidence<.60).length;$('scan-confidence').textContent=n?n+' Feld'+(n>1?'er':'')+' unsicher (?). Bitte prüfen.':'Alle neun Farben erkannt. Bitte mit dem Würfel vergleichen.';
 let center=result[4]?.color,expected=raw[C.center(face)];if(expected&&center&&expected!==center){$('scan-confidence').textContent+=' Mitte erkannt: '+COLORS[center].name+'; bisher '+COLORS[expected].name+'. Prüfe die gewählte Seite.'}
 $('scan-apply').disabled=result.length!==9;drawPalette()
}
function point(e){let r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]}
canvas.addEventListener('pointerdown',e=>{if(!q)return;let p=point(e),ds=q.map(a=>Math.hypot(a[0]-p[0],a[1]-p[1]));drag=ds.indexOf(Math.min(...ds));canvas.setPointerCapture(e.pointerId);e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(drag<0||!q)return;let [x,y]=point(e),newQ=q.map(a=>a.slice());newQ[drag]=[Math.max(1,Math.min(canvas.width-1,x)),Math.max(1,Math.min(canvas.height-1,y))];if(P.validQuad(newQ)){q=newQ;drawOverlay()}});
function stopDrag(){if(drag>=0){drag=-1;evaluate();drawOverlay()}}
canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
$('scan-autofit').onclick=()=>{if(imgData){q=P.fit(imgData);evaluate();drawOverlay()}};$('scan-recalc').onclick=()=>{evaluate();drawOverlay()};
$('scan-rotate').onclick=()=>{if(result.length===9&&img&&q){let old=img,w=old.width,h=old.height,rotated=document.createElement('canvas');rotated.width=h;rotated.height=w;let rc=rotated.getContext('2d',{willReadFrequently:true});rc.translate(h,0);rc.rotate(Math.PI/2);rc.drawImage(old,0,0);img=rotated;imgData=rc.getImageData(0,0,h,w);canvas.width=h;canvas.height=w;q=[q[3],q[0],q[1],q[2]].map(([x,y])=>[h-1-y,x]);result=[6,3,0,7,4,1,8,5,2].map(i=>result[i]);renderResult();drawOverlay()}};
$('scan-discard').onclick=resetPhoto;$('scan-apply').onclick=()=>{if(result.length!==9)return;let offset=C.faces.indexOf(face)*9;for(let i=0;i<9;i++)raw[offset+i]=result[i].color;
 // Color calibration uses confirmed center patches, only when adequately saturated and consistent.
 let c=result[4];if(c&&c.rgb&&c.confidence>.6){let v=P.hsv(...c.rgb);if(c.color==='W'&&v.s<.4||c.color!=='W'&&v.s>.35&&P.classify(c.rgb).color===c.color)refs[c.color]=c.rgb}
 refreshInput();save();let idx=order.indexOf(face),next=[...order.slice(idx+1),...order.slice(0,idx+1)].find(f=>!isFilled(f));resetPhoto();if(next){face=next;updateTabs()}else close()
};
})();
