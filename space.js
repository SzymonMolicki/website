"use strict";

const vertexShader = `
precision highp float;
attribute vec4 origin, target, seed;
uniform vec2 viewport, center, pointer, shock;
uniform float time, scale, dpr, density, phase, birth, pulse, hover;
uniform mediump float pass;
uniform vec3 angle, low, high, hot;
uniform vec2 scene;
varying mediump vec3 tint;
varying mediump float energy;
const float TAU = 6.2831853;
mat2 rot(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
vec4 animate(vec4 point, float id) {
  vec3 p=point.xyz;
  if(id<.5){
    float wave = 5.*p.y + 3.*p.z + 1.5*time;
    float fold = sin(p.x*7. + wave + 1.4*sin(time*.8+p.z*6.));
    p.xy *= rot(.15*sin(p.z*4. + .8*time) + .11*cos(time*.56+p.x*4.));
    p += .032*vec3(sin(wave),fold,cos(5.*p.x-wave));
    p *= 1. + .047*sin(time*.9 + 3.*p.y);
    point.w *= .82 + .28*fold + .36*smoothstep(.72,1.,sin(wave*2.7 + 4.*p.x));
  } else if (id<1.5) {
    if (length(p)>.84) point.w *= .24+1.6*pow(.5+.5*cos(p.y*9.+p.x*4.+time*2.),5.);
  } else if (id<2.5) {
    float scan=sin(p.x*3.1-time*1.72);
    if(abs(p.x)>.35) point.w *= .75+.94*pow(.5+.5*scan,9.);
    p.y+=.037*sin(time*1.45);
  } else if (id<3.5) {
    point.w *= .94+.25*smoothstep(.86,1.,sin(p.x*2.7+time*1.65));
  } else if (id<4.5) {
    point.w *= .76+.65*smoothstep(.64,1.,cos(4.*p.x-3.*p.y-time*2.));
  } else if (id<5.5) {
    if(point.w<0.) {
      point.w=-point.w*(.53+.46*sin(12.*p.z+time*2.7));
      p.y+=.04*cos(p.x*8.+time*2.4+5.*p.z);
    } else {
      if(p.y>.72 && p.x<-.28) p.z+=.048*sin(20.*p.x+time*3.7);
      p.xy*=rot(.038*sin(time*1.38));
      p.y+=.029*sin(time*1.77);
    }
  } else {
    if(p.z>.23) {
      p.z+=.042*(1.+sin(time*2.65));
      point.w*=.97+.33*sin(time*2.65);
    }
    p.y+=.031*cos(time*1.91);
  }
  return vec4(p,point.w);
}
void main() {
  float delay=seed.z*.29;
  float blend=smoothstep(delay,delay+.71,phase);
  float flight=sin(blend*3.14159265), loose=1.-smoothstep(.0,.67,birth-.33*seed.y);
  vec4 point=animate(target,scene.y);
  if(phase<1.) point=mix(animate(origin,scene.x),point,blend);
  vec3 p=point.xyz;
  float depth=seed.x*TAU, lane=seed.y*TAU;
  vec3 drift=vec3(cos(depth)*sin(lane),sin(depth)*sin(lane),cos(lane));
  float burst=flight+loose;
  p+=drift*burst*(.45+seed.w*1.5);
  p.xz*=rot(angle.y);
  p.yz*=rot(angle.x);
  p.xy*=rot(angle.z+burst*(1.9+seed.y*2.));
  // A halo of dust follows the surface, and peels away at the wave front.
  float dust=smoothstep(.88,1.,seed.x);
  p+=dust*.52*vec3(sin(1.7*lane+time*.27),cos(3.*lane-time*.34),sin(6.*lane+time*.22));
  float z=p.z;
  float perspective=4.2/max(1.3,4.2-z);
  vec2 screen=p.xy*perspective;
  vec2 local=screen-pointer, ripple=screen-shock;
  float force=(1.-smoothstep(0.,.39,length(local)))*hover;
  float radius=length(ripple);
  float front=exp(-5.3*abs(radius-pulse*2.6))*(1.-pulse);
  screen+=normalize(local+vec2(.0001))*force*(.04+seed.w*.24);
  screen+=ripple*(front*.46)+drift.xy*(front*.81+force*.06);
  screen+=drift.xy*(1.-pulse)*(1.-pulse)*.65;
  screen*=rot(.16*front);
  float glint=pow(.5+.5*sin(p.z*8. + p.x*5. -time*1.95 + seed.x*4.),6.);
  float heat=clamp(.27+.48*z+.28*sin(p.x*3.2+p.y*2.+time*.61)+.21*glint+.5*front+force*.32,0.,1.);
  tint=mix(low,high,smoothstep(.0,.68,heat));
  tint=mix(tint,hot,smoothstep(.53,1.08,heat));
  float flare=step(.992,seed.w);
  float lum=(.35+.96*smoothstep(-.76,.63,z))*(.8+.42*glint+front+force*.52);
  energy=(point.w+.04)*lum*(1.-dust*.58)*(1.-burst*.39);
  float ratio=min(1.,density/.7);
  energy*=ratio*ratio;
  float size=(1.03+seed.y*.85+glint*.25+flare*1.35)*max(.7,density);
  size*=clamp(perspective,.62,1.5);
  if(pass>1.5) {
    // Background particles occupy screen space, independent of the model.
    vec2 v=vec2(seed.x,seed.y)+.004*vec2(sin(time*.16+seed.z*50.),cos(time*.17+seed.w*60.));
    screen=(v*viewport-center)/scale;
    size=(.6+pow(seed.w,4.)*1.65);
    tint=mix(vec3(.82,.85,1.),high,.68*seed.z);
    energy=(.14+.43*seed.y)*(.63+.36*sin(time*1.4+seed.y*1000.));
  } else if(pass>.5) {
    size*=9.0;
    energy*=.065;
  } else {
    energy*=.88+flare;
  }
  gl_Position=vec4((center+screen*scale)*2./viewport-1.,0.,1.);
  gl_PointSize=clamp(dpr*size,1.,80.);
}
`;
const fragmentShader = `
precision mediump float;
varying mediump vec3 tint;
varying mediump float energy;
uniform mediump float pass;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  float a=pass>.5 && pass<1.5 ? exp(-4.4*r) : 1.-smoothstep(.10,1.,r);
  gl_FragColor=vec4(tint*a*energy,a*energy);
}
`;

function spaceRenderer(canvas) {
  const options={alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:"low-power"};
  let gl=canvas.getContext("webgl",options);
  const small=matchMedia("(max-width: 760px)").matches;
  const count=gl ? (small?85000:168000) : (small?9500:17000);
  const {shapes,randoms}=makeObjects(count);
  const {sin,cos,PI,max,min,exp}=Math;
  const clamp=(v,l,h)=>max(l,min(h,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=t=>t*t*(3-2*t);
  const colors=[
    [[.92,.025,.038],[1,.245,.048],[1,.85,.53]],
    [[.015,.095,.62],[.025,.6,1],[.55,.97,1]],
    [[.25,.04,.68],[.62,.35,1],[.94,.76,1]],
    [[.68,.37,.003],[1,.81,.008],[1,.98,.31]],
    [[.015,.37,.22],[.06,1,.58],[.72,1,.77]],
    [[.008,.22,.52],[.045,.84,.96],[.68,1,1]],
    [[.51,.018,.16],[1,.23,.45],[1,.76,.82]]
  ];
  const orientations=[
    [-.025,-.03,.19],[-.2,.23,-.17],[-.26,.27,-.53],[-.26,.69,.01],
    [-.17,-.28,-.11],[-.18,-.34,.012],[-.14,-.27,-.16]
  ];
  const sizes=[1,1.01,.896,.866,.91,.94,.87];
  let width,height,pixel,baseX,baseY,baseSize,zoomSize;
  let from=0,dest=0,phase=1,fadeIn=0,clock=0,pulse=1,zoom=0,full=false;
  let cx=0,cy=0,scale=1,drag=null,spinX=0,spinY=0,vx=0,vy=0,hover=0;
  let previousX=0,previousY=0,earth=0;
  let px=0,py=0,inside=false,pt=[0,0],hit=[0,0],frame=0,last=0;
  let paused=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sculpture=document.querySelector('#sculpture');
  let program,coords,particles,attr,u,ctx;
  function compile(kind,source) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  function gpuSetup(){
    program=gl.createProgram();
    compile(gl.VERTEX_SHADER,vertexShader);compile(gl.FRAGMENT_SHADER,fragmentShader);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    const buffer=data=>{
      const id=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,id);
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return id;
    };
    coords=shapes.map(buffer);particles=buffer(randoms);
    u={};attr={};
    for(const k of "viewport center pointer shock time scale dpr density phase birth pulse hover pass angle low high hot scene".split(" "))u[k]=gl.getUniformLocation(program,k);
    for(const k of ["origin","target","seed"])attr[k]=gl.getAttribLocation(program,k);
  }
  if(gl) {
    try { gpuSetup(); }
    catch (error) {
      console.warn('Using 2D renderer', error.message);
      const alt=document.createElement("canvas");alt.id=canvas.id;alt.setAttribute("aria-hidden","true");canvas.replaceWith(alt);canvas=alt;gl=null;
    }
  }
  if(!gl)ctx=canvas.getContext("2d");
  const setupAttribute=(id,buffer)=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,4,gl.FLOAT,false,0,0);
  };
  function renderGPU(angle,palette) {
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    setupAttribute(attr.origin,coords[from]);setupAttribute(attr.target,coords[dest]);setupAttribute(attr.seed,particles);
    gl.uniform2f(u.viewport,width,height);gl.uniform2f(u.center,cx,cy);
    gl.uniform2fv(u.pointer,pt);gl.uniform2fv(u.shock,hit);gl.uniform2f(u.scene,from,dest);
    gl.uniform1f(u.time,clock);gl.uniform1f(u.scale,scale);gl.uniform1f(u.dpr,pixel);
    gl.uniform1f(u.density,clamp(scale/320*Math.sqrt(168000/count),.29,2.1));
    gl.uniform1f(u.phase,phase);gl.uniform1f(u.birth,fadeIn);
    gl.uniform1f(u.pulse,pulse);gl.uniform1f(u.hover,hover);
    gl.uniform3fv(u.angle,angle);gl.uniform3fv(u.low,palette[0]);gl.uniform3fv(u.high,palette[1]);gl.uniform3fv(u.hot,palette[2]);
    gl.uniform1f(u.pass,2);gl.drawArrays(gl.POINTS,0,small?620:1480);
    gl.uniform1f(u.pass,1);gl.drawArrays(gl.POINTS,0,Math.floor(count*.15));
    gl.uniform1f(u.pass,0);gl.drawArrays(gl.POINTS,0,count);
  }
  // The same mesh and motion are available without GPU acceleration.
  function renderCPU([rx,ry,rz],pal) {
    const ax=cos(rx),bx=sin(rx),ay=cos(ry),by=sin(ry),az=cos(rz),bz=sin(rz);
    const a=shapes[from],b=shapes[dest],n=min(count,17000);
    ctx.clearRect(0,0,width,height);ctx.globalCompositeOperation="lighter";
    const css=pal.map(c=>"rgb("+c.map(v=>Math.round(v*255)).join(",")+")");
    for(let i=0;i<4*n;i+=4){
      const t=ease(clamp((phase-.29*randoms[i+2])/.71,0,1)),v=sin(t*PI)+1-fadeIn;
      const x=mix(a[i],b[i],t)+(randoms[i]-.5)*v*3;
      const y=mix(a[i+1],b[i+1],t)+(randoms[i+1]-.5)*v*3;
      const z=mix(a[i+2],b[i+2],t)+(randoms[i+2]-.5)*v*3;
      const r=x*ay+z*by,k=z*ay-x*by,m=y*ax+k*bx,d=k*ax-y*bx,proj=4.2/(4.2-d);
      let xx=(r*az+m*bz)*proj,yy=(m*az-r*bz)*proj;
      const force=max(0,1-Math.hypot(xx-pt[0],yy-pt[1])/.38)*hover;
      const wave=(1-pulse)*exp(-4*absDistance(xx,yy,pulse));
      xx+=(randoms[i]-.5)*(force*.5+wave*1.7);yy+=(randoms[i+1]-.5)*(force*.5+wave*1.7);
      ctx.fillStyle=css[d<-.18?0:d>.4?2:1];ctx.globalAlpha=clamp((.55+.45*d)*Math.abs(mix(a[i+3],b[i+3],t)),.08,1);
      const q=clamp(scale/144,1.1,3.8)*(.65+randoms[i+1]);
      ctx.fillRect(cx+xx*scale,height-cy-yy*scale,q,q);
    }
  }
  function absDistance(x,y,t){return Math.abs(Math.hypot(x-hit[0],y-hit[1])-t*2.6)}
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    pixel=min(devicePixelRatio||1,2,Math.sqrt(3300000/width/height));
    canvas.width=Math.round(width*pixel);canvas.height=Math.round(height*pixel);
    if(gl)gl.viewport(0,0,canvas.width,canvas.height);else ctx.setTransform(pixel,0,0,pixel,0,0);
    const portrait=matchMedia("(max-aspect-ratio:11/10)").matches;
    const rect=sculpture.getBoundingClientRect(),page=canvas.getBoundingClientRect();
    if(!full || baseX===undefined) {
      baseX=rect.left+rect.width*.5-page.left;
      baseY=height-(rect.top-page.top+rect.height*(portrait?.465:.473));
      baseSize=min(rect.width*(portrait?.49:.47),rect.height*(portrait?.475:.453));
    }
    zoomSize=min(width,height)*.43;
    restart();
  }
  function draw(stamp) {
    frame=0;
    if(document.hidden)return;
    const dt=min(.055,max(.001,(stamp-last)*.001));last=stamp;
    if(paused){phase=fadeIn=pulse=1;zoom=+full;hover=0}
    else {
      clock+=dt;phase=min(1,phase+dt/1.26);fadeIn=min(1,fadeIn+dt/1.42);pulse=min(1,pulse+dt/1.45);
      zoom=clamp(zoom+(full?1:-1)*dt*1.48,0,1);
      hover+=((inside&&!drag?1:0)-hover)*(1-exp(-dt*7));
      if(!drag) {
        spinX+=vx*dt;spinY+=vy*dt;
        vx*=exp(-dt*3.85);vy*=exp(-dt*3.85);
      }
    }
    const progress=ease(phase),amount=ease(zoom);
    const easeLayout = paused||!cx ? 1 : 1-exp(-dt*12);
    cx=mix(cx,mix(baseX,width*.5,amount),easeLayout);
    cy=mix(cy,mix(baseY,height*.5,amount),easeLayout);
    scale=mix(scale,mix(baseSize,zoomSize,amount)*mix(sizes[from],sizes[dest],progress),easeLayout);
    pt[0]+=(px-pt[0])*(1-exp(-dt*12));pt[1]+=(py-pt[1])*(1-exp(-dt*12));
    const a=orientations[from].map((v,i)=>mix(v,orientations[dest][i],progress));
    if(!paused && dest===1)earth-=dt*.109;
    const turn=(i)=>[.22*sin(.45*clock),earth,.19*sin(.42*clock),.26*sin(.51*clock),.33*sin(.5*clock),.3*sin(.37*clock),.26*sin(.53*clock)][i];
    a[0]+=spinX+previousX*(1-progress)+(dest===3?.055:.10)*sin(clock*.47)+.10*hover*pt[1];
    a[1]+=spinY+previousY*(1-progress)+mix(turn(from),turn(dest),progress)-.11*hover*pt[0];
    a[2]+=mix(from===0?.36:.027,dest===0?.36:.027,progress)*sin(clock*.31);
    const palette=colors[from].map((color,j)=>color.map((v,k)=>mix(v,colors[dest][j][k],progress)));
    if(gl)renderGPU(a,palette);else renderCPU(a,palette);
    if(!paused)frame=requestAnimationFrame(draw);
  }
  function restart(){if(!frame&&!document.hidden)frame=requestAnimationFrame(draw)}
  function locate(e) {
    const box=canvas.getBoundingClientRect();
    px=(e.clientX-box.left-cx)/scale;py=(height-e.clientY+box.top-cy)/scale;
  }
  function explode(){
    hit[0]=px;hit[1]=py;pulse=0;
    document.documentElement.classList.add('interacted');restart();
  }
  sculpture.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    locate(e);inside=true;sculpture.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,t:e.timeStamp,moved:0};vx=vy=0;
  });
  sculpture.addEventListener("pointermove",e=>{
    if(!e.isPrimary)return;
    locate(e);inside=true;
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,dt=max(12,e.timeStamp-drag.t);
    const k=1.55/max(110,scale);
    spinX+=dy*k;spinY-=dx*k;
    vx=clamp(dy*k*1000/dt,-4,4);vy=clamp(-dx*k*1000/dt,-5,5);
    drag.moved+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
    if(drag.moved>5)document.documentElement.classList.add('interacted');
    restart();
  });
  sculpture.addEventListener("pointerup",e=>{
    if(!drag || !e.isPrimary)return;
    if(drag.moved<6&&!paused)explode();
    if(e.timeStamp-drag.t>120)vx=vy=0;
    if(e.pointerType!=="mouse")inside=false;
    drag=null;
  });
  sculpture.addEventListener("pointercancel",()=>{drag=null;inside=false});
  sculpture.addEventListener("pointerleave",()=>inside=false);
  sculpture.addEventListener("click",e=>{if(e.detail===0&&!paused){px=py=0;explode()}});
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0});
  canvas.addEventListener("webglcontextrestored",()=>{gpuSetup();resize()});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)restart()});
  window.addEventListener('resize',resize);
  const observer=new ResizeObserver(resize);observer.observe(sculpture);observer.observe(canvas);
  resize();
  return {
    select(n,instant=false) {
      from=phase>.5?dest:from;dest=n;
      phase=instant?1:0;
      if(instant)from=n;
      previousX=spinX%(2*PI);previousY=spinY%(2*PI);
      earth=dest===1 ? 0 : earth%(2*PI);
      spinX=spinY=vx=vy=0;drag=null;inside=false;pulse=1;
      resize();
    },
    pause(flag){paused=flag;vx=vy=0;restart()},
    expand(flag){full=flag;resize()},
    get paused(){return paused}
  };
}
