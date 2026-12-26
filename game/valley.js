'use strict';
const groundLimit=73, lakeLevel=-2.1;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let seed=742911;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
const range=(a,b)=>a+rand()*(b-a);
const hill=(x,z,cx,cz,wx,wz)=>Math.exp(-(((x-cx)/wx)**2+((z-cz)/wz)**2));
function ground(x,z){
  return 2+.9*Math.sin(x*.088+z*.07)+.7*Math.cos(z*.148)-9*hill(x,z,6,7,22,24)
    +6*hill(x,z,-3,-48,20,16)+9*hill(x,z,-44,24,15,32)+6*hill(x,z,49,42,17,22)
    +3*hill(x,z,0,46,16,12)+.22*Math.sin(x*.34)*Math.cos(z*.31);
}
const sites=[
  {id:'ember',x:-26,z:-18,sx:-12,sz:-31,en:'Ember Cairn',zh:'余烬石冢',tone:0xffae50,roman:'I'},
  {id:'tide',x:-38,z:23,sx:-2,sz:6,en:'Tide Archive',zh:'潮汐秘藏',tone:0x83f7da,roman:'II'},
  {id:'wind',x:33,z:23,sx:35,sz:6,en:'Wind Spire',zh:'风之尖塔',tone:0xffb9d9,roman:'III'}
];
const gate={x:4,z:40};
const route=[[0,-43],[-12,-31],[-26,-18],[-30,4],[-38,23],[-23,37],[4,40],[22,36],[33,23],[35,6],[27,-15],[9,-34],[0,-43]];
function trailDistance(x,z){
  let d=1000;
  for(let i=1;i<route.length;i++){
    const [a,b]=route[i-1],[c,e]=route[i],dx=c-a,dz=e-b;
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
  }return d;
}
const palette={rock:rgb(0x355255),dark:rgb(0x263c43),stone:rgb(0x627576),lip:rgb(0xbcb489),gold:rgb(0xe4ac5f),fire:rgb(0xff693b)};
const obstacles=[];
const crossings=[];
// A small baked ground-shadow texture keeps every tree grounded without per-frame shadow passes.
const shadowSheet=document.createElement('canvas');
shadowSheet.width=shadowSheet.height=512;
const ink=shadowSheet.getContext('2d');ink.fillStyle='white';ink.fillRect(0,0,512,512);
function castShade(x,z,rx,rz,opacity=.65){
 const k=512/164;
 ink.save();ink.translate((x+82)*k,(z+82)*k);ink.rotate(-.43);ink.scale(rx*k,rz*k);
 const gradient=ink.createRadialGradient(0,0,.12,0,0,1);gradient.addColorStop(0,'rgba(0,0,0,'+opacity+')');gradient.addColorStop(.72,'rgba(0,0,0,'+opacity*.78+')');gradient.addColorStop(1,'transparent');
 ink.fillStyle=gradient;ink.fillRect(-1,-1,2,2);ink.restore();
}
const scenery=new Geometry();
function valleyFloor(){
  const grass=rgb(0xafb163),green=rgb(0x688752),beach=rgb(0xe8c88e),path=rgb(0xcba578);
  const vertices=[];
  for(let j=0;j<=82;j++){vertices[j]=[];for(let i=0;i<=82;i++){
    const x=(i-41)*2+range(-.38,.38),z=(j-41)*2+range(-.38,.38);
    vertices[j][i]=[x,ground(x,z),z];
  }}
  function facet(a,b,c){
    const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3,y=ground(x,z);
    let col=mixColor(green,grass,clamp(.58+.28*Math.sin(x*.18+z*.11)+.18*Math.sin(z*.34),0,1));
    col=mixColor(col,beach,clamp((lakeLevel+1.4-y)*.65,0,1));
    col=mixColor(col,path,clamp((2.8-trailDistance(x,z))*.7,0,1));
    scenery.tri(a,b,c,scaleColor(col,range(.94,1.035)),4);
  }
  for(let j=0;j<82;j++)for(let i=0;i<82;i++){
    const a=vertices[j][i],b=vertices[j][i+1],c=vertices[j+1][i+1],d=vertices[j+1][i];
    facet(a,d,b);facet(b,d,c);
  }
  for(let x=-29;x<40;x+=2)for(let z=-29;z<42;z+=2){
    const y=lakeLevel,depth=clamp((y-ground(x+1,z+1))/5,0,1);
    const col=mixColor(rgb(0x70c6a4),rgb(0x176778),depth);
    scenery.quad([x,y,z],[x,y,z+2],[x+2,y,z+2],[x+2,y,z],col,2);
  }
}
function mountainRange(){
  for(let band=0;band<2;band++){
    const rings=[],count=127;
    for(let i=0;i<count;i++){
      const angle=i*TAU/count,r=(band?143:101)+range(-6,6);
      const crown=band?21*Math.exp(-((Math.sin(angle+.14)*4.4)**2))*Math.max(0,Math.cos(angle))*Math.cos(angle*15)**2:0;
      const peak=14+12*Math.sin(angle*7.0+band)**2+10*Math.cos(angle*13)**4+range(-4,5)+band*12+crown;
      rings.push([0,.35,.67,.82,1].map((f,j)=>{
        const rr=r+f*(band?33:24)+range(-3,3),a=angle+(j%2)*.008;
        return [Math.sin(a)*rr,-6+peak*f,Math.cos(a)*rr];
      }));
    }
    for(let i=0;i<count;i++)for(let j=0;j<4;j++){
      const a=rings[i],b=rings[(i+1)%count];
      const colors=[0x476674,0x657988,0x8b9197,0xc2b7ae];
      const c=rgb(j===3&&a[4][1]>32?0xf2daca:colors[j]);
      scenery.tri(a[j],a[j+1],b[j],scaleColor(c,range(.83,1.04)));
      scenery.tri(b[j],a[j+1],b[j+1],scaleColor(c,range(.85,1.12)));
    }
  }
}
function tree(x,z,h,pine=false){
  const y=ground(x,z),a=range(0,TAU),w=h*.30;
  scenery.tube(x,y-.25,z,h*.047,h*.05,h*.77,h*.025,h*.025,rgb(0x614c40),5,a,.22);
  if(pine){
    for(let i=0;i<3;i++)scenery.tube(x,y+h*(.16+i*.21),z,w*(1-i*.21),w*(1-i*.21),h*(.47-i*.035),.03,.03,rgb(i?0x45766c:0x315f5d),7,a+i);
  }else{
    const col=rgb(rand()<.5?0xe89640:0xc56837);
    for(let i=0;i<4;i++){
      const dx=i?.56*w*Math.cos(a+i*2):0,dz=i?.56*w*Math.sin(a+i*2):0;
      const yy=y+h*(i?.63:.82),ww=w*(i?.81:.87);
      scenery.tube(x+dx,yy-h*.17,z+dz,ww*.38,ww*.44,h*.14,ww,ww*.92,scaleColor(col,.88),6,a+i);
      scenery.tube(x+dx,yy-h*.03,z+dz,ww,ww*.92,h*.19,ww*.30,ww*.33,scaleColor(col,1.12),6,a+i);
    }
  }
  obstacles.push([x,z,h*.054]);castShade(x+h*.17,z+h*.23,w*1.05,h*.71);
}
function vegetation(){
  for(let i=0;i<660;i++){
    let x=range(-72,72),z=range(-72,72);
    if(ground(x,z)<lakeLevel+.6||trailDistance(x,z)<4.3||Math.hypot(x,z+41)<10||Math.hypot(x-gate.x,z-gate.z)<14||sites.some(s=>Math.hypot(s.x-x,s.z-z)<8||Math.hypot(s.sx-x,s.sz-z)<5))continue;
    const forest=(x>40||x<-43||z>50);
    if(!forest&&rand()>.15)continue;
    tree(x,z,range(3,forest?10:6),forest&&rand()<.86);
  }
  for(let i=0;i<14000;i++){
    const x=range(-72,72),z=range(-72,72),y=ground(x,z),d=trailDistance(x,z);
    if(y<lakeLevel+.2||d<1.7)continue;
    const h=range(.23,.78),w=h*.16,c=rgb(rand()<.30?0xcacd75:0x77954f);
    scenery.tri([x-w,y-.12,z],[x+w,y-.12,z+.03],[x+.18,y+h,z+.04],c,1);
    if(i%3===0){
      scenery.tri([x-.11,y-.09,z],[x-.02,y-.08,z-.04],[x-.20,y+h*.71,z+.08],scaleColor(c,1.13),1);
      scenery.tri([x+.09,y-.09,z],[x+.17,y-.08,z+.08],[x+.38,y+h*.60,z+.03],scaleColor(c,1.08),1);
    }
    if(i%13===0){const cc=rgb(i%26?0xffdfa2:0xe98452);
      const fx=x+.16,fy=y+h-.04;
      for(let k=0;k<4;k++){
        const a=k*TAU/4,dx=Math.cos(a),dz=Math.sin(a);
        scenery.tri([fx,fy,z],[fx+.1*dx-.045*dz,fy+.06,z+.1*dz+.045*dx],[fx+.16*dx,fy+.08,z+.16*dz],cc,1);
      }}
  }
  for(let i=0;i<430;i++){
    const x=range(-71,71),z=range(-71,71),y=ground(x,z);
    if(trailDistance(x,z)<2.8||sites.some(s=>Math.hypot(s.x-x,s.z-z)<6))continue;
    const w=range(.28,1.5);
    scenery.tube(x,y-.3,z,w,w*.8,w*.8,w*.62,w*.61,scaleColor(palette.stone,range(.69,1.1)),5,rand()*6,.14);
    castShade(x+w*.28,z+w*.13,w*1.35,w*.91,.72);if(w>.8)obstacles.push([x,z,w*.73]);
  }
}
function banner(x,y,z,h,angle=0){
  scenery.tube(x,y,z,.09,.09,h,.07,.07,palette.dark,5);
  const p=(u,v)=>[x+Math.cos(angle)*u,y+v,z+Math.sin(angle)*u+.10*u*u];
  scenery.quad(p(0,h-.1),p(2,h-.25),p(1.75,h-1.2),p(0,h-1.1),palette.fire,.75);
  scenery.tri(p(0,h-1.05),p(1.75,h-1.18),p(1.37,h-2),palette.fire,.75);
  scenery.quad(p(.28,h-.14),p(.44,h-.15),p(.44,h-1.07),p(.28,h-1.06),palette.lip,.75);
}
function waystones(){
  for(const s of sites){
    const {x,z}=s,y=ground(x,z),color=rgb(s.tone);
    for(let j=0;j<20;j++){
      const a=j*TAU/20,b=(j+1)*TAU/20;
      const edge=(angle,r,top)=>{const px=x+r*Math.cos(angle),pz=z+r*Math.sin(angle);return [px,top?y+.42:ground(px,pz)-.10,pz];};
      scenery.quad(edge(a,6.1,false),edge(a,3.55,true),edge(b,3.55,true),edge(b,6.1,false),scaleColor(palette.stone,j%2?.94:1.03));
    }
    scenery.tube(x,y-2.4,z,3.6,3.6,2.6,3.55,3.55,palette.rock,10);
    scenery.tube(x,y+.15,z,3.6,3.6,.32,3.45,3.45,palette.lip,10);
    for(let i=0;i<5;i++){
      const a=(i-2)*.48,px=x+Math.sin(a)*3.2,pz=z+Math.cos(a)*3.2,h=4.3-Math.abs(i-2)*.9;
      scenery.block(px,y+.42,pz,.86,h,1.03,palette.rock,a);
      scenery.block(px,y+h-.3,pz,1.04,.28,1.18,palette.gold,a);
      scenery.block(px,y+h+.15,pz,.64,.78,.84,palette.stone,a);
      obstacles.push([px,pz,.67]);
    }
    scenery.tube(x,y+.43,z,1.13,1.13,.95,.72,.72,palette.dark,6);obstacles.push([x,z,.82]);
    scenery.tube(x,y+1.38,z,.75,.75,.13,.75,.75,color,6);
    banner(x-4,y,z,4.5,.2);
  }
  route.forEach(([x,z],i)=>{if(i%2===0&&i>0&&i<route.length-1)banner(x+2.9,ground(x+2.9,z),z,3.5,1);});
}
function ring(g,x,y,z,r,thick,depth,n,c,start=0,end=n){
  for(let i=start;i<end;i++){
    const a=i*TAU/n+.008,b=(i+1)*TAU/n-.008;
    const p=(t,rr,d)=>[x+Math.cos(t)*rr,y+Math.sin(t)*rr,z+d];
    const front=scaleColor(c,.87+.15*Math.sin(i*2)**2);
    g.quad(p(a,r,-depth),p(b,r,-depth),p(b,r-thick,-depth),p(a,r-thick,-depth),front);
    g.quad(p(a,r,depth),p(b,r,depth),p(b,r-thick,depth),p(a,r-thick,depth),front);
    g.quad(p(a,r,-depth),p(a,r,depth),p(b,r,depth),p(b,r,-depth),c);
    g.quad(p(a,r-thick,-depth),p(b,r-thick,-depth),p(b,r-thick,depth),p(a,r-thick,depth),palette.gold);
    g.quad(p(a,r,-depth),p(a,r-thick,-depth),p(a,r-thick,depth),p(a,r,depth),palette.dark);
  }
}
function gateSteps(){
 const x=gate.x,z=gate.z,y=ground(x,z),steps=[];
 steps.push({z:z+.7,top:y+1.1,w:17.2,d:6.4});
 for(let j=0;j<8;j++){
   const pz=z-3.1-j*.80;
   const target=ground(x,z-9.1)+.15;
   steps.push({z:pz,top:(y+1.1)+(target-(y+1.1))*(j+1)/8,w:8.3-j*.26,d:.84});
 }
 return steps;
}
const stairSurfaces=gateSteps();
function horizonGate(){
  const {x,z}=gate,y=ground(x,z);
  // Embed masonry in the slope. Walking and rendering share the same stair elevations.
  for(const step of stairSurfaces){
    scenery.block(x,step.top-5.5,step.z,step.w,5.5,step.d,palette.rock);
    scenery.block(x,step.top-.16,step.z,step.w+.08,.16,step.d+.08,palette.stone);
  }
  for(const side of [-1,1])for(let j=0;j<5;j++){
    const px=x+side*(4.5-j*.15),pz=z-4-j*1.3,py=ground(px,pz);
    scenery.block(px,py-.3,pz,.53,1.1,.65,palette.rock);
    scenery.block(px,py+.8,pz,.6,.13,.72,palette.gold);
  }
  ring(scenery,x,y+10,z,9.3,1.28,.85,32,palette.rock);
  ring(scenery,x,y+10,z-.9,8.7,.18,.04,32,palette.gold);
  ring(scenery,x,y+10,z,10.3,.37,.35,32,palette.lip,1,15);
  for(const side of [-1,1]){
    const px=x+side*8.5;
    scenery.tube(px,y,z,2.4,2.0,7.6,1.12,1.13,palette.rock,4,.78);
    scenery.tube(px,y+7.6,z,1.2,1.2,1.5,.05,.05,palette.gold,4,.78);
    obstacles.push([px,z,1.5]);banner(px+side*2.7,y,z,6,.2);
  }
  // Broken colonnade on the ridge opposite the water.
  for(let i=0;i<7;i++){
    const px=-14+i*4,pz=52+Math.sin(i*.6)*4,py=ground(px,pz),h=4+Math.sin(i*4)*1.8;
    scenery.block(px,py-.3,pz,1.5,h,1.7,palette.stone);
    scenery.block(px,py+h-.4,pz,2,.45,2,palette.lip);obstacles.push([px,pz,1]);
    if(i%3===0)scenery.block(px+1.9,py+h,pz,5.6,.95,1.8,palette.rock);
  }
}
function drownedCauseway(){
 const z=6,y=lakeLevel;
 const bridgeStone=rgb(0x52696b),cap=rgb(0xd3bf91);
 function deck(x,w,top,d=2.65){
   scenery.block(x,top-.36,z,w,.36,d,bridgeStone);
   scenery.block(x,top-.09,z,w+.05,.09,d+.08,cap);
   crossings.push({x,z,w,d,top});
 }
 // A surviving series of barrel arches ends at a gap. The lowered blocks
 // beside its last span offer another way up from the lake.
 for(const x of [-17,-12.8,-8.6]){
   const by=y+.38;
   for(const dx of [-1.9,1.9])scenery.block(x+dx,y-2,z,.64,2.58,2.4,bridgeStone);
   ring(scenery,x,by,z,2.14,.52,1.16,18,bridgeStone,0,9);
   deck(x,4.24,y+2.57);
   for(const side of [-1,1])scenery.block(x-1.85,y+2.58,z+side*1.18,.43,.52,.37,cap);
 }
 for(const [x,w,top] of [[-5.65,1.1,y+2.36],[-2.25,2.7,y+2.31]]){
   scenery.tube(x,y-2.8,z,w*.48,1.2,top-y+2.8,w*.44,1.1,bridgeStone,6,.11);
   deck(x,w,top);
 }
 for(let j=0;j<5;j++){
   const x=-21.2+j*.6,top=Math.max(ground(x,z)+.09,y+1.35+j*.24);deck(x,.64,top,2.62);
 }
 for(const [px,pz,top] of [[-2.3,2.2,y-.36],[-2.3,3.55,y+.30],[-2.3,4.55,y+1.02]]){
   scenery.tube(px,y-2,pz,1.05,.7,top-y+2,.88,.65,bridgeStone,6);
   crossings.push({x:px,z:pz,w:1.52,d:1.10,top});
 }
}
function windPedestal(){
 const s=sites[2],base=ground(s.sx,s.sz);
 for(let j=0;j<3;j++){
   const z=s.sz-(2-j)*1.04,w=1.68+j*.44,top=base+.41+j*.66;
   scenery.block(s.sx,top-2.8,z,w,2.8,1.15,palette.rock);
   scenery.block(s.sx,top-.12,z,w+.06,.12,1.18,palette.lip);
   crossings.push({x:s.sx,z,w,d:1.18,top});
 }
}
function heritageDetails(){
 // The red fire bowl, arched archive and wind-hung vanes give each shrine its own silhouette.
 const ember=sites[0],ey=ground(ember.x,ember.z);
 for(const dx of [-4.7,4.7]){
   const x=ember.x+dx,z=ember.z+1.1;
   scenery.tube(x,ey-.3,z,1.35,1.35,1.6,.87,.87,palette.dark,6);
   scenery.tube(x,ey+1.3,z,.84,.84,.68,1.45,1.45,palette.gold,6);
   scenery.tube(x,ey+1.99,z,1.21,1.21,.12,1.07,1.07,palette.fire,6);
   obstacles.push([x,z,1]);castShade(x+.45,z+.6,1.8,2.3);
 }
 const tide=sites[1],ty=ground(tide.x,tide.z);
 for(const dx of [-5.0,5.0]){
   const x=tide.x+dx,z=tide.z+2.4;
   scenery.tube(x,ty-.6,z,1.25,1.35,7.2,.75,.8,palette.stone,6);
   scenery.tube(x,ty+5.9,z,.94,1.0,.35,1.0,1.06,palette.gold,6);
   obstacles.push([x,z,1]);castShade(x+1,z+1.5,1.9,4.5);
 }
 ring(scenery,tide.x,ty+6.3,tide.z+2.4,5.45,.72,.64,24,palette.stone,0,12);
 ring(scenery,tide.x,ty+6.3,tide.z+1.72,5.18,.14,.05,24,palette.gold,0,12);
 const wind=sites[2],wy=ground(wind.x,wind.z);
 for(const [dx,dz,h] of [[4.1,1.2,10.5],[-4.4,2.3,7.5],[-4.7,-2,5.3]]){
   const x=wind.x+dx,z=wind.z+dz;
   scenery.tube(x,wy-.4,z,.96,.96,h,.29,.29,palette.dark,4,.75);
   scenery.block(x,wy+h-1.2,z,3.4,.20,.22,palette.gold);
   for(let j=-1;j<=1;j++){
     const px=x+j*1.08,py=wy+h-1.12+j*.1;
     scenery.quad([px-.28,py,z],[px+.27,py,z],[px+.32,py-1.8,z+.29],[px-.18,py-2.2,z+.24],rgb(0xdd754b),.6);
   }
   obstacles.push([x,z,.75]);castShade(x+1,z+1.7,1.8,4.3);
 }
 for(const s of sites)castShade(s.x+1,s.z+1,4.8,5.8,.60);
}
valleyFloor();mountainRange();vegetation();waystones();horizonGate();heritageDetails();drownedCauseway();windPedestal();
const shadowTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,shadowSheet);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);

const worldMesh=scenery.upload();scenery.data.length=0;
function diamond(g,y,r,h,color){
  for(let i=0;i<6;i++){
    const p=a=>[r*Math.cos(a),y,r*Math.sin(a)];
    const a=p(i*TAU/6),b=p((i+1)*TAU/6);
    g.tri(a,b,[0,y+h,0],scaleColor(color,.72+.25*Math.cos(i)), -1);
    g.tri(a,[0,y-h*.75,0],b,scaleColor(color,.60+.30*Math.sin(i)), -1);
  }
}
const shards=sites.map(s=>{const g=new Geometry();diamond(g,0,.67,1.18,rgb(s.tone));ring(g,0,0,0,1.34,.065,.035,18,palette.gold);return g.upload();});
const portalLight=new Geometry();
ring(portalLight,0,0,0,7.85,.26,.08,48,rgb(0x98ffe8));
for(let i=0;i<48;i++){const a=i*TAU/48,b=(i+1)*TAU/48;
 portalLight.tri([0,0,.1],[7.55*Math.cos(a),7.55*Math.sin(a),.1],[7.55*Math.cos(b),7.55*Math.sin(b),.1],mixColor(rgb(0x285b76),rgb(0x5cb7b5),.5+.5*Math.sin(a*3)),-2);}
const portalMesh=portalLight.upload();
const motes=new Geometry();
for(let i=0;i<420;i++){const x=range(-58,58),z=range(-53,55),y=ground(x,z)+range(.6,5);
 motes.tri([x-.055,y,z],[x+.055,y,z],[x,y+.17,z],rgb(0xffdb85),3);}
const moteMesh=motes.upload();
const birds=new Geometry();
for(let i=0;i<12;i++){
 const wing=i%2?.48:.35,ox=i*.94,oy=Math.sin(i*1.65)*.64,oz=Math.abs(i-6)*.86;
 birds.tri([ox,oy,oz],[ox-wing,oy+.18,oz-.15],[ox+.04,oy-.04,oz+.19],palette.dark);
 birds.tri([ox,oy,oz],[ox+wing,oy+.13,oz-.17],[ox+.04,oy-.04,oz+.19],palette.dark);
}
const flock=birds.upload();
