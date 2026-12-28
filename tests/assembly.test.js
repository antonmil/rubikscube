const assert=require('node:assert/strict'),A=require('../dist/assembly'),C=require('../dist/cube');
const rawExpected='BRYYYYGBGORROOOOBOWYWWGWWGWBWBBWRBWYOGRGRRRORGGYYBOGBY';
const observations=[['F','WYWWGWWGW'],['R','ORROOOOBO'],['B','YOYGBBGYG'],['L','RRRGROOGR'],['D','YWBRWBBWB'],['U','BRYYYYGBG']];
const map={U:'Y',R:'O',F:'G',D:'W',L:'R',B:'B'};
let raw=C.stickers.map(x=>x.r===1&&x.c===1?map[x.f]:null),obs={};
for(const [f,s] of observations){A.merge(obs,[{face:f,colors:s.split(''),unoriented:true,quality:170}]);let r=A.assemble(raw,obs);raw=r.raw;if(f==='U'){assert.equal(r.pending,false);assert.equal(r.solutions,1)}else assert.equal(r.pending,true)}
assert.equal(raw.join(''),rawExpected);
const normalized=raw.map(c=>Object.keys(map).find(f=>map[f]===c));assert.equal(C.validate(normalized),null);const plan=C.solve(normalized),moves=plan.flatMap(x=>x.moves);assert.deepEqual(C.apply(normalized,moves),C.solved());
console.log('Real-photo face readings: exact unique assembly, '+moves.length+' verified solution moves.');
