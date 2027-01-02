// Draws the raised white paper map from street data. Coordinates are half meters, north up.
// paper(ctx, width, height, left, top, metersPerPixel, data, far)
function paper(g,W,H,left,top,res,D,far){
 const X=x=>(x/2-left)/res,Y=y=>(top-y/2)/res,k=1/res;
 const trace=(c,f)=>{let x=f[0],y=f[1];c.moveTo(X(x),Y(y));for(let i=2;i<f.length;i+=2){x+=f[i];y+=f[i+1];c.lineTo(X(x),Y(y))}};
 const roads=far?D.R:D.r,water=far?D.RW:D.w;
 const sh=(c,a,b,x,y)=>{c.shadowColor=a;c.shadowBlur=b;c.shadowOffsetX=x;c.shadowOffsetY=y};
 // water is the bare white sheet, land is a second sheet lying on top of it
 const land=document.createElement('canvas');land.width=W;land.height=H;const l=land.getContext('2d');
 l.fillStyle=res>4?'#dce1e5':'#e3e7ea';l.fillRect(0,0,W,H);l.globalCompositeOperation='destination-out';
 for(const p of water){l.beginPath();for(const r of p){trace(l,r);l.closePath()}l.fill()}
 l.lineCap=l.lineJoin='round';
 if(!far)for(const q of D.ww){const w={river:26,canal:15,stream:4,ditch:3,drain:3}[q[0]]||4;if(w*k<.7)continue;l.lineWidth=w*k;l.beginPath();for(let i=1;i<q.length;i++)trace(l,q[i]);l.stroke()}
 g.fillStyle='#fdfefe';g.fillRect(0,0,W,H);
 const u=Math.max(1,Math.min(9,k*6)),B=res>4?1.55:1;
 g.save();sh(g,'rgba(52,68,84,.42)',7+u*2.2,1+u*.5,2+u*.8);g.drawImage(land,0,0);sh(g,'rgba(52,68,84,.5)',1.5+u*.5,0,1);g.drawImage(land,0,0);g.restore();
 g.lineCap=g.lineJoin='round';
 // name, real width in meters, smallest width in pixels, color, shadow strength
 const C=[['rail',5,.5,'#eef0f2',.25],['service',5,.45,'#f1f3f5',.28],['minor',9,1.15,'#f9fafb',.42],['tertiary_r',9,1.2,'#fdfdfe',.42],['secondary_r',9,1.2,'#fdfdfe',.42],['primary_r',9,1.2,'#fdfdfe',.42],['tertiary',15,2.1,'#ffffff',.5],['secondary',20,2.7,'#ffffff',.52],['primary',24,3.2,'#ffffff',.54],['trunk_r',10,1.4,'#ffffff',.5],['trunk',26,3.4,'#ffffff',.56],['motorway_r',11,1.6,'#ffffff',.52],['motorway',34,4.4,'#ffffff',.6]];
 for(const q of(far?[]:D.a)){const w=(q[0]==='runway'?42:16)*k;if(w<.5)continue;g.beginPath();for(let i=1;i<q.length;i++)trace(g,q[i]);g.lineCap='butt';sh(g,'rgba(52,68,84,.4)',w*.5+2,0,w*.12+.6);g.strokeStyle='#f6f8f9';g.lineWidth=Math.max(1,w);g.stroke();g.lineCap='round'}
 for(const[n,m,px,col,st]of C){const f=roads[n];if(!f||!f.length)continue;if(n==='service'&&res>7)continue;if(n==='rail'&&res>20)continue;const w=Math.max(m*k,px*(far?.7:1));
  const z=new Path2D();for(const q of f)trace(z,q);g.lineWidth=w;g.strokeStyle=col;
  sh(g,`rgba(46,62,78,${Math.min(.95,st*B)})`,Math.min(26,1.6+w*1.15),Math.min(4,w*.1),Math.min(10,.7+w*.3));g.stroke(z);if(w>2.4){sh(g,`rgba(46,62,78,${Math.min(.8,st*.6*B)})`,Math.min(60,w*3.4),Math.min(6,w*.2),Math.min(16,w*.5));g.stroke(z)}sh(g,'transparent',0,0,0);g.stroke(z)}
 // buildings
 if(!far&&res<9){const z=new Path2D();for(const q of D.b)for(let i=1;i<q.length;i++){trace(z,q[i]);z.closePath()}
  const e=Math.min(10,Math.max(.6,3.2*k));sh(g,'rgba(40,56,72,.5)',e*1.7,e*.45,e*.75);g.fillStyle='#ffffff';g.fill(z,'evenodd');sh(g,'transparent',0,0,0);g.fill(z,'evenodd');if(k>1.5){g.strokeStyle='rgba(90,110,128,.28)';g.lineWidth=1;g.stroke(z)}}
}
