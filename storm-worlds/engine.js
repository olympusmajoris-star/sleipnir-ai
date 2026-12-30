/* Raven Studio · Storm worlds. The cloud decks are generated on a sphere,
   with 18 layers of optical depth, self-shadowing and skylight. */
(function (G) {
'use strict';
const D=Math.PI/180, TAU=Math.PI*2, clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
const root='/studio/storm-worlds/';
const worlds=[
 ['Tempest','Giant cyclone',10,'9cbdff',1.05,[-.33,.18,1.06,1],[.81,-.41,.56,-1]],
 ['Cinder','Copper plumes',-24,'ffbf7d',1.58,[.42,-.18,.7,1],[-.37,.64,.48,-1]],
 ['Gemini','Twin vortices',14,'c6aaff',.6,[-.54,.25,.79,1],[.45,-.28,.8,-1]],
 ['Thunderhead','Towering cells',-6,'91dbff',.83,[0,-.34,.52,-.32],[.47,.31,.54,.27]],
 ['Crown','High vortex',34,'ffcf91',1.04,[.33,.46,1.28,-1],[1.68,-.85,.39,1]],
 ['Fissure','Broken cloud cover',-39,'9cbcff',1.45,[-.76,-.1,.63,1],[.53,.67,.78,-1]],
 ['Hive','Small whirlwinds',-13,'ffd199',.84,[.03,.09,.46,1],[.77,-.1,.42,-1]],
 ['Eclipse','Charcoal squall',19,'b69fff',1.16,[-.24,-.4,1.04,1],[.7,.44,.48,-1]],
 ['Sirocco','Sand fronts',-20,'ffbd7b',1.3,[.56,.04,.79,1],[-.7,.39,.54,-1]],
 ['Abyss','Deep storm eye',-8,'a4d3ff',.45,[.11,-.08,1.13,1],[2.14,.37,.44,-1]]
].map(([name,pattern,axis,hue,wind,low,high],i)=>({name,pattern,axis,hue,wind,low,high,i,num:String(i+1).padStart(2,'0')}));
const rand=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
const rgb=hex=>[0,2,4].map(k=>parseInt(hex.slice(k,k+2),16));
function makeCanvas(size){const c=document.createElement('canvas');c.width=c.height=size;return c;}
// Lightning lives in the rotating atmosphere. Project a network of light
// sources under the deck, then pass the light through the visible cloud depth.
const RES=448;
function rotate(x,y,z,a,b,c){
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
 const v=ca*x-sa*y,w=sa*x+ca*y,h=sb*w+cb*z;
 return [cc*v-sc*h,cb*w-sb*z,sc*v+cc*h];
}
function viewToWorld(s,x,y,z){return rotate(x,y,z,-s.axis,s.pitch,s.turn)}
// Use the inverse of the three material rotations in reverse order.
function camera(s,p) {
 const ct=Math.cos(s.turn),st=Math.sin(s.turn),cp=Math.cos(s.pitch),sp=Math.sin(s.pitch),ca=Math.cos(s.axis),sa=Math.sin(s.axis);
 const u=ct*p[0]+st*p[2],v=ct*p[2]-st*p[0],w=cp*p[1]+sp*v;
 return [ca*u-sa*w,sa*u+ca*w,cp*v-sp*p[1]];
}
// Schedule one cell at a time. Balance the short replies with longer breaks
// so the old density control still delivers the same mean cells per minute.
function scheduleNext(s,at){
 const rate=s.density;
 const mean=(1.85+2.9*55/Math.max(3,rate))/(2+Math.round(rate*.05));
 const chance=.43*Math.min(1,rate/40);
 const short=s.rhythm()<chance;
 const quiet=(mean-chance*.34)/(1-chance);
 const shape=mean>2?1:2.5;
 const floor=Math.max(.46,quiet*.24);
 const gap=short?.22+.24*s.rhythm():floor+(quiet-floor)*(shape+1)*s.rhythm()**shape;
 s.next=at+gap;
 s.nearby=short&&s.rhythm()<.64;
}
function ignite(s,base,manual){
 const rnd=s.rnd;
 s.stormCount++;
 const angle=rnd()*TAU,radius=Math.sqrt(rnd())*.985;
 let x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
 if(!manual&&s.nearby&&s.lastCell){
   // Follow the previous cell as the planet turns. Some replies travel
   // through the same cloud bank, others start on the far side of the disk.
   const [a,b,c]=camera(s,s.lastCell);
   const d=.14+rnd()*.33;
   const u=a+d*Math.cos(angle),v=b+d*Math.sin(angle);
   if(c>0&&u*u+v*v<.97){x=u;y=v;}
 }
 const z=Math.sqrt(1-x*x-y*y);
 const large=rnd()<.145;
 const size=(large?1.32+rnd()*.36:.64+rnd()*.71)*(manual?1.13:1);
 const turn=rnd()*TAU;
 const power=(large?1.3:.55+.63*rnd())*(manual?1.24:1);
 // A short discharge can end on its own. Longer ones have a variable
 // number of unevenly spaced returns, sometimes brighter than the first.
 const pulses=[{at:.045+.055*rnd(),rise:.027+.028*rnd(),fade:.084+.107*rnd(),gain:1}];
 while(pulses.length<4&&rnd()<(pulses.length===1?.51:.40)){
   const last=pulses[pulses.length-1];
   const at=last.at+.098+.245*rnd()**1.6;
   if(at>.80)break;
   pulses.push({at,rise:.022+.041*rnd(),fade:.071+.112*rnd(),gain:.29+.86*rnd()});
 }
 const event={base,manual,x,y,knots:[],pulses,power};
 const propagation=.57+.65*rnd();
 // Tangent basis of a storm at the chosen point, with a normalized lift
 // back to the sphere for each burst. The lighting foreshortens at the limb.
 function node(u,v,sigma,amount,lag){
   const q=1/(1+z),vx=x+u*(1-q*x*x)-v*q*x*y,vy=y+v*(1-q*y*y)-u*q*x*y,vz=z-u*x-v*y;
   const inv=1/Math.hypot(vx,vy,vz);
   event.knots.push({p:viewToWorld(s,vx*inv,vy*inv,vz*inv),sigma:sigma*size,amount,lag});
 }
 node(0,0,.14,.26,0);
 for(let arm=0;arm<3;arm++){
   let a=turn+[0,2.85,1.43][arm]+rnd()*.52,u=0,v=0;
   const count=arm===0?6:arm===1?4:3;
   for(let j=0;j<count;j++){
     a+=(rnd()-.5)*1.49;
     const step=(.028+rnd()*.024)*size;
     u+=step*Math.cos(a);v+=step*Math.sin(a);
     const lag=(j*(.018+rnd()*.023)+arm*.047)*propagation;
     const amp=(.42+.58*rnd())*(1-.48*j/count);
     node(u,v,.040+rnd()*.047,amp*.44,lag);
     node(u,v,.011+rnd()*.018,amp*.5,lag+.012);
     if(rnd()<.23)node(u+.018*size,v-.005*size,.006+rnd()*.007,.42*amp,lag+.027);
   }
 }
 event.end=base+Math.max(...event.knots.map(k=>k.lag))+Math.max(...pulses.map(p=>p.at+2.8*p.fade));
 s.events.push(event);
 return event;
}
// An elliptical diffusion kernel for a single emitter, squeezed only along
// the local radial direction. No strokes are composited over the surface.
function scatter(field,x,y,z,r,power){
 if(z<=0||power<.002)return;
 const scale=RES*.5,cx=scale*(1+x)-.5,cy=scale*(1-y)-.5;
 const width=scale*r*2.66,inv=1/(width*width);
 const x1=Math.max(0,Math.ceil(cx-width)),x2=Math.min(RES-1,Math.floor(cx+width));
 const y1=Math.max(0,Math.ceil(cy-width)),y2=Math.min(RES-1,Math.floor(cy+width));
 const slope=.89/(.11+.89*z*z),strength=power*Math.min(1,z*4.2);
 for(let j=y1;j<=y2;j++){
   const dy=j-cy,h=dy*dy,v=-dy*y;
   let k=j*RES+x1;
   for(let i=x1;i<=x2;i++,k++){
     const dx=i-cx,t=dx*x+v,f=1-(dx*dx+h+t*t*slope)*inv;
     if(f>0)field[k]+=strength*f*f*f*f;
   }
 }
}
function weatherLight(s,dragging){
 const enabled=s.flashEnabled&&s.density>0;
 if(!enabled)s.events=s.events.filter(e=>e.manual);
 if(enabled&&!dragging&&s.clock>=s.next){
   s.strike(false);
 }
 s.events=s.events.filter(e=>s.clock<e.end);
 s.luminance=0;
 if(!s.events.length||!s.strength)return;
 const field=s.field;
 field.fill(0);
 for(const e of s.events){
   const age=s.clock-e.base;
   if(age<0)continue;
   for(const k of e.knots){
     const t=age-k.lag;
     if(t<0)continue;
     let energy=0;
     for(const p of e.pulses){
       const f=(t-p.at)/(t<p.at?p.rise:p.fade);
       if(Math.abs(f)<2.8)energy+=p.gain*Math.exp(-f*f);
     }
     const amount=e.power*k.amount*energy;
     if(amount<.002)continue;
     const [x,y,z]=camera(s,k.p);
     scatter(field,x,y,z,k.sigma,amount);
   }
 }
 const pixels=s.diffuse;
 for(let i=0;i<field.length;i++)pixels[i]=Math.min(255,field[i]*140);
 s.luminance=s.strength;
 s.driver.upload(1,pixels);
}
const frag=`
precision highp float;
varying vec2 uv;
uniform sampler2D cloud,flash;
uniform vec4 vortA,vortB;
uniform float axis,turn,pitch,wind,t,luminance,edge,churn,sunlight,depth;
uniform vec3 tint;
const float pi=3.14159265359;
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 swirl(vec3 p,vec4 core,float dt){
 float cy=cos(core.y);
 vec3 center=vec3(sin(core.x)*cy,sin(core.y),cos(core.x)*cy);
 float r=length(p-center)/core.z;
 float m=1.-smoothstep(.0,1.,r);
 // Differential rotation in the eyewall, slowing away from the center.
 float f=core.w*m*dt*(.89+.25*churn);
 float ca=cos(f),sa=sin(f);
 return p*ca+cross(center,p)*sa+center*(dot(center,p)*(1.-ca));
}
vec2 mapUV(vec3 p){
 return vec2(.5+atan(p.x,p.z)/(2.*pi),.5-asin(clamp(p.y,-1.,1.))/pi);
}
// Local convective eddies in spherical coordinates. Each layer rides an
// independent tangent velocity field with no preferred direction.
vec3 weather(vec3 p,float phase) {
 float dt=phase-.5;
 vec3 q=swirl(swirl(p,vortA,dt),vortB,dt);
 vec3 a=vec3(.71*t,-.55*t,.38*t);
 vec3 velocity=sin(q.yzx*4.2+q.zxy*2.8+a+sin(6.*q.xyz-a.yzx));
 vec3 roll=cross(q,velocity)*.096+cross(q,cos(10.*q.zxy+velocity*2.3-a))*.034;
 vec3 puff=cross(q,sin(24.*q.xyz+q.yzx*7.+a.zxy))*.009;
 vec3 d=normalize(q+(roll+puff)*(dt*wind*churn));
 vec3 lower=texture2D(cloud,mapUV(d)).rgb;
 vec3 d2=normalize(d+(.015+.37*dt)*churn*roll+puff*churn*.52);
 vec3 upper=texture2D(cloud,mapUV(d2)).rgb;
 float edgeLift=smoothstep(.21,.83,upper.r);
 vec3 deck=mix(lower,upper,clamp((.095+.35*edgeLift)*depth,0.,.85));
 return mix(vec3(.06,.067,.08),deck,min(1.,depth)) + max(0.,depth-1.)*upper*vec3(.35,.32,.30);
}
void main(){
 vec2 q=(uv-.5)*2.18;q.y=-q.y;
 float r=length(q),z=sqrt(max(0.,1.-r*r));
 vec3 n=vec3(q,z);
 vec3 sun=normalize(vec3(-.61,.72,.39));
 float day=dot(n,sun);
 float air=exp(-max(0.,r-1.)*43.);
 vec3 haze=mix(vec3(.28,.38,.53),vec3(1.,.853,.656),smoothstep(.19,1.,day));
 float illum=.24+.72*smoothstep(-.73,.84,day);
 if(r>1.){gl_FragColor=vec4(haze*illum,air*.60*illum);return;}
 vec3 p=n;p.xy=spin(-axis)*p.xy;p.yz=spin(pitch)*p.yz;
 p.xz=spin(turn)*p.xz;
 float phase=fract(.5+t*.111);
 float blend=sin(phase*pi);
 vec3 color=mix(weather(p,fract(phase+.5)),weather(p,phase),blend*blend);
 vec3 surface=color;
 float light=.135+1.00*pow(max(.0,day+.078),.60)+.055*z;
 color*=sunlight*light*vec3(1.045,.99,.965)+vec3(.012,.022,.043);
 color+=vec3(.024,.039,.068)*(1.-smoothstep(-.64,.17,day));
 float rim=1.-z;
 color+=haze*(.43*pow(rim,3.6)+.26*pow(rim,16.))*illum;
 color+=vec3(.11,.18,.27)*pow(rim,1.83)*(.12+.80*max(day,0.));
 // Diffuse the pulse through the moving deck. Thin gaps transmit a hot
 // core, deep banks absorb it, shadowed cloud walls scatter colored light.
 if(luminance>.001){
  vec2 screen=q*vec2(.5,-.5)+.5;
  float energy=texture2D(flash,screen).r;
  if(energy>.001){
   float column=dot(surface,vec3(.3,.55,.15));
   float obscured=smoothstep(.14,.65,column);
   float cloudWall=smoothstep(.05,.19,column);
   float depthAtt=exp(-max(depth-.72,0.)*.42);
   float transfer=(1.42-1.31*obscured)*(.28+.72*cloudWall)*depthAtt;
   float relief=clamp(1.+(texture2D(cloud,mapUV(p)+vec2(.003,.006)).g-column)*2.75,.34,1.72);
   float lightInCloud=energy*transfer*luminance*smoothstep(.0,.25,z)*relief;
   vec3 scattered=mix(tint,vec3(.965,.974,1.),.07+.53*energy*energy);
   color+=scattered*(1.-exp(-lightInCloud*1.29));
   color+=vec3(1.,.99,.97)*.18*lightInCloud*energy*energy;
  }
 }
 gl_FragColor=vec4(color,1.-smoothstep(1.-edge,1.,r)*.28);
}`;
function graphics(c){
 const gl=c.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 const program=gl.createProgram();
 function add(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s);
 }
 add(gl.VERTEX_SHADER,'attribute vec2 xy; varying vec2 uv; void main(){gl_Position=vec4(xy,0.,1.);uv=xy*vec2(.5,-.5)+.5;}');
 add(gl.FRAGMENT_SHADER,frag);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(program,'xy');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const u={};for(const k of 'cloud flash vortA vortB axis turn pitch wind t luminance edge tint churn sunlight depth'.split(' '))u[k]=gl.getUniformLocation(program,k);
 const textures=[gl.createTexture(),gl.createTexture()];
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 function upload(i,image){
  // WebGL 1 repeat wrapping and mipmaps require power-of-two textures.
  if(!i&&((image.width&(image.width-1))||(image.height&(image.height-1)))){
   const tex=makeCanvas(2048);tex.height=1024;
   const ctx=tex.getContext('2d');ctx.imageSmoothingQuality='high';
   ctx.drawImage(image,0,0,tex.width,tex.height);image=tex;
  }
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i]);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i?gl.CLAMP_TO_EDGE:gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(i)gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,RES,RES,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,image);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  if(!i)gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(i?u.flash:u.cloud,i);
 }
 return {upload,paint(s){
  gl.viewport(0,0,c.width,c.height);
  gl.uniform4fv(u.vortA,s.w.low);gl.uniform4fv(u.vortB,s.w.high);
  gl.uniform3fv(u.tint,rgb(s.w.hue).map(v=>v/255));
  for(const k of ['axis','turn','pitch','t','luminance','churn','sunlight','depth'])gl.uniform1f(u[k],s[k]);
  gl.uniform1f(u.wind,s.w.wind);gl.uniform1f(u.edge,2.2/c.width);
  gl.drawArrays(gl.TRIANGLES,0,3);
 }};
}
// Software rendering for phones with WebGL disabled and the small comparison views.
function software(c){
 const ctx=c.getContext('2d');let emission,tex,ww,hh,buf,depth,shading,offsets,old,oldTilt;
 function upload(n,img){
   if(n){emission=img;return;}
   ww=img.width;hh=img.height;
   const b=makeCanvas(ww);b.height=hh;const bx=b.getContext('2d');bx.drawImage(img,0,0);
   tex=bx.getImageData(0,0,ww,hh).data;
 }
 function prepare(s){
   const size=c.width;
   buf=ctx.createImageData(size,size);depth=new Float32Array(size*size);
   shading=new Float32Array(size*size);offsets=new Float32Array(size*size*4);
   old=s.axis;oldTilt=s.pitch;
   const C=Math.cos(s.axis),S=Math.sin(s.axis),T=Math.cos(s.pitch),U=Math.sin(s.pitch);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const i=y*size+x,l=i*4,px=((x+.5)/size-.5)*2.18,py=(.5-(y+.5)/size)*2.18,R=px*px+py*py;
     const z=Math.sqrt(Math.max(0,1-R)),sun=-.61*px+.72*py+.39*z;
     const intensity=.24+.72*clamp((sun+.73)/1.57,0,1);
     const b=clamp((sun-.19)/.81,0,1);
     if(R>=1){
       const f=Math.exp(-(Math.sqrt(R)-1)*43);
       buf.data[l]=(70+b*185)*intensity;buf.data[l+1]=(97+b*121)*intensity;
       buf.data[l+2]=(135+b*33)*intensity;buf.data[l+3]=152*f*intensity;
       continue;
     }
     depth[i]=z;
     const xx=C*px+S*py,yy=C*py-S*px;
     const lat=Math.asin(clamp(T*yy-U*z,-1,1)),lon=Math.atan2(xx,T*z+U*yy);
     offsets[l]=(.5+lon/TAU)*ww;offsets[l+1]=(.5-lat/Math.PI)*hh;
     offsets[l+2]=Math.sin(yy*5.3+xx*4.7+z*3.1+Math.sin(xx*8+z*6))*.135+Math.cos(yy*6.4-z*5+xx*11)*.055;
     offsets[l+3]=Math.sin(lon*5.4+lat*4+Math.cos(z*8+xx*7))*4.6+Math.cos(13*lat+lon*11)*1.9;
     shading[i]=.135+Math.pow(Math.max(0,sun+.078),.6)+.055*z;
     const r=(.43*Math.pow(1-z,3.6)+.26*Math.pow(1-z,16))*intensity;
     const blue=clamp((.17-sun)/.81,0,1);
     buf.data[l]=(70+b*185)*r+6*blue;
     buf.data[l+1]=(97+b*121)*r+10*blue;
     buf.data[l+2]=(135+b*33)*r+17*blue;
     buf.data[l+3]=255;
   }
 }
 let dst;
 function paint(s){
   if(!buf||buf.width!==c.width||old!==s.axis||oldTilt!==s.pitch){prepare(s);dst=ctx.createImageData(c.width,c.width);}
   const phase=-s.turn/TAU*ww,flow=s.w.wind*s.churn*ww/TAU,air=Math.sin(s.t*.6)*ww*s.churn/2048,lift=Math.cos(s.t*.54)*s.churn*hh/1152;
   const v=(s.t*.111+.5)%1,blend=Math.sin(v*Math.PI)**2,dx=v-.5,dy=((v+.5)%1)-.5;
   const data=dst.data, tint=rgb(s.w.hue);
   const attenuation=Math.exp(-Math.max(s.depth-.72,0)*.42);
   const smooth=x=>{const f=clamp(x,0,1);return f*f*(3-2*f);};
   const texScale=RES*1.09/c.width;
   data.set(buf.data);
   for(let i=0;i<depth.length;i++){
     if(!depth[i])continue;
     const l=i*4;
     const wx=offsets[l]+phase+flow*offsets[l+2]*dx+offsets[l+3]*air;
     const wy=Math.max(0,Math.min(hh-1.02,offsets[l+1]+offsets[l+3]*lift));
     const u=Math.floor(wx),v=wy|0,f=wx-u,g=wy-v;
     const col=u-ww*Math.floor(u/ww);
     const a=(v*ww+col)*4,b=(v*ww+(col+1===ww?0:col+1))*4;
     const wx2=wx+flow*offsets[l+2]*(dy-dx),u2=Math.floor(wx2),f2=wx2-u2;
     const col2=u2-ww*Math.floor(u2/ww);
     const o=(v*ww+col2)*4,o2=(v*ww+(col2+1===ww?0:col2+1))*4;
     let column=0;
     for(let j=0;j<3;j++){
       const k=a+j,m=b+j;
       const value=(tex[k]*(1-f)+tex[m]*f)*(1-g)+(tex[k+ww*4]*(1-f)+tex[m+ww*4]*f)*g;
       const scnd=(tex[o+j]*(1-f2)+tex[o2+j]*f2)*(1-g)+(tex[o+j+ww*4]*(1-f2)+tex[o2+j+ww*4]*f2)*g;
       const cloud=value*blend+scnd*(1-blend);
       const deck=cloud*Math.min(1,s.depth)+16*(1-Math.min(1,s.depth))+Math.max(0,s.depth-1)*.33*cloud;
       column+=deck*(j===0?.3:j===1?.55:.15);
       data[l+j]+=deck*(s.sunlight*shading[i]*(j===0?1.045:j===1?.99:.965)+.011+j*.014);
     }
     if(s.luminance&&emission){
       const xx=(i%c.width+.5)*texScale-.045*RES-.5,yy=(Math.floor(i/c.width)+.5)*texScale-.045*RES-.5;
       const x=clamp(xx|0,0,RES-2),y=clamp(yy|0,0,RES-2),m=y*RES+x,fx=xx-x,fy=yy-y;
       const energy=((emission[m]*(1-fx)+emission[m+1]*fx)*(1-fy)+(emission[m+RES]*(1-fx)+emission[m+RES+1]*fx)*fy)/255;
       if(energy>.001){
         column/=255;
         const transfer=(1.42-1.31*smooth((column-.14)/.51))*(.28+.72*smooth((column-.05)/.14))*attenuation;
         const wx0=Math.floor(offsets[l]+phase+.003*ww);
         const alt=(Math.min(hh-1,Math.floor(offsets[l+1]+.006*hh))*ww+wx0-ww*Math.floor(wx0/ww))*4;
         const relief=clamp(1+(tex[alt+1]/255-column)*2.75,.34,1.72);
         const light=energy*transfer*s.luminance*smooth(depth[i]*4)*relief,whiten=.07+.53*energy*energy;
         const scattered=1-Math.exp(-light*1.29),core=.18*light*energy*energy*255;
         for(let j=0;j<3;j++)data[l+j]+=(tint[j]*(1-whiten)+(j===0?246:j===1?248:255)*whiten)*scattered+core;
       }
     }
   }
   ctx.putImageData(dst,0,0);
 }
 return {upload,paint};
}
const cache=new Map();
function getMap(w){
 if(cache.has(w.i))return cache.get(w.i);
 const p=new Promise((resolve,reject)=>{
   const img=new Image();img.onload=()=>resolve(img);
   img.onerror=()=>{cache.delete(w.i);reject(Error('Cloud layer unavailable'));};
   img.src=root+'atmosphere-'+w.num+'.webp';
 });
 if(cache.size>=4)cache.delete(cache.keys().next().value);
 cache.set(w.i,p);return p;
}
class Planet{
 constructor(forceCPU=false){
  this.canvas=makeCanvas(500);this.diffuse=new Uint8Array(RES*RES);this.field=new Float32Array(RES*RES);this.events=[];this.next=Infinity;
  if(!forceCPU)try{this.gpu=graphics(this.canvas);}catch(e){console.warn(e.message);this.canvas=makeCanvas(500);}
  this.driver=this.gpu||software(this.canvas);
  this.ready=false;this.flashEnabled=true;this.spin=.65;this.churn=1;this.strength=1;this.sunlight=1;this.depth=1;this.density=50;
  this.maxSize=this.gpu?1280:492;this.lastPaint=-1;this.stormCount=0;
 }
 async select(index){
   const w=worlds[index];this.w=w;this.ready=false;
   this.axis=w.axis*D;this.pitch=0;this.turn=0;this.t=0;this.clock=0;this.stormCount=0;this.luminance=0;
   this.events=[];this.diffuse.fill(0);
   this.rhythm=rand(Math.random()*4294967296);this.rnd=rand(Math.random()*4294967296);
   this.restartWeather();
   const img=await getMap(w);
   if(this.w!==w)return false;
   this.driver.upload(0,img);this.driver.upload(1,this.diffuse);this.ready=true;
   this.lastPaint=-1;return true;
 }
 restartWeather(){
   this.lastCell=null;this.nearby=false;
   this.next=this.clock+.27+this.rhythm()*.91;
 }
 strike(manual=false){
   if(!this.ready)return;
   if(manual){ignite(this,this.clock-.083,true);return;}
   // Preserve sub-frame timing, but never catch up a backlog after a drag.
   const at=this.next<=this.clock&&this.clock-this.next<=.11?this.next:this.clock;
   const e=ignite(this,at,false);
   this.lastCell=e.knots[0].p;
   scheduleNext(this,at);
 }
 paint(size,dt=0,dragging=false,forced=false){
   if(!this.ready)return;
   const width=Math.max(110,Math.min(Math.round(size),this.maxSize));
   if(width!==this.canvas.width){this.canvas.width=this.canvas.height=width;forced=true;}
   if(!dragging){
     this.turn=(this.turn+dt*this.spin*TAU/60);
     this.t+=dt*this.churn;
   }
   this.clock+=dt;
   weatherLight(this,dragging);
   if(forced||this.clock!==this.lastPaint){
     this.driver.paint(this);this.lastPaint=this.clock;
   }
   return this.canvas;
 }
}
G.RavenStorms={worlds,Planet,software,getMap,root,clamp,D};
})(window);
