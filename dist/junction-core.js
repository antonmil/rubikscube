(function(root){
const P=typeof module!=='undefined'?require('./photo-core'):root.PhotoCore,S=typeof module!=='undefined'?require('./scan-core'):root.ScanCore;
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],cross=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
function detect(im){
 let w=im.width,h=im.height,N=w*h, rgb=im.data, lum=new Float32Array(N),sat=new Float32Array(N),labels=new Uint8Array(N),clist=['W','Y','G','B','R','O'];
 for(let i=0;i<N;i++){let p=i*4,r=rgb[p],g=rgb[p+1],b=rgb[p+2],max=Math.max(r,g,b),min=Math.min(r,g,b);lum[i]=max;sat[i]=(max-min)/Math.max(1,max);labels[i]=clist.indexOf(P.classify([r,g,b]).color)+1}
 const ix=(x,y)=>Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x))), at=(arr,p)=>arr[ix(...p)];
 // Detect the small concave, shadowed joints where four cubies meet.
 let heat=new Float32Array(N),maxr=Math.max(5,Math.round(Math.min(w,h)*.032));
 for(let r of [3,5,8,12].filter(x=>x<=maxr+2))for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
   let i=y*w+x,v=lum[i],rad=r;
   let a=[lum[i-rad*w-rad],lum[i-rad*w+rad],lum[i+rad*w+rad],lum[i+rad*w-rad]].sort((a,b)=>a-b);
   let val=Math.max(0,(a[1]+a[2]+a[3])/3-v)*.65+Math.max(0,a[0]-v)*.35;
   if(val>heat[i])heat[i]=val;
 }
 let pts=[];for(let i=0;i<N;i++)if(heat[i]>19)pts.push({p:[i%w,(i/w)|0],score:heat[i],i});
 pts.sort((a,b)=>b.score-a.score);let selected=[];
 for(let p of pts){if(selected.every(q=>d(p.p,q.p)>Math.max(4,Math.min(w,h)*.022)))selected.push(p);if(selected.length===100)break}
 const pxy=(q,u,v)=>q(u,v);
 function pixel(p){let i=ix(...p)*4;return [rgb[i],rgb[i+1],rgb[i+2]]}
 function delta(a,b){return (Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]))/3}
 function score(q){
  if(!P.validQuad(q)||q.some(([x,y])=>x<-2||y<-2||x>w+2||y>h+2))return null;
  let H=P.homography(q),chars=[],flat=0,skin=0,centres=[];
  for(let y=0;y<3;y++)for(let x=0;x<3;x++){let p=H((x+.5)/3,(y+.5)/3),c=pixel(p),l=P.classify(c).color;chars.push(l);centres.push(c);
   let r=c[0],g=c[1],b=c[2],mx=Math.max(...c),mn=Math.min(...c);
   // Skin and typical grey backgrounds are not valid orange/red or white cubie interiors.
   if(mx<68||(['R','O'].includes(l)&&(mx-mn)/Math.max(1,mx)<.48)||l==='W'&&mx<125)skin++;
   for(let [dx,dy] of [[-.20,-.20],[.20,-.20],[-.20,.20],[.20,.20]])flat+=delta(c,pixel(H((x+.5+dx)/3,(y+.5+dy)/3)));
  }
  flat/=36;if(skin>1||flat>31)return null;
  let seams=0,outer=0,holes=0;let seamCount=0;
  // Color discontinuities or dark seams must occur precisely at the projected grid lines.
  for(let axis=0;axis<2;axis++)for(let k=1;k<=2;k++)for(let j=0;j<3;j++){
   let t=(j+.5)/3,u=k/3, a=axis?H(t,u-.036):H(u-.036,t),b=axis?H(t,u+.036):H(u+.036,t),m=axis?H(t,u):H(u,t);
   let ca=pixel(a),cb=pixel(b),cm=pixel(m);seams+=Math.max(delta(ca,cb),delta(cm,ca)*.80,delta(cm,cb)*.80);seamCount++;
  }
  for(let k=1;k<=2;k++)for(let j=1;j<=2;j++){let p=H(k/3,j/3),best=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)best=Math.max(best,at(heat,[p[0]+dx,p[1]+dy]));holes+=best}
  for(let edge=0;edge<4;edge++)for(let j=0;j<3;j++){let t=(j+.5)/3,a,b;if(edge===0){a=H(t,.025);b=H(t,-.035)}if(edge===1){a=H(.975,t);b=H(1.035,t)}if(edge===2){a=H(t,.975);b=H(t,1.035)}if(edge===3){a=H(.025,t);b=H(-.035,t)}outer+=delta(pixel(a),pixel(b))}
  let s=holes/4*.75+seams/seamCount*.80+outer/12*.50-flat*1.6-skin*12;
  if(s<25||holes/4<17)return null;
  return {score:s,colors:chars,face:S.FACE[chars[4]],q,spacing:Math.min(d(q[0],q[1]),d(q[0],q[3]))/3,center:H(.5,.5),ids:[]}
 }
 let cand=[],seen=new Set(),m=selected.length,minD=Math.min(w,h)*.035,maxD=Math.min(w,h)*.45;
 let near=selected.map(a=>selected.map((b,j)=>({j,d:d(a.p,b.p)})).filter(b=>b.d>=minD&&b.d<=maxD).sort((a,b)=>a.d-b.d).slice(0,24));
 for(let i=0;i<m;i++)for(let x of near[i])for(let y of near[i]){
  let a=selected[i].p,b=selected[x.j].p,c=selected[y.j].p,v=sub(b,a),u=sub(c,a);if(x.j===y.j||cross(v,u)<.38*x.d*y.d||x.d/y.d<.38||x.d/y.d>2.65)continue;
  let predicted=[b[0]+c[0]-a[0],b[1]+c[1]-a[1]],limit=Math.min(x.d,y.d)*.43;
  let nearest=selected.map((o,j)=>({j,d:d(predicted,o.p)})).filter(o=>o.j!==i&&o.j!==x.j&&o.j!==y.j&&o.d<limit).sort((a,b)=>a.d-b.d).slice(0,2);
  for(let z of nearest){let key=[i,x.j,y.j,z.j].sort((a,b)=>a-b).join(',');if(seen.has(key))continue;seen.add(key);let inner=[a,b,selected[z.j].p,c];if(!P.validQuad(inner))continue;
    let H=P.homography(inner),q=[[-1,-1],[2,-1],[2,2],[-1,2]].map(p=>H(...p));
    // Reject excessive projective distortion before image scoring.
    let edges=q.map((p,j)=>d(p,q[(j+1)%4]));if(Math.min(...edges)<minD*1.8||Math.max(...edges)/Math.min(...edges)>3.8)continue;
    let sc=score(q);if(sc){sc.ids=[i,x.j,y.j,z.j];cand.push(sc)}
  }
 }
 cand.sort((a,b)=>b.score-a.score);let distinct=[];
 for(let c of cand){if(distinct.every(e=>d(e.center,c.center)>Math.min(e.spacing,c.spacing)*.55))distinct.push(c);if(distinct.length>=18)break}
 return {candidates:distinct,points:selected,heat};
}
const api={detect};if(typeof module!=='undefined')module.exports=api;else root.JunctionCore=api
})(typeof self!=='undefined'?self:globalThis);
