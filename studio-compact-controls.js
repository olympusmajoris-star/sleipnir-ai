/* Compact rotary controls retain the original input, keyboard behavior and save handlers. */
(() => {
  'use strict';
  const knobs=new Map();let queued=false;
  const labelFor=input=>input.getAttribute('aria-label')||input.closest('.row')?.querySelector('.lab span')?.textContent||input.closest('.pg-row')?.querySelector('label')?.textContent||'';
  function refresh(input,knob){
    const min=Number(input.min)||0,max=Number(input.max)||100,value=Number(input.value)||0,ratio=(value-min)/(max-min||1);
    knob.style.setProperty('--knob-angle',(-135+Math.max(0,Math.min(1,ratio))*270)+'deg');knob.setAttribute('aria-valuenow',String(value));knob.setAttribute('aria-valuemin',String(min));knob.setAttribute('aria-valuemax',String(max));knob.disabled=input.disabled;
  }
  function enhance(input){
    if(knobs.has(input)||!/(speed|spin|rotation|angle|hue|drift|turn|period|brightness|opacity|glow|scale|size|saturation|contrast|blur|fade|strength)/i.test(labelFor(input)))return;
    const knob=document.createElement('button');knob.type='button';knob.className='studio-knob';knob.setAttribute('role','slider');knob.setAttribute('aria-label',labelFor(input));knob.title=labelFor(input)+' · drag vertically; arrow keys for exact steps';
    knob.innerHTML='<span aria-hidden="true"></span>';
    const put=(value,commit)=>{
      const min=Number(input.min)||0,max=Number(input.max)||100,step=Number(input.step)||1;
      const next=Math.max(min,Math.min(max,Math.round((value-min)/step)*step+min));input.value=String(Number(next.toFixed(6)));input.dispatchEvent(new Event('input',{bubbles:true}));if(commit)input.dispatchEvent(new Event('change',{bubbles:true}));refresh(input,knob);
    };
    let drag=null;
    knob.onpointerdown=e=>{if(knob.disabled||e.button!==0)return;e.preventDefault();drag={id:e.pointerId,y:e.clientY,value:Number(input.value)};knob.setPointerCapture(e.pointerId);};
    knob.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const span=(Number(input.max)||100)-(Number(input.min)||0);put(drag.value+(drag.y-e.clientY)*span/(e.shiftKey?1800:180),false);};
    const finish=e=>{if(drag?.id!==e.pointerId)return;drag=null;input.dispatchEvent(new Event('change',{bubbles:true}));};knob.onpointerup=finish;knob.onpointercancel=finish;
    knob.onkeydown=e=>{const dir={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(!dir&&!['Home','End'].includes(e.key))return;e.preventDefault();put(e.key==='Home'?Number(input.min):e.key==='End'?Number(input.max):Number(input.value)+dir*(Number(input.step)||1),true);};
    input.classList.add('studio-knob-source');input.tabIndex=-1;input.setAttribute('aria-hidden','true');input.before(knob);knobs.set(input,knob);refresh(input,knob);
  }
  function sync(){queued=false;document.querySelectorAll('#controls input[type=range],#panel input[type=range]').forEach(enhance);for(const [input,knob]of knobs){if(!input.isConnected){knobs.delete(input);continue;}refresh(input,knob);}}
  function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
  for(const event of ['input','change','click'])document.addEventListener(event,schedule);
  schedule();
})();
