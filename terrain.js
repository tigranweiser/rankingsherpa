/* A self-contained WebGL relief. Heights use two lossless PNG channels.
   Every route vertex samples the same triangles that draw the stone. */
(() => {
  'use strict';
  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const play = document.querySelector('#motion');
  const reset = document.querySelector('#reset-view');
  const compass = document.querySelector('.needle');
  const bearing = document.querySelector('#bearing');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const home = {yaw: .54, pitch: .40};
  let yaw = home.yaw, pitch = home.pitch, elapsed = 0, paused = reduced.matches;
  let visible = true, ready = false, frame = 0, last = 0, drag = null;

  function fallback() {
    ready = false;
    cancelAnimationFrame(frame);
    frame = 0;
    stage.classList.remove('live');
    document.querySelector('.hero-bottom').classList.remove('interactive');
    canvas.tabIndex = -1;
    document.querySelector('#stage-hint').textContent = 'Summit route';
    document.querySelector('#direction-title').textContent = 'Model orientation';
    updateCompass(home.yaw);
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  canvas.addEventListener('webglcontextrestored', () => init().catch(fallback));
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:true, powerPreference:'low-power'});
  if (!gl) { fallback(); return; }

  const vertexSource = `
    attribute vec3 position;
    attribute vec3 color;
    attribute vec2 texcoord;
    uniform vec3 camera;
    uniform vec2 fit;
    uniform float lift;
    varying vec3 local, tint;
    varying vec2 uv;
    void main() {
      local = position; tint = color; uv = texcoord;
      vec3 p = position * vec3(1.24, 1., .96) - vec3(0., .42, 0.);
      float sy = sin(camera.x), cy = cos(camera.x), sp = sin(camera.y), cp = cos(camera.y);
      float nearDist = p.x * sy + p.z * cy;
      float depth = camera.z - (p.y*sp + nearDist*cp);
      vec2 view = vec2(p.x*cy - p.z*sy, p.y*cp - nearDist*sp);
      gl_Position = vec4(view * fit + vec2(0., lift * depth), (depth-1.)*1.14-1., depth);
    }`;
  const fragmentSource = `
    precision mediump float;
    uniform sampler2D limestone;
    uniform float material, cursor;
    varying vec3 local, tint;
    varying vec2 uv;
    void main() {
      if (material < .5) {
        vec2 q = abs(local.xz - vec2(.085,-.04)) - vec2(.90,.91);
        float d = length(max(q,0.)) + min(max(q.x,q.y),0.);
        float density = .19 * exp(-max(d,0.)*9.) + .19 * exp(-max(d,0.)*2.9);
        gl_FragColor = vec4(.20,.20,.17,density);
      } else if (material < 1.5) {
        float l = texture2D(limestone,uv).r;
        gl_FragColor = vec4(l*vec3(1.,.992,.966) + vec3(.009,.009,.012),1.);
      } else if (material < 2.5) {
        gl_FragColor = vec4(tint,1.);
      } else {
        float pulse = 1. - smoothstep(.003,.019,abs(cursor-uv.x));
        gl_FragColor = vec4(mix(tint,vec3(1.,.89,.57),pulse*.95),1.);
      }
    }`;
  let program, loc = {}, texture, draws = [];
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  function setup() {
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    for (const n of ['position','color','texcoord']) {
      loc[n] = gl.getAttribLocation(program,n); gl.enableVertexAttribArray(loc[n]);
    }
    for (const n of ['camera','fit','material','cursor','lift']) loc[n] = gl.getUniformLocation(program,n);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);
  }
  function image(src) {
    return new Promise((resolve,reject) => {
      const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src;
    });
  }
  // All meshes share a compact interleaved layout: position, color, UV.
  function upload(vertices, indices, material) {
    const vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    draws.push({vb,ib,count:indices.length,material});
  }
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  function build(heightImage) {
    const buffer = document.createElement('canvas'), n = heightImage.width;
    buffer.width = n; buffer.height = n;
    const ctx = buffer.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(heightImage,0,0);
    const pixels = ctx.getImageData(0,0,n,n).data;
    const y = new Float32Array(n*n);
    const coords = i => 2*i/(n-1)-1;
    const terrain = [], triangles = [];
    let summit = 0;
    for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
      const k = j*n+i;
      y[k] = (pixels[k*4]*256+pixels[k*4+1])*1.68/65535;
      if(y[k]>y[summit]) summit=k;
      terrain.push(coords(i),y[k],coords(j),1,1,1,i/(n-1),j/(n-1));
      if(i<n-1 && j<n-1) triangles.push(k,k+n,k+1,k+1,k+n,k+n+1);
    }
    function height(x,z) {
      const fx = clamp((x+1)*(n-1)/2,0,n-1.00001);
      const fz = clamp((z+1)*(n-1)/2,0,n-1.00001);
      const i = Math.floor(fx), j = Math.floor(fz), u = fx-i, v = fz-j, k = j*n+i;
      if(u+v<=1) return y[k]*(1-u-v)+y[k+1]*u+y[k+n]*v;
      return y[k+n+1]*(u+v-1)+y[k+1]*(1-v)+y[k+n]*(1-u);
    }
    const solid = [], si = [];
    function face(a,b,c,d,rgb) {
      const k=solid.length/8;
      for(const p of [a,b,c,d]) solid.push(...p,...rgb,0,0);
      si.push(k,k+1,k+2,k,k+2,k+3);
    }
    const border=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const pos=(p,h,r=1)=>[p[0]*r,h,p[1]*r];
    for(let edge=0;edge<4;edge++){
      const a=border[edge],b=border[(edge+1)%4], sideTone=[.80,.64,.85,.77][edge];
      for(let i=0;i<n-1;i++){
        const s=i/(n-1),t=(i+1)/(n-1);
        const point=f=>[a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f];
        const from=point(s),to=point(t);
        const tint=[sideTone,sideTone*.993,sideTone*.958];
        face(pos(from,height(...from)),pos(to,height(...to)),pos(to,-.035),pos(from,-.035),tint);
      }
      for(const [top,bot,r1,r2,value] of [
        [-.035,-.054,1,1.008,.83],[-.054,-.070,1.008,1.008,.7],
        [-.070,-.105,.994,.994,.27],[-.105,-.121,1.024,1.038,.78],
        [-.121,-.164,1.038,1.038,.69],[-.164,-.175,1.038,1.026,.49]
      ]) {
        const v=value*(sideTone+.13);
        face(pos(a,top,r1),pos(b,top,r1),pos(b,bot,r2),pos(a,bot,r2),[v,v*.99,v*.966]);
      }
    }
    // A small physical summit pennant, visible from every orbit angle.
    const sx=coords(summit%n),sz=coords(Math.floor(summit/n)),sy=height(sx,sz);
    for(let i=0;i<8;i++){
      const ring=(j,h)=>[sx+.0045*Math.cos(j*Math.PI/4),sy+h,sz+.0045*Math.sin(j*Math.PI/4)];
      const l=.13+.022*i;
      face(ring(i,.003),ring(i+1,.003),ring(i+1,.17),ring(i,.17),[l,l,l*.97]);
    }
    face([sx,sy+.17,sz],[sx+.055,sy+.164,sz+.016],[sx+.055,sy+.101,sz+.016],[sx,sy+.112,sz],[1,.34,.08]);
    face([sx+.055,sy+.164,sz+.016],[sx+.134,sy+.144,sz+.003],[sx+.134,sy+.144,sz+.003],[sx+.055,sy+.101,sz+.016],[.96,.29,.07]);

    upload([ -5,-.177,-5,0,0,0,0,0, 5,-.177,-5,0,0,0,0,0, 5,-.177,5,0,0,0,0,0, -5,-.177,5,0,0,0,0,0 ],[0,1,2,0,2,3],0);
    upload(terrain,triangles,1);
    const trail = JSON.parse(stage.dataset.trail);
    const [tx,tz]=trail[0];
    const ringPoint=(angle,radius)=>{
      const x=tx+Math.cos(angle)*radius,z=tz+Math.sin(angle)*radius;
      return [x,height(x,z)+.010,z];
    };
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      face(ringPoint(a,.022),ringPoint(b,.022),ringPoint(b,.012),ringPoint(a,.012),[1,.40,.10]);
    }
    upload(solid,si,2);
    const points = trail.map(([x,z]) => [x,height(x,z)+.006,z]);
    const route=[],ri=[],lengths=[0],sides=8;
    const sub=(a,b)=>a.map((v,k)=>v-b[k]);
    const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const light=unit([-.83,.97,.48]);
    for(let i=1;i<points.length;i++){
      lengths.push(lengths[i-1]+Math.hypot(...sub(points[i],points[i-1])));
    }
    for(let i=0;i<points.length;i++){
      const p=points[i], a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
      const tangent=unit(sub(b,a)), across=unit(cross([0,1,0],tangent)), up=unit(cross(tangent,across));
      for(let j=0;j<sides;j++){
        const angle=j*2*Math.PI/sides;
        const normal=up.map((v,k)=>v*Math.cos(angle)+across[k]*Math.sin(angle));
        const shading=.82+.18*Math.max(0,normal.reduce((sum,v,k)=>sum+v*light[k],0));
        route.push(...p.map((v,k)=>v+.0105*normal[k]),shading,.37*shading,.075*shading,lengths[i]/lengths.at(-1),0);
        const k=i*sides+j,next=i*sides+(j+1)%sides;
        if(i>0)ri.push(k-sides,next-sides,k,k,next-sides,next);
      }
    }
    upload(route,ri,3);
  }
  function updateCompass(angle) {
    const degrees=((-angle*180/Math.PI)%360+360)%360;
    const label=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8];
    bearing.textContent = String(Math.round(degrees)%360).padStart(3,'0')+'° '+label;
    compass.style.transform='rotate('+(-degrees)+'deg)';
  }
  let fitCache = null;
  function paint() {
    if(!ready) return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    const dpr=Math.min(devicePixelRatio||1,2), pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
    gl.viewport(0,0,pw,ph);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    // Frame the summit and all base corners even at steep inspection angles.
    if(!fitCache || fitCache.w!==w || fitCache.h!==h || fitCache.yaw!==yaw || fitCache.pitch!==pitch){
      const samples=[[-1.04,-.18,-1.04],[1.04,-.18,-1.04],[1.04,-.18,1.04],[-1.04,-.18,1.04],[-.10,1.58,-.22]];
      let low=Infinity,high=-Infinity,wide=0;
      for(const [x,y,z] of samples){
        const toward=x*1.24*Math.sin(yaw)+z*.96*Math.cos(yaw);
        const magnification=8.5/(8.5-(y-.42)*Math.sin(pitch)-toward*Math.cos(pitch));
        const vertical=((y-.42)*Math.cos(pitch)-toward*Math.sin(pitch))*magnification;
        const horizontal=(x*1.24*Math.cos(yaw)-z*.96*Math.sin(yaw))*magnification;
        low=Math.min(low,vertical);high=Math.max(high,vertical);wide=Math.max(wide,Math.abs(horizontal));
      }
      const scale=Math.min(w*.45/wide,h*.87/(high-low),h*.40);
      fitCache={w,h,yaw,pitch,scale,lift:-(low+high)*scale/h};
    }
    const {scale,lift}=fitCache;
    gl.uniform1f(loc.lift,lift);
    gl.uniform3f(loc.camera,yaw,pitch,8.5);
    gl.uniform2f(loc.fit,2*scale/w*8.5,2*scale/h*8.5);
    gl.uniform1f(loc.cursor,((elapsed/7900+.18)%1.16)-.08);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const d of draws){
      gl.uniform1f(loc.material,d.material);
      gl.bindBuffer(gl.ARRAY_BUFFER,d.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,d.ib);
      gl.vertexAttribPointer(loc.position,3,gl.FLOAT,false,32,0);
      gl.vertexAttribPointer(loc.color,3,gl.FLOAT,false,32,12);
      gl.vertexAttribPointer(loc.texcoord,2,gl.FLOAT,false,32,24);
      gl.drawElements(gl.TRIANGLES,d.count,gl.UNSIGNED_SHORT,0);
    }
    updateCompass(yaw);
  }
  function tick(time){
    frame=0;
    if(!ready||!visible||document.hidden||paused)return;
    if(last && time-last<32){frame=requestAnimationFrame(tick);return;}
    if(last)elapsed+=Math.min(time-last,100);
    last=time; paint(); frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);frame=0;last=0;
    play.setAttribute('aria-pressed',String(!paused));
    play.setAttribute('aria-label',paused?'Play route animation':'Pause route animation');
    play.title=play.getAttribute('aria-label');
    paint();
    if(ready&&visible&&!document.hidden&&!paused)frame=requestAnimationFrame(tick);
  }
  async function init(){
    draws=[]; setup();
    const [heights,map]=await Promise.all([image(stage.dataset.height),image(stage.dataset.stone)]);
    texture=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,map);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
    build(heights);ready=true;
    canvas.tabIndex=0;
    document.querySelector('#stage-hint').textContent='Drag to rotate';
    document.querySelector('#direction-title').textContent='View bearing';
    document.querySelector('.hero-bottom').classList.add('interactive');stage.classList.add('live');
    sync();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!ready||!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    yaw=drag.yaw-(e.clientX-drag.x)*.009;
    pitch=clamp(drag.pitch+(e.clientY-drag.y)*.005,.22,1.05);paint();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,()=>{drag=null;});
  function resetView(){yaw=home.yaw;pitch=home.pitch;paint();}
  canvas.addEventListener('keydown',e=>{
    if(!ready||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home')resetView();
    if(e.key==='ArrowRight')yaw-=.14;
    if(e.key==='ArrowLeft')yaw+=.14;
    if(e.key==='ArrowUp')pitch=clamp(pitch+.09,.22,1.05);
    if(e.key==='ArrowDown')pitch=clamp(pitch-.09,.22,1.05);
    paint();
  });
  reset.addEventListener('click',resetView);
  play.addEventListener('click',()=>{paused=!paused;sync();});
  reduced.addEventListener('change',e=>{paused=e.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  new ResizeObserver(paint).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(stage);
  init().catch(fallback);
})();
