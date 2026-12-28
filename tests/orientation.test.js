const assert=require('node:assert/strict'),C=require('../dist/cube'),O=require('../dist/orientation'),S=require('../dist/sequence');
const labels=Array.from({length:54},(_,i)=>i),moves=Object.keys(C.perm);
for(const front of C.ring){
 const o=O.create(front);assert.equal(new Set(o.indices).size,54);assert.equal(o.faces[front],'F');assert.equal(o.faces.U,'U');assert.equal(o.faces.D,'D');
 for(const m of moves)assert.deepEqual(o.state(C.turn(labels,m)),C.turn(o.state(labels),o.move(m)),front+' '+m);
 for(let i=0;i<10;i++){let p=C.solve(C.scramble());for(let b of p){for(let offset of [0,Math.floor(b.moves.length/2)]){
 let model=S.remaining(b,offset);assert.deepEqual(C.apply(o.state(model.before),model.moves.map(o.move)),o.state(model.after));
 for(let g of model.goals)assert.equal(S.position(g.from.map(i=>o.indices[i])),o.position(g.start));
 }}}
}
console.log('All 4 orientations, 72 move conjugations, sequence states and target positions verified.');
