(function(root){
const C=typeof module!=='undefined'?require('./cube'):root.Cube;
const key=(p,n)=>p.join(',')+'|'+n.join(',');
const lookup=new Map(C.stickers.map((s,i)=>[key(s.p,s.n),i]));
function create(front='F'){
 let k=C.ring.indexOf(front);if(k<0)k=0;
 function vector(v){let [x,y,z]=v;for(let i=0;i<k;i++)[x,z]=[-z,x];return [x,y,z]}
 const indices=C.stickers.map(s=>lookup.get(key(vector(s.p),vector(s.n))));
 const faces=Object.fromEntries(C.faces.map(f=>[f,C.ring.includes(f)?C.ring[(C.ring.indexOf(f)-k+4)%4]:f]));
 const inverse=Object.fromEntries(Object.entries(faces).map(([f,v])=>[v,f]));
 function state(a){let b=Array(54);indices.forEach((v,i)=>b[v]=a[i]);return b}
 function move(m){return faces[m[0]]+m.slice(1)}
 function position(p){return C.faces.filter(f=>[...p].some(x=>faces[x]===f)).join('')}
 return {front:C.ring[k],indices,faces,inverse,state,move,position};
}
const api={create};if(typeof module!=='undefined')module.exports=api;else root.CubeOrientation=api
})(typeof window!=='undefined'?window:globalThis);
