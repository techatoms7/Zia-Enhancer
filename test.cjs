// Run with node test.cjs. No dependencies.
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {partition,contour,schema,palette}=require('./fluid.uc.js');
for(const light of [false,true]) for(const red of [0,127,255]) for(const green of [0,127,255]) for(const blue of [0,127,255]) {
  for(let strength=0;strength<=80;strength++)
    assert.ok(palette([red,green,blue],strength,light).ratio>=5.5);
}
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
  listeners=new Map();
  addEventListener(k,fn){if(!this.listeners.has(k))this.listeners.set(k,new Set());this.listeners.get(k).add(fn)}
  removeEventListener(k,fn){this.listeners.get(k)?.delete(fn)}
  emit(k,target){for(const fn of [...this.listeners.get(k)||[]])fn({target})}
}
const root=new Element('html'),parent=new Element('section');
root.setAttribute('zen-sidebar-expanded','true');
parent.clientWidth=310;
parent.clientLeft=0;
parent.getBoundingClientRect=()=>({left:5,width:310});
let cellHeight=42,hoverScale=1;
const essentials={querySelectorAll:()=>[7,162].map(x=>{
  const scale=x===7?hoverScale:1;
  return {scale,getBoundingClientRect:()=>({left:x-73*(scale-1),right:x+146+73*(scale-1),
    top:4-cellHeight*(scale-1)/2,width:146*scale,height:cellHeight*scale})};
})};
const folders=parent.children;
for(let i=0;i<4;i++){
  const f=new Element('zen-folder');f.label='Design';f.parentElement=parent;
  f.head=new Element('hbox');f.body={scrollHeight:120,offsetHeight:120};
  f.collapsed=true;folders.push(f);
}
const window=new Element('window');
const timers=new Map();
window.setTimeout=fn=>{timers.set(++seq,fn);return seq};
window.clearTimeout=id=>timers.delete(id);
function advance(){const upcoming=[...timers.values()];timers.clear();upcoming.forEach(fn=>fn());tick()}
window.gBrowserInit={delayedStartupFinished:false};
window.matchMedia=()=>new Element('query');
const env={window,document:{readyState:"loading",documentElement:root,getElementById:()=>parent,querySelectorAll:s=>s.includes("zen-folder")?folders:s.startsWith(".zen-essentials-container")?[essentials]:[],
 createElementNS:()=>({getContext:()=>({measureText:t=>({width:t.length*7})})})},
 getComputedStyle:el=>({scale:el?.scale,paddingLeft:'0',paddingRight:'0',fontFamily:'sans-serif',getPropertyValue:()=>''}),
 Services:{prefs:{addObserver:(k,fn)=>change=fn,removeObserver(){},getPrefType:()=>0,prefHasUserValue:k=>k in overrides,setStringPref:(k,v)=>overrides[k]=v,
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
assert.equal(folders[0].attrs['zfm-tile'],undefined);
env.document.readyState='complete';
window.emit('load',env.document);advance();
assert.equal(folders[0].attrs['zfm-tile'],undefined);
window.gBrowserInit.delayedStartupFinished=true;
advance();
assert.equal(folders[0].attrs['zfm-tile'],'inline');
window.emit('unload',{child:true});advance();
assert.equal(folders[0].attrs['zfm-tile'],'inline');
assert.equal(root.attrs['zfm-options'],'arcButtons');
const picker=prefs.find(p=>p.property==='zfm.menuIcon');
assert.equal(picker.type,'dropdown');
assert.equal(picker.options.length,10);
for(const value of [...picker.options.map(o=>o.value),'invalid']){
  overrides['zfm.menuIcon']=value;change();tick();
  assert.equal(root.attrs['zfm-menu-icon'],['native','invalid'].includes(value)?undefined:value);
}
delete overrides['zfm.menuIcon'];
overrides['zfm.buttonLogo']=true;
for(const key of ['sidebar','controls','order','neutralLabels','colorIcons','hideX']){
  overrides['zfm.'+key]=true;change();tick();
  assert.ok(root.attrs['zfm-options'].split(' ').includes(key));
}
vm.runInNewContext(fs.readFileSync('fluid.uc.js','utf8'),env);tick();
assert.equal(window.listeners.get('unload').size,1);
assert.equal(overrides['zfm.menuIcon'],'rings');
assert.equal(root.attrs['zfm-menu-icon'],'rings');
overrides['zfm.menuIcon']='native';change();tick();
assert.equal(root.attrs['zfm-menu-icon'],undefined);
const style=(i,key)=>folders[i].style.get('--zfm-'+key);
assert.equal(style(0,'h'),'42px');
assert.equal(style(0,'w'),'146px');
assert.equal(style(1,'x'),'155px');
assert.equal(style(1,'reserve'),'51px');
for(hoverScale of [1.017,1.03,1.005,1]){
  window.emit('resize');tick();
  for(const [i,key,value] of [[0,'h',42],[0,'w',146],[1,'x',155],[1,'reserve',51]])
    assert.ok(Math.abs(parseFloat(style(i,key))-value)<.001);
}
cellHeight=38;window.emit('resize');tick();assert.equal(style(0,'h'),'38px');
cellHeight=42;window.emit('resize');tick();
folders[0].label='A deliberately long folder name that cannot fit';
window.emit('resize');tick();
assert.equal(folders[0].attrs['zfm-tile'],'inline');
assert.equal(folders[1].attrs['zfm-tile'],'inline');
assert.equal(style(1,'x'),'155px');
overrides['zfm.stack']=true;change();tick();
assert.equal(folders[0].attrs['zfm-tile'],'stack');
overrides['zfm.stack']=false;folders[0].label='Design';change();tick();
toggle(1,false);tick(500);assert.equal(style(1,'panel-top'),'47px');
assert.equal(style(1,'reserve'),'176px');
toggle(1,true);tick(500);
overrides['zfm.matchEssentials']=false;overrides['zfm.height']='20';change();tick();
assert.equal(style(0,'h'),'20px');assert.equal(style(0,'icon'),'16px');
overrides['zfm.height']='64';change();tick();
assert.equal(folders[0].attrs['zfm-tile'],'stack');
toggle(1,false);tick(90);
const reserve=()=>parseFloat(folders[3].style.get('--zfm-reserve'));
const before=reserve();assert.ok(before>70&&before<190);
toggle(2,false);assert.ok(folders[1].hasAttribute('collapsed'));
tick(450);assert.equal(reserve(),195);
assert.equal(folders[2].style.get('--zfm-panel-top'),'69px');
assert.equal(folders[0].style.get('--zfm-offset'),'2px');
assert.equal(folders[0].style.get('--zfm-row-width'),'301px');
toggle(2,true);tick(100);const middle=reserve();assert.ok(middle<190&&middle>70);
toggle(0,false);tick(500);assert.equal(reserve(),195);
overrides['zfm.panelGap']='0';change();tick();assert.equal(reserve(),190);
assert.equal(folders[0].style.get('--zfm-panel-top'),'64px');
overrides['zfm.grid']=false;change();tick();
assert.ok(folders.every(f=>!f.hasAttribute('zfm-tile')));
assert.ok(root.attrs['zfm-motion'].includes('tabs'));
overrides['zfm.motion']=false;overrides['zfm.grid']=true;change();tick();
assert.equal(root.attrs['zfm-motion'],'');
folders.splice(1);change();tick();assert.ok(!folders[0].hasAttribute('zfm-tile'));
window.emit('unload',env.document);assert.equal(queue.size,0);assert.equal(timers.size,0);
assert.equal(root.attrs['zfm-options'],undefined);
assert.equal(window.__zfmStop,undefined);
console.log('Passed: delayed start, child unload, duplicate injection, window cleanup, appearance options and 4374 contrast cases.');
console.log('Passed: preferences, balanced rows, contour, open/switch/reverse, independent toggles, native fallback and cleanup.');

const css=fs.readFileSync('chrome.css','utf8');
const group=css.slice(css.indexOf('/* The native icon'),css.indexOf('/* A custom Zen symbol'));
assert.match(group,/justify-content: center !important/);
assert.match(group,/grid-area: 1 \/ 3 !important/);
assert.match(group,/grid-area: 2 \/ 2 !important/);
assert.doesNotMatch(group,/position: absolute|visibility: hidden/);
console.log('Passed: centered chevron layout rules in inline and stacked modes.');
assert.match(group,/align-content: center !important/);
assert.match(group,/align-items: center !important/);
assert.match(group,/place-self: center !important/);
assert.match(group,/grid-template-rows: var\(--zfm-icon\) !important/);

for(const {value} of picker.options.slice(1))assert.ok(css.includes('[zfm-menu-icon="'+value+'"]'));
assert.doesNotMatch(css,/menuLogo|#appMenu-mainView/);
assert.doesNotMatch(css.slice(css.indexOf('&[zfm-motion~="essentials"]'),css.indexOf('&[zfm-motion~="folders"]')),/opacity|filter|grayscale/);
assert.ok(!prefs.some(p=>['zfm.menuLogo','zfm.buttonLogo'].includes(p.property)));
console.log('Passed menu icon selection, legacy migration and original Essential icon colors.');

const tabMotion=css.split('\n').filter(line=>/zfm-motion~="(tabs|pinned)"/.test(line));
assert.equal(tabMotion.length,6);
for(const rule of tabMotion) assert.match(rule,/> \.tab-stack > \.tab-background \{/);
const closeRule=css.slice(css.indexOf('/* Keep the tab X'),css.indexOf('/* Essentials surface'));
assert.match(closeRule,/\.tab-close-button \{\s*&, &::before, &::after \{/);
for(const property of ['scale','transition','animation'])
  assert.ok(closeRule.includes(property+': none !important'));
assert.doesNotMatch(css,/--zfm-closeZoom|zfm-motion~="buttons"/);
assert.doesNotMatch(fs.readFileSync('preferences.json','utf8'),/zfm\.(buttons|closeZoom)/);
console.log('Passed: static tab X and stationary click target.');
