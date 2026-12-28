const assert=require('node:assert/strict'),C=require('../dist/cube'),S=require('../dist/sequence');
let total=0,stages=new Set();
for(let i=0;i<30;i++){
 const initial=C.scramble(),plan=C.solve(initial);let state=initial;
 for(const b of plan){
  stages.add(b.stage);assert.deepEqual(state,b.before);assert.ok(b.track.length,'missing tracked cubie: '+b.title);
  for(let offset of [0,Math.floor(b.moves.length/2)]){
   let m=S.remaining(b,offset);assert.deepEqual(m.before,C.apply(b.before,b.moves.slice(0,offset)));assert.deepEqual(m.after,b.after);assert.ok(m.goals.length,'empty goals '+b.title);
   for(let g of m.goals){assert.ok(g.from.every((j,k)=>m.after[g.to[k]]===m.before[j]));assert.ok(g.to.every(j=>C.stickers[j].p.join()===C.stickers[g.to[0]].p.join()));assert.ok(g.from.every(j=>C.stickers[j].p.join()===C.stickers[g.from[0]].p.join()))}
  }
  state=b.after;total++
 }
 assert.deepEqual(state,C.solved())
}
assert.equal(stages.size,7);console.log(total+' blocks verified across 30 scrambles, all 7 stages.')
