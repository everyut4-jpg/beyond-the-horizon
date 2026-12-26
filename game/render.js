'use strict';
// Flat facets share a single interleaved buffer. Scenery takes one draw call.
const canvas = document.querySelector('#world');
const gl = canvas.getContext('webgl', {antialias:true, alpha:false});
if (!gl) {
  document.querySelector('#error').hidden=false;
  throw new Error('WebGL unavailable');
}
function shaderProgram(vertex,fragment) {
  const program=gl.createProgram();
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source); gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  return program;
}
const cameraGLSL=`
uniform vec3 eye,right,up,forward;
uniform vec2 lens;
uniform float time,awakened;
`;
const sky=shaderProgram(`
attribute vec2 point; varying vec2 uv;
void main(){uv=point;gl_Position=vec4(point,0.,1.);}`,`
precision highp float;
varying vec2 uv;
${cameraGLSL}
float hash(vec2 p){return fract(sin(dot(p,vec2(27.13,95.41)))*4375.73);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 vec3 d=normalize(forward+right*uv.x/lens.x+up*uv.y/lens.y);
 float h=max(d.y,0.);
 vec3 color=mix(vec3(.99,.79,.60),vec3(.19,.50,.60),smoothstep(-.06,.58,h));
 color=mix(color,vec3(.08,.23,.39),smoothstep(.45,1.,h)*.65);
 vec3 sun=normalize(vec3(-.35,.24+.025*sin(time*.025),.95));
 float a=length(d-sun);
 color+=vec3(.32,.20,.074)*exp(-a*5.);
 color=mix(color,vec3(1.,.92,.70),1.-smoothstep(.051,.054,a));
 color+=vec3(.30,.22,.12)*(1.-smoothstep(.0006,.002,abs(a-.068)));
 vec2 p=d.xz/max(.06,h)*vec2(2.,6.)+vec2(time*.018,0.);
 float cloud=noise(p)*.62+noise(p*2.1)*.26+noise(p*5.)*.12;
 color=mix(color,vec3(1.,.89,.74),smoothstep(.54,.76,cloud)*smoothstep(.015,.13,h)*.55);
 float twilight=.5-.5*cos(time*.026);
 color=mix(color,color*vec3(.83,.87,1.02)+vec3(.035,.006,.045),twilight*.72);
 float stream=.30+.13*sin(d.x*5.+d.z*2.+time*.06);
 float aurora=exp(-abs(d.y-stream)*30.)*(.6+.4*sin(d.x*18.+time*.13));
 color+=vec3(.045,.21,.16)*aurora*awakened;
 gl_FragColor=vec4(color,1.);
}`);
const scene=shaderProgram(`
attribute vec3 pos,norm,tint;
attribute float motion;
varying vec3 color,worldPos;
varying vec2 localXY;
varying float distanceToEye,material;
uniform vec3 offset;
uniform vec2 rotation;
${cameraGLSL}
vec3 rotateY(vec3 p){return vec3(p.x*rotation.x+p.z*rotation.y,p.y,-p.x*rotation.y+p.z*rotation.x);}
void main(){
 vec3 p=rotateY(pos)+offset;
 if(motion>0.&&motion<2.){p.x+=.18*motion*sin(time*1.9+p.x*.5+p.z*.16);p.z+=.08*motion*cos(time+p.x);}
 if(motion>2.5&&motion<3.5){p.x+=sin(time*.4+p.z)*.7;p.y+=sin(time*.7+p.x)*.45;}
 vec3 v=p-eye;
 float z=dot(v,forward);
 gl_Position=vec4(dot(v,right)*lens.x,dot(v,up)*lens.y,z*1.0004-.20,z);
 vec3 n=rotateY(norm);
 float lighting=.81+.26*dot(n,normalize(vec3(-.55+.12*sin(time*.06),.87,-.40)));
 color=tint*(motion<0.?1.16+.065*sin(time*2.):lighting);
 color*=mix(vec3(1.),vec3(.93,.91,1.02),.5-.5*cos(time*.026));
 localXY=pos.xy;worldPos=p;distanceToEye=length(v);material=motion;
}`,`
precision highp float;
varying vec3 color,worldPos;
varying vec2 localXY;
varying float distanceToEye,material;
uniform float time;
uniform sampler2D shadowMap;
float grain(vec2 p){return fract(sin(dot(floor(p),vec2(12.71,73.39)))*13702.84);}
void main(){
 vec3 c=color;
 if(material< -1.5){
   float angle=atan(localXY.y,localXY.x);
   float radial=length(localXY);
   float ribbon=sin(radial*2.3-angle*3.+time*1.4+sin(angle*5.+time*.7));
   c=mix(vec3(.12,.27,.37),vec3(.43,.94,.84),smoothstep(.22,.98,ribbon)*.76);
   c+=vec3(.35,.23,.11)*exp(-radial*.56);
 }
 if(material>3.9&&material<4.1){
   float shadow=texture2D(shadowMap,clamp(worldPos.xz/164.+.5,.001,.999)).r;
   c*=mix(vec3(.58,.68,.70),vec3(1.),shadow);
   c+=.017*(grain(worldPos.xz*8.)-.5);
 }
 if(material>1.9&&material<2.1){
 vec2 p=worldPos.xz;
 float bend=sin(p.x*.37+p.y*.18+time*.36)+.36*sin(p.x*.73-time*.41);
 float line=sin(p.y*4.3+bend*2.8+time*.90);
 float patch=sin(p.x*1.7+p.y*.31+time*.60)*sin(p.x*.28-p.y*.55);
 float sparkle=smoothstep(.67,.97,line)*smoothstep(.16,.88,patch);
 c=mix(c,vec3(.85,.90,.70),sparkle*.78);
 c+=.026*sin(p.y*1.7+bend);
 }
 if(material>2.5&&material<3.5&&distanceToEye<3.)discard;
 float fog=1.-exp(-pow(distanceToEye*.0058,1.60));
 gl_FragColor=vec4(mix(c,vec3(.84,.79,.68),min(.93,fog)),1.);
}`);
const programs=[sky,scene];
const uniforms=programs.map(p=>Object.fromEntries(['eye','right','up','forward','lens','time','awakened','offset','rotation'].map(n=>[n,gl.getUniformLocation(p,n)])));
const quad=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const skyPoint=gl.getAttribLocation(sky,'point');
const attrs=['pos','norm','tint','motion'].map(n=>gl.getAttribLocation(scene,n));
const TAU=Math.PI*2;
const rgb=hex=>[16,8,0].map(s=>((hex>>s)&255)/255);
const scaleColor=(c,f)=>c.map(v=>v*f);
function mixColor(a,b,t){return a.map((v,i)=>v*(1-t)+b[i]*t);}
function unit(v){const len=Math.hypot(...v)||1;return v.map(a=>a/len);}
class Geometry {
  constructor(){this.data=[];}
  tri(a,b,c,color,m=0) {
    const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
    let n=unit([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);
    if(n[1]<-.12)n=n.map(x=>-x);
    for(const p of [a,b,c])this.data.push(...p,...n,...color,m);
  }
  quad(a,b,c,d,color,m=0){this.tri(a,b,c,color,m);this.tri(a,c,d,color,m);}
  // Two polygon rings form timber, tapered pillars, tree crowns and cloth.
  tube(x,y,z,rx,rz,h,topX,topZ,c,sides=8,angle=0,lean=0,m=0){
    const pt=(i,top)=>{const a=angle+i*TAU/sides;return [x+Math.cos(a)*(top?topX:rx)+(top?lean:0),y+(top?h:0),z+Math.sin(a)*(top?topZ:rz)];};
    for(let i=0;i<sides;i++){
      const a=pt(i,0),b=pt(i+1,0),e=pt(i,1),d=pt(i+1,1);
      this.quad(a,e,d,b,scaleColor(c,.92+.08*Math.cos(i*3.2)),m);
      if(topX>0&&topZ>0)this.tri([x+lean,y+h,z],d,e,c,m);
    }
  }
  block(x,y,z,w,h,d,c,angle=0,m=0){
    const pt=(i,j,k)=>[x+i*w*Math.cos(angle)+k*d*Math.sin(angle),y+j*h,z-i*w*Math.sin(angle)+k*d*Math.cos(angle)];
    const a=pt(-.5,0,-.5),b=pt(.5,0,-.5),e=pt(-.5,1,-.5),f=pt(.5,1,-.5);
    const g=pt(-.5,0,.5),h1=pt(.5,0,.5),k=pt(-.5,1,.5),l=pt(.5,1,.5);
    this.quad(a,e,f,b,c,m);this.quad(b,f,l,h1,c,m);this.quad(h1,l,k,g,c,m);this.quad(g,k,e,a,c,m);this.quad(e,k,l,f,c,m);
  }
  upload(){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.data),gl.STATIC_DRAW);return {buffer,count:this.data.length/10};}
}
let renderScale=1;
function beginFrame(eye,yaw,pitch,t,resonance){
  const ratio=Math.min(devicePixelRatio,1.4,1600/innerWidth)*renderScale;
  const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.viewport(0,0,w,h);gl.clear(gl.DEPTH_BUFFER_BIT);
  const sy=Math.sin(yaw),cy=Math.cos(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  for(let i=0;i<2;i++){
    gl.useProgram(programs[i]);const u=uniforms[i];
    gl.uniform3fv(u.eye,eye);gl.uniform3f(u.right,cy,0,-sy);gl.uniform3f(u.forward,sy*cp,sp,cy*cp);gl.uniform3f(u.up,-sy*sp,cp,-cy*sp);
    gl.uniform2f(u.lens,1.62*h/w,1.62);gl.uniform1f(u.time,t);gl.uniform1f(u.awakened,resonance);
    if(i===0){
      gl.disable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(skyPoint);
      gl.vertexAttribPointer(skyPoint,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(skyPoint);
    }
  }
  gl.enable(gl.DEPTH_TEST);
}
function draw(mesh,x=0,y=0,z=0,angle=0){
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
  attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12);});
  gl.uniform3f(uniforms[1].offset,x,y,z);gl.uniform2f(uniforms[1].rotation,Math.cos(angle),Math.sin(angle));
  gl.drawArrays(gl.TRIANGLES,0,mesh.count);attrs.forEach(a=>gl.disableVertexAttribArray(a));
}
