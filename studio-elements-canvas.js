/* Background layer painter, shared by full-page and top-section editing. */
(function(G){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number(n)||0));
  function create(){
    const assets=new Map(),states=new Map(),planes=new Map();let disposed=false;
    function source(asset){
      const raw=asset.url||asset.src;if(!raw)return null;
      let u;try{u=new URL(raw,location.href);if(!['https:','http:'].includes(u.protocol))return null;}catch{return null;}
      let a=assets.get(u.href);if(!a){a=document.createElement((asset.kind||asset.mediaKind)==='video'?'video':'img');a.crossOrigin='anonymous';if(a.tagName==='VIDEO'){a.muted=true;a.playsInline=true;a.loop=asset.loop!==false;a.preload='metadata';}a.src=u.href;assets.set(u.href,a);}
      if(a.tagName==='VIDEO'){a.loop=asset.loop!==false;a.playbackRate=clamp(asset.rate||1,.1,4);if(document.hidden)a.pause();else if(a.paused)a.play().catch(()=>{});return a.readyState>=2?a:null;}
      return a.complete&&a.naturalWidth?a:null;
    }
    function draw(output,layers,time,width,height){
      if(disposed)return false;
      let painted=false;
      for(const l of layers||[]){
        if(l.show===false)continue;
        const x=Number(l.x??195)*width/390,y=Number(l.y??422)*height/844,w=Number(l.width??390)*width/390,h=Number(l.height??844)*height/844;
        if(!(w>0&&h>0))continue;painted=true;
        let plane=planes.get(l.id);if(!plane){plane=document.createElement('canvas');planes.set(l.id,plane);}
        const pw=Math.max(1,Math.ceil(w*2)),ph=Math.max(1,Math.ceil(h*2));if(plane.width!==pw||plane.height!==ph){plane.width=pw;plane.height=ph;}
        const ctx=plane.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
        output.save();output.globalAlpha=clamp(l.opacity??1,0,1);output.globalCompositeOperation=['screen','lighten','multiply'].includes(l.blend)?l.blend:'source-over';
        output.translate(x,y);output.rotate((Number(l.rotation)||0)*Math.PI/180);output.scale(l.flipX?-1:1,l.flipY?-1:1);
        const t=time/1000,phase=2*Math.PI*(t+(Number(l.phase)||0))/Math.max(.5,Number(l.period)||6),d=Number(l.distance)||0;
        if(l.motion==='float')output.translate(0,-Math.cos(phase)*d);if(l.motion==='sway')output.translate(-Math.cos(phase)*d,0);if(l.motion==='orbit')output.translate(Math.cos(phase)*d,Math.sin(phase)*d);if(l.motion==='rock')output.rotate(Math.sin(phase)*(Number(l.rotationMotion)||0)*Math.PI/180);
        output.filter=`brightness(${clamp(l.brightness??1,0,3)}) contrast(${clamp(l.contrast??1,0,3)}) saturate(${clamp(l.saturation??1,0,3)}) hue-rotate(${Number(l.hue)||0}deg) blur(${clamp(l.blur||0,0,40)}px)`;
        ctx.beginPath();if(l.radius>0&&ctx.roundRect)ctx.roundRect(-w/2,-h/2,w,h,Math.min(l.radius,w/2,h/2));else ctx.rect(-w/2,-h/2,w,h);ctx.clip();
        if(l.backgroundKind==='gradient'){
          const colors=Array.isArray(l.gradientColors)?l.gradientColors:['#081425','#267b9b'],a=(Number(l.gradientAngle)||0)*Math.PI/180,dx=Math.sin(a)*w/2,dy=-Math.cos(a)*h/2,gr=ctx.createLinearGradient(-dx,-dy,dx,dy);
          colors.forEach((c,i)=>gr.addColorStop(i/Math.max(1,colors.length-1),/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)?c:'#000'));ctx.fillStyle=gr;ctx.fillRect(-w/2,-h/2,w,h);
        }else if(l.backgroundKind==='color'||l.fillOpacity>0){ctx.save();ctx.globalAlpha*=clamp(l.fillOpacity??1,0,1);ctx.fillStyle=l.fill||'#000';ctx.fillRect(-w/2,-h/2,w,h);ctx.restore();}
        if(l.elementType==='debris'&&G.StudioParticles){let state=states.get(l.id);if(!state){state=G.StudioParticles.createState();states.set(l.id,state);}ctx.save();ctx.translate(-w/2,-h/2);G.StudioParticles.render(ctx,l.particles||{},t,w,h,source,state,(c,pw,ph)=>G.StudioSymbols?.draw(c,l.symbols||[],pw,ph,src=>source({url:src,kind:'image'})));ctx.restore();}
        else if(l.src){const media=source({url:l.src,kind:l.mediaKind,loop:l.loop,rate:l.rate});if(media){const sw=media.videoWidth||media.naturalWidth,sh=media.videoHeight||media.naturalHeight;let dw=w,dh=h;if(l.fit!=='fill'){const scale=l.fit==='contain'?Math.min(w/sw,h/sh):Math.max(w/sw,h/sh);dw=sw*scale;dh=sh*scale;}ctx.drawImage(media,-w/2+(w-dw)*clamp(l.cropX??50,0,100)/100,-h/2+(h-dh)*clamp(l.cropY??50,0,100)/100,dw,dh);}}
        if(l.text){ctx.font=`${l.italic?'italic ':''}${Number(l.fontWeight)||600} ${Number(l.fontSize)||15}px ${l.font||'system-ui'}`;ctx.fillStyle=l.textColor||'#fff';ctx.textAlign=l.textAlign||'center';ctx.textBaseline='middle';const tx=l.textAlign==='left'?-w/2+(Number(l.padding)||0):l.textAlign==='right'?w/2-(Number(l.padding)||0):0;const lines=String(l.text).split('\n'),lineHeight=(Number(l.fontSize)||15)*(Number(l.lineHeight)||1.2);lines.forEach((line,i)=>ctx.fillText(line,tx,(i-(lines.length-1)/2)*lineHeight,Math.max(1,w-2*(Number(l.padding)||0))));}
        if(l.elementType!=='debris'&&l.symbols?.length&&G.StudioSymbols){ctx.save();ctx.translate(-w/2,-h/2);G.StudioSymbols.draw(ctx,l.symbols,w,h,src=>source({url:src,kind:'image'}));ctx.restore();}
        if(l.border>0&&l.style!=='image'){ctx.lineWidth=l.border;ctx.strokeStyle=l.borderColor||'#fff';ctx.strokeRect(-w/2+l.border/2,-h/2+l.border/2,w-l.border,h-l.border);}
        ctx.restore();
        const top=clamp(l.fadeTop||0,0,50),bottom=clamp(l.fadeBottom||0,0,50);
        if(top||bottom){ctx.save();ctx.globalCompositeOperation='destination-in';const mask=ctx.createLinearGradient(0,0,0,h);mask.addColorStop(0,top?'transparent':'#000');mask.addColorStop(top/100,'#000');mask.addColorStop(1-bottom/100,'#000');mask.addColorStop(1,bottom?'transparent':'#000');ctx.fillStyle=mask;ctx.fillRect(0,0,w,h);ctx.restore();}
        if(l.shadow>0){output.shadowColor=l.shadowColor||'#000';output.shadowBlur=Number(l.shadowBlur)||0;output.shadowOffsetX=Number(l.shadowX)||0;output.shadowOffsetY=Number(l.shadowY)||0;}
        if(l.glow>0)output.filter+=` drop-shadow(0 0 ${Number(l.glowBlur)||0}px ${l.glowColor||'#64e1ff'})`;
        output.drawImage(plane,-w/2,-h/2,w,h);output.restore();
      }
      return painted;
    }
    function pause(){for(const a of assets.values())a.pause?.();}
    document.addEventListener('visibilitychange',pause);
    return {draw,dispose(){disposed=true;pause();for(const a of assets.values())a.removeAttribute('src');assets.clear();states.clear();planes.clear();document.removeEventListener('visibilitychange',pause);}};
  }
  G.StudioElementsCanvas={create};
})(window);
