import { mkdir, writeFile } from 'node:fs/promises';
const sites={BOS:[42.3606,-71.0098],ORH:[42.2673,-71.8757],BTV:[44.4719,-73.1533],PWM:[43.6425,-70.3044],CON:[43.2027,-71.5023],PVD:[41.7225,-71.4325]};
const folder='public/weather/archive';
await mkdir(folder,{recursive:true});
async function get(url){
 const res=await fetch(url,{headers:{'User-Agent':'ForecastAudit (https://maxlobel.com/weather)'},signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 return (await res.json()).properties;
}
let count=0;
for(const [station,coords] of Object.entries(sites)){
 try{
  const {forecastHourly:url}=await get('https://api.weather.gov/points/'+coords.join(','));
  if(new URL(url).origin!=='https://api.weather.gov')throw Error('Unexpected forecast URL');
  const {updateTime,generatedAt,periods}=await get(url);
  const captured=new Date().toISOString();
  const forecasts=periods.filter(p=>p.temperatureUnit==='F'&&Number.isFinite(p.temperature)&&new Date(p.startTime).getUTCHours()===18&&Date.parse(p.startTime)>Date.now()).map(p=>({valid:new Date(p.startTime).toISOString(),temperatureF:p.temperature}));
  if(!forecasts.length)throw Error('Empty forecast');
  await writeFile(folder+'/'+station+'-'+captured.slice(0,10)+'.json',JSON.stringify({station,coords,url,updateTime,generatedAt,captured,forecasts},null,2)+'\n',{flag:'wx'});
  count++;
 }catch(e){console.warn(station,e.message);if(e.code==='EEXIST')count++}
}
if(!count)throw Error('No NWS snapshots');
