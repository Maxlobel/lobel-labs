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
# Keep the source reporting date. Do not renew it when a page is fetched again.
from bs4 import BeautifulSoup
from zoneinfo import ZoneInfo
import re, time
today=now.astimezone(ZoneInfo("America/New_York")).date()
bases=old.get("bases",{})
def keep(name,lo,hi,dt,link):
    if not 0 <= (today-dt).days <= 2 or not 0<int(lo)<=int(hi or lo)<=300:return
    record=dict(low=int(lo),high=int(hi or lo),date=dt.isoformat(),link=link)
    if bases.get(name,{}).get("date","")<=record["date"]:bases[name]=record
def soup(link):
    res=requests.get(link,timeout=7,headers={'User-Agent':'ForecastAudit (https://maxlobel.com/weather)'})
    res.raise_for_status()
    return BeautifulSoup(res.content,'html.parser')
nh="https://www.skinh.com/conditions?resortType=AL"
try:
    doc=soup(nh)
    for block in doc.select('h3,h2'):
        label=block.get_text(" ",strip=True)
        for name,st,*_ in sites:
            if st!='NH' or not label.startswith(name):continue
            for parent in block.parents:
                raw=' '.join(parent.stripped_strings)
                if raw.count('Last Updated')>1:break
                m=re.search(r'Base:\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*["″].*?Last Updated:\s*(\d+\.\d+\.\d+)',raw)
                if m:
                    keep(name,*m.groups()[:2],datetime.strptime(m[3],'%m.%d.%Y').date(),nh)
                    break
except Exception as err:print('Ski NH',repr(err))
slugs='jay-peak-resort stowe-mountain-resort sugarbush-resort killington-resort mount-snow-resort loon-mountain-resort cannon-mountain wildcat-mountain bretton-woods sunday-river sugarloaf saddleback-mountain-resort wachusett-mountain-ski-area jiminy-peak-mountain-resort mohawk-mountain-ski-area yawgoo-valley-ski-area'.split()
states=dict(VT='vermont',ME='maine',MA='massachusetts',CT='connecticut',RI='rhode-island',NH='new-hampshire')
for (name,st,*_),slug in zip(sites,slugs):
    if st=='NH' and bases.get(name,{}).get("link")==nh and bases[name]["date"]>=(today-timedelta(days=1)).isoformat():continue
    link='https://snocountry.com/snow-report/'+states[st]+'/'+slug+'/'
    try:
        time.sleep(1)
        raw=' '.join(soup(link).stripped_strings)
        m=re.search(r'Base Depth\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*["″]',raw,re.I)
        d=re.search(r'Updated on:\s*(\d+/\d+/\d+)',raw,re.I)
        if m and d:keep(name,m[1],m[2],datetime.strptime(d[1],'%m/%d/%Y').date(),link)
    except Exception as err:print(name,repr(err))
bases={n:r for n,r in bases.items() if (today-datetime.fromisoformat(r["date"]).date()).days<=2}

path.write_text(json.dumps(dict(sites=sites,bases=bases,drives=drives,routingAttempted=True,updated=now.isoformat(),outlook=outlook,history=hist[:30]),allow_nan=False,indent=1)+'\n')
