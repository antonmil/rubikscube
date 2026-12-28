(function(root){
const C=typeof module!=='undefined'?require('./cube'):root.Cube;
function follow(indices,moves){return moves.reduce((ids,m)=>ids.map(i=>C.perm[m][i]),indices.slice())}
function position(ids){let p=C.stickers[ids[0]].p;return C.faces.filter(f=>C.V[f].every((v,i)=>!v||p[i]===v)).join('')}
function remaining(block,offset=0){
 const prefix=block.moves.slice(0,offset),moves=block.moves.slice(offset),before=C.apply(block.before,prefix);
 const tracked=(block.track||[]).filter(a=>Array.isArray(a)&&a.length>1).map(a=>{
  const from=follow(a,prefix),to=follow(from,moves);
  return {from,to,colors:from.map(i=>before[i]),start:position(from),end:position(to),changed:from.some((i,j)=>i!==to[j])};
 });
 const goals=tracked.filter(g=>g.changed);
 return {moves,before,after:C.apply(before,moves),goals:goals.length?goals:tracked};
}
const api={follow,position,remaining};if(typeof module!=='undefined')module.exports=api;else root.CubeSequence=api
})(typeof window!=='undefined'?window:globalThis);
