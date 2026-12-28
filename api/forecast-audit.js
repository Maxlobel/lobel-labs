const stations={BOS:[42.3606,-71.0098],ORH:[42.2673,-71.8757],BTV:[44.4719,-73.1533],PWM:[43.6425,-70.3044],CON:[43.2027,-71.5023],PVD:[41.7225,-71.4325]};
const models=['gfs_global','ecmwf_ifs025','icon_global'];
const fields=[1,2,3].map(n=>'temperature_2m_previous_day'+n);
const iso=t=>new Date(t).toISOString().slice(0,10);
const day=86400000;
async function get(url,json=true){
 const r=await fetch(url,{signal:AbortSignal.timeout(14000),headers:{'User-Agent':'ForecastAudit/1.0 (https://maxlobel.com/weather)'}});
 if(!r.ok)throw Error(new URL(url).hostname+' '+r.status);
 return json?r.json():r.text();
}
export function parse(csv){
 const lines=csv.trim().split(/\r?\n/),start=lines.findIndex(l=>l.startsWith('station,valid,'));
 if(start<0)throw Error('Station archive has no header');
 const idx=lines[start].split(',').indexOf('tmpf'),out={};
 for(const l of lines.slice(start+1)){
  const c=l.split(','),time=c[1],n=Number(c[idx]);
  if(!time||!c[idx]?.trim()||!Number.isFinite(n)||n< -80||n>130)continue;
  const delta=Math.abs(Date.parse(time.replace(' ','T')+'Z')-Date.parse(time.slice(0,10)+'T18:00Z'));
  if(delta<=600000&&(!out[time.slice(0,10)]||delta<out[time.slice(0,10)].delta))out[time.slice(0,10)]={time,n,delta};
 }
 return out;
}
export async function audit(code,now=Date.now()){
 const [latitude,longitude]=stations[code],end=iso(now),start=iso(now-46*day),last=iso(now-day);
 const [year1,month1,day1]=start.split('-'),[year2,month2,day2]=end.split('-');
 const obs='https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?'+new URLSearchParams({station:code,data:'tmpf',year1,month1,day1,year2,month2,day2,tz:'Etc/UTC',format:'onlycomma',latlon:'no',elev:'no',missing:'M',trace:'T',direct:'no',report_type:'3'});
 const url='https://previous-runs-api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude,longitude,start_date:start,end_date:last,hourly:fields.join(','),models:models.join(','),temperature_unit:'fahrenheit',timezone:'UTC'});
 const [actual,{hourly:h}]=await Promise.all([get(obs,false).then(parse),get(url)]);
 const rows=[];
 h.time.forEach((t,i)=>{
  const x=actual[t.slice(0,10)];
  if(!t.endsWith('T18:00')||!x)return;
  const predictions=fields.map(f=>models.map(m=>h[f+'_'+m]?.[i]??null));
  rows.push([x.time,x.n,...predictions]);
 });
 if(!rows.some(row=>row[2].every(Number.isFinite)))throw Error('No matched observations');
 return {code,models,obs,url,rows,asOf:iso(now)};
}
export default async function handler(req,res){
 const code=req.query.station||'BOS';
 if(typeof code!=='string'||!Object.hasOwn(stations,code))return res.status(400).json({error:'Unknown station'});
 try{const data=await audit(code);res.setHeader('Cache-Control','public, s-maxage=21600, stale-while-revalidate=86400');res.status(200).json(data)}
 catch(e){console.error(e.message);res.status(503).json({error:'Archive unavailable'})}
}