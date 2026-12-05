/* Read-only adapter for the exact Studio renderer. No editor, save, auth or draft API. */
(()=>{'use strict';
window.StudioKit={
 W:390,H:844,cur:null,previewCovered:false,componentInstance:false,
 clamp:(x,min,max)=>Math.min(max,Math.max(min,x)),hl(){},highlightsVisible:()=>false,
 status(){},openSectionOf(){},commit(){},setVal(){throw Error('Runtime is read-only');},
 screen(def){
  const defaults={},spec=[];
  def.spec((group,section,target,key,label,type,value,options={})=>{defaults[key]=value;spec.push({group,section,target,k:key,label,type,def:value,...options});});
  def.SPEC=spec;def.DEF=defaults;def.P={...defaults};def.ui={group:'',section:''};
  this.cur=def;return def;
 }
};
})();
