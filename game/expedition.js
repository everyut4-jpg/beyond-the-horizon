'use strict';
const $=id=>document.getElementById(id), keyStore='oriel-expedition-v1';
const blank=()=>({x:0,z:-43,held:[false,false,false],lit:[false,false,false],won:false});
let player=blank(),lang='en',hasSave=false;
try{
 lang=localStorage.getItem('oriel-language')==='zh'?'zh':'en';
 const s=JSON.parse(localStorage.getItem(keyStore));
 if(s&&Number.isFinite(s.x)&&Number.isFinite(s.z)&&Math.abs(s.x)<=groundLimit&&Math.abs(s.z)<=groundLimit&&[s.held,s.lit].every(a=>Array.isArray(a)&&a.length===3&&a.every(v=>typeof v==='boolean'))){
   player=s;hasSave=true;
 }
}catch{}
function local(en,zh){return lang==='zh'?zh:en;}
function save(){try{localStorage.setItem(keyStore,JSON.stringify(player));hasSave=true;}catch{}}
let mode='menu',yaw=-.01,pitch=-.105,zoom=6.7,playerY=ground(player.x,player.z),velocity=0,grounded=true;
let facing=0,stride=0,speed=0,time=0,last=0,mapTick=0,saveTick=0,noticeUntil=0;
let camera=[0,0,0],cameraReady=false,viewYaw=0,viewPitch=0;
const keys=new Set();let drag=null;
function wearable(){
 const g=new Geometry(),hood=rgb(0xac392d),cloth=rgb(0xc64d30),dark=rgb(0x293940),trim=rgb(0xffc16c);
 g.tube(0,.68,0,.27,.21,.62,.31,.22,dark,7);
 g.tube(0,.62,-.035,.43,.30,.94,.21,.19,cloth,8,.18,0,.22);
 g.tube(0,.60,-.035,.44,.31,.075,.43,.30,trim,8,.18);
 g.tube(0,1.48,0,.225,.20,.30,.29,.23,hood,7);
 g.tube(0,1.78,0,.29,.23,.27,.07,.09,cloth,7,0,-.025);
 g.block(0,1.57,.202,.24,.15,.025,dark);
 g.quad([-.24,1.43,-.15],[.12,1.49,-.20],[.24,1.38,-.17],[-.13,1.29,-.24],trim);
 g.tri([-.13,1.26,-.22],[.13,1.26,-.22],[0,1.03,-.29],trim);
 g.quad([-.20,1.46,-.12],[-.04,1.47,-.21],[-.19,1.21,-.71],[-.37,1.26,-.68],cloth,.8);
 g.tri([-.37,1.26,-.68],[-.19,1.21,-.71],[-.49,1.24,-1.08],trim,.95);
 return g.upload();
}
const walker=wearable(),bootBuilder=new Geometry();
bootBuilder.block(0,.12,0,.16,.55,.17,rgb(0x463735));bootBuilder.block(0,0,.05,.19,.19,.32,rgb(0x28343b));
const boot=bootBuilder.upload(),shadeBuilder=new Geometry();
shadeBuilder.tube(0,0,0,.60,.37,.01,.60,.37,rgb(0x6e754e),12);
const shadow=shadeBuilder.upload(),litBeacons=sites.map(s=>{
 const g=new Geometry(),color=rgb(s.tone);diamond(g,3.1,.55,.94,color);ring(g,0,3.1,0,1.33,.09,.06,18,color);return g.upload();
});
const memories=[
 ['The cairn remembers the last firekeeper.','石冢犹记最后的守火人。'],
 ['The archive remembers a valley beneath the waves.','秘藏犹记被潮水覆盖的山谷。'],
 ['The spire remembers the first traveller.','尖塔犹记最初的旅人。']
];
function target(){
 for(let i=0;i<3;i++)if(!player.lit[i]){
   const s=sites[i];return player.held[i]?{x:s.x,z:s.z,i,kind:'shrine'}:{x:s.sx,z:s.sz,i,kind:'shard'};
 }
 return {...gate,kind:'gate',i:-1};
}
function nearby(){
 for(let i=0;i<3;i++){
   const s=sites[i];
   if(!player.held[i]&&Math.hypot(player.x-s.sx,player.z-s.sz)<3.1)return {kind:'shard',i};
   if(Math.hypot(player.x-s.x,player.z-s.z)<4.1)return {kind:'shrine',i};
 }
 if(Math.hypot(player.x-gate.x,player.z-gate.z)<6)return {kind:'gate',i:-1};
 return null;
}
function announce(text){$('notice').textContent=text;noticeUntil=time+3.6;$('notice').classList.add('show');}
function actionText(a){
 if(a.kind==='shard')return local('Gather light fragment','拾取能量碎片');
 if(a.kind==='gate')return player.lit.every(Boolean)?local('Cross the horizon','穿过地平线之门'):local('Read the gate','查看古门');
 if(player.lit[a.i])return local('Recall the echo','聆听回响');
 return player.held[a.i]?local('Awaken shrine','激活圣所'):local('Read the inscription','阅读铭文');
}
function interact(){
 if(mode!=='play')return;
 const a=nearby();if(!a)return;
 if(a.kind==='shard'){player.held[a.i]=true;announce(local('Light gathered. Carry it to ','拾得微光，前往')+sites[a.i][lang]);}
 if(a.kind==='shrine'){
   if(player.held[a.i]){player.lit[a.i]=true;announce(local(...memories[a.i]));}
   else announce(local('An empty socket waits for the nearby fragment.','空置的凹槽等待着附近的碎片。'));
 }
 if(a.kind==='gate'){
   if(player.lit.every(Boolean)){player.won=true;setMode('ending');}
   else announce(local('Three shrines must sing before the gate can open.','三座圣所齐鸣，古门方能开启。'));
 }
 save();refresh();
}
function switchLanguage(){
 lang=lang==='en'?'zh':'en';try{localStorage.setItem('oriel-language',lang);}catch{}refresh();
}
function start(){
 playerY=walkHeight(player.x,player.z);velocity=0;grounded=true;setMode('play');save();
}
function setMode(next){
 mode=next;keys.clear();drag=null;speed=0;cameraReady=false;
 $('menu').hidden=next!=='menu';$('hud').hidden=next!=='play';$('atlas').hidden=next!=='map';
 $('modal').hidden=!['pause','help','ending','restart'].includes(next);refresh();
}
function button(label,fn,secondary=false){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;if(secondary)b.className='secondary';$('actions').append(b);
}
let helpFrom='menu';
function help(){helpFrom=mode;setMode('help');}
function refresh(){
 document.documentElement.lang=lang==='en'?'en':'zh-CN';
 document.querySelectorAll('[data-en]').forEach(e=>e.textContent=e.dataset[lang]);
 document.querySelector('.lang').textContent=local('简体中文','English');
 $('begin').textContent=hasSave?local('Continue expedition','继续考察'):local('Begin expedition','启程探索');
 $('instructions').textContent=local('Field controls','操作指南');
 const t=target(),s=sites[t.i],count=player.lit.filter(Boolean).length;
 $('area').textContent=local('FIELD JOURNAL','考察日志')+'  /  '+count+' · 3';
 $('objective').textContent=s?s[lang]:local('Horizon Gate','地平线之门');
 $('task').textContent=t.kind==='shard'?local('Follow the marker and gather the light fragment.','循路标寻找并拾取能量碎片。'):t.kind==='shrine'?local('Carry the fragment to the stone altar.','将能量碎片带到石制祭坛。'):local('The passage is open. Cross beneath the ring.','通途已开启，穿过圆环下方的门扉。');
 $('seals').replaceChildren();sites.forEach((s,i)=>{const e=document.createElement('i');e.className='seal '+(player.lit[i]?'lit':player.held[i]?'found':'');$('seals').append(e);});
 if(mode==='map'){drawMap($('bigmap'),true);$('legend').textContent=local('▲ YOU     ◆ SHRINE     ◇ FRAGMENT     ◎ GATE     – – TRAIL','▲ 当前位置　◆ 圣所　◇ 碎片　◎ 古门　– – 小径');}
 $('actions').replaceChildren();$('modalBody').replaceChildren();
 if(mode==='help'){
   $('modalKicker').textContent=local('FIELD NOTES','野外手记');$('modalTitle').textContent=local('Field controls','操作指南');
   const controls=document.createElement('div');controls.className='controls';
   for(const [key,en,zh] of [['W A S D','Move relative to the camera','沿镜头方向移动'],['Shift','Hold to sprint','按住奔跑'],['Space','Jump','跳跃'],['Drag / ← →','Orbit the camera','拖动鼠标或使用方向键旋转镜头'],['Wheel','Zoom camera','镜头缩放'],['E','Gather, awaken, cross','拾取、激活或穿越'],['M / Esc','Map / pause','地图 / 暂停']]){
     const k=document.createElement('kbd');k.textContent=key;const v=document.createElement('span');v.textContent=local(en,zh);controls.append(k,v);
   }$('modalBody').append(controls);button(local('Return','返回'),()=>setMode(helpFrom));
 }else if(mode==='pause'){
   $('modalKicker').textContent=local('FIELD CAMP','野外营地');$('modalTitle').textContent=local('Expedition paused','考察暂停');
   $('modalBody').textContent=local('Shrines awakened','已激活圣所')+' · '+count+' / 3';
   button(local('Resume','继续'),()=>setMode('play'));button(local('Controls','操作指南'),help,true);
   button(local('简体中文','English'),switchLanguage,true);button(local('Title screen','主菜单'),()=>{save();setMode('menu');},true);
   button(local('Restart','重新开始'),()=>setMode('restart'),true);
 }else if(mode==='restart'){
   $('modalKicker').textContent=local('FIELD JOURNAL','考察日志');$('modalTitle').textContent=local('Start a new journey?','重新启程？');
   $('modalBody').textContent=local('Your saved route and shrine progress will be replaced.','这会覆盖现有的路线和圣所进度。');
   button(local('Keep exploring','继续探索'),()=>setMode('play'));button(local('Start again','重新开始'),()=>{player=blank();yaw=0;pitch=-.105;start();},true);
 }else if(mode==='ending'){
   $('modalKicker').textContent=local('EXPEDITION COMPLETE  /  III','考察完成  /  III');$('modalTitle').textContent=local('A light beyond','彼岸之光');
   $('modalBody').textContent=local('Beyond the ring, a second sun rises. You leave the three beacons burning for the next traveller.','圆环彼端，第二轮太阳升起。你为下一位旅人留下了三盏长明的灯。');
   button(local('Return to the valley','返回山谷'),()=>setMode('play'));button(local('Title screen','主菜单'),()=>setMode('menu'),true);
 }
}
$('begin').onclick=start;$('instructions').onclick=help;document.querySelector('.lang').onclick=switchLanguage;
$('mapbutton').onclick=()=>setMode('map');$('closemap').onclick=()=>setMode('play');
window.addEventListener('keydown',e=>{
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&mode==='play')e.preventDefault();
 if(!e.repeat){
   if(e.code==='Escape'){
     if(mode==='play'){save();setMode('pause');}else if(mode==='map'||mode==='pause'||mode==='restart')setMode('play');else if(mode==='help')setMode(helpFrom);return;
   }
   if(e.code==='KeyM'&&(mode==='play'||mode==='map')){setMode(mode==='play'?'map':'play');return;}
   if(mode==='play'){
     if(e.code==='KeyE')interact();
     if(e.code==='Space'&&grounded){velocity=8.3;grounded=false;}
   }
 }
 keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='play'){save();setMode('pause');}});
canvas.addEventListener('pointerdown',e=>{if(mode==='play'){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(drag&&mode==='play'){yaw+=(e.clientX-drag[0])*.006;pitch=clamp(pitch-(e.clientY-drag[1])*.004,-.69,.30);drag=[e.clientX,e.clientY];}});
canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('lostpointercapture',()=>drag=null);
canvas.addEventListener('wheel',e=>{if(mode==='play'){e.preventDefault();zoom=clamp(zoom+e.deltaY*.012,3.6,10);}}, {passive:false});
function walkHeight(x,z){
 let y=Math.max(ground(x,z),lakeLevel-.92);
 for(const s of sites)if(Math.hypot(x-s.x,z-s.z)<3.7)y=Math.max(y,ground(s.x,s.z)+.47);
 if(Math.abs(x-gate.x)<5.5&&Math.abs(z-gate.z)<2.3)y=Math.max(y,ground(gate.x,gate.z)+1.13);
 return y;
}
function attemptMove(dx,dz){
 let x=clamp(player.x+dx,-groundLimit,groundLimit),z=clamp(player.z+dz,-groundLimit,groundLimit);
 for(const [ox,oz,r] of obstacles){
   const ax=x-ox,az=z-oz,d=Math.hypot(ax,az);
   if(d<r+.25&&d>.001){x=ox+ax*(r+.25)/d;z=oz+az*(r+.25)/d;}
 }
 player.x=x;player.z=z;
}
function advance(dt){
 const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 yaw+=(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.65;
 const len=Math.hypot(forward,side),wet=ground(player.x,player.z)<lakeLevel-.2;
 speed=len?(wet?3.1:keys.has('ShiftLeft')||keys.has('ShiftRight')?10:5.7):0;
 if(len){
   const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)/len,dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)/len;
   attemptMove(dx*speed*dt,dz*speed*dt);facing=Math.atan2(dx,dz);stride+=speed*dt*2.4;
 }
 velocity-=dt*21;playerY+=velocity*dt;
 const floor=walkHeight(player.x,player.z);
 if(playerY<=floor){playerY=floor;velocity=0;grounded=true;}else grounded=false;
 saveTick+=dt;if(saveTick>2){saveTick=0;save();}
}
function regionName(){
 const x=player.x,z=player.z;
 if(Math.hypot(x-gate.x,z-gate.z)<17)return local('The Last Threshold','最后的门槛');
 if(ground(x,z)<lakeLevel+1.7)return local('Lake of Glass','琉璃湖');
 if(z< -27)return local('Watch Hill','望野高地');
 if(x>24)return local('Copperwood','铜叶林');if(x< -25&&z>6)return local('Tideward Ridge','潮汐山脊');
 return local('Amber Reach','琥珀原野');
}
function updateCamera(dt){
 if(mode==='menu'||(mode==='help'&&helpFrom==='menu')){
   viewYaw=.21+.065*Math.sin(time*.073);viewPitch=-.10;
   camera=[-17+2*Math.sin(time*.057),ground(-12,-44)+9,-49];return;
 }
 viewYaw=yaw;viewPitch=pitch;
 const focus=[player.x,playerY+1.52,player.z],dist=zoom;
 const offsetY=1.05-Math.sin(pitch)*dist;
 let reach=dist;
 for(let i=1;i<=8;i++){const d=dist*i/8,px=player.x-Math.sin(yaw)*d,pz=player.z-Math.cos(yaw)*d;
   if(ground(px,pz)+.32>focus[1]+offsetY*d/dist){reach=Math.max(1.3,d-dist/8);break;}}
 const goal=[focus[0]-Math.sin(yaw)*reach,Math.max(ground(focus[0]-Math.sin(yaw)*reach,focus[2]-Math.cos(yaw)*reach)+.5,focus[1]+offsetY*reach/dist),focus[2]-Math.cos(yaw)*reach];
 const blend=cameraReady?1-Math.exp(-dt*15):1;
 camera=camera.map((v,i)=>v+(goal[i]-v)*blend);cameraReady=true;
}
function marker(x,y,z){
 const dx=x-camera[0],dy=y-camera[1],dz=z-camera[2],sy=Math.sin(viewYaw),cy=Math.cos(viewYaw),cp=Math.cos(viewPitch),sp=Math.sin(viewPitch);
 const depth=(dx*sy+dz*cy)*cp+dy*sp,horiz=dx*cy-dz*sy,vert=dy*cp-(dx*sy+dz*cy)*sp;
 return {u:innerWidth/2+horiz*innerHeight*.81/Math.max(1,depth),v:innerHeight/2-vert*innerHeight*.81/Math.max(1,depth),depth};
}
function updateHUD(){
 const t=target(),m=marker(t.x,ground(t.x,t.z)+(t.kind==='gate'?16:4.2),t.z),d=Math.hypot(t.x-player.x,t.z-player.z);
 const el=$('worldmark');el.hidden=d<3||m.depth<0||m.u<16||m.u>innerWidth-16||m.v<40||m.v>innerHeight-40;
 el.style.left=m.u+'px';el.style.top=m.v+'px';el.lastElementChild.textContent=Math.round(d)+' m';
 const a=nearby();$('interact').hidden=!a;if(a)$('interact').textContent='[ E ]  '+actionText(a);
 $('region').textContent=regionName();const angle=((yaw*180/Math.PI)%360+360)%360;
 const dirs=['N','NE','E','SE','S','SW','W','NW'],k=Math.round(angle/45)%8;
 $('bearing').textContent=dirs[(k+7)%8]+'   ·   '+dirs[k]+' '+String(Math.round(angle)%360).padStart(3,'0')+'°   ·   '+dirs[(k+1)%8];
 drawMap($('mini'),false);
}
function frame(ms){
 const dt=Math.min(.06,(ms-last)/1000||.016);last=ms;
 if(mode==='play'||mode==='menu')time+=dt;
 if(mode==='play')advance(dt);updateCamera(dt);
 beginFrame(camera,viewYaw,viewPitch,time);draw(worldMesh);draw(moteMesh);
 sites.forEach((s,i)=>{
   if(!player.held[i])draw(shards[i],s.sx,ground(s.sx,s.sz)+2.05+.18*Math.sin(time*2+i),s.sz,time*.65+i);
   if(player.lit[i])draw(litBeacons[i],s.x,ground(s.x,s.z),s.z,time*.55);
 });
 if(player.lit.every(Boolean))draw(portalMesh,gate.x,ground(gate.x,gate.z)+10,gate.z);
 draw(shadow,player.x,walkHeight(player.x,player.z)+.035,player.z,facing);
 const swing=speed?Math.sin(stride)*.24:0;
 for(const side of [-1,1]){
   const dx=side*.16,dz=side*swing;
   draw(boot,player.x+dx*Math.cos(facing)+dz*Math.sin(facing),playerY+Math.max(0,-side*swing)*.38,player.z-dx*Math.sin(facing)+dz*Math.cos(facing),facing);
 }
 draw(walker,player.x,playerY+Math.abs(swing)*.12,player.z,facing);
 if(mode==='play'&&(mapTick-=dt)<=0){updateHUD();mapTick=.09;}
 if(time>noticeUntil)$('notice').classList.remove('show');
 requestAnimationFrame(frame);
}
refresh();requestAnimationFrame(frame);

