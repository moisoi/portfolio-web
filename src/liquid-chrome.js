/* Independent, pointer-inert liquid-metal backdrop for the hero. */
(() => {
  const hero = document.getElementById('top');
  const canvas = document.getElementById('heroChromeCanvas');
  if (!hero || !canvas) return;
  let gl;
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (_) { return; }
  if (!gl) return; // The CSS backdrop remains usable without WebGL.
  const vertex = `attribute vec2 aPosition; void main(){gl_Position=vec4(aPosition,0.,1.);}`;
  const fragment = `precision mediump float;
    uniform vec2 uResolution; uniform float uTime; uniform vec2 uPointer;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
    float surface(vec2 p){
      float t=uTime*.055;
      vec2 mouse=(uPointer-.5)*vec2(uResolution.x/uResolution.y,1.)*3.1;
      vec2 d=p-mouse; float influence=exp(-dot(d,d)*1.7);
      p+=d*influence*.22*sin(t*3.0-length(d)*7.0);
      vec2 q=vec2(fbm(p+vec2(t,-t*.6)),fbm(p+vec2(5.2,1.3)+vec2(-t*.7,t)));
      vec2 r=vec2(fbm(p+2.8*q+vec2(1.7,9.2)+t*.4),fbm(p+2.8*q+vec2(8.3,2.8)-t*.3));
      return fbm(p*1.45+3.8*r);
    }
    void main(){
      vec2 p=(gl_FragCoord.xy-.5*uResolution.xy)/uResolution.y*3.1;
      float h=surface(p); float hx=surface(p+vec2(.012,0.)); float hy=surface(p+vec2(0.,.012));
      vec3 n=normalize(vec3((h-hx)*12.,(h-hy)*12.,.16));
      float light=max(0.,dot(n,normalize(vec3(-.35,.7,.55))));
      float ridge=pow(1.-abs(2.*h-1.),8.);
      float metallic=pow(light,5.)*.52+pow(light,18.)*.48+ridge*.17;
      vec3 dark=vec3(.014,.019,.028); vec3 mid=vec3(.095,.12,.15); vec3 shine=vec3(.42,.50,.55);
      vec3 color=mix(dark,mid,smoothstep(.22,.7,light)*.7)+shine*metallic*.38;
      color+=vec3(.022,.015,.008)*smoothstep(.45,.8,h)+vec3(.004,.012,.015)*light;
      gl_FragColor=vec4(color,1.);
    }`;
  let program, buffer, uniforms, raf = 0, visible = !('IntersectionObserver' in window), disposed = false;
  let lastFrame = 0, elapsed = 0, lastTime = 0;
  const target = [0.5, 0.5], pointer = [0.5, 0.5];
  function compile(type, source){
    const shader=gl.createShader(type); gl.shaderSource(shader,source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){ gl.deleteShader(shader); return null; }
    return shader;
  }
  function setup(){
    const vs=compile(gl.VERTEX_SHADER,vertex), fs=compile(gl.FRAGMENT_SHADER,fragment);
    if (!vs || !fs){ if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);return false; }
    program=gl.createProgram(); gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    gl.deleteShader(vs);gl.deleteShader(fs);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return false;}
    gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    uniforms={resolution:gl.getUniformLocation(program,'uResolution'),time:gl.getUniformLocation(program,'uTime'),pointer:gl.getUniformLocation(program,'uPointer')};
    resize();canvas.classList.add('is-ready');return true;
  }
  function resize(){
    const r=canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    const ratio=Math.min(1, Math.sqrt(900000/(r.width*r.height)));
    const w=Math.max(1,Math.round(r.width*ratio)),h=Math.max(1,Math.round(r.height*ratio));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
  }
  function canRun(){return !disposed && visible && !document.hidden && !document.documentElement.hasAttribute('data-splash-active') && !gl.isContextLost();}
  function frame(t){
    raf=0;if(!canRun()){lastTime=0;return;}
    if(lastFrame && t-lastFrame<33){raf=requestAnimationFrame(frame);return;}
    elapsed+=lastTime?Math.min((t-lastTime)/1000,.1):0;lastTime=t;lastFrame=t;
    pointer[0]+=(target[0]-pointer[0])*.08;pointer[1]+=(target[1]-pointer[1])*.08;
    gl.useProgram(program);gl.uniform2f(uniforms.resolution,canvas.width,canvas.height);gl.uniform1f(uniforms.time,elapsed);gl.uniform2f(uniforms.pointer,pointer[0],pointer[1]);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);raf=requestAnimationFrame(frame);
  }
  function sync(){if(canRun()){if(!raf){lastTime=0;lastFrame=0;raf=requestAnimationFrame(frame);}}else if(raf){cancelAnimationFrame(raf);raf=0;lastTime=0;}}
  if(!setup())return;
  if('IntersectionObserver' in window){new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:0}).observe(hero);}
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  hero.addEventListener('pointermove',e=>{if(!fine.matches||e.pointerType!=='mouse')return;const r=canvas.getBoundingClientRect();target[0]=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));target[1]=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));},{passive:true});
  hero.addEventListener('pointerleave',()=>{target[0]=target[1]=.5;},{passive:true});
  // Card content and font changes can alter the grid-backed canvas without a window resize.
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas.parentElement);
  window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',sync);document.addEventListener('portfolio:splash-start',sync);document.addEventListener('portfolio:splash-end',sync);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.classList.remove('is-ready');sync();});
  canvas.addEventListener('webglcontextrestored',()=>{if(setup())sync();});
  window.addEventListener('pagehide',()=>{disposed=true;sync();});
  window.addEventListener('pageshow',()=>{disposed=false;sync();});
  sync();
})();
