const test = require('node:test');
const assert = require('node:assert/strict');
const e = require('../dist/f2l/engine.js');

test('All 384 F2L configurations solve the target and preserve the cross and unrelated slots', () => {
  assert.equal(e.all.size, 384);
  const stickers = [];
  for (const n of Object.values(e.N)) {
    const axis = n.findIndex(Boolean);
    const dims = [0,1,2].filter(v => v !== axis);
    for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) {
      const p = [...n]; p[dims[0]]=a; p[dims[1]]=b;
      stickers.push({p,n,c:'x'});
    }
  }
  for (const {s} of e.all.values()) {
    const o = e.config(s), r = e.solve(o);
    assert.ok(r.solved, JSON.stringify(o));
    assert.equal(e.key(e.run(r.s,r.path.flat())), e.key(e.target));
    const slots = new Set([0]);
    if (o.cp >= 4) slots.add(o.cp-4);
    if (o.ep >= 4) slots.add(o.ep-4);
    const protectedCells = stickers.filter(v => v.p[1] <= 0 && ![...slots].some(s => e.eq(v.p,e.C[s+4]) || e.eq(v.p,e.E[s+4])));
    assert.equal(e.key(e.run(protectedCells,r.path.flat())), e.key(protectedCells));
  }
});

test('Picking any corner or edge selects its position; repeated clicks cycle valid orientations', () => {
  for (const {s} of e.all.values()) {
    const o = e.config(s);
    for (const [kind,list,pk,ok,cycle] of [['c',e.C,'cp','cw',3],['e',e.E,'ep','ea',2]]) {
      for (let i=0;i<list.length;i++) {
        let v = e.selectPiece(o,kind,i);
        assert.equal(v[pk],i);
        assert.ok(e.solve(v)?.solved);
        const first = v[ok], seen = new Set([first]);
        for(let j=1;j<cycle;j++) {
          v=e.selectPiece(v,kind,i); seen.add(v[ok]);
          assert.ok(e.solve(v)?.solved);
        }
        assert.equal(seen.size,cycle);
        assert.equal(e.selectPiece(v,kind,i)[ok],first);
      }
    }
  }
});
