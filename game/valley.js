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
  {id:'tide',x:-38,z:23,sx:-30,sz:4,en:'Tide Archive',zh:'潮汐秘藏',tone:0x83f7da,roman:'II'},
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
const scenery=new Geometry();
function valleyFloor(){
  const grass=rgb(0xa6b463),green=rgb(0x728e58),beach=rgb(0xe8c88e),path=rgb(0xcba578);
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
    scenery.tri(a,b,c,scaleColor(col,range(.95,1.04)));
  }
  for(let j=0;j<82;j++)for(let i=0;i<82;i++){
    const a=vertices[j][i],b=vertices[j][i+1],c=vertices[j+1][i+1],d=vertices[j+1][i];
    facet(a,d,b);facet(b,d,c);
  }
  for(let x=-29;x<40;x+=2)for(let z=-29;z<42;z+=2){
    const y=lakeLevel,depth=clamp((y-ground(x+1,z+1))/5,0,1);
    const col=mixColor(rgb(0x64c7ad),rgb(0x267d84),depth);
    scenery.quad([x,y,z],[x,y,z+2],[x+2,y,z+2],[x+2,y,z],col,2);
  }
}
function mountainRange(){
  for(let band=0;band<2;band++){
    const rings=[],count=127;
    for(let i=0;i<count;i++){
      const angle=i*TAU/count,r=(band?143:101)+range(-6,6);
      const peak=14+12*Math.sin(angle*7.0+band)**2+10*Math.cos(angle*13)**4+range(-4,5)+band*12;
      rings.push([0,.35,.67,.82,1].map((f,j)=>{
        const rr=r+f*(band?33:24)+range(-3,3),a=angle+(j%2)*.008;
        return [Math.sin(a)*rr,-6+peak*f,Math.cos(a)*rr];
      }));
    }
    for(let i=0;i<count;i++)for(let j=0;j<4;j++){
      const a=rings[i],b=rings[(i+1)%count];
      const colors=[0x627a79,0x758881,0x8a9391,0xc4bda7];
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
  obstacles.push([x,z,h*.054]);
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
    if(i%13===0){const cc=rgb(i%26?0xffdfa2:0xe98452);
      scenery.tri([x-.14,y+h-.12,z],[x+.18,y+h-.12,z],[x+.04,y+h+.19,z],cc,1);}
  }
  for(let i=0;i<430;i++){
    const x=range(-71,71),z=range(-71,71),y=ground(x,z);
    if(trailDistance(x,z)<2.8||sites.some(s=>Math.hypot(s.x-x,s.z-z)<6))continue;
    const w=range(.28,1.5);
    scenery.tube(x,y-.3,z,w,w*.8,w*.8,w*.62,w*.61,scaleColor(palette.stone,range(.69,1.1)),5,rand()*6,.14);
    if(w>.8)obstacles.push([x,z,w*.73]);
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
    scenery.tube(x,y-.5,z,4.5,4.5,.65,4.3,4.3,palette.rock,10);
    scenery.tube(x,y+.15,z,3.6,3.6,.32,3.45,3.45,palette.lip,10);
    for(let i=0;i<5;i++){
      const a=(i-2)*.48,px=x+Math.sin(a)*3.2,pz=z+Math.cos(a)*3.2,h=4.3-Math.abs(i-2)*.9;
      scenery.block(px,y+.42,pz,.86,h,1.03,palette.rock,a);
      scenery.block(px,y+h-.3,pz,1.04,.28,1.18,palette.gold,a);
      scenery.block(px,y+h+.15,pz,.64,.78,.84,palette.stone,a);
      obstacles.push([px,pz,.67]);
    }
    scenery.tube(x,y+.43,z,1.13,1.13,.95,.72,.72,palette.dark,6);
    scenery.tube(x,y+1.38,z,.75,.75,.13,.75,.75,color,6);
    banner(x-4,y,z,4.5,.2);
  }
  route.forEach(([x,z],i)=>{if(i%2===0)banner(x+2.9,ground(x+2.9,z),z,3.5,1);});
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
function horizonGate(){
  const {x,z}=gate,y=ground(x,z);
  for(let i=0;i<4;i++)scenery.block(x,y-.7+i*.45,z+(i-2)*.55,17-i*1.7,.48,9-i*1.4,palette.stone);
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
valleyFloor();mountainRange();vegetation();waystones();horizonGate();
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
 portalLight.tri([0,0,.1],[7.55*Math.cos(a),7.55*Math.sin(a),.1],[7.55*Math.cos(b),7.55*Math.sin(b),.1],mixColor(rgb(0x285b76),rgb(0x5cb7b5),.5+.5*Math.sin(a*3)),-1);}
const portalMesh=portalLight.upload();
const motes=new Geometry();
for(let i=0;i<420;i++){const x=range(-58,58),z=range(-53,55),y=ground(x,z)+range(.6,5);
 motes.tri([x-.055,y,z],[x+.055,y,z],[x,y+.17,z],rgb(0xffdb85),3);}
const moteMesh=motes.upload();

