"""Daily New England snowfall outlook and matched 12 UTC verification."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import json, requests, netCDF4, numpy as np
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

sites=[["Jay Peak","VT",44.929,-72.519],["Stowe","VT",44.531,-72.791],["Sugarbush","VT",44.136,-72.91],["Killington","VT",43.614,-72.808],["Mount Snow","VT",42.96,-72.91],["Loon","NH",44.034,-71.626],["Cannon","NH",44.164,-71.695],["Wildcat","NH",44.258,-71.228],["Bretton Woods","NH",44.25,-71.46],["Sunday River","ME",44.471,-70.862],["Sugarloaf","ME",45.04,-70.315],["Saddleback","ME",44.946,-70.526],["Wachusett","MA",42.495,-71.888],["Jiminy Peak","MA",42.549,-73.292],["Mohawk Mountain","CT",41.83,-73.314],["Yawgoo Valley","RI",41.518,-71.528]]
session=requests.Session()
session.mount("https://", HTTPAdapter(max_retries=Retry(total=2,backoff_factor=1,status_forcelist=[500,502,503,504])))
now=datetime.now(timezone.utc)
day=timedelta(days=1)
anchor=now.replace(hour=12,minute=0,second=0,microsecond=0)
if now<anchor: anchor-=day
def date(t): return t.date().isoformat()
def get(url,**params):
    r=session.get(url,params=params or None,timeout=35)
    r.raise_for_status()
    return r
def models(past):
    host="previous-runs-api" if past else "api"
    field="snowfall_previous_day2" if past else "snowfall"
    r=get(f"https://{host}.open-meteo.com/v1/forecast",
          latitude=','.join(str(s[2]) for s in sites),longitude=','.join(str(s[3]) for s in sites),
          hourly=field,models="gfs_global",timezone="UTC",precipitation_unit="inch",
          start_date=date(anchor-19*day if past else anchor),end_date=date(anchor if past else anchor+7*day))
    result=r.json()
    assert len(result)==len(sites)
    rows=[]
    for m,s in zip(result,sites):
        assert abs(m["latitude"]-s[2])<0.5 and abs(m["longitude"]-s[3])<0.5
        unit=m["hourly_units"][field]
        factor={"cm":1/2.54,"inch":1,"in":1}[unit]
        rows.append({t:v*factor for t,v in zip(m["hourly"]["time"],m["hourly"][field]) if v is not None and v>=0})
    return rows
def totals(rows,end):
    hours=[(end-timedelta(hours=h)).strftime("%Y-%m-%dT%H:00") for h in range(24)]
    return [round(sum(row[t] for t in hours),2) if all(t in row for t in hours) else None for row in rows]
def observed(t):
    url=t.strftime("https://www.nohrsc.noaa.gov/snowfall/data/%Y%m/sfav2_CONUS_24h_%Y%m%d12.nc")
    with netCDF4.Dataset('snow.nc',memory=get(url).content) as ds:
        print(url,[(k,v.shape,getattr(v,'units','')) for k,v in ds.variables.items()])
        def coord(prefix):return next(v[:] for k,v in ds.variables.items() if k.lower().startswith(prefix) and v.ndim==1)
        lat,lon=coord('lat'),coord('lon')
        f=next(v for v in ds.variables.values() if v.shape[-2:]==(len(lat),len(lon)))
        factor={'m':1/.0254,'meters':1/.0254,'mm':1/25.4,'cm':1/2.54,'inches':1,'inch':1,'in':1}[f.units.lower().strip()]
        values=[]
        for name,state,y,x in sites:
            i,j=np.argmin(abs(lat-y)),np.argmin(abs((lon-x+180)%360-180))
            assert abs(lat[i]-y)<0.05 and abs((lon[j]-x+180)%360-180)<0.05
            z=f[...,i,j].squeeze()
            values.append(round(float(z)*factor,2) if not np.ma.is_masked(z) and 0<=float(z)*factor<150 else None)
        return values,url
path=Path('public/weather/snow.json')
old=json.loads(path.read_text()) if path.exists() else {}
hist=old.get('history',[]) if old.get('sites')==sites else []
live=models(False)
outlook={date(anchor+i*day):totals(live,anchor+i*day) for i in range(1,8)}
outlook={d:r for d,r in outlook.items() if any(n is not None for n in r)}
assert len(outlook)>=3
# One route matrix for the Boston trip planner. Cache permanently by ski area.
drives=old.get("drives",{})
if not drives and not old.get("routingAttempted"):
    try:
        coords='-71.0589,42.3601;'+';'.join(f'{lon},{lat}' for _,_,lat,lon in sites)
        res=requests.get('https://router.project-osrm.org/table/v1/driving/'+coords,
            params={'sources':'0','annotations':'duration,distance'},timeout=20,
            headers={'User-Agent':'ForecastAudit/1.0 (https://maxlobel.com/weather)'})
        res.raise_for_status()
        table=res.json()
        for i,(name,*_) in enumerate(sites,1):
            seconds=table["durations"][0][i]
            meters=table["distances"][0][i]
            if seconds and meters and 1200<seconds<26000:
                drives[name]=[round(seconds/900)*15,round(meters/1609.344)]
    except Exception as err:
        print('::warning::Routing unavailable',repr(err))
try:
    prev=models(True)
    for i in range(18):
        if i>=5 and any(h["date"]==date(anchor-i*day) for h in hist):continue
        t=anchor-i*day
        try:
            real,url=observed(t)
            predicted=totals(prev,t)
            if not any(a!=None and b!=None for a,b in zip(real,predicted)):continue
            hist=[h for h in hist if h['date']!=date(t)]
            hist.append(dict(date=date(t),amount=real,forecast=predicted,url=url))
        except Exception as e: print('::warning::NOAA',repr(e))
except Exception as e:print('::warning::Forecast archive',repr(e))
hist.sort(key=lambda h:h['date'],reverse=True)
print('Matched dates:',len(hist))
# Parse each state's dated resort reports separately from model guidance.
from bs4 import BeautifulSoup
from zoneinfo import ZoneInfo
import re, time
today=now.astimezone(ZoneInfo("America/New_York")).date()
bases=old.get('bases') or json.loads((path.parent/'initial-bases.json').read_text())
states=dict(VT='vermont',ME='maine',MA='massachusetts',CT='connecticut',RI='rhodeisland',NH='newhampshire')
for state,slug in states.items():
    link='https://www.skicentral.com/'+slug+'-skireport.html'
    try:
        time.sleep(1)
        res=requests.get(link,timeout=12,headers={'User-Agent':'ForecastAudit (https://maxlobel.com/weather)'})
        res.raise_for_status()
        doc=BeautifulSoup(res.content,'html.parser')
        raw=' '.join(' '.join(doc.stripped_strings).split())
        segments=re.split(r'Last updated\s+(\d{4}-\d\d-\d\d)',raw,flags=re.I)
        for k in range(1,len(segments)-1,2):
            when,body=segments[k:k+2]
            if not 0<=(today-datetime.fromisoformat(when).date()).days<=2:continue
            before=segments[k-1][-210:]
            matches=[(before.lower().rfind(name.lower()),name) for name,st,*_ in sites if st==state]
            pos,name=max(matches)
            if pos<0 or not re.match(r'^.{1,60}?\s+(?:open|closed|reopen|temp(?:orarily)? closed|weekends only)\b',before[pos:],re.I):continue
            if bases.get(name,{}).get('date','')>when:continue
            info=dict(date=when,link=link)
            m=re.search(r'Percent[\s-]*Open\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*["″]\s+(\d+|-)\s+(\d+%|-)',body[:180],re.I)
            if 'closed for snow sports' in body[:190].lower():info.update(closed=True)
            elif m and 0<int(m[1])<=int(m[2] or m[1])<=300:
                info.update(low=int(m[1]),high=int(m[2] or m[1]))
                if m[4]!='-' and int(m[4][:-1])<=100:info.update(pct=int(m[4][:-1]))
            else:continue
            bases[name]=dict(info,checked=now.isoformat())
    except Exception as err:print('Base report',state,repr(err))
bases={n:r for n,r in bases.items() if (today-datetime.fromisoformat(r["date"]).date()).days<=2}
path.write_text(json.dumps(dict(sites=sites,bases=bases,drives=drives,routingAttempted=True,updated=now.isoformat(),outlook=outlook,history=hist[:30]),allow_nan=False,indent=1)+'\n')
