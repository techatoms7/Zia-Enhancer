// Zia Enhancer. No reparenting, remote imports or persistent tab data.
(() => {
  "use strict";
  const schema = {"colorIcons":false,
    "neutralLabels":false,
    "hideX":false,
    "openColor":false,
    "arcButtons":true,
    "menuMotion":true,
    "menuIcon":"native",
    "order":false,
    "controls":false,
    "sidebar":false,
    "navTime":[500,0,1500],
    "menuSize":[115,100,145],
    "grid":true,
    "columns":[4,2,6],
    "minimum":[65,44,180],
    "gap":[6,0,20],
    "panelGap":[5,0,16],
    "icon":[26,16,42],
    "height":[41,20,74],
    "matchEssentials":true,
    "labels":true,
    "stack":false,
    "radius":[12,0,22],
    "tint":[21,0,80],
    "open":[430,0,1400],
    "close":[340,0,1400],
    "switch":[370,0,1400],
    "motion":true,
    "tabs":true,
    "pinned":true,
    "essentials":true,
    "tools":true,
    "navigation":true,
    "folders":true,
    "spaces":true,
    "press":true,
    "spring":true,
    "speed":[200,0,1000],
    "zoom":[110,100,150],
    "tabZoom":[103,100,110],
    "pressed":[92,75,100],
    "travel":[2,0,8],
    "tilt":[25,0,90],
    "reduce":true};
  const clamp = (x, lo=0, hi=1) => Math.min(hi, Math.max(lo,x));
  const mix = (a,b,p) => a+(b-a)*p;
  const smooth = t => t*t*(3-2*t);
  function partition(count,width,c) {
    const cols = Math.min(c.columns,Math.floor((width+c.gap)/(c.minimum+c.gap)));
    if (count < 2 || cols < 2) return [];
    const n = Math.ceil(count/cols);
    return Array.from({length:n},(_,i)=>Math.floor(count/n)+Number(i<count%n));
  }
  // A single silhouette. Both shoulders disappear as the drawer contracts.
  function contour(width, head, x, tile, depth, spread, radius) {
    const a=x, b=x+tile, l=a*(1-spread), r=mix(b,width,spread), y=head+depth;
    const t=Math.min(radius,head/2,tile/2);
    const left=Math.min(t,(a-l)/2,depth/2), right=Math.min(t,(r-b)/2,depth/2);
    const bottom=Math.min(t,depth-Math.max(left,right));
    if(depth<0.5 || spread<0.001)
      return 'M'+(a+t)+' 0 H'+(b-t)+' Q'+b+' 0 '+b+' '+t+' V'+(y-t)+' Q'+b+' '+y+' '+(b-t)+' '+y+' H'+(a+t)+' Q'+a+' '+y+' '+a+' '+(y-t)+' V'+t+' Q'+a+' 0 '+(a+t)+' 0 Z';
    return [
      'M',a+t,0,'H',b-t,'Q',b,0,b,t,'V',head-right,
      'Q',b,head,b+right,head,'H',r-right,'Q',r,head,r,head+right,
      'V',y-bottom,'Q',r,y,r-bottom,y,'H',l+bottom,'Q',l,y,l,y-bottom,
      'V',head+left,'Q',l,head,l+left,head,'H',a-left,
      'Q',a,head,a,head-left,'V',t,'Q',a,0,a+t,0,'Z'
    ].join(' ');
  }
  // Bound tint against a neutral base so the foreground remains legible even
  // when switching between very different folder hues.
  function palette(rgb,strength,light) {
    const ink=light?20:250, base=light?248:32;
    const luminance=channels=>channels.reduce((sum,v,i)=>{
      const x=v/255;
      return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0);
    const fg=luminance([ink,ink,ink])+.05;
    let bg,ratio;
    do {
      bg=rgb.map(v=>Math.round(mix(base,v,strength/100)));
      const l=luminance(bg)+.05;
      ratio=Math.max(fg,l)/Math.min(fg,l);
    } while(ratio<5.5 && strength-- > 0);
    return {bg:'rgb('+bg.join(',')+')',ink:'rgb('+[ink,ink,ink].join(',')+')',ratio};
  }
  if (typeof window === 'undefined') {
    if (typeof module !== 'undefined') module.exports={partition,contour,schema,palette};
    return;
  }
  // Sine may inject before chrome is ready, during restoration, or on a hot enable.
  // A later injection always takes ownership of the same browser window.
  window.__zfmStop?.();
  let pending=true, bootTimer, attempts=0;
  function cancelBoot() {
    pending=false;
    window.clearTimeout(bootTimer);
    window.removeEventListener('load',boot);
    window.removeEventListener('unload',leave);
  }
  function leave(e) {
    if(e.target===document || e.target===window) cancelBoot();
  }
  function boot() {
    if(!pending || window.closed) return;
    window.clearTimeout(bootTimer);
    const ready=document.documentElement && document.readyState==='complete' &&
      document.getElementById('tabbrowser-tabs') && document.getElementById('navigator-toolbox');
    if(!ready || (window.gBrowserInit?.delayedStartupFinished===false && attempts<45)) {
      attempts++;
      bootTimer=window.setTimeout(boot,attempts<45?120:1000);
      return;
    }
    cancelBoot();
    start();
  }
  window.__zfmStop=cancelBoot;
  window.addEventListener('load',boot);
  window.addEventListener('unload',leave);
  boot();

  function start(){
  const root=document.documentElement;
  if (root.hasAttribute('zen-little-window') && root.getAttribute('zen-little-window')==='true') return;
  const prefs=Services.prefs;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const set=(el,k,v)=>el.style.setProperty('--zfm-'+k,String(v));
  const px=n=>n+'px';
  const header=f=>f.querySelector(':scope > .tab-group-label-container');
  const body=f=>f.querySelector(':scope > .tab-group-container');
  const ctx=document.createElementNS('http://www.w3.org/1999/xhtml','canvas').getContext('2d');
  let rows=[], c={}, queued=0, stopped=false, preferred=null;
  const cleanup = [];
  function listen(el,name,fn) {
    el.addEventListener(name,fn,true);
    cleanup.push(()=>el.removeEventListener(name,fn,true));
  }
  const menuIcons = new Set(["native","rings","orbit","compass","spark","grid","bars","vertical","hex","heart"]);
  // Preserve an existing three-ring selection without overriding a dropdown choice.
  if(prefs.getBoolPref('zfm.buttonLogo',false)&&!prefs.prefHasUserValue('zfm.menuIcon'))
    prefs.setStringPref('zfm.menuIcon','rings');
  let lastConfig='';
  function settings() {
    for(const [key,s] of Object.entries(schema)) {
      const name='zfm.'+key;
      if(key==='menuIcon'){
        const value=prefs.getStringPref(name,s);
        c[key]=menuIcons.has(value)?value:s;
      }else if(typeof s==='boolean') c[key]=prefs.getBoolPref(name,s);
      else {
        const [fallback,min,max]=s;
        const raw=prefs.getPrefType(name)===64?String(prefs.getIntPref(name)):prefs.getStringPref(name,'');
        c[key]=raw.trim() && Number.isFinite(Number(raw))?clamp(Math.round(Number(raw)),min,max):fallback;
      }
    }
    const features=['colorIcons','neutralLabels','hideX','openColor','arcButtons','order','controls','sidebar'];
    if(c.menuIcon==='native')root.removeAttribute('zfm-menu-icon');
    else root.setAttribute('zfm-menu-icon',c.menuIcon);
    root.setAttribute('zfm-options',features.filter(k=>c[k]).join(' '));
    set(root,'navTime',c.navTime+'ms');
    set(root,'menuSize',c.menuSize/100);
    c.quiet=c.reduce && reduced.matches;
    set(root,'arrow-time',c.quiet?'0ms':'180ms');
    root.setAttribute('zfm-motion', c.motion&&!c.quiet ?
      ['tabs','pinned','essentials','tools','navigation','folders','spaces','press','menuMotion'].filter(k=>c[k]).join(' '):'');
    for(const k of ['zoom','tabZoom','pressed']) set(root,k,c[k]/100);
    set(root,'speed',c.speed+'ms');
    set(root,'curve',c.spring?'cubic-bezier(.22,.88,.29,1.45)':'ease-out');
    set(root,'travel',px(c.travel));
    set(root,'tilt',c.tilt+'deg');
    const signature=JSON.stringify(c);
    if(lastConfig!==signature) reset();
    lastConfig=signature;
    schedule();
  }

  function clearTile(f) {
    f.removeAttribute('zfm-tile');
    f.removeAttribute('zfm-base');
    for(const k of Array.from(f.style)) if(k.startsWith('--zfm-')) f.style.removeProperty(k);
  }
  function reset() {
    for(const row of rows) {
      cancelAnimationFrame(row.frame);
      row.items.forEach(clearTile);
    }
    rows=[];
  }
  function draw(row) {
    const {items,w,h,tile,state:s,active}=row;
    const first=items[0], last=items.at(-1);
    // Only the connected tile extends through this gutter.
    const bridge=c.panelGap*s.spread;
    const shoulder=h+bridge;
    set(first,'path','path("'+contour(w,shoulder,s.x,tile,s.depth,s.spread,row.radius)+'")');
    set(first,'size',px(shoulder+s.depth));
    set(first,'alpha',s.alpha);
    set(last,'reserve',px(shoulder+s.depth+row.rowGap));
    if(active) {
      set(active,'panel-top',px(shoulder));
      set(active,'depth',px(s.depth));
      set(active,'show',s.show);
    }
  }
  function paintSurface(row,active) {
    const first=row.items[0];
    if(!c.openColor) {
      set(first,'fill','var(--zfm-surface)');
      return;
    }
    const cs=getComputedStyle(active);
    const color=active.getAttribute('zia-folder-color');
    const name=/^[a-z]+$/.test(color||'')?'--zia-fc-'+color:'--zia-folder-swatch';
    const swatch=[name,'--zia-folder-swatch','--zia-group-swatch','--tab-group-background-color','--zen-primary-color']
      .map(k=>cs.getPropertyValue(k).trim()).find(v=>v && v!=='transparent' && CSS.supports('color',v)) || '#7285aa';
    const light=root.hasAttribute('zia-light') || (!root.hasAttribute('zia-js') && root.getAttribute('zen-should-be-dark-mode')==='false');
    const key=[light,swatch,c.tint].join('/');
    if(row.surface!==key) {
      ctx.fillStyle='#7285aa';
      ctx.fillStyle=swatch;
      ctx.clearRect(0,0,1,1);
      ctx.fillRect(0,0,1,1);
      const rgb=Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);
      const result=palette(rgb,c.tint,light);
      set(first,'fill',result.bg);
      row.ink=result.ink;
      row.surface=key;
    }
    set(active,'ink',row.ink);
  }
  function move(row,active,depth) {
    if(active) paintSurface(row,active);
    const prev=row.active;
    if(row.ready && prev===active) {
      if(Math.abs(row.goal-depth)<0.5) return;
      row.goal=depth;
      if(row.running) return;
    }
    cancelAnimationFrame(row.frame);
    const open=!!active, switching=open && prev && prev!==active;
    const from={...row.state};
    const x=open?row.items.indexOf(active)*(row.tile+row.spacing):from.x;
    if(open && !from.alpha) from.x=x;
    if(switching) from.show=0;
    row.active=active;
    row.goal=depth;
    for(const f of row.items) {
      set(f,'idle',f===active?'transparent':'var(--zfm-surface)');
      if(f!==active) {set(f,'show',0);set(f,'depth','0px');}
    }
    if(open) set(row.items[0],'color-time',(switching&&!c.quiet?c.switch:0)+'ms');
    const ms=!row.ready || c.quiet || prev===active?0:switching?c.switch:open?c.open:c.close;
    row.ready=true;
    row.running=true;
    const start=performance.now();
    function frame(now) {
      const t=ms?clamp((now-start)/ms):1;
      const p=smooth(t), growth=open?1-(1-t)**3:p;
      row.state={
        x:mix(from.x,x,p), depth:mix(from.depth,row.goal,growth),
        spread:mix(from.spread,Number(open),open?1-(1-t)**4:p),
        alpha:mix(from.alpha,Number(open),open?smooth(clamp(t*3)):smooth(clamp((t-.55)/.45))),
        show:mix(from.show,Number(open),smooth(clamp((t-.08)*1.35)))
      };
      draw(row);
      if(t<1) row.frame=requestAnimationFrame(frame);
      else row.running=false;
    }
    frame(start);
  }

  // Measure the visible Essentials surfaces in the same sidebar, ignoring
  // hidden workspaces and stale geometry during startup or a side switch.
  function essentialsBounds(parent,width,cs) {
    const fallback={w:width,offset:0};
    const frame=parent.getBoundingClientRect();
    const origin=frame.left+parent.clientLeft+parseFloat(cs.paddingLeft);
    let best=null;
    for(const section of document.querySelectorAll('.zen-essentials-container')) {
      const cells=Array.from(section.querySelectorAll('.tabbrowser-tab[zen-essential] > .tab-stack > .tab-background'))
        .map(el=>{
          // Undo the interpolated center scale, including during hover exit.
          const r=el.getBoundingClientRect();
          const s=parseFloat(getComputedStyle(el).scale);
          if(!(s>1)) return {el,rect:r};
          const width=r.width/s,height=r.height/s;
          const left=r.left+(r.width-width)/2;
          return {el,rect:{left,right:left+width,top:r.top+(r.height-height)/2,width,height}};
        }).filter(({rect})=>rect.width>0 && rect.height>0);
      const rects=cells.map(cell=>cell.rect);
      if(!rects.length) continue;
      const left=Math.min(...rects.map(r=>r.left));
      const right=Math.max(...rects.map(r=>r.right));
      const error=Math.abs(left-origin)+Math.abs(right-origin-width);
      if(error>24 || (best && best.error<=error)) continue;
      const top=Math.min(...rects.map(r=>r.top));
      const first=rects.filter(r=>Math.abs(r.top-top)<1).sort((a,b)=>a.left-b.left);
      if(!first.length) continue;
      const spacing=first.length>1?Math.max(0,first[1].left-first[0].right):c.gap;
      const radius=parseFloat(getComputedStyle(cells[0].el).borderTopLeftRadius);
      const vertical=parseFloat(getComputedStyle(section).rowGap);
      best={w:right-left,offset:left-origin,error,cols:first.length,
        height:first[0].height,spacing,radius:Number.isFinite(radius)?radius:c.radius,
        rowGap:Number.isFinite(vertical)?vertical:spacing};
    }
    return best||fallback;
  }

  // Use only adjacent visible top-level folders. A normal pin breaks a run.
  function plans() {
    if(!c.grid || root.getAttribute('zen-sidebar-expanded')!=='true') return [];
    const out=[];
    const parents=new Set();
    for(const f of document.querySelectorAll('#tabbrowser-tabs zen-folder')) {
      if(!f.parentElement.closest('zen-folder,tab-group,.tab-group-container')) parents.add(f.parentElement);
    }
    for(const parent of parents) {
      const cs=getComputedStyle(parent);
      const width=parent.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
      const metrics=essentialsBounds(parent,width,cs);
      const {w,offset}=metrics;
      const match=c.matchEssentials && metrics.cols>0;
      const exact=match && metrics.cols>1;
      if(!w || (!exact && w<2*c.minimum+c.gap)) continue;
      const spacing=exact?metrics.spacing:c.gap;
      const rowGap=match?metrics.rowGap:c.gap;
      const radius=match?metrics.radius:c.radius;
      const gap=parseFloat(cs.rowGap)||0;
      let run=[];
      function flush() {
        let index=0;
        if(run.length<2) {run=[];return;}
        const sizes=exact?Array.from({length:Math.ceil(run.length/metrics.cols)},
          (_,i)=>Math.min(metrics.cols,run.length-i*metrics.cols)):partition(run.length,w,c);
        for(const n of sizes) {
          const items=run.slice(index,index+n);
          index+=n;
          if(!exact && n===1) continue;
          const cols=exact?metrics.cols:n;
          const tile=(w-(cols-1)*spacing)/cols;
          const h=match?metrics.height:c.matchEssentials?parseFloat(cs.getPropertyValue('--zia-essential-height'))||41:c.height;
          const maxIcon=Math.max(10,Math.min(c.icon,h-4,tile-8));
          ctx.font='12px '+getComputedStyle(header(items[0])).fontFamily;
          const stack=c.labels && h>=34 && (c.stack || tile<90 && items.some(f=>
            ctx.measureText(String(f.label||f.getAttribute('label')||'')).width+maxIcon+30>tile));
          const icon=stack?Math.min(maxIcon,h-20):maxIcon;
          out.push({items,w,offset,gap,tile,h,spacing,rowGap,radius,icon,mode:!c.labels?'icons':stack?'stack':'inline'});
        }
        run=[];
      }
      for(const f of parent.children) {
        if(f.hidden || getComputedStyle(f).display==='none') continue;
        if(f.localName==='zen-folder' && header(f) && body(f)) run.push(f);
        else flush();
      }
      flush();
    }
    return out;
  }
  function init(row) {
    row.state={x:0,depth:0,spread:0,alpha:0,show:0};
    row.items.forEach((f,j)=>{
      f.setAttribute('zfm-tile',row.mode);
      f.toggleAttribute('zfm-base',j===0);
      set(f,'row-width',px(row.w));
      set(f,'offset',px(row.offset));
      set(f,'margin',px(j===row.items.length-1?0:-row.gap));
      set(f,'x',px(j*(row.tile+row.spacing)));
      set(f,'w',px(row.tile));
      set(f,'h',px(row.h));
      set(f,'radius',px(row.radius));
      set(f,'dir',row.mode==='stack'?'column':'row');
      set(f,'font',row.mode==='stack'?'11px':'12px');
      set(f,'icon',px(row.icon));
    });
  }
  const watched=new Set();
  const resize=new ResizeObserver(()=>schedule());
  function sync() {
    queued=0;
    if(stopped) return;
    try {
      const next=plans();
      const same=next.length===rows.length && next.every((r,i)=>{
        const old=rows[i];
        return ['w','offset','mode','gap','tile','h','spacing','rowGap','radius','icon'].every(k=>r[k]===old[k]) &&
          r.items.length===old.items.length && r.items.every((f,j)=>old.items[j]===f);
      });
      if(!same) {reset(); rows=next; rows.forEach(init);}
      const watch=new Set();
      const bar=document.getElementById('navigator-toolbox');
      if(bar && c.grid) watch.add(bar);
      if(c.grid) for(const section of document.querySelectorAll('.zen-workspace-pinned-tabs-section, .zen-essentials-container, .zen-essentials-container .tab-background')) watch.add(section);
      for(const row of rows) {
        const open=row.items.filter(f=>!f.hasAttribute('collapsed'));
        const active=open.includes(preferred)?preferred:open.includes(row.active)?row.active:open[0];
        for(const f of open) if(f!==active) f.collapsed=true;
        const panel=active && body(active);
        if(panel) watch.add(panel);
        const depth=panel?Math.max(panel.scrollHeight,panel.offsetHeight,10):0;
        move(row,active,depth);
      }
      for(const el of watched) if(!watch.has(el)) {resize.unobserve(el);watched.delete(el);}
      for(const el of watch) if(!watched.has(el)) {resize.observe(el);watched.add(el);}
      preferred=null;
    } catch(error) {
      reset();
      console.error('[Zia Enhancer] Native layout restored',error);
    }
  }
  function schedule() {
    if(!queued && !stopped) queued=requestAnimationFrame(sync);
  }
  const observer=new MutationObserver(records=>{
    if(!c.grid) return;
    let needed=false;
    for(const r of records) {
      const el=r.target;
      if(r.attributeName==='collapsed' && el.localName==='zen-folder' && !el.hasAttribute('collapsed')) preferred=el;
      if((el===root && ['zen-sidebar-expanded','zia-light','zia-js','zen-should-be-dark-mode'].includes(r.attributeName)) || el.localName==='zen-folder' || el.localName==='zen-workspace' ||
        el.closest?.('zen-folder') || (r.type==='childList' &&
          [...r.addedNodes,...r.removedNodes].some(n=>n.matches?.('zen-folder,zen-workspace,.tabbrowser-tab')||n.querySelector?.('zen-folder')))) needed=true;
    }
    if(needed) schedule();
  });
  function stop() {
    stopped=true;
    observer.disconnect();
    resize.disconnect();
    cancelAnimationFrame(queued);
    prefs.removeObserver('zfm.',settings);
    cleanup.splice(0).forEach(fn=>fn());
    reset();
    root.removeAttribute('zfm-menu-icon');
    root.removeAttribute('zfm-options');
    root.removeAttribute('zfm-motion');
    root.removeAttribute('zfm-drag');
    for(const k of Array.from(root.style)) if(k.startsWith('--zfm-')) root.style.removeProperty(k);
    delete window.__zfmStop;
  }
  window.__zfmStop=stop;
  // Ignore subdocument teardown during session restore.
  const onUnload=e=>{if(e.target===document || e.target===window) stop();};
  window.addEventListener('unload',onUnload,false);
  cleanup.push(()=>window.removeEventListener('unload',onUnload,false));
  listen(window,'resize',schedule);
  listen(reduced,'change',settings);
  listen(window,'dragstart',()=>root.setAttribute('zfm-drag',''));
  for(const event of ['dragend','drop','blur']) listen(window,event,()=>root.removeAttribute('zfm-drag'));
  for(const event of ['ZenWorkspaceChanged','TabSelect','TabMove','load']) listen(window,event,schedule);
  prefs.addObserver('zfm.',settings);
  observer.observe(root,{childList:true,subtree:true,attributes:true,
    attributeFilter:['collapsed','hidden','label','active','zen-sidebar-expanded','zen-workspace-id','zia-folder-color','zia-light','zia-js','zen-should-be-dark-mode']});
  settings();
  // Session restoration, Sine styles and Zia can finish after window load.
  for(const delay of [150,650,1800,4500,10000]) {
    const id=window.setTimeout(()=>{ if(!stopped) settings(); },delay);
    cleanup.push(()=>window.clearTimeout(id));
  }
  }
})();
