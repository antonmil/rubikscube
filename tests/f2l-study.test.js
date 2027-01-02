const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../dist/f2l/study.js');
const E=require('../dist/f2l/engine.js');
test('Deck covers all unsolved configurations, grouping U rotations of upper cases',()=>{
 assert.equal(S.filter('upper').length,24);
 const variants=S.deck.flatMap(c=>c.variants);
 assert.equal(variants.length,383);
 assert.equal(new Set(variants.map(o=>JSON.stringify(o))).size,383);
 for(const c of S.deck)for(const o of c.variants){
  const r=E.solve(o);assert.ok(r.solved);assert.equal(S.category(r.s),c.group);
  assert.deepEqual(S.verify(o,r.path.flat()),{pair:true,preserve:true});
  assert.equal(E.key(E.run(E.target,S.inverse(r.path.flat()))),E.key(r.s));
 }
 for(const g of Object.keys(S.names))assert.ok(S.filter(g).length>0);
});
test('Difficult cases return earlier, and two independent good ratings mark a case learned',()=>{
 const pool=S.filter('upper'),a=pool[0],b=pool[1],c=pool[2],now=1000;
 let stats=S.grade(S.fresh(),a.key,'again',now);
 assert.notEqual(S.pick(pool,stats,a.key,now,()=>0).key,a.key);
 stats=S.grade(stats,b.key,'good',now);
 stats=S.grade(stats,c.key,'good',now);
 assert.equal(S.pick(pool,stats,c.key,now,()=>0).key,a.key);
 stats=S.grade(stats,a.key,'good',now);assert.equal(S.counts([a],stats).known,0);
 stats=S.grade(stats,a.key,'good',now);assert.equal(S.counts([a],stats).known,1);
 stats=S.grade(stats,a.key,'hard',now);assert.equal(S.counts([a],stats).known,0);
});
test('Accept notation and reject unsupported or malformed inputs',()=>{
 assert.deepEqual(S.parseMoves("R U’ R' U2f"),['R',"U'","R'",'U2','F']);
 assert.equal(S.parseMoves('X U'),null);assert.equal(S.parseMoves('R22'),null);
 const o=S.filter('upper')[0].cfg;assert.equal(S.verify(o,[]).pair,false);
});
