(function(root){
const P=typeof module!=='undefined'?require('./photo-core.js'):root.PhotoCore;
const COLORS={U:'Y',D:'W',F:'G',R:'O',B:'B',L:'R'}, FACE=Object.fromEntries(Object.entries(COLORS).map(([a,b])=>[b,a]));
const V={U:[0,1,0],D:[0,-1,0],R:[1,0,0],L:[-1,0,0],F:[0,0,1],B:[0,0,-1]},AX={U:[[1,0,0],[0,0,1]],D:[[1,0,0],[0,0,-1]],F:[[1,0,0],[0,-1,0]],B:[[-1,0,0],[0,-1,0]],R:[[0,0,-1],[0,-1,0]],L:[[0,0,1],[0,-1,0]]};
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0), neg=a=>a.map(x=>-x), dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], det=(a,b)=>a[0]*b[1]-a[1]*b[0], mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function pix(im,x,y){x=Math.max(0,Math.min(im.width-1,Math.round(x)));y=Math.max(0,Math.min(im.height-1,Math.round(y)));let i=4*(y*im.width+x);return [im.data[i],im.data[i+1],im.data[i+2]]}
function blobs(im){
 let w=im.width,h=im.height,N=w*h,labels=new Uint8Array(N),visited=new Uint8Array(N),queue=new Int32Array(N),clist=['W','Y','G','B','R','O'];let map={W:1,Y:2,G:3,B:4,R:5,O:6};
 // Segment colorful or bright sticker regions; dark seams remain background.
 for(let i=0;i<N;i++){let p=i*4,r=im.data[p],g=im.data[p+1],b=im.data[p+2],max=Math.max(r,g,b),min=Math.min(r,g,b),s=max?(max-min)/max:0;if(max<72||s<.24&&max<145)continue;labels[i]=map[P.classify([r,g,b]).color]}
 let out=[];for(let i=0;i<N;i++){let k=labels[i];if(!k||visited[i])continue;let head=0,tail=0;queue[tail++]=i;visited[i]=1;let sx=0,sy=0,x0=w,x1=0,y0=h,y1=0;
 while(head<tail){let a=queue[head++],x=a%w,y=(a/w)|0;sx+=x;sy+=y;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);let ns=[x>0?a-1:-1,x<w-1?a+1:-1,y>0?a-w:-1,y<h-1?a+w:-1];for(let q of ns)if(q>=0&&labels[q]===k&&!visited[q]){visited[q]=1;queue[tail++]=q}}
 let wi=x1-x0+1,he=y1-y0+1,fill=tail/(wi*he),ratio=wi/he;
 if(tail>=Math.max(14,N*.00018)&&tail<N*.09&&wi>=4&&he>=4&&ratio>.20&&ratio<5&&fill>.34&&x0>0&&y0>0&&x1<w-1&&y1<h-1)out.push({p:[sx/tail,sy/tail],area:tail,color:clist[k-1],fill,box:[x0,y0,x1,y1]})
 }
 // Avoid small noisy regions overwhelming the grid search.
 return out.sort((a,b)=>b.area-a.area).slice(0,65)
}
function gridCandidates(im,bs){
 let cand=[],seen=new Set(),n=bs.length, minD=Math.min(im.width,im.height)*.025,maxD=Math.min(im.width,im.height)*.32;
 const near=bs.map((a,i)=>bs.map((b,j)=>({j,d:dist(a.p,b.p)})).filter(b=>b.j!==i&&b.d>=minD&&b.d<=maxD&&bs[b.j].area/a.area>.24&&bs[b.j].area/a.area<4.2).sort((a,b)=>a.d-b.d).slice(0,13));
 for(let k=0;k<n;k++){let center=bs[k];for(let p of near[k])for(let q of near[k]){
 if(p.j===q.j||p.d/q.d<.38||p.d/q.d>2.65)continue;let a=sub(bs[p.j].p,center.p),b=sub(bs[q.j].p,center.p),cross=det(a,b);if(cross<=p.d*q.d*.38)continue;
 let spacing=Math.min(p.d,q.d),matched=[],used=new Set(),err=0;
 // Recover the perspective from opposite neighbors of the center (a projected diamond).
 function opposite(v){let best=-1,score=1e9,len=Math.hypot(...v);for(let z of near[k]){let w=sub(bs[z.j].p,center.p),ratio=z.d/len;if(ratio<.56||ratio>1.8||dot(w,v)>=0)continue;let angular=Math.abs(det(w,v))/(z.d*len);if(angular>.30)continue;let cost=angular*2+Math.abs(Math.log(ratio))*.3;if(cost<score){score=cost;best=z.j}}return best}
 let na=opposite(a),nb=opposite(b),projectedGrid=null;
 if(na>=0&&nb>=0&&new Set([na,nb,p.j,q.j]).size===4){
  let diamond=[bs[na].p,bs[nb].p,bs[p.j].p,bs[q.j].p];if(P.validQuad(diamond)){let h=P.homography(diamond),h0=h(.5,.5);if(dist(h0,center.p)<spacing*.3)projectedGrid=(x,y)=>h((x-y+1)/2,(x+y+1)/2)}
 }
 const grid=projectedGrid||((x,y)=>[center.p[0]+x*a[0]+y*b[0],center.p[1]+x*a[1]+y*b[1]]);
 for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){let xy=grid(x,y),iBest=-1,dBest=spacing*.40;for(let j=0;j<n;j++){if(used.has(j)||bs[j].area/center.area<.22||bs[j].area/center.area>4.5)continue;let d=dist(xy,bs[j].p);if(d<dBest){iBest=j;dBest=d}}matched.push(iBest);if(iBest>=0){used.add(iBest);err+=dBest/spacing}}
 if(used.size<8||matched[4]!==k||[0,2,6,8].filter(i=>matched[i]>=0).length<3)continue;
 let key=k+'|'+[...used].sort((a,b)=>a-b).join(',');if(seen.has(key))continue;seen.add(key);
 // Fit perspective through sticker-center corners; extrapolate by half a cell to face boundary.
 let centerQ=[0,2,8,6].map(i=>matched[i]!==-1?bs[matched[i]].p:[center.p[0]+(i%3-1)*a[0]+(Math.floor(i/3)-1)*b[0],center.p[1]+(i%3-1)*a[1]+(Math.floor(i/3)-1)*b[1]]);
 if(!P.validQuad(centerQ))continue;let project=P.homography(centerQ),quad=[[-.25,-.25],[1.25,-.25],[1.25,1.25],[-.25,1.25]].map(v=>project(...v));
 if(!P.validQuad(quad)||quad.some(([x,y])=>x<-2||y<-2||x>im.width+2||y>im.height+2))continue;
 let projected=P.homography(quad),geo=0,correct=0;
 for(let i=0;i<9;i++)if(matched[i]>=0){let expected=projected((i%3+.5)/3,(Math.floor(i/3)+.5)/3);geo+=dist(expected,bs[matched[i]].p)/spacing;let cl=P.classify(pix(im,...expected));if(cl.color===bs[matched[i]].color)correct++}
 if(correct<used.size||geo/used.size>.24)continue;
 let score=used.size*2-err*.9-geo*1.4+(center.fill||0)*.3;let midColor=P.classify(pix(im,...projected(.5,.5))).color;
 cand.push({q:quad,center:center.p,face:FACE[midColor],score,spacing,ids:[...used]})
 }}
 return cand.sort((a,b)=>b.score-a.score).slice(0,65)
}
function rotate(a,n){for(let i=0;i<n;i++)a=[6,3,0,7,4,1,8,5,2].map(j=>a[j]);return a}
function edgeFor(f,neighbor){let [x,y]=AX[f],dirs=[neg(y),x,y,neg(x)];return dirs.findIndex(a=>dot(a,V[neighbor])===1)}
function pair(a,b){if(a.face===b.face||dot(V[a.face],V[b.face])!==0||a.ids.some(x=>b.ids.includes(x)))return null;let best={d:Infinity};for(let i=0;i<4;i++)for(let j=0;j<4;j++){let d=dist(mid(a.q[i],a.q[(i+1)%4]),mid(b.q[j],b.q[(j+1)%4]));if(d<best.d)best={d,i,j}}
 let spacing=(a.spacing+b.spacing)/2;if(best.d>spacing*.72)return null;
 return {a:(edgeFor(a.face,b.face)-best.i+4)%4,b:(edgeFor(b.face,a.face)-best.j+4)%4,score:2-best.d/spacing}
}
function select(im,candidates){
 let best=null,consider=(arr,rots,sc)=>{let score=arr.reduce((s,x)=>s+x.score,0)+sc+arr.length*4;if(!best||score>best.score)best={score,faces:arr.map((a,i)=>({face:a.face,q:a.q,rot:rots[i],score:a.score}))}};
 for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){let a=candidates[i],b=candidates[j],p=pair(a,b);if(!p)continue;consider([a,b],[p.a,p.b],p.score);for(let k=j+1;k<candidates.length;k++){let c=candidates[k],p2=pair(a,c),p3=pair(b,c);if(!p2||!p3||p2.a!==p.a||p3.a!==p.b||p2.b!==p3.b)continue;consider([a,b,c],[p.a,p.b,p2.b],p.score+p2.score+p3.score)}}
 return best
}
function detect(im){let bs=blobs(im),c=gridCandidates(im,bs),best=select(im,c);return best?{...best,blobs:bs.length}:null}
function analyze(im,geometry){return geometry.faces.map(f=>{let samples=rotate(P.sample(im,f.q),f.rot);return {face:f.face,colors:samples.map(a=>a.color),confidence:samples.map(a=>a.confidence),quality:f.score}})}
const api={COLORS,FACE,detect,analyze,blobs,gridCandidates,select,edgeFor,rotate};if(typeof module!=='undefined')module.exports=api;else root.ScanCore=api
})(typeof self!=='undefined'?self:globalThis);
