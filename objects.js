"use strict";

// Deterministic models. Each point stores a position and the light it emits.
function makeObjects(count) {
  const { cos, sin, sqrt, PI, floor, abs, max, min, atan2, asin } = Math;
  const tau = 2 * PI;
  let state = 590;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const between = (lo, hi) => lo + (hi-lo)*random();
  const noise = () => random()+random()+random()-1.5;
  const lerp = (a,b,t) => a+(b-a)*t;
  function unit([x,y,z]) {
    const d = 1/sqrt(x*x+y*y+z*z);
    return [x*d,y*d,z*d];
  }
  const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
  function field(fn) {
    const points = new Float32Array(count*4);
    for(let i=0;i<count;i++) points.set(fn(i),i*4);
    return points;
  }

  // A trefoil with a rippling surface made from twisted bundles of filaments.
  const threadCount = 118;
  const threads = Array.from({length:threadCount},()=>[random()*tau,random(),noise()]);
  const knot = field(i => {
    const [phi, weight, layer] = threads[i % threadCount];
    const t = tau*random(), s=sin(t), c=cos(t), s2=sin(2*t), c2=cos(2*t);
    let tangent = unit([c+4*c2, -s+4*s2, -3.84*cos(3*t)]);
    let a = unit(cross(tangent,[0,0,1])), b = cross(tangent,a);
    let angle = phi + 4*t + .64*sin(3*t+phi) + .16*sin(8*t+phi);
    let r = .158 + .04*sin(3*t+1) + .025*cos(angle*3+5*t) + .011*sin(angle*7+6*t);
    r += .024*layer + .0016*noise();
    if(weight < .26) r+= .065*noise();
    if(weight < .07) r+= .26*noise();
    const u=r*cos(angle), v=r*sin(angle);
    const x=.258*(s+2*s2)+a[0]*u+b[0]*v;
    const y=.258*(c-2*c2)+a[1]*u+b[1]*v+.09;
    const z=-.315*sin(3*t)+a[2]*u+b[2]*v;
    return [x,y,z, .30 + weight*weight*1.35 + .16*sin(8*angle+t*3)];
  });

  // Coastline silhouettes are sampled on a sphere, with a separate graticule.
  const land = document.createElement('canvas');
  land.width=720; land.height=360;
  const ctx=land.getContext('2d');
  const coast = [
    [-17,15,-9,29,-5,35,10,37,23,32,33,31,42,12,51,11,45,2,41,-2,40,-14,33,-22,27,-33,17,-35,12,-24,13,-12,9,0,10,5,0,5,-9,4,-16,11],
    [-10,36,-9,44,0,44,-5,48,8,55,14,54,23,60,29,60,31,66,21,68,17,61,11,56,5,60,13,68,26,71,41,67,58,70,70,66,80,74,104,77,119,72,137,72,159,68,178,65,166,60,157,51,150,60,140,51,134,43,123,39,122,30,118,23,110,20,105,14,109,8,102,9,99,16,96,16,91,22,84,21,77,8,74,13,69,23,61,26,50,30,57,23,47,14,43,13,35,28,34,36,26,36,20,41,14,45,18,39,15,37,9,44,3,42,-5,36],
    [-10,51,-6,57,-4,58,2,52,1,50],[-25,64,-20,67,-13,66,-16,63],
    [-166,67,-159,71,-136,70,-124,74,-108,72,-97,68,-91,72,-78,72,-81,62,-95,60,-87,53,-80,53,-76,62,-61,56,-53,47,-65,46,-71,42,-74,36,-81,25,-83,30,-93,29,-98,22,-94,18,-87,22,-87,16,-79,9,-81,7,-90,14,-102,19,-110,27,-118,33,-125,45,-126,54,-140,60,-151,59,-162,54,-156,60,-169,64],
    [-79,8,-70,12,-61,10,-49,2,-44,-2,-35,-6,-40,-20,-49,-27,-57,-38,-66,-47,-68,-55,-74,-52,-75,-40,-71,-20,-77,-12,-81,-4],
    [-73,79,-50,83,-25,82,-13,78,-22,70,-43,59,-50,62,-54,70,-60,76],
    [113,-23,120,-16,129,-15,132,-11,138,-16,142,-10,153,-26,150,-36,143,-39,132,-32,122,-34,115,-34],
    [95,5,104,0,115,-8,108,-8],[108,0,117,6,119,-4,112,-4],[130,-3,145,-6,150,-10,137,-9],
    [131,31,140,38,144,44,141,34],[43,-24,49,-13,50,-18,46,-26],[166,-46,178,-36,174,-43]
  ];
  for (const shape of coast) {
    ctx.beginPath();
    for(let j=0;j<shape.length;j+=2) ctx.lineTo(360+shape[j]*2,180-shape[j+1]*2);
    ctx.fill();
  }
  const map=ctx.getImageData(0,0,720,360).data;
  function sphere(lon,lat,r,light) {
    return [r*cos(lat)*sin(lon),r*sin(lat),r*cos(lat)*cos(lon),light];
  }
  const cities = [[-74,41],[139,36],[19,51],[-43,-23],[151,-34],[-.1,51],[78,22],[10,36],[-120,36],[28,-26],[116,39]].map(([a,b])=>sphere(a*PI/180,b*PI/180,1,1));
  const globe = field(i=>{
    let type=random(), u=between(-PI,PI), v=asin(random()*2-1);
    if(type<.10) {
      const start=cities[i%cities.length],end=cities[(i+3)%cities.length],t=random();
      const p=unit([0,1,2].map(j=>lerp(start[j],end[j],t)));
      const r=.807+(.13+(i%6)*.025)*sin(t*PI)+noise()*.003;
      return [p[0]*r,p[1]*r,p[2]*r,.24+random()*.46];
    }
    if(type<.27) {
      if(random()>.5) u=floor(u*12/PI)*PI/12;
      else v=floor(v*12/PI)*PI/12;
      return sphere(u,v,.808+.002*noise(),.18+random()*.14);
    }
    if(type<.36) return sphere(u,v,.792+.019*noise(),.16);
    for(let j=0;j<40;j++) {
      const x=floor(360+360*u/PI+.95*noise()),y=floor(180-360*v/PI+.9*noise());
      if(map[4*(y*720+x)+3]>100)break;
      u=between(-PI,PI);v=asin(random()*2-1);
    }
    return sphere(u,v,.803+.009*noise(),.34+.5*random());
  });

  // A weighted collection of surface and line samplers for mechanical parts.
  let parts=[],total=0;
  function part(weight,fn){total+=weight; parts.push([total,fn])}
  function build() {
    const points=field(()=>{
      const index=random()*total;
      let left=0,right=parts.length-1;
      while(left<right){
        const m=(left+right)>>1;
        if(index<parts[m][0])right=m;else left=m+1;
      }
      const p=parts[left][1]();
      for(let j=0;j<3;j++)p[j]+=.003*noise();
      return p;
    });
    parts=[]; total=0; return points;
  }
  function line(a,b,weight=1,light=.8,spread=.003){
    part(weight,()=>{
      const t=random();
      return [lerp(a[0],b[0],t)+spread*noise(),lerp(a[1],b[1],t)+spread*noise(),lerp(a[2],b[2],t)+spread*noise(),light*between(.32,1)];
    });
  }
  function lathe(x,z,y1,y2,r1,r2,sides,weight,light=.52) {
    part(weight,()=>{
      const edge=tau/sides,j=floor(sides*random())*edge+edge*.5,k=random(),f=random(),r=lerp(r1,r2,f);
      return [x+r*lerp(sin(j),sin(j+edge),k),lerp(y1,y2,f),z+r*lerp(cos(j),cos(j+edge),k),light*between(.4,1)];
    });
  }
  function hoop(x,y,z,r,weight,light=.83) {
    part(weight,()=>{const t=random()*tau;return [x+r*cos(t),y,z+r*sin(t),light]});
  }
  function path(points,weight=.5,light=.8,spread=.004) {
    for(let i=1;i<points.length;i++)line(points[i-1],points[i],weight,light,spread);
  }

  // Observation satellite. A faceted bus links two independent arrays of cells.
  lathe(0,0,-.31,.27,.273,.273,8,18,.49);
  lathe(0,0,.27,.32,.273,.19,8,3);
  lathe(0,0,-.38,-.31,.17,.273,8,4);
  for(const y of [-.30,-.24,.21,.27])hoop(0,y,0,.268,.86,.61);
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8,x=.272*cos(a),z=.272*sin(a);
    line([x,-.30,z],[x,.27,z],.41,.84,.006);
  }
  // Multistage optical payload, with an open barrel and a recessed lens.
  lathe(0,0,-.58,-.38,.165,.135,48,4.2,.39);
  for(const [h,r] of [[-.58,.167],[-.55,.162],[-.43,.144],[-.40,.146]])hoop(0,h,0,r,.63,.88);
  part(1.7,()=>{
    const r=.125*sqrt(random()),t=random()*tau;
    return [r*cos(t),-.535+r*r*1.6,r*sin(t),.27];
  });
  for(const sign of [-1,1]){
    const attach=[sign*.216,0,0];
    line(attach,[sign*.375,0,0],.9,.7,.033);
    for(const dir of [-1,1])line([sign*.31,0,0],[sign*.378,dir*.14,0],.28);
    // Each panel has three sections, photovoltaic strips, a frame and exposed hinges.
    for(let section=0;section<3;section++){
      const left=.373+.292*section,right=left+.275;
      const panel=(u,v,z=0)=>[sign*lerp(left,right,u),v*.211,z];
      part(6,()=>{
        const u=random(),v=random(),cell=floor(4*u)+4*floor(6*v);
        const point=panel(u,2*v-1,between(-.013,.013));
        return [...point,between(.19,.42)*(.8+.24*sin(cell*1.6))];
      });
      for(const edge of [0,1])line(panel(edge,-1),panel(edge,1),.45,.78,.007);
      for(const side of [-1,1])line(panel(0,side),panel(1,side),.31,.75,.007);
      for(let j=1;j<4;j++)line(panel(j/4,-1),panel(j/4,1),.22,.65);
      for(let j=1;j<6;j++)line(panel(0,j/3-1),panel(1,j/3-1),.16,.65);
    }
    line([sign*.15,-.28,-.05],[sign*.29,-.62,-.09],.34,.78);
  }
  // A tilted parabolic reflector and tripod feeding the antenna.
  lathe(0,0,.31,.423,.064,.06,18,1.4);
  const dish=(r,a,h=0)=>{
    const u=r*cos(a),v=r*sin(a),d=1.28*r*r+h;
    return [u,.39+.8*d-.6*v,.6*d+.8*v];
  };
  part(12,()=>[...dish(.32*sqrt(random()),tau*random(),.006*noise()),between(.34,.67)]);
  part(1.9,()=>[...dish(.32,tau*random()),.89]);
  for(let j=0;j<12;j++){
    const t=j*tau/12;
    part(.16,()=>[...dish(random()*.32,t),.79]);
    if(j%4===0)line(dish(.31,t),dish(0,0,.36),.35,.76);
  }
  line(dish(0,0,.32),dish(0,0,.39),.72,.95,.036);
  const satellite=build();

  // A coupe lofted from transverse sections: X, bonnet, shoulder, roof, half-width.
  const profile=[
    [-1.12,-.14,-.17,-.14,.29],[-1.07,-.055,-.095,-.055,.43],[-.92,.006,-.028,.006,.48],
    [-.72,.05,.024,.05,.49],[-.43,.09,.04,.09,.464],[-.14,.12,.068,.36,.445],
    [.04,.13,.075,.392,.435],[.32,.12,.078,.382,.445],[.54,.105,.069,.29,.47],
    [.82,.091,.065,.132,.49],[1.062,.07,.03,.075,.46],[1.1,-.04,-.04,-.04,.43]
  ];
  function section(x) {
    let i=1;
    while(i<profile.length-1 && profile[i][0]<x)i++;
    const a=profile[i-1],b=profile[i],t=(x-a[0])/(b[0]-a[0]);
    return [1,2,3,4].map(j=>lerp(a[j],b[j],t));
  }
  function body(x,u) {
    const [h,b,r,w]=section(x),s=abs(u);
    const top=lerp(r,b,Math.pow(s,4))+.012*(1-s*s), side=lerp(h,b,s);
    return [x,lerp(top,side,min(1,max(0,(s-.7)/.24)))-.012, w*u, s>.72 && r>h+.075?.09:.52];
  }
  part(41,()=>{
    const x=between(-1.12,1.1), u=between(-1,1),p=body(x,u);
    if((x>-.42 && x<-.11 || x>.37 && x<.79)&&abs(u)<.73)p[3]=.115;
    return p;
  });
  for (const side of [-1,1]) {
    part(12,()=>{
      const x=between(-1.11,1.09), [,h,,w]=section(x),y=between(-.31,h);
      const wheel=abs(abs(x)-.713);
      if(wheel*wheel+(y+.242)**2<.243**2)return body(x,side*between(.94,1));
      return [x,y,side*(w-.027*(h-y)),.34];
    });
    for(const u of [.705,.98]) part(1.38,()=>{const p=body(between(-1.1,1.088),side*u);p[3]=.94;return p});
    for(const x of [-.42,-.125,.286,.765])part(.55,()=>{const p=body(x,side*random());p[3]=.75;return p});
    line([-.41,.04,side*.466],[-.34,-.275,side*.46],.33);
    line([.31,.068,side*.45],[.287,-.27,side*.46],.36);
    line([-.44,-.299,side*.46],[.45,-.299,side*.46],1.2);
    line([-.32,.09,side*.365],[-.34,.08,side*.55],1,.6,.023);
    for(const x of [-.713,.713]){
      part(8,()=>{
        let t=tau*random(),r=between(.184,.223);
        return [x+r*sin(t),-.242+r*cos(t),side*between(.357,.496),.29];
      });
      part(4,()=>{
        const t=tau*random(),r=random()>.36?.138:.177;
        return [x+r*sin(t),-.242+r*cos(t),side*.499,.68];
      });
      for(let k=0;k<8;k++)line([x,-.242,side*.502],[x+.132*cos(k*PI/4),-.242+.132*sin(k*PI/4),side*.502],.25,.78);
    }
    line([-1.094,-.08,.22*side],[-1.039,-.055,.42*side],1.4,1.05,.011);
    line([1.101,-.06,.08*side],[1.09,-.065,.42*side],.98,.83,.009);
  }
  for(const x of [-1.1,1.092]) {
    part(4,()=>{
      const z=between(-.426,.426),y=between(-.27,x<0?-.134:-.043);
      return [x,y,z,.27];
    });
    for(const y of [-.152,-.278])line([x,y,-.42],[x,y,.42],1,.82);
  }
  const coupe=build();
  // Sculpted code brackets. Two flat luminous faces joined by a darker metal strip.
  function ribbon(a,b,w,depth) {
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    const at=(t,s,z)=>[lerp(a[0],b[0],t)-dy*w*s/length,lerp(a[1],b[1],t)+dx*w*s/length,z*depth];
    part(12*length,()=>[...at(random(),between(-1,1),random()<.58?1:-1),between(.19,.46)]);
    for(const side of [-1,1]){
      part(4*length,()=>[...at(random(),side,between(-1,1)),between(.13,.25)]);
      for(const z of [-1,1])line(at(0,side,z),at(1,side,z),.84*length,.82,.008);
      const t=side>0?1:0;
      line(at(t,-1,1),at(t,1,1),.23,.77);
      part(.85,()=>[...at(t,between(-1,1),between(-1,1)),.38]);
    }
  }
  for(const sign of [-1,1]){
    for(const y of [-.396,.396])ribbon([sign*.47,y],[sign*.938,0],.089,.134);
  }
  ribbon([-.205,-.713],[.205,.713],.082,.175);
  const code=build();

  // A two-masted ship. The hull narrows both towards the keel and the prow.
  const hull=(u,v,s)=>{
    const beam=.311*Math.pow(max(0,1-u*u),.62)*(1-.32*u);
    return [.95*u*(.83+.17*v),-.606+.319*v+(.125+.04*u)*u*u,beam*s*(.21+.79*Math.sqrt(v))];
  };
  for(const side of [-1,1]){
    part(9,()=>[...hull(between(-1,1),random(),side),between(.18,.48)]);
    for(const v of [.18,.52,.9,1,1.16])part(1.25,()=>[...hull(between(-1,1),v,side),v===1?.83:.51]);
    for(let j=-5;j<=5;j++){
      const [x,y,z]=hull(j/6,.68,side);
      part(.32,()=>{const t=random()*tau;return [x+.029*cos(t),y+.029*sin(t),z,.79]});
      line(hull(j/6,1,side),hull(j/6,1.16,side),.075);
    }
    line([-.27,.841,0],hull(-.96,1,side),.44,.59);
    line([.31,.611,0],hull(.94,1,side),.34,.57);
    for(const x of [-.27,.31])line([x,.48,0],hull(x,1,side),.34,.46);
  }
  part(4,()=>[...hull(between(-1,1),1,between(-1,1)),.32]);
  line([.7,-.245,0],[1.105,.015,0],.74,.81,.01);
  line([.31,.61,0],[1.105,.015,0],.35,.65);
  for(const [x,top,w] of [[-.27,.856,.638],[.31,.62,.48]]){
    line([x,-.336,0],[x,top,0],1.46,.79,.016);
    for(const tier of [0,1]){
      const y0=tier?top*.44:-.17,y1=tier?top-.14:top*.44-.043;
      const width=tier?w*.77:w;
      // The yards are angled to catch the wind. Curved hems follow the billow.
      const cloth=(u,v)=>{
        const billow=sin(v*PI),belly=1-u*u,span=u*width*(.51-.1*v);
        return [x+span+.086*billow,lerp(y0,y1,v)+.058*belly*(1-v),-.48*span+.184*billow+.058*belly];
      };
      part(11*width*(y1-y0)*4,()=>[...cloth(between(-1,1),random()),between(.25,.55)]);
      for(const sign of [-1,1]){
        part(.51,()=>[...cloth(sign,random()),.73]);
        part(.57,()=>[...cloth(between(-1,1),sign>0?1:0),.82]);
      }
      line(cloth(-1.15,1),cloth(1.15,1),.68,.78,.009);
    }
  }
  part(2.4,()=>{
    const u=random();
    return [-.27-.32*u,.807+.095*between(-1,1)*(1-.65*u),.044*sin(7*u),.76];
  });
  part(3.2,()=>{
    const y=random(),t=random();
    return [.35+t*.62*(1-y)+.045*sin(y*PI),-.113+.60*y+.084*t,.15*sin(t*PI)*(1-y),.47];
  });
  // Broken wave crests are animated separately from the rigid hull.
  part(11,()=>{
    const x=between(-1.14,1.14),z=between(-.53,.53);
    return [x,-.618+.035*sin(11*x+7*z),z,-between(.09,.62)*(1-x*x*.72)];
  });
  const ship=build();

  // An envelope with folded seams and a raised warning seal.
  function rectangle(x0,x1,y0,y1,z){
    return [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[x0,y0,z]];
  }
  for(const z of [-.112,.112]){
    path(rectangle(-.91,.91,-.542,.542,z),2.5,.92,.013);
    part(23,()=>[between(-.91,.91),between(-.542,.542),z,between(.12,.29)]);
  }
  for(const x of [-.91,.91]){
    for(const y of [-.542,.542])line([x,y,-.112],[x,y,.112],.54,.87);
    part(2.3,()=>[x,between(-.542,.542),between(-.112,.112),.34]);
    line([x,-.542,.116],[x*.36,.036,.145],1.95,.79,.011);
    line([x,.542,.116],[0,-.137,.18],3,.95,.013);
  }
  part(8,()=>{
    const t=sqrt(random());
    return [.91*between(-1,1)*t,lerp(-.137,.542,t),lerp(.18,.116,t),.29];
  });
  const seal=(r,t,z)=>[.648+r*cos(t),-.278+r*sin(t),z];
  for(const z of [.258,.352])part(3.8,()=>[...seal(.32,random()*tau,z),.84]);
  part(6,()=>[...seal(.32,random()*tau,between(.258,.352)),.39]);
  part(4,()=>[...seal(.32*sqrt(random()),random()*tau,.35),.12]);
  line([.648,-.111,.384],[.648,-.306,.384],3.7,1.02,.049);
  line([.648,-.399,.384],[.648,-.421,.384],1.15,1.1,.048);
  const mail=build();
  const randoms = field(()=>[random(),random(),random(),random()]);
  return {shapes:[knot,globe,satellite,coupe,code,ship,mail], randoms};
}
