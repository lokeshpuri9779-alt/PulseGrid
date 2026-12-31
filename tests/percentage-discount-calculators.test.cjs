const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

class Element {
  constructor(id) { this.id=id; this.value=''; this.textContent=''; this.placeholder=''; this.listeners={}; this.firstChild={textContent:''}; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  click() { for (const fn of this.listeners.click || []) fn({ target:this }); }
  dispatch(type) { for (const fn of this.listeners[type] || []) fn({ target:this, key:"" }); }
}
function runPage(file, ids, values, button, afterCalculate) {
  const html=readFileSync(join(__dirname,'..',file),'utf8');
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1,'expected one executable inline script');
  const els=new Map(ids.map(id=>[id,new Element(id)]));
  for (const [id,value] of Object.entries(values)) els.get(id).value=String(value);
  const document={
    querySelector(selector){ return els.get(selector.replace(/^#/,'')) || null; },
    querySelectorAll(){ return ids.filter(id=>["mode","x","y","price","discount"].includes(id)).map(id=>els.get(id)); }
  };
  vm.runInNewContext(scripts[0][1],{document,navigator:{},Number,Math,String,Promise});
  els.get(button).click();
  if(afterCalculate)afterCalculate(els);
  return els.get('result').textContent;
}
const pct=(mode,x,y,afterCalculate)=>runPage('percentage-calculator.html',
  ['mode','x','y','calculate','result','copy-result','copy-status'],{mode,x,y},'calculate',afterCalculate);
const disc=(mode,price,discount,afterCalculate)=>runPage('discount-calculator.html',
  ['mode','price','price-label','discount','calculate','result','copy-result','copy-status'],
  {mode,price,discount},'calculate',afterCalculate);

test('percentage of, ratio and reverse percentage',()=>{
  assert.equal(pct('of',15,200),'30');
  assert.equal(pct('is',30,200),'15.0000%');
  assert.equal(pct('reverse',30,15),'200');
});
test('percentage change handles increases, decreases and negative baselines',()=>{
  assert.equal(pct('change',100,125),'25.0000% change');
  assert.equal(pct('change',100,75),'-25.0000% change');
  assert.equal(pct('change',-100,-125),'-25.0000% change');
});
test('percentage increase and decrease calculations',()=>{
  assert.equal(pct('increase',800,15),'920');
  assert.equal(pct('decrease',800,15),'680');
});
test('percentage difference uses absolute values and average denominator',()=>{
  assert.equal(pct('difference',80,100),'22.2222% difference');
  assert.equal(pct('difference',-80,100),'200.0000% difference');
});
test('percentage operations reject zero denominators where undefined',()=>{
  assert.equal(pct('is',5,0),'The second value cannot be zero.');
  assert.equal(pct('change',0,10),'The starting value cannot be zero.');
  assert.equal(pct('difference',0,0),'Percentage difference is undefined when both values are zero.');
  assert.equal(pct('reverse',10,0),'The percentage cannot be zero.');
});
test('percentage calculator rejects blank inputs and reports overflow',()=>{
  assert.equal(pct('of','','20'),'Enter valid numbers in both fields.');
  assert.equal(pct('increase',1.7e308,100),'The result is outside the supported numeric range.');
});
test('discount sale calculation handles 0%, partial and 100% discounts',()=>{
  assert.equal(disc('sale',2000,25),'You save: ₹500.00 · Sale price: ₹1,500.00');
  assert.equal(disc('sale',2000,0),'You save: ₹0.00 · Sale price: ₹2,000.00');
  assert.equal(disc('sale',2000,100),'You save: ₹2,000.00 · Sale price: ₹0.00');
});
test('reverse discount reconstructs original price',()=>{
  assert.equal(disc('reverse',1500,25),'Estimated original price: ₹2,000.00 · Discount amount: ₹500.00');
  assert.equal(disc('reverse',1500,0),'Estimated original price: ₹1,500.00 · Discount amount: ₹0.00');
});
test('discount calculator rejects invalid ranges and undefined reverse 100%',()=>{
  assert.equal(disc('sale',100,101),'Enter a valid price and a discount from 0% to 100%.');
  assert.equal(disc('sale',-1,10),'Enter a valid price and a discount from 0% to 100%.');
  assert.match(disc('reverse',0,100),/cannot be reversed/);
});
test('discount calculator catches numeric overflow',()=>{
  assert.match(disc('reverse',1.7e308,10),/outside the supported numeric range/);
});

test('discount sale calculation avoids intermediate overflow at 100% discount',()=>{
  const output=disc('sale',1.7e308,100);
  assert.match(output,/^You save: ₹/);
  assert.match(output,/Sale price: ₹0\.00$/);
});


test('percentage calculator invalidates displayed result after edits',()=>{
  const output=pct('of',15,200,els=>els.get('x').dispatch('input'));
  assert.equal(output,'Values changed. Calculate again.');
});

test('discount calculator invalidates displayed result after edits',()=>{
  const output=disc('sale',2000,25,els=>els.get('price').dispatch('input'));
  assert.equal(output,'Values changed. Calculate again.');
});

test('percentage-of keeps non-zero tiny results visible instead of rounding to zero',()=>{
  assert.equal(pct('of',1e-320,1e308),'9.99988867e-15');
});
