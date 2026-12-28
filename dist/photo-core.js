(function(root){
function hsv(r,g,b){r/=255;g/=255;b/=255;let max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,h=0;if(d){h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360}return {h,s:max?d/max:0,v:max}}
const circular=(a,b)=>Math.min(Math.abs(a-b),360-Math.abs(a-b));
const proto={R:0,O:29,Y:55,G:130,B:221};
function classify(rgb,refs={}){
 let {h,s,v}=hsv(...rgb);if(v<.18)return {color:'W',confidence:0};
 // Saturation, not high brightness alone, distinguishes neutral white from pastel cubies.
 if(s<.28){return {color:'W',confidence:s<.19?.97:.58}}
 let scores=Object.entries(proto).map(([k,p])=>{let ref=refs[k]?hsv(...refs[k]):null;let reference=ref&&ref.s>.3?ref.h:p;let widths={R:20,O:17,Y:22,G:42,B:42};return {color:k,d:circular(h,reference)/widths[k]}}).sort((a,b)=>a.d-b.d);
 // Absolute hue ranges are more reliable than equal-sized prototype distances at broad green/blue boundaries.
 let base=h<14||h>=315?'R':h<43?'O':h<79?'Y':h<177?'G':'B';
 let chosen=Object.keys(refs).length? scores[0].color:base;
 let border=Math.min(...[14,43,79,177,315].map(x=>circular(h,x)));
 let confidence=Math.max(0,Math.min(.99,(border/18)*.55+.45));if(s<.4)confidence*=.78;if(v<.32)confidence*=.7;
 if(Object.keys(refs).length){let gap=scores[1].d-scores[0].d;confidence=Math.min(confidence,Math.max(.35,Math.min(1,gap+.35)))}
 return {color:chosen,confidence};
}
function homography(q){const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3;let det=dx1*dy2-dx2*dy1,g=0,h=0;if(Math.abs(det)>1e-8){g=(dx3*dy2-dx2*dy3)/det;h=(dx1*dy3-dx3*dy1)/det}
 const a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;
 return (u,v)=>{let z=g*u+h*v+1;return [(a*u+b*v+x0)/z,(d*u+e*v+y0)/z]}
}
function validQuad(q){if(q.length!==4)return false;let signs=[];for(let i=0;i<4;i++){let a=q[i],b=q[(i+1)%4],c=q[(i+2)%4];signs.push((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))}return signs.every(s=>s>20)}
function pixel(img,x,y){x=Math.max(0,Math.min(img.width-1,Math.round(x)));y=Math.max(0,Math.min(img.height-1,Math.round(y)));let i=(y*img.width+x)*4;return [img.data[i],img.data[i+1],img.data[i+2]]}
function median(a){a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)]}
function sample(img,q,refs={}){if(!validQuad(q))throw Error('Das Raster muss ein nicht überkreuztes Viereck bilden.');let project=homography(q),out=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++){let samples=[];for(let j=0;j<9;j++)for(let k=0;k<9;k++){let u=(c+.24+k*.52/8)/3,v=(r+.24+j*.52/8)/3;samples.push(pixel(img,...project(u,v)))}let rgb=[0,1,2].map(n=>median(samples.map(a=>a[n])));let cl=classify(rgb,refs);let agree=samples.filter(p=>classify(p,refs).color===cl.color).length/samples.length;out.push({...cl,confidence:Math.min(cl.confidence,agree),rgb})}return out}
function centered(w,h,ratio=.81){let d=Math.min(w,h)*ratio,x=(w-d)/2,y=(h-d)/2;return [[x,y],[x+d,y],[x+d,y+d],[x,y+d]]}
function fit(img){
 // Estimate an upright square from dark grid seams and sticker interiors, with a centered fallback.
 let w=img.width,h=img.height,min=Math.min(w,h),best=null;
 const lum=p=>(.2126*p[0]+.7152*p[1]+.0722*p[2])/255;
 for(let f=.46;f<=.97;f+=.035){let d=min*f;for(let dx=-.12;dx<=.121;dx+=.06)for(let dy=-.12;dy<=.121;dy+=.06){let x=(w-d)/2+dx*min,y=(h-d)/2+dy*min;if(x<1||y<1||x+d>w-1||y+d>h-1)continue;
 let interior=0,seams=0,varPenalty=0;
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){let center=pixel(img,x+(b+.5)*d/3,y+(a+.5)*d/3);interior+=lum(center)/9;for(let k of [-.16,.16]){let other=pixel(img,x+(b+.5+k)*d/3,y+(a+.5+k)*d/3);varPenalty+=center.reduce((s,v,i)=>s+Math.abs(v-other[i]),0)/(255*3*18)}}
 for(let k=1;k<=2;k++)for(let a=0;a<9;a++){let t=(a+.5)/9;let v1=Math.min(...[-.012,0,.012].map(off=>lum(pixel(img,x+(k/3+off)*d,y+t*d))));let v2=Math.min(...[-.012,0,.012].map(off=>lum(pixel(img,x+t*d,y+(k/3+off)*d))));seams+=(v1+v2)/36}
 let score=interior-seams-varPenalty*.8+f*.08-(Math.abs(dx)+Math.abs(dy))*.12;
 if(!best||score>best.score)best={score,q:[[x,y],[x+d,y],[x+d,y+d],[x,y+d]]}
 }}
 return best&&best.score>.12?best.q:centered(w,h)
}
let api={hsv,classify,homography,validQuad,sample,centered,fit};if(typeof module!=='undefined')module.exports=api;else root.PhotoCore=api
})(typeof window!=='undefined'?window:globalThis);
