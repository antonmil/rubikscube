(function(root){
const C=typeof module!=='undefined'?require('./cube'):root.Cube;
const colors={U:'Y',R:'O',F:'G',D:'W',L:'R',B:'B'},face=Object.fromEntries(Object.entries(colors).map(([k,v])=>[v,k]));
function rotate(a,n){for(let i=0;i<n;i++)a=[6,3,0,7,4,1,8,5,2].map(j=>a[j]);return a}
function variants(a){return [...new Set([0,1,2,3].map(n=>rotate(a,n).join('')))].map(s=>s.split(''))}
function pattern(a){return variants(a).map(v=>v.join('')).sort()[0]}
function merge(obs,result){for(let o of result){if(o.colors[4]!==colors[o.face])continue;let list=obs[o.face]??=[],key=pattern(o.colors),same=list.find(x=>x.key===key);if(!same){same={...o,key,votes:0,oriented:{},quality:0};list.push(same)}same.votes++;same.quality=Math.max(same.quality,o.quality||0);if(!o.unoriented)same.oriented[o.colors.join('')]=(same.oriented[o.colors.join('')]||0)+1;list.sort((a,b)=>b.votes-a.votes||b.quality-a.quality);obs[o.face]=list.slice(0,4)}}
function assemble(raw,obs){
 let preview=raw.slice(),opts=C.faces.map((f,i)=>{
   let list=obs[f];if(!list?.length){let a=raw.slice(i*9,i*9+9);return a.every(Boolean)?[{a:a.map(c=>face[c]),w:0}]:[]}
   preview.splice(i*9,9,...list[0].colors);let choices=new Map();
   for(let o of list){let strength=o.votes+Math.min(.6,(o.quality||0)/400);for(let a of variants(o.colors)){let w=strength+(o.oriented[a.join('')]||0)*.8,k=a.join('');if(!choices.has(k)||choices.get(k).w<w)choices.set(k,{a:a.map(c=>face[c]),w})}}
   return [...choices.values()].sort((a,b)=>b.w-a.w)
 });
 if(opts.some(a=>!a.length))return {raw:preview,pending:true,reason:'incomplete',solutions:0};
 let arr=Array(54).fill(null),solved=C.solved(),groups=[C.edges,C.corners],valid=groups.map(g=>new Set(g.map(a=>a.map(i=>solved[i]).sort().join('')))),best=null,bestW=-Infinity,runner=-Infinity,n=0,visited=0;
 let order=[...Array(6).keys()].sort((a,b)=>opts[a].length-opts[b].length),suffix=Array(7).fill(0);for(let j=5;j>=0;j--)suffix[j]=suffix[j+1]+opts[order[j]][0].w;
 function partial(){let counts={};for(let c of arr)if(c&&(counts[c]=(counts[c]||0)+1)>9)return false;for(let j=0;j<2;j++){let seen=new Set();for(let g of groups[j]){let a=g.map(i=>arr[i]);if(a.some(c=>!c))continue;let key=a.sort().join('');if(!valid[j].has(key)||seen.has(key))return false;seen.add(key)}}return true}
 function rec(j,w){if(++visited>180000)return;if(w+suffix[j]<bestW-.30)return;if(j===6){if(C.validate(arr))return;n++;if(w>bestW+1e-8){runner=bestW;bestW=w;best=arr.slice()}else runner=Math.max(runner,w);return}
 let i=order[j];for(let o of opts[i]){arr.splice(i*9,9,...o.a);if(partial())rec(j+1,w+o.w);arr.fill(null,i*9,i*9+9)}
 }
 rec(0,0);
 if(!best||visited>180000)return {raw:preview,pending:true,reason:'invalid',solutions:n};
 if(bestW-runner<.30)return {raw:preview,pending:true,reason:'ambiguous',solutions:n};
 return {raw:best.map(f=>colors[f]),pending:false,reason:'valid',solutions:n}
}
const api={merge,assemble,rotate,pattern};if(typeof module!=='undefined')module.exports=api;else root.CubeAssembly=api
})(typeof self!=='undefined'?self:globalThis);
