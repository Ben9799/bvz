/* Wolf Lasermark — Bildansicht im Privat-Shop (2026-12-24).
   Klick/Tipp auf ein Produktbild oder die Lupe: grosses Bild mit Blaettern, Zoom, Vorschaubildern.
   Karten zeigen .webp (klein), hier wird das .jpg gleichen Namens geladen (volle Aufloesung).
   Desktop: Klick = Zoom, ziehen = verschieben, Mausrad, Pfeiltasten, Esc.
   Touch: wischen, zwei Finger, Doppeltipp, nach unten wischen oder Zurueck-Taste = schliessen. */
(function(){
  const css=`
  .pimg .gal div,.pimg>img{cursor:zoom-in}
  .zoomb{position:absolute;right:10px;bottom:10px;z-index:1;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.88);display:flex;align-items:center;justify-content:center}
  .pimg .zoomb svg,.card:hover .pimg .zoomb svg{width:17px;height:17px;transform:none;fill:none;stroke:#1c1c1c;stroke-width:1.6;stroke-linecap:round}
  .lb{position:fixed;inset:0;z-index:70;background:#f6f4f1;display:none;flex-direction:column;opacity:0;transition:opacity .2s}
  .lb.open{display:flex}.lb.vis{opacity:1}
  .lb-top{display:flex;align-items:center;gap:16px;padding:10px 12px 10px 24px;min-height:60px}
  .lb-name{font:500 1rem var(--head);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lb-n{font-size:.82rem;color:var(--mut);font-variant-numeric:tabular-nums}
  .lb button.ic{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
  .lb button.ic:hover{background:rgba(28,28,28,.07)}
  .lb button.ic svg{width:22px;height:22px;fill:none;stroke:#1c1c1c;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
  .lb :focus-visible{outline:2px solid #1c1c1c;outline-offset:2px}
  .lb-mid{flex:1;position:relative;min-height:0}
  .lb-stage{position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;display:flex;align-items:center;justify-content:center}
  .lb-stage img{flex:none;max-width:none;cursor:zoom-in;will-change:transform;-webkit-user-drag:none;-webkit-touch-callout:none}
  .lb-stage.z img{cursor:grab}.lb-stage.z.drag img{cursor:grabbing}
  .lb-stage img.an{transition:transform .25s ease,opacity .2s}
  .lb button.nav{position:absolute;top:50%;margin-top:-24px;width:48px;height:48px;background:rgba(255,255,255,.92)}
  .lb button.nav:hover{background:#fff}
  .lb .nav.p{left:20px}.lb .nav.n{right:20px}
  .lb-bot{display:flex;align-items:center;justify-content:center;gap:20px;padding:12px 24px calc(14px + env(safe-area-inset-bottom));flex-wrap:wrap}
  .lb-ki{flex-basis:100%;margin:0;text-align:center;font-size:.78rem;color:var(--mut)}
  .lb-th{display:flex;gap:8px;overflow-x:auto;padding:3px}
  .lb-th button{width:58px;height:58px;flex:none;opacity:.55;border:1px solid transparent;transition:opacity .2s}
  .lb-th button:hover{opacity:1}.lb-th button.on{opacity:1;border-color:#1c1c1c}
  .lb-th img{width:100%;height:100%;object-fit:cover;display:block}
  .lb-bot .btn{padding:14px 26px}
  .lb.one .nav,.lb.one .lb-th,.lb.one .lb-n{display:none}
  @media(max-width:700px){.zoomb{width:30px;height:30px;right:7px;bottom:7px}.lb-top{padding-left:16px}.lb-th button{width:50px;height:50px}.lb-bot{gap:12px;padding-left:16px;padding-right:16px}.lb-bot .btn{width:100%;text-align:center}}
  @media(hover:none){.lb button.nav{display:none}}
  @media(prefers-reduced-motion:reduce){.lb,.lb-stage img.an{transition:none}}`;
  document.head.appendChild(document.createElement('style')).textContent=css;
  const ico=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const lb=document.createElement('div');
  lb.className='lb'; lb.setAttribute('role','dialog'); lb.setAttribute('aria-modal','true'); lb.setAttribute('aria-label','Produktbilder');
  lb.innerHTML=`<div class="lb-top"><span class="lb-name"></span><span class="lb-n" aria-live="polite"></span>
      <button type="button" class="ic x" aria-label="Schließen">${ico('M5 5l14 14M19 5L5 19')}</button></div>
    <div class="lb-mid"><div class="lb-stage"><img alt="" draggable="false"></div>
      <button type="button" class="ic nav p" aria-label="Vorheriges Bild">${ico('M15 5l-7 7 7 7')}</button>
      <button type="button" class="ic nav n" aria-label="Nächstes Bild">${ico('M9 5l7 7-7 7')}</button></div>
    <div class="lb-bot"><p class="lb-ki" hidden>Echtes Foto, mit KI retuschiert</p><div class="lb-th"></div><button type="button" class="btn btn-dark">Personalisieren</button></div>`;
  document.body.appendChild(lb);
  const q=s=>lb.querySelector(s), stage=q('.lb-stage'), img=q('.lb-stage img'), th=q('.lb-th'), cta=q('.lb-bot .btn');
  let list=[], i=0, card=null, back=null, open=false, ar=1, s=1, tx=0, ty=0, loadNo=0;
  const MAX=4, ZOOM=2.4, big=u=>u.replace(/\.webp(\?.*)?$/,'.jpg');

  const paint=()=>{ img.style.transform=`translate(${tx}px,${ty}px) scale(${s})`; stage.classList.toggle('z',s>1.01); };
  const clamp=()=>{ const mx=Math.max(0,(img.offsetWidth*s-stage.clientWidth)/2), my=Math.max(0,(img.offsetHeight*s-stage.clientHeight)/2);
    tx=Math.max(-mx,Math.min(mx,tx)); ty=Math.max(-my,Math.min(my,ty)); };
  const reset=()=>{ s=1; tx=ty=0; img.style.opacity=''; paint(); };
  function fit(){ const W=stage.clientWidth,H=stage.clientHeight,h=Math.min(H,W/ar,1100); img.style.height=h+'px'; img.style.width=h*ar+'px'; }
  function zoomAt(cx,cy,ns){ const r=stage.getBoundingClientRect(), x=cx-r.left-r.width/2, y=cy-r.top-r.height/2;
    ns=Math.max(1,Math.min(MAX,ns)); tx=x-(x-tx)*ns/s; ty=y-(y-ty)*ns/s; s=ns; clamp(); paint(); }
  const anim=f=>{ img.classList.add('an'); f(); setTimeout(()=>img.classList.remove('an'),260); };

  function show(k,dir){
    i=(k+list.length)%list.length; const small=list[i].src, no=++loadNo;
    const set=(src,el)=>{ if(no!==loadNo) return; ar=(el.naturalWidth/el.naturalHeight)||1; img.src=src; fit(); };
    img.alt=list[i].alt; img.classList.remove('an'); s=1; ty=0; tx=dir?dir*60:0; img.style.opacity=dir?'0':''; paint();
    const a=new Image(); a.onload=()=>{ set(small,a);
      const b=new Image(); b.onload=()=>set(big(small),b); b.src=big(small); };   // .jpg fehlt: kleines Bild bleibt
    a.src=small;
    if(dir){ void img.offsetWidth; anim(reset); }
    q('.lb-ki').hidden=!/getragen/.test(small);
    q('.lb-n').textContent=`${i+1} / ${list.length}`;
    [...th.children].forEach((t,x)=>{ t.classList.toggle('on',x===i); t.setAttribute('aria-current',x===i); });
    const t=th.children[i]; if(t) th.scrollLeft=t.offsetLeft-th.offsetLeft-(th.clientWidth-t.clientWidth)/2;
    [1,-1].forEach(d=>{ const n=list[(i+d+list.length)%list.length]; if(n) new Image().src=big(n.src); });
  }
  const step=d=>{ if(list.length>1) show(i+d,d); };

  function openLb(c,k){
    card=c; back=document.activeElement;
    const name=c.querySelector('h3').textContent;
    list=[...c.querySelectorAll('.pimg img')].map(x=>({src:x.getAttribute('src'),alt:x.alt}));
    lb.classList.toggle('one',list.length<2); q('.lb-name').textContent=name;
    th.innerHTML=''; list.forEach((x,n)=>{ const b=document.createElement('button'); b.type='button'; b.setAttribute('aria-label','Bild '+(n+1));
      const m=new Image(); m.src=x.src; m.alt=''; b.appendChild(m); b.onclick=()=>{ if(n!==i) show(n,n>i?1:-1); }; th.appendChild(b); });
    const o=c.querySelector('.btn'); cta.hidden=!o||o.classList.contains('soldout');
    open=true; lb.classList.add('open'); void lb.offsetWidth; lb.classList.add('vis');
    document.body.style.overflow='hidden'; history.pushState({wlLb:1},'');
    show(k,0); q('.x').focus({preventScroll:true});
  }
  function closeLb(fromPop){
    if(!open) return; open=false; loadNo++; pts.clear(); lb.classList.remove('open','vis'); document.body.style.overflow='';
    if(back&&back.focus) back.focus({preventScroll:true});
    if(!fromPop&&history.state&&history.state.wlLb) history.back();
  }
  window.addEventListener('popstate',()=>closeLb(true));
  window.addEventListener('resize',()=>{ if(open){ fit(); reset(); } });
  q('.x').onclick=()=>closeLb(); q('.nav.p').onclick=()=>step(-1); q('.nav.n').onclick=()=>step(1);
  cta.onclick=()=>{ const o=card.querySelector('.btn'); closeLb(); o.click(); };
  document.addEventListener('keydown',e=>{ if(!open) return;
    if(e.key==='Escape'){ e.stopImmediatePropagation(); closeLb(); }
    else if(e.key==='ArrowRight') step(1); else if(e.key==='ArrowLeft') step(-1);
    else if(e.key==='Tab'){ const f=[...lb.querySelectorAll('button')].filter(b=>b.offsetParent), a=f[0], z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey&&document.activeElement===z){ e.preventDefault(); a.focus(); } }
  },true);

  /* --- Maus und Finger --- */
  const pts=new Map(); let g=null, lastTap=null;
  const two=()=>{ const [a,b]=[...pts.values()]; return {d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2}; };
  const begin=(p,moved)=>{ g={x:p.x,y:p.y,tx,ty,moved:!!moved,axis:''}; };
  stage.addEventListener('pointerdown',e=>{ if(e.button) return; e.preventDefault();
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY}); try{ stage.setPointerCapture(e.pointerId); }catch(_){}
    img.classList.remove('an'); stage.classList.add('drag');
    if(pts.size===2){ if(s<=1){ tx=ty=0; img.style.opacity=''; } g=Object.assign(two(),{pinch:true}); } else if(pts.size===1) begin(pts.get(e.pointerId)); });
  stage.addEventListener('pointermove',e=>{ const p=pts.get(e.pointerId); if(!p||!g) return; p.x=e.clientX; p.y=e.clientY;
    if(g.pinch){ if(pts.size<2) return; const n=two(); tx+=n.x-g.x; ty+=n.y-g.y; zoomAt(n.x,n.y,s*n.d/g.d); g.d=n.d; g.x=n.x; g.y=n.y; return; }
    const dx=p.x-g.x, dy=p.y-g.y; if(!g.moved&&Math.hypot(dx,dy)<8) return; g.moved=true;
    if(s>1.01){ tx=g.tx+dx; ty=g.ty+dy; clamp(); }
    else { if(!g.axis) g.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
      if(g.axis==='x') tx=list.length>1?dx:dx/4; else { ty=Math.max(0,dy); img.style.opacity=String(Math.max(.3,1-ty/400)); } }
    paint(); });
  const end=e=>{ const p=pts.get(e.pointerId); if(!p) return; pts.delete(e.pointerId); if(!pts.size) stage.classList.remove('drag');
    if(!g) return;
    if(g.pinch){ if(pts.size===1) begin([...pts.values()][0],true); else { g=null; if(s<1.05) anim(reset); } return; }
    const m=g, dx=p.x-m.x, dy=p.y-m.y; g=null;
    if(e.type==='pointercancel'){ if(s<=1.01) anim(reset); return; }
    if(m.moved){ if(s>1.01) return;
      if(m.axis==='x'&&Math.abs(dx)>50&&list.length>1) return step(dx<0?1:-1);
      if(m.axis==='y'&&dy>90) return closeLb();
      return anim(reset); }
    const toggle=()=>anim(()=>s>1.01?reset():zoomAt(p.x,p.y,ZOOM));
    const r=img.getBoundingClientRect(), on=p.x>=r.left&&p.x<=r.right&&p.y>=r.top&&p.y<=r.bottom;
    if(e.pointerType==='mouse') return on?toggle():setTimeout(closeLb,0);
    const now=Date.now();
    if(lastTap&&now-lastTap.t<320&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<40){ lastTap=null; toggle(); } else lastTap={t:now,x:p.x,y:p.y}; };
  stage.addEventListener('pointerup',end); stage.addEventListener('pointercancel',end);
  stage.addEventListener('wheel',e=>{ e.preventDefault(); zoomAt(e.clientX,e.clientY,s*Math.exp(-e.deltaY*(e.ctrlKey?.01:.002))); },{passive:false});

  /* --- Karten --- */
  const bindBox=box=>{
    if(!box.querySelector('img')) return;
    const c=box.closest('.card'), gal=box.querySelector('.gal');
    const b=document.createElement('button'); b.type='button'; b.className='zoomb'; b.setAttribute('aria-label','Bilder groß ansehen: '+c.querySelector('h3').textContent);
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.8v5.4M7.8 10.5h5.4"/></svg>';
    box.appendChild(b);
    box.addEventListener('click',e=>{
      if(e.target.closest('.gnav')) return;
      const d=e.target.closest('.gal>div');
      openLb(c, d?[...gal.children].indexOf(d):gal?Math.round(gal.scrollLeft/gal.clientWidth):0);
    });
  };
  document.querySelectorAll('.card .pimg').forEach(bindBox);
  window.wlLightboxBind=bindBox;   // der Damen/Herren-Filter baut .pimg neu auf
})();
