import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store.js';
test('drafts, typed edges, deduplication and honest metrics',()=>{
 const s=new Store();
 try {
 const a=s.addNode({kind:'scene',title:'Opening',body:'A forgotten key'});
 const b=s.addNode({kind:'scene',title:'Ending',body:'The key returns'});
 const edge={source:a.id,target:b.id,kind:'payoff',rationale:'The key changes the meaning of the opening'};
 assert.equal(s.search('key').length,2);
 assert.equal(s.propose(edge).status,'proposed');
 assert.throws(()=>s.propose(edge));
 assert.throws(()=>s.propose({...edge,target:a.id}));
 assert.equal(s.neighbors(b.id).length,1);
 assert.deepEqual(s.stats(),{nodes:2,proposed:1,approved:0,target:63779});
 } finally {s.close();}
});
