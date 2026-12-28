importScripts('photo-core.js','scan-core.js','junction-core.js');
// Detection uses a compact image, but color readings use the original snapshot.
function resized(im,scale,crop=1){
 const cw=im.width*crop,ch=im.height*crop,ox=(im.width-cw)/2,oy=(im.height-ch)/2;
 const w=Math.max(1,Math.round(cw*scale)),h=Math.max(1,Math.round(ch*scale)),data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let sx=Math.min(im.width-1,Math.floor(ox+(x+.5)*cw/w)),sy=Math.min(im.height-1,Math.floor(oy+(y+.5)*ch/h)),i=4*(y*w+x),j=4*(sy*im.width+sx);
  data[i]=im.data[j];data[i+1]=im.data[j+1];data[i+2]=im.data[j+2];data[i+3]=255
 }
 return {image:{data,width:w,height:h},point:p=>[ox+p[0]*cw/w,oy+p[1]*ch/h]};
}
function scan(image){
 // Each isolated face can be read with its rotation still unknown. The cube solver
 // resolves rotations using all six observations, not the camera pose.
 const r=resized(image,Math.min(1,480/Math.max(image.width,image.height))),det=JunctionCore.detect(r.image),candidates=det.candidates;
 function observed(c){
  let q=c.q.map(r.point),samples=PhotoCore.sample(image,q),colors=samples.map(v=>v.color);
  // Center pixel is useful when the white center contains a dark manufacturer logo.
  if(samples[4].confidence<.55&&c.colors[4]==='W')colors[4]='W';
  if(colors[4]!==ScanCore.COLORS[c.face]||samples.filter(v=>v.confidence<.26).length>1)return null;
  return {face:c.face,colors,confidence:samples.map(v=>v.confidence),quality:c.score,unoriented:true}
 }
 let top=candidates[0],primary=top&&top.score>=82?observed(top):null;
 if(primary){
  let found=[primary];
  // Other faces must meet the first face along a common, reversed boundary.
  for(let c of candidates.slice(1)){if(c.score<82||found.some(o=>o.face===c.face))continue;
   let a=top.q,b=c.q,dist=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]),match=false;
   for(let i=0;i<4;i++)for(let j=0;j<4;j++){let len=(dist(a[i],a[(i+1)%4])+dist(b[j],b[(j+1)%4]))/2;
    if(dist(a[i],b[(j+1)%4])+dist(a[(i+1)%4],b[j])<len*.36)match=true}
   if(match){let o=observed(c);if(o)found.push(o)}
  }
  return found
 }
 // Previous detector remains a fallback for cubes with separated stickers.
 let best=null;for(let [size,crop] of [[420,1],[560,1],[420,.76]]){
  let r=resized(image,Math.min(1,size/(Math.max(image.width,image.height)*crop)),crop),g=ScanCore.detect(r.image);if(!g)continue;
  let geometry={...g,faces:g.faces.map(f=>({...f,q:f.q.map(r.point)}))},result=ScanCore.analyze(image,geometry);
  let usable=result.filter(o=>o.colors[4]===ScanCore.COLORS[o.face]&&o.confidence.every(c=>c>=.26));
  if(usable.length!==result.length||usable.length<2)continue;
  let quality=usable.length*100+g.score;if(!best||quality>best.quality)best={result:usable.map(o=>({...o,quality:90+o.quality,unoriented:false})),quality};if(usable.length===3)break
 }
 return best?.result||null;
}
self.onmessage=e=>{let {id,kind,image,geometry}=e.data;try{
 if(kind==='scan')postMessage({id,kind,result:scan(image)});
 else if(kind==='detect')postMessage({id,kind,found:ScanCore.detect(image)});
 else if(kind==='analyze')postMessage({id,kind,result:ScanCore.analyze(image,geometry)});
}catch(e){postMessage({id,kind,error:e.message})}}
