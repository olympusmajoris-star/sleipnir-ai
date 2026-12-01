/* Town clocks and solar elevation are independent of the availability of a weather report. */
(function (G) {
  'use strict';
  const home={name:'Palm Coast',region:'Florida',country:'United States',lat:29.585,lon:-81.207,zone:'America/New_York'};
  const rad=Math.PI/180;
  function parseTown(raw) {
    try {
      const town=JSON.parse(raw);
      if(!town || !town.name || !Number.isFinite(town.lat) || Math.abs(town.lat)>90 || !Number.isFinite(town.lon) || Math.abs(town.lon)>180 || !town.zone)return home;
      new Intl.DateTimeFormat('en',{timeZone:town.zone}).format();
      return town;
    } catch {return home;}
  }
  function solar(town,time=Date.now()) {
    const days=time/86400000-10957.5, anomaly=rad*(357.5291+.98560028*days);
    const longitude=anomaly+rad*(1.9148*Math.sin(anomaly)+.02*Math.sin(2*anomaly)+.0003*Math.sin(3*anomaly)+102.9372+180);
    const e=23.4397*rad, decl=Math.asin(Math.sin(longitude)*Math.sin(e));
    const hour=rad*(280.16+360.9856235*days+town.lon)-Math.atan2(Math.sin(longitude)*Math.cos(e),Math.cos(longitude));
    const latitude=town.lat*rad;
    const elevation=Math.asin(Math.sin(latitude)*Math.sin(decl)+Math.cos(latitude)*Math.cos(decl)*Math.cos(hour))/rad;
    const morning=Math.sin(hour)<0;
    if(elevation < -12)return {tone:'night',label:'Night'};
    if(elevation < -2)return {tone:'twilight',label:morning?'Dawn':'Dusk'};
    if(elevation < 7)return {tone:'golden',label:morning?'Sunrise':'Sunset'};
    return {tone:'daylight',label:'Daylight'};
  }
  const formatTime=(town,date=Date.now())=>new Intl.DateTimeFormat([], {hour:'numeric',minute:'2-digit',timeZoneName:'short',timeZone:town.zone}).format(date);
  const townLabel=t=>[t.name,t.region,t.country].filter(Boolean).join(', ');
  async function json(url) {
    const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(9000)});
    if(!r.ok)throw Error('Weather service unavailable');
    return r.json();
  }
  async function search(term) {
    const q=new URLSearchParams({name:term.trim(),count:'10',language:'en',format:'json'});
    const result=await json('https://geocoding-api.open-meteo.com/v1/search?'+q);
    return (result.results||[]).filter(t=>t.timezone).map(t=>({name:t.name,region:t.admin1||'',country:t.country||'',lat:t.latitude,lon:t.longitude,zone:t.timezone}));
  }
  async function openMeteo(town) {
    const q=new URLSearchParams({latitude:town.lat,longitude:town.lon,current:'weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',timeformat:'unixtime',timezone:'GMT',forecast_days:'1'});
    const {current}=await json('https://api.open-meteo.com/v1/forecast?'+q);
    const code=current?.weather_code, observed=Number(current?.time)*1000;
    if(!Number.isFinite(code)||!Number.isFinite(observed)||Math.abs(Date.now()-observed)>3*3600000)throw Error('No current report');
    const mode=code>=95?'storm':[56,57,66,67].includes(code)?'sleet':[71,73,75,77,85,86].includes(code)?([71,77,85].includes(code)?'flurries':'snow'):[61,63,65,80,81,82].includes(code)?'rain':[51,53,55].includes(code)?'drizzle':code===45||code===48?'fog':code===3?'overcast':code===2||code===1?'clouds':'clear';
    return {mode,observed,source:'Open-Meteo',credit:'Open-Meteo',cover:current.cloud_cover,fog:mode==='fog',windSpeed:current.wind_speed_10m,windFrom:current.wind_direction_10m};
  }
  const forecastCache=new Map();
  async function globalForecast(town) {
    const rounded=n=>String(Math.trunc(n*10000)/10000);
    const query=new URLSearchParams({lat:rounded(town.lat),lon:rounded(town.lon)}).toString();
    const now=Date.now();let cache=forecastCache.get(query);
    if(!cache || cache.expires<=now){
      // The browser identifies the owner Studio by Origin and observes the forecast's cache headers.
      const response=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?'+query,
        {credentials:'omit',referrerPolicy:'strict-origin',signal:AbortSignal.timeout(9000)});
      if(!response.ok)throw Error('Forecast unavailable');
      const data=(await response.json()).properties;
      const expires=Date.parse(response.headers.get('Expires'));
      cache={data,expires:Number.isFinite(expires)?expires:now+30*60000};
      if(forecastCache.size>=16)forecastCache.delete(forecastCache.keys().next().value);
      forecastCache.set(query,cache);
    }
    const issued=Date.parse(cache.data?.meta?.updated_at);
    if(!Number.isFinite(issued)||issued>now+600000||now-issued>12*3600000)throw Error('Forecast update is out of date');
    const hours=cache.data.timeseries||[],slot=hours.find(h=>{const age=now-Date.parse(h.time);return age>=0 && age<3600000;});
    const symbol=slot?.data?.next_1_hours?.summary?.symbol_code;
    if(!symbol)throw Error('No forecast for the current hour');
    const detail=slot.data.instant?.details||{},mode=symbol.includes('thunder')?'storm':symbol.includes('sleet')?'sleet':symbol.includes('snow')?(symbol.includes('light')?'flurries':'snow'):symbol.includes('rain')?(symbol.includes('light')?'drizzle':'rain'):symbol.includes('fog')?'fog':symbol.startsWith('cloudy')?'overcast':symbol.includes('partlycloudy')||symbol.includes('fair')?'clouds':'clear';
    return {mode,observed:Date.parse(slot.time),issued,source:'MET Norway forecast',credit:'MET Norway',
      cover:detail.cloud_area_fraction,fog:mode==='fog',windSpeed:Number.isFinite(detail.wind_speed)?detail.wind_speed*3.6:undefined,windFrom:detail.wind_from_direction};
  }
  async function conditions(town){
    try{return await openMeteo(town);}catch{return globalForecast(town);}
  }
  function townPicker(town,pick) {
    const wrap=document.createElement('div');wrap.className='town-picker';
    const form=document.createElement('form'),input=document.createElement('input'),button=document.createElement('button'),list=document.createElement('div'),status=document.createElement('small');
    input.type='search';input.placeholder='Find another town';input.setAttribute('aria-label','Town or city name');button.textContent='Find town';button.type='submit';form.append(input,button);list.className='town-results';status.setAttribute('role','status');let version=0;
    form.onsubmit=async e=>{
      e.preventDefault();const word=input.value.trim(), stamp=++version;list.replaceChildren();
      if(word.length<2){status.textContent='Enter a town or city name.';return;}
      status.textContent='Finding towns…';
      try{
        const towns=await search(word);if(!wrap.isConnected||stamp!==version)return;
        status.textContent=towns.length?'Choose a location.':'No matching town found.';
        for(const t of towns){const b=document.createElement('button');b.type='button';b.textContent=townLabel(t);b.onclick=()=>pick(JSON.stringify(t));list.append(b);}
      }catch{if(stamp===version)status.textContent='Town search is unavailable. Your selected town is still active.';}
    };
    wrap.append(form,status,list);
    if(town.zone!==home.zone||town.lat!==home.lat||town.lon!==home.lon){const reset=document.createElement('button');reset.type='button';reset.textContent='Use Palm Coast';reset.onclick=()=>pick('');wrap.append(reset);}
    return wrap;
  }
  const api={home,parseTown,solar,formatTime,townLabel,conditions,townPicker};
  if(typeof module!=='undefined')module.exports=api;G.DiningTown=api;
})(typeof window==='undefined'?globalThis:window);
