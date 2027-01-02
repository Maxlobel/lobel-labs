export function compare(r,records){
  const group=records.filter(x=>x.id!==r.id&&x.format===r.format&&x.days===r.days)
  const median=k=>{
    const a=group.map(x=>x[k]).filter(Number.isFinite).sort((a,b)=>a-b)
    return a.length>=3?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null
  }
  const short=r.format==='Short', key=short?'stayed':'ctr'
  const metrics=[[key,short?'Stayed to watch':'CTR'],['apv','Average viewed'],['conversion','Subs per 1k views']]
  const values=metrics.map(([k,label])=>[label,r[k],median(k)])
  let tip='Collect three other uploads in this format with the same reporting window and metrics to see a comparison.'
  const low=values.findIndex(([,v,m])=>v!=null&&m!=null&&v<m)
  if(low===0)tip=short?'Test a new first frame. Show the outcome before the setup and compare stayed to watch.':'Test the title or thumbnail first. Check traffic sources in Studio before attributing a CTR change to the cover.'
  else if(low===1)tip='Check the first dip on the retention graph. Move the proof ahead of that moment and retest with a similar length.'
  else if(low===2)tip='Tease a specific follow up before the final cut. Track subscribers gained per 1,000 views.'
  else if(values.every(([,v,m])=>m!=null&&v!=null))tip='Try a sequel. Keep the opening structure and change the subject. See if the next upload also clears these medians.'
  else if(values.some(([,v,m])=>m!=null&&v!=null))tip='No measured rate falls below its median. Fill in missing metrics before choosing a change.'
  return {values,tip,n:group.length}
}
export function parseCSV(s){
  const rows=[]
  let row=[],cell='',quoted=false
  s=s.replace(/^\uFEFF/,'')+'\n'
  for(let i=0;i<s.length;i++){
    const ch=s[i]
    if(ch==='"'){
      if(quoted&&s[i+1]==='"'){cell+='"';i++}
      else quoted=!quoted
    } else if(!quoted&&(ch===','||ch==='\n')){
      row.push(cell.trim());cell=''
      if(ch==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
    }else cell+=ch
  }
  if(quoted)throw Error('Check the quotes in the file.')
  const header=(rows.shift()||[]).map(s=>s.toLowerCase())
  const find=(...labels)=>header.findIndex(x=>labels.includes(x))
  const cols={title:find('video title','title'),views:find('views'),subs:find('subscribers gained'),
    apv:find('average percentage viewed (%)','average percentage viewed'),ctr:find('impressions click-through rate (%)','impressions click-through rate','ctr (%)'),
    stayed:find('stayed to watch (%)','stayed to watch'), impressions:find('impressions')}
  if(cols.title<0||cols.views<0)throw Error('Use a comma separated table with Video title and Views columns.')
  const data=[]
  for(const row of rows){
    const title=row[cols.title]
    if(!title||/^total$/i.test(title))continue
    const r={title:title.slice(0,200)}
    for(const [key,col] of Object.entries(cols)){
      if(key==='title')continue
      const value=row[col]?.replace(/[,%]/g,'')
      r[key]=!value||value==='-'?null:Number(value)
      if(r[key]!=null&&(!Number.isFinite(r[key])||r[key]<0||(['ctr','stayed'].includes(key)&&r[key]>100)))throw Error('Check numeric values for '+title)
    }
    if(r.views!=null)data.push(r)
  }
  if(!data.length||data.length>500)throw Error('Choose between 1 and 500 videos with numeric views.')
  return data
}
export function result(data,format,days,id){
  return {...data,format,days,id,conversion:data.views&&data.subs!=null?data.subs*1000/data.views:null}
}
export function targets({subs=0,uploads=0,hours=0,shorts=0},early){
  const goals=early?[500,3,3000,3000000]:[1000,0,4000,10000000]
  return {goals,met:subs>=goals[0]&&uploads>=goals[1]&&(hours>=goals[2]||shorts>=goals[3])}
}
