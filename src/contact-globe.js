/* Local orthographic globe; Natural Earth boundaries, no WebGL or dependencies. */
(() => {
  const host = document.getElementById('contactGlobe');
  if (!host) return;
  const canvas = host.querySelector('canvas');
  let ctx;
  try { ctx = canvas.getContext('2d'); } catch (_) { return; }
  if (!ctx) return;
  const debug = new URLSearchParams(location.search).has('three-debug');
  let visible = !('IntersectionObserver' in window), paths = null, loading = false, failed = false;
  let raf = 0, last = 0, lastPaint = 0, angle = 20 * Math.PI / 180, frames = 0, suspended = false;
  const tilt = .14, ct = Math.cos(tilt), st = Math.sin(tilt);
  const rad = Math.PI / 180;
  function vector(lon, lat) { lon *= rad; lat *= rad; const c = Math.cos(lat); return [c * Math.sin(lon), Math.sin(lat), c * Math.cos(lon)]; }
  function convert(topology) {
    const [sx, sy] = topology.transform.scale, [tx, ty] = topology.transform.translate;
    const result = topology.arcs.map(arc => {
      let x=0,y=0; const out = new Float32Array(arc.length * 3); let i=0;
      for (const point of arc) { x+=point[0]; y+=point[1]; const v=vector(x*sx+tx,y*sy+ty);out[i++]=v[0];out[i++]=v[1];out[i++]=v[2]; }
      return out;
    });
    const grid = [];
    for (let lat=-60;lat<=60;lat+=30){const line=[];for(let lon=-180;lon<=180;lon+=3)line.push(...vector(lon,lat));grid.push(new Float32Array(line));}
    for (let lon=-180;lon<180;lon+=30){const line=[];for(let lat=-90;lat<=90;lat+=3)line.push(...vector(lon,lat));grid.push(new Float32Array(line));}
    return { outlines:result, grid };
  }
  function resize() {
    const rect=host.getBoundingClientRect(); if (!rect.width || !rect.height) return;
    const ratio=Math.min(window.devicePixelRatio || 1,1.5);
    const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if (canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    if(paths) paint();
  }
  function drawPaths(list,cx,cy,r,ca,sa) {
    ctx.beginPath();
    for(const line of list){
      let px=0,py=0,pz=0,has=false;
      for(let i=0;i<line.length;i+=3){
        const x=line[i]*ca-line[i+2]*sa, z=line[i+2]*ca+line[i]*sa;
        const y=line[i+1]*ct-z*st, depth=line[i+1]*st+z*ct;
        if(has){
          if((pz>=0)!==(depth>=0)){
            const t=pz/(pz-depth), ix=px+(x-px)*t, iy=py+(y-py)*t;
            if(pz<0)ctx.moveTo(cx+ix*r,cy-iy*r);else ctx.lineTo(cx+ix*r,cy-iy*r);
          }
          if(depth>=0)ctx.lineTo(cx+x*r,cy-y*r);
        }else if(depth>=0)ctx.moveTo(cx+x*r,cy-y*r);
        px=x;py=y;pz=depth;has=true;
      }
    }
    ctx.stroke();
  }
  function paint(){
    if(!paths || !canvas.width || !canvas.height)return;
    const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,r=Math.min(w,h)*.46,ca=Math.cos(angle),sa=Math.sin(angle);
    ctx.clearRect(0,0,w,h);
    const g=ctx.createRadialGradient(cx-r*.3,cy-r*.35,r*.08,cx,cy,r);
    g.addColorStop(0,'rgba(35,76,82,.38)');g.addColorStop(1,'rgba(8,13,20,.22)');
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    ctx.lineWidth=Math.max(.6,w/600);ctx.strokeStyle='rgba(242,166,90,.18)';drawPaths(paths.grid,cx,cy,r,ca,sa);
    ctx.lineWidth=Math.max(.8,w/440);ctx.strokeStyle='rgba(103,214,234,.65)';ctx.lineJoin='round';drawPaths(paths.outlines,cx,cy,r,ca,sa);
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.lineWidth=Math.max(.8,w/450);ctx.strokeStyle='rgba(103,214,234,.48)';ctx.stroke();
    if(debug){host.dataset.globeFrames=String(++frames);host.dataset.globeAngle=angle.toFixed(4);}
  }
  function canRun(){return paths && visible && !document.hidden && !suspended && !document.documentElement.hasAttribute('data-splash-active');}
  function frame(t){raf=0;if(!canRun()){last=0;return;}if(lastPaint && t-lastPaint<40){raf=requestAnimationFrame(frame);return;}angle+=(last?Math.min((t-last)/1000,.1):0)*.10;last=t;lastPaint=t;paint();raf=requestAnimationFrame(frame);}
  function sync(){
    if(visible && !paths && !loading && !failed && !suspended){
      loading=true;
      fetch('assets/globe/countries-110m.json').then(r=>{if(!r.ok)throw Error('globe data');return r.json();}).then(data=>{paths=convert(data);resize();host.classList.add('globe-ready');sync();}).catch(()=>{failed=true;}).finally(()=>{loading=false;});
    }
    if(canRun()){if(!raf){last=0;lastPaint=0;raf=requestAnimationFrame(frame);}}
    else if(raf){cancelAnimationFrame(raf);raf=0;last=0;}
    if(debug)host.dataset.globeRunning=String(!!canRun());
  }
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{rootMargin:'100px'}).observe(host);
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(host);else window.addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',sync);document.addEventListener('portfolio:splash-start',sync);document.addEventListener('portfolio:splash-end',sync);
  window.addEventListener('pagehide',()=>{suspended=true;sync();});window.addEventListener('pageshow',()=>{suspended=false;sync();});
  sync();
})();
