const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync(new URL('../assets/discovery-core.mjs', 'file://' + __filename), 'utf8');
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
let loaded;
async function api(){ if(!loaded) loaded=import(moduleUrl); return loaded; }
const records=[
 {type:'tool',id:'1',slug:'salary-calculator',title:'Salary Calculator',description:'Estimate income and take home pay',category:'Finance',url:'/tools/salary-calculator.html'},
 {type:'tool',id:'2',slug:'loan-emi',title:'Loan EMI Calculator',description:'Calculate monthly loan repayments',category:'Finance',url:'/tools/loan-emi.html'},
 {type:'tool',id:'3',slug:'image-resizer',title:'Image Resizer',description:'Resize pictures and photos',category:'Images',url:'/tools/image-resizer.html'},
 {type:'tool',id:'4',slug:'pdf-merge',title:'PDF Merger',description:'Combine PDF documents',category:'Documents',url:'/tools/pdf-merge.html'},
 {type:'tool',id:'5',slug:'bad slug',title:'Salary notes',description:'Income notes',category:'Finance',url:'/outside.html'}
];
test('discovery filters by type and safely handles non-arrays',async()=>{const m=await api();assert.equal(m.filterDiscoveryItems(records,'tool').length,5);assert.equal(m.filterDiscoveryItems([{type:'tool'},{type:'guide'}],'guide').length,1);assert.deepEqual(m.filterDiscoveryItems(null),[])});
test('search ranks exact title matches above partial matches',async()=>{const m=await api();const out=m.rankDiscoveryItems(records,'Salary Calculator');assert.equal(out[0].slug,'salary-calculator')});
test('salary and wage aliases find income tools',async()=>{const m=await api();assert.equal(m.rankDiscoveryItems(records,'wages')[0].slug,'salary-calculator')});
test('multi-token queries require every token to match',async()=>{const m=await api();assert.equal(m.rankDiscoveryItems(records,'salary spaceship').length,0)});
test('saved preferences boost results without requiring analytics consent',async()=>{const m=await api();const tied=[{id:'a',slug:'a',title:'Salary Tool',description:'salary'},{id:'b',slug:'b',title:'Salary Tool',description:'salary'}];const saved=m.rankDiscoveryItems(tied,'salary',12,{saved:['b'],consent:false});assert.equal(saved[0].id,'b')});
test('usage preferences affect ranking only after explicit consent',async()=>{const m=await api();const tied=[{id:'a',slug:'a',title:'Salary Tool',description:'salary'},{id:'b',slug:'b',title:'Salary Tool',description:'salary'}],usage={b:{views:1000,uses:1000}};const off=m.rankDiscoveryItems(tied,'salary',12,{usage,consent:false});const on=m.rankDiscoveryItems(tied,'salary',12,{usage,consent:true});assert.equal(off[0].id,'a');assert.equal(on[0].id,'b')});
test('result limits are bounded and invalid queries return no results',async()=>{const m=await api();assert.equal(m.rankDiscoveryItems(records,'salary',1000).length<=50,true);assert.deepEqual(m.rankDiscoveryItems(records,'x'),[]);assert.deepEqual(m.rankDiscoveryItems(records,null),[])});
test('tool index search emits only canonical safe tool routes',async()=>{const m=await api();const out=m.searchToolIndex(records,'salary');assert.equal(out.length,1);assert.equal(out[0].url,'/tools/salary-calculator.html');assert.equal(out[0].id,'tool-salary-calculator')});
test('merging discovery groups removes duplicate URLs and invalid records',async()=>{const m=await api();const a={id:'a',url:'/same'},b={id:'b',url:'/same'},c={id:'c',url:'/other'};assert.deepEqual(m.mergeDiscoveryResults([a,null],[b,c]),[a,c])});
