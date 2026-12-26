'use strict';
// Each ruin is an instrument with a broken index ring. Match the copper notch
// to the stationary mark to restore its light. All controls also work by mouse.
const engravings=[
 {mark:7,start:2,name:['The ember wheel','余烬之轮'],shape:3},
 {mark:2,start:5,name:['The tidal wheel','潮汐之轮'],shape:4},
 {mark:4,start:1,name:['The wind wheel','风息之轮'],shape:6}
];
let tuning=0,notch=0;
function openWheel(i){tuning=i;notch=engravings[i].start;setMode('tune');}
function paintWheel(){
 const c=$('dial');if(!c)return;
 const ctx=c.getContext('2d'),r=73,cx=c.width/2,cy=c.height/2,p=engravings[tuning];
 const color='#'+sites[tuning].tone.toString(16).padStart(6,'0');
 ctx.clearRect(0,0,c.width,c.height);ctx.save();ctx.translate(cx,cy);
 function circle(r,color,width){ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 function point(angle,length){return [Math.sin(angle)*length,-Math.cos(angle)*length];}
 circle(r+13,'#82938a',1);circle(r,'#bdba95',2);circle(r-10,'#66827b',1);circle(r*.55,'#9b987b',1);
 for(let j=0;j<8;j++){
   const a=j*TAU/8;ctx.beginPath();ctx.moveTo(...point(a,r+3));ctx.lineTo(...point(a,r+9));ctx.strokeStyle='#a2ad98';ctx.stroke();
 }
 const a=p.mark*TAU/8;ctx.beginPath();ctx.moveTo(...point(a,r+11));ctx.lineTo(...point(a-.055,r+23));ctx.lineTo(...point(a+.055,r+23));ctx.fillStyle='#ffe2a2';ctx.fill();
 ctx.rotate(notch*TAU/8);
 ctx.beginPath();ctx.moveTo(0,-r+1);ctx.lineTo(-5,-r+15);ctx.lineTo(5,-r+15);ctx.closePath();ctx.fillStyle=color;ctx.fill();
 for(let k=0;k<2;k++){
   ctx.beginPath();for(let j=0;j<=p.shape;j++){const q=point(j*TAU/p.shape+k*Math.PI/p.shape,34-k*8);if(j)ctx.lineTo(...q);else ctx.moveTo(...q);}
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
 }
 ctx.fillStyle='#ead7a2';ctx.fillRect(-2,-2,4,4);ctx.restore();
}
function turnWheel(n){notch=(notch+n+8)%8;paintWheel();noiseEffect('turn');}
function alignWheel(){
 if(notch!==engravings[tuning].mark){
   $('dialHint').textContent=local('The marks are apart. Turn the inner ring.','两道刻痕还未对齐，请转动内环。');noiseEffect('turn');return;
 }
 player.lit[tuning]=true;save();setMode('play');noiseEffect('awaken');
 announce(player.lit.every(Boolean)?local('Three voices answered. The Horizon Gate is open.','三道回响齐鸣。地平线之门已开启。'):local(...memories[tuning]));
}
function wheelPanel(){
 $('modalKicker').textContent=sites[tuning][lang]+'  /  '+sites[tuning].roman;
 $('modalTitle').textContent=local(...engravings[tuning].name);
 const dial=document.createElement('canvas');dial.id='dial';dial.width=280;dial.height=204;
 const hint=document.createElement('p');hint.id='dialHint';hint.textContent=local('Align the two notches. Turn with A / D, then press E to awaken the shrine.','对齐内外两道刻痕。按 A / D 转动，再按 E 唤醒圣所。');
 $('modalBody').append(dial,hint);paintWheel();
 button('↶  A',()=>turnWheel(-1),true);button('D  ↷',()=>turnWheel(1),true);
 button(local('Awaken · E','唤醒 · E'),alignWheel);button(local('Leave','离开'),()=>setMode('play'),true);
}
let audioCtx=null,windGain=null,soundOn=true;
try{soundOn=localStorage.getItem('oriel-sound')!=='off';}catch{}
function audioStart(){
 if(!soundOn)return;
 try{
   if(!audioCtx){
     audioCtx=new AudioContext();const len=audioCtx.sampleRate*3,buf=audioCtx.createBuffer(1,len,audioCtx.sampleRate),data=buf.getChannelData(0);
     let last=0;for(let i=0;i<len;i++){last=(last+(Math.random()-.5)*.14)/1.025;data[i]=last;}
     const source=audioCtx.createBufferSource();source.buffer=buf;source.loop=true;
     const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=750;windGain=audioCtx.createGain();windGain.gain.value=.10;
     source.connect(filter).connect(windGain).connect(audioCtx.destination);source.start();
   }
   audioCtx.resume().catch(()=>{});
 }catch{}
}
function noiseEffect(kind){
 if(!audioCtx||!soundOn)return;const now=audioCtx.currentTime;
 const seconds=kind==='awaken'?1.25:kind==='shard'?.45:kind==='step'?.074:.14;
 const buf=audioCtx.createBuffer(1,Math.ceil(audioCtx.sampleRate*seconds),audioCtx.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const src=audioCtx.createBufferSource();src.buffer=buf;
 const filter=audioCtx.createBiquadFilter();filter.type='bandpass';filter.Q.value=kind==='step'?.75:3;
 filter.frequency.setValueAtTime(kind==='awaken'?320:kind==='shard'?2200:kind==='step'?380:950,now);
 filter.frequency.exponentialRampToValueAtTime(kind==='awaken'?1860:kind==='step'?120:650,now+seconds);
 const gain=audioCtx.createGain();gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(kind==='step'?.07:.17,now+seconds*.13);
 gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
 src.connect(filter).connect(gain).connect(audioCtx.destination);src.start();src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
}
function toggleSound(){
 soundOn=!soundOn;try{localStorage.setItem('oriel-sound',soundOn?'on':'off');}catch{}
 if(soundOn)audioStart();else audioCtx?.suspend().catch(()=>{});refresh();
}
