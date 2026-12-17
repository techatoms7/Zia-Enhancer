// Run with node test.cjs. No dependencies.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {partition,contour,schema}=require('./fluid.uc.js');
const config={columns:4,minimum:65,gap:6};
const prefs=require('./preferences.json').filter(p=>p.property);
assert.equal(prefs.length,Object.keys(schema).length);
for(const item of prefs){
  const spec=schema[item.property.slice(4)];
  assert.equal(item.defaultValue,Array.isArray(spec)?String(spec[0]):spec);
}
assert.deepEqual(partition(1,320,config),[]);
assert.deepEqual(partition(5,320,config),[3,2]);
assert.deepEqual(partition(7,320,config),[4,3]);
for(let width=120;width<=600;width+=5)for(let n=2;n<=40;n++){
  const rows=partition(n,width,config);
  if(!rows.length)continue;
  assert.equal(rows.reduce((a,b)=>a+b),n);
  assert.ok(Math.max(...rows)-Math.min(...rows)<=1);
  for(const cols of rows)assert.ok(cols<=4 && cols*65+6*(cols-1)<=width);
}
for(let col=0;col<4;col++)for(let i=0;i<=100;i++){
  const path=contour(314,64,80*col,74,165*i/100,i/100,12);
  assert.ok(!/NaN|undefined|Infinity/.test(path) && path.endsWith('Z'));
}
// Simulate the subset of Zen chrome used by this script.
let time=0,seq=0,observe,change;
const queue=new Map(), overrides={};
class Element {
  constructor(localName){
    this.localName=localName; this.attrs={};this.children=[];
    this.style=new Map();
    this.style.setProperty=this.style.set;
    this.style.removeProperty=this.style.delete;
    this.style[Symbol.iterator]=this.style.keys;
  }
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  hasAttribute(k){return k in this.attrs}
  getAttribute(k){return this.attrs[k]}
  toggleAttribute(k,on){if(on)this.setAttribute(k,'');else this.removeAttribute(k)}
  set collapsed(v){this.toggleAttribute('collapsed',v)}
  closest(){return null}
  querySelector(s){return s.includes('label-container')?this.head:this.body}
  addEventListener(){}
  removeEventListener(){}
}
const root=new Element('html'),parent=new Element('section');
root.setAttribute('zen-sidebar-expanded','true');
parent.clientWidth=310;
const folders=parent.children;
for(let i=0;i<4;i++){
  const f=new Element('zen-folder');f.label='Design';f.parentElement=parent;
  f.head=new Element('hbox');f.body={scrollHeight:120,offsetHeight:120};
  f.collapsed=true;folders.push(f);
}
const window=new Element('window');
window.matchMedia=()=>new Element('query');
const env={window,document:{documentElement:root,getElementById:()=>parent,querySelectorAll:()=>folders,
 createElementNS:()=>({getContext:()=>({measureText:t=>({width:t.length*7})})})},
 getComputedStyle:()=>({paddingLeft:'0',paddingRight:'0',fontFamily:'sans-serif',getPropertyValue:()=>''}),
 Services:{prefs:{addObserver:(k,fn)=>change=fn,removeObserver(){},getPrefType:()=>0,
 getBoolPref:(k,d)=>overrides[k]??d,getStringPref:(k,d)=>overrides[k]??d}},
 ResizeObserver:class{observe(){}unobserve(){}disconnect(){}},
 MutationObserver:class{constructor(fn){observe=fn}observe(){}disconnect(){}},
 performance:{now:()=>time},requestAnimationFrame:fn=>{queue.set(++seq,fn);return seq},
 cancelAnimationFrame:id=>queue.delete(id),console:{error:(msg,e)=>{throw e}}};
function tick(ms=16){time+=ms;const list=[...queue.values()];queue.clear();list.forEach(fn=>fn(time))}
function toggle(i,closed){
  folders[i].collapsed=closed;
  observe([{target:folders[i],attributeName:'collapsed'}]);tick();
}
vm.runInNewContext(fs.readFileSync('fluid.uc.js','utf8'),env);tick();
assert.equal(folders[0].attrs['zfm-tile'],'stack');
toggle(1,false);tick(90);
const reserve=()=>parseFloat(folders[3].style.get('--zfm-reserve'));
const before=reserve();assert.ok(before>70&&before<190);
toggle(2,false);assert.ok(folders[1].hasAttribute('collapsed'));
tick(450);assert.equal(reserve(),190);
toggle(2,true);tick(100);const middle=reserve();assert.ok(middle<190&&middle>70);
toggle(0,false);tick(500);assert.equal(reserve(),190);
overrides['zfm.grid']=false;change();tick();
assert.ok(folders.every(f=>!f.hasAttribute('zfm-tile')));
assert.ok(root.attrs['zfm-motion'].includes('tabs'));
overrides['zfm.motion']=false;overrides['zfm.grid']=true;change();tick();
assert.equal(root.attrs['zfm-motion'],'');
folders.splice(1);change();tick();assert.ok(!folders[0].hasAttribute('zfm-tile'));
window.__zfmStop();assert.equal(queue.size,0);
console.log('Passed: preferences, balanced rows, contour, open/switch/reverse, independent toggles, native fallback and cleanup.');
