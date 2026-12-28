const assert=require('node:assert/strict');
const C=require('../dist/cube'), O=require('../dist/orientation');
const formulas={
 'L zur Linie machen':"F R U R' U' F'",
 'Linie zum Kreuz machen':"F R U R' U' F'",
 'Punkt zum L entwickeln':"F R U R' U' F'",
 'Gegenüberliegende Kanten':"R U R' U R U2 R' U",
 'Benachbarte Kanten tauschen':"R U R' U R U2 R' U",
 'Drei falsche Ecken umsetzen':"U R U' L' U R' U' L",
 'Erst eine richtige Ecke finden':"U R U' L' U R' U' L",
 'Kante nach rechts einsetzen':"U R U' R' U' F' U F",
 'Kante nach links einsetzen':"U' L' U L U F U' F'"
};
const seen=new Set();
for(let i=0;i<100;i++){
 const blocks=C.solve(C.scramble());
 for(const b of blocks){
  const o=O.create(b.front), seq=b.moves.map(o.move);
  if(b.stage>0&&b.stage<6)assert(!seq.some(m=>/^[BD]/.test(m)),b.title+' '+seq);
  if(formulas[b.title]){assert.equal(seq.join(' '),formulas[b.title]);seen.add(b.title)}
  if(b.title==='Ecke einsetzen')assert.match(seq.join(' '),/^(R U R' U')( R U R' U')*$/);
  if(b.title==='Ecke am Arbeitsplatz drehen')assert.match(seq.join(' '),/^(R' D' R D)( R' D' R D)*$/);
 }
 assert.deepEqual(blocks.at(-1)?.after,C.solved());
}
assert.equal(seen.size,Object.keys(formulas).length);
console.log('100 scrambles: PDF algorithms and recommended orientations verified in all cases.');
