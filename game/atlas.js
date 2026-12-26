'use strict';
// The atlas samples the same continuous elevation field the traveller walks on.
const atlasBase=document.createElement('canvas');
atlasBase.width=atlasBase.height=400;
const paper=atlasBase.getContext('2d'),mapSpan=154;
const image=paper.createImageData(400,400),baseColors=[0x46787c,0x79ab9e,0xe4cca2,0xb8bb8a,0xa7af80,0x8a9e7d,0x788f7e];
for(let row=0;row<400;row++)for(let col=0;col<400;col++){
 const x=(col/400-.5)*mapSpan,z=(.5-row/400)*mapSpan,h=ground(x,z);
 const band=h<lakeLevel-2?0:h<lakeLevel?1:h<lakeLevel+.65?2:h<2?3:h<4?4:h<6?5:6;
 const shade=1+(ground(x+.4,z+.4)-h)*.24-(Math.abs(h%1.25)<.07?.08:0);
 const color=baseColors[band],i=(row*400+col)*4;
 image.data[i]=(color>>16)*shade;image.data[i+1]=((color>>8)&255)*shade;image.data[i+2]=(color&255)*shade;image.data[i+3]=255;
}
paper.putImageData(image,0,0);
for(let j=3;j<396;j+=7)for(let i=3;i<396;i+=7){
 const x=(i/400-.5)*mapSpan,z=(.5-j/400)*mapSpan;
 if((Math.abs(x)>39||z>47)&&Math.sin(i*4.23+j*2.15)>.22&&ground(x,z)>0){
   paper.strokeStyle='#475f5070';paper.lineWidth=.8;paper.beginPath();
   paper.moveTo(i-2,j+1);paper.lineTo(i,j-3);paper.lineTo(i+2,j+1);paper.moveTo(i,j-3);paper.lineTo(i,j+3);paper.stroke();
 }
}
function drawMap(canvas,full){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const span=full?Math.max(110,Math.abs(player.z)*2+9,Math.abs(player.x)*1.64+9):54,scale=Math.min(w,h)/span,cx=full?0:player.x,cz=full?1:player.z;
 const mx=x=>(x-cx)*scale+w/2,my=z=>(cz-z)*scale+h/2;
 ctx.fillStyle='#899f86';ctx.fillRect(0,0,w,h);
 ctx.drawImage(atlasBase,mx(-77),my(77),154*scale,154*scale);
 if(full){ctx.strokeStyle='#475a4c33';ctx.lineWidth=.75;ctx.beginPath();for(let i=-75;i<=75;i+=10){ctx.moveTo(mx(i),0);ctx.lineTo(mx(i),h);ctx.moveTo(0,my(i));ctx.lineTo(w,my(i));}ctx.stroke();}
 function path(points,color,width,dash=[]){
   ctx.beginPath();points.forEach(([x,z],i)=>i?ctx.lineTo(mx(x),my(z)):ctx.moveTo(mx(x),my(z)));
   ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
 }
 path([[-28,5],[-21,6],[-2,6]],'#80694c',full?2.8:1.8,[4,3]);
 path(route,'#765743',full?3:2,full?[6,4]:[3,3]);
 function symbol(x,z,size,color,type){
   ctx.save();ctx.translate(mx(x),my(z));ctx.fillStyle=color;ctx.strokeStyle='#394b48';ctx.lineWidth=2;
   ctx.beginPath();if(type==='gate'){ctx.arc(0,0,size,0,TAU);ctx.stroke();ctx.beginPath();ctx.arc(0,0,size*.62,0,TAU);}else{ctx.moveTo(0,-size);ctx.lineTo(size,0);ctx.lineTo(0,size);ctx.lineTo(-size,0);ctx.closePath();}ctx.fill();ctx.stroke();ctx.restore();
 }
 function label(x,z,string,color='#283e3d'){
   ctx.font='bold 15px Georgia,serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#ddd7b3';ctx.strokeText(string,mx(x),my(z));ctx.fillStyle=color;ctx.fillText(string,mx(x),my(z));
 }
 if(full){
   const tgt=target(),x=mx(tgt.x),y=my(tgt.z);ctx.beginPath();ctx.arc(x,y,11,0,TAU);
   ctx.lineWidth=2;ctx.strokeStyle='#ac622f';ctx.stroke();
 }
 sites.forEach((s,i)=>{
   symbol(s.x,s.z,full?6:5,player.lit[i]?'#ebbd66':'#f6edd0','shrine');
   if(!player.held[i])symbol(s.sx,s.sz,full?4:3,'#ffb244','shard');
   if(full)label(s.x,s.z-3.8,local(s.en,s.zh));
 });
 symbol(gate.x,gate.z,full?8:6,'#dba34e','gate');
 if(full){
   label(gate.x,gate.z-4.6,local('Horizon Gate','地平线之门'));
   label(5,7,local('Lake of Glass','琉璃湖'),'#315c62');label(42,-14,local('Copperwood','铜叶林'));label(-12,-44,local('Watch Hill','望野高地'));
 }
 ctx.save();ctx.translate(mx(player.x),my(player.z));ctx.rotate(yaw);ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();ctx.fillStyle='#fff0b8';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#3a504c';ctx.stroke();ctx.restore();
 ctx.fillStyle='#233c40';ctx.font='bold '+(full?16:13)+'px Georgia';ctx.textAlign='center';ctx.fillText('N',full?w-23:w/2,full?26:17);
}
