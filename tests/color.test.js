const assert=require('node:assert/strict');
const P=require('../dist/photo-core');
assert.equal(P.classify([124,200,125]).color,'G');
assert.equal(P.classify([210,207,200]).color,'W');
assert.equal(P.classify([60,170,200]).color,'B');
console.log('Color regression checks passed');
