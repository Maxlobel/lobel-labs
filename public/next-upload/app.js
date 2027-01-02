import {sample,ideas,checks,draft,prompt} from './plan.js'
import {cover} from './art.js'
import {compare,parseCSV,result,targets} from './metrics.js'

const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const esc=x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]))
const paths={
  arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',down:'M6 9l6 6 6-6',plus:'M5 12h14M12 5v14',
  save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z', search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',
  edit:'M15 5l4 4M4 20l4-1L21 6l-3-3L5 16Z',close:'M6 6l12 12M6 18 18 6',copy:'M9 8h11v13H9zM5 16H3V3h12v2',
  star:'M12 2l2.8 6.9 7.2 1-5.4 5 1.4 7.1-6-3.7L6 22l1.4-7.1L2 10l7.2-1Z',
  dial:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  film:'M3 8h18v12H3ZM3 8l-1-4 18-3 1 4zM7 4l2 3m4-4 2 3',
  chart:'M4 20V10m7 10V4m7 16v-7',earn:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M15 8h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9m3-10v2m0 8v2',
  mountain:'M2 19 10 5l5 9 3-5 5 10ZM7 11l3 2 2-3',check:'M4 12l5 5L20 6'
}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const btn=(action,label,cls='',id='')=>`<button type="button" class="${cls}" data-do="${action}" data-id="${esc(id)}">${label}</button>`
const field=(label,key,value='',opts='')=>`<label>${label}<input name="${key}" value="${esc(value)}" maxlength="180" ${opts}></label>`
const area=(label,key,value='',rows=3)=>`<label>${label}<textarea rows="${rows}" name="${key}" maxlength="12000">${esc(value)}</textarea></label>`
const select=(label,key,value,opts)=>`<label>${label}<select name="${key}">${opts.map(o=>`<option ${String(o)===String(value)?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`
const format=['Long form','Short']
const count=x=>Number(x).toLocaleString('en-US',{maximumFractionDigits:2})
const number=(label,k,v,max=1e12,step=1)=>field(label,k,v,`type="number" step="${step}" min="0" max="${max}" placeholder="0"`)
const make=c=>({...c,edits:{},queue:[],saved:[],records:[],earn:{},custom:[]})
const key='next-upload-v1'
let data={channels:[make(sample)],current:0}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
let c=data.channels[data.current], list, tab=0, active, filter='All ideas', query='', limit=6, timer
function update(){list=[...c.custom,...ideas(c)].map(v=>({...v,...c.edits[v.id]}))}
const find=id=>list.find(v=>v.id===id)
const edit=(v,patch)=>{c.edits[v.id]={...c.edits[v.id],...patch}; Object.assign(v,patch)}
function persist(){
  try{localStorage.setItem(key,JSON.stringify(data));$('#storage').textContent='Saved in this browser'}
  catch{$('#storage').textContent='Storage unavailable. Export to keep your changes.';toast('Changes are temporary. Export to keep them.')}
}
function toast(str){const el=$('#toast');el.textContent=str;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2700)}
function open(title,body,submit='',mode='',id=''){
  dialog.innerHTML=`<div class="row"><h2>${title}</h2>${btn('close',icon('close')+'<span class="sr">Close</span>','square')}</div><form data-mode="${mode}" data-id="${id}">${body}${submit?`<button class="primary wide">${submit} ${icon('arrow')}</button>`:''}<p role="alert"></p></form>`
  dialog.showModal();dialog.scrollTop=0
}
function channelForm(newChannel){
  const a=newChannel?{}:c
  open(newChannel?'New channel':'Channel settings',`
    ${field('What do you make videos about?','topic',a.topic,'required placeholder="e.g. Golf equipment"')}
    ${field('Who is watching?','viewer',a.viewer,'placeholder="e.g. Weekend players on a budget"')}
    ${area('Topics to prioritize, separated by commas','subjects',a.subjects,2)}
    <small>List up to 10 in order of importance. We’ll fill any gaps with starter topics.</small>
    ${area('What can you show that others can’t?','edge',a.edge,2)}
    <div class="pair">${select('Upload format','format',a.format,['Both',...format])}${select('Hours per week','pace',a.pace||6,[2,4,6,8,10,15,20])}</div>
    ${newChannel?'': '<small>Existing briefs and saved ideas stay in your workspace.</small>'}`,newChannel?'Build my plan':'Update plan',newChannel?'new':'settings')
}
const bookmark=v=>`<button class="square bookmark" aria-label="${c.saved.includes(v.id)?'Unsave':'Save'} idea" aria-pressed="${c.saved.includes(v.id)}" data-do="save" data-id="${v.id}">${icon('save')}</button>`
const thumb=v=>`<div class="poster">${cover(v,esc)}<b>${v.format==='Short'?'0:30':'6:00'}</b></div>`
const queueButton=v=>c.queue.includes(v.id)?btn('studio','In production '+icon('check'),'secondary',v.id):btn('queue',icon('plus')+' Add to production','secondary',v.id)
function planner(){
  const v=list.find(x=>!c.queue.includes(x.id))||list[0]
  return `<div class="row intro"><h1>Video ideas</h1><div class="actions">${btn('strategy','Channel plan','secondary')}${btn('new',icon('plus')+' New channel','primary')}</div></div>
  <section class="hero">
    <button class="artbtn" data-do="brief" data-id="${v.id}" aria-label="View recommended brief">${thumb(v)}</button>
    <div class="summary">
      <div class="row"><div class="meta"><strong>${icon('star')} ${c.demo&&v.alpine?'Example pick':'Top pick'}</strong><span>${v.format}</span></div>${bookmark(v)}</div>
      <h2>${esc(v.title)}</h2><p>${esc(v.hook)}</p>
      <div class="actions">${btn('brief','View brief '+icon('arrow'),'primary',v.id)}${queueButton(v)}</div>
    </div>
  </section>
  <div class="row bank"><h2>Idea bank <small id="total"></small></h2>
    <div class="actions"><label class="search">${icon('search')}<input type="search" aria-label="Search ideas" value="${esc(query)}" placeholder="Search ideas"></label>
    ${btn('custom',icon('plus')+' New idea','secondary')}
    ${btn('saved',icon('save')+' Saved','secondary '+(filter==='Saved'?'selected':''))}</div>
  </div>
  <div class="filters">${['All ideas','Long form','Short','Comparison','Guide','Field test','Breakdown'].map(f=>btn('filter',f==='Short'?'Shorts':f,filter===f?'selected':'',f)).join('')}</div>
  <div id="cards" class="cards"></div><div id="more"></div>`
}
function cards(){
  const shown=list.filter(v=>(filter==='All ideas'||filter===v.kind||filter===v.format||filter==='Saved'&&c.saved.includes(v.id))&&[v.title,v.subject,v.hook].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const featured=list.find(x=>!c.queue.includes(x.id))||list[0]
  if(!query&&filter==='All ideas'&&shown[0]===featured)shown.push(shown.shift())
  $('#total').textContent=shown.length
  $('#cards').innerHTML=shown.slice(0,limit).map(v=>`<article>
    <button class="tile" data-do="brief" data-id="${v.id}">${thumb(v)}<span class="meta">${esc(v.kind)} · ${v.format}</span><b>${esc(v.title)}</b></button>${bookmark(v)}</article>`).join('')||'<p class="empty">No ideas here yet. Try another filter or bookmark an idea.</p>'
  $('#more').innerHTML=shown.length>limit?btn('more','Show more '+icon('down'),'secondary'):''
}
function strategy(){
  const v=list.find(x=>!c.queue.includes(x.id))||list[0]
  open('Channel plan',`
    <p class="muted">${esc(c.topic)} · ${c.pace} hours a week</p>
    <h3>Viewer promise</h3><p>Help ${esc(c.viewer||'viewers interested in '+c.topic)} make one decision per upload. ${esc(c.edge||'Give them a real example they can check.')}</p>
    <h3>Start with these topics</h3><p>${esc([...new Set(list.map(x=>x.subject))].slice(0,3).join(' · '))}</p>
    <h3>Next shoot</h3><p>${esc(v.title)} Allow about ${v.hours} hours over ${Math.ceil(v.hours/c.pace)} week(s). Reserve 25% for research, 50% for recording and 25% for editing and review.</p>
    <h3>Weekly routine</h3><p>Monday, collect one viewer question and check the sources. Midweek, shoot the test and a vertical opening. On the weekend, edit, caption and publish. Review each upload after 7 and 28 days.</p>
    <h3>How ideas are ordered</h3><p>Original ideas come first. Templates favor your listed topics, time budget and concrete comparisons. The example includes ten editorial picks. These are starting points without live search or demand data.</p>
    <h3>Check the competition</h3><p>Compare three recent uploads. Look for a repeated viewer question the videos leave unanswered. Add the links and question to your brief.</p>
    <a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(c.topic)}">Research on YouTube ↗</a>
    ${btn('settings','Edit channel','secondary wide')}${btn('new','Plan a different channel','primary wide')}`)
}
function brief(v){
  active=v.id
  const short=v.format==='Short'
  return `${btn('back',icon('back')+' Back to '+(tab?'production':'ideas'),'plain')}
  <div class="detail">
    <aside>${thumb(v)}<div class="row"><div class="meta">${v.format} · ~${v.hours}h to make</div>${bookmark(v)}</div>
    <section class="panel"><h3>Production checklist</h3>${checks.map((s,i)=>`<label class="task"><input type="checkbox" data-task="${i}" ${v.done?.includes(i)?'checked':''}>${s}</label>`).join('')}
    <label>Planned upload<input type="date" name="date" value="${esc(v.date)}"></label></section>
    ${btn('log','Log results '+icon('arrow'),'secondary wide',v.id)}</aside>
    <div class="story"><div class="row"><span class="meta">Video brief · ${esc(v.kind)}</span>${btn('custom',icon('edit')+' Edit','secondary',v.id)}</div>
    <h1>${esc(v.title)}</h1><div class="actions">${queueButton(v)}${btn('copy',icon('copy')+' Copy AI prompt','secondary',v.id)}</div>
    <small>Use the prompt in ChatGPT or Claude for a full script, a Maxim shot list and a vertical cut.</small>
    <h3>Opening hook</h3><blockquote>${esc(v.hook)}</blockquote>
    <h3>How to hold attention</h3><p>${esc(v.why)}</p>
    <h3>Shot list</h3><ol><li>Open on ${short?'a vertical closeup':'a wide shot'} that shows the choice in the title.</li><li>${esc(v.source)}</li><li>Put the result on screen beside the original evidence. Close with a question.</li></ol>
    ${area('Sources, competitor links and notes','notes',v.notes,3)}
    ${area('Script draft','script',v.script??draft(v,c),12)}
    <small>Replace bracketed details with verified observations before recording. Edits save in this browser.</small>
    <div class="actions">${btn('script',icon('copy')+' Copy script','secondary',v.id)}${btn('export','Download brief','secondary',v.id)}</div></div>
  </div>`
}
function production(){
  return `<div class="row intro"><h1>Production</h1>${btn('custom',icon('plus')+' New idea','primary')}</div>
  ${c.queue.length?c.queue.map(find).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z')).map(v=>`<section class="panel strip"><div>${thumb(v)}</div><div><span class="meta">${esc(v.date||'Unscheduled')} · ${v.done?.length||0}/6 tasks</span><h3>${esc(v.title)}</h3></div>
  <div class="actions">${btn('brief','Open brief','primary',v.id)}${btn('remove','Remove','secondary',v.id)}</div></section>`).join(''):
  '<div class="panel empty"><h2>Plan your first shoot</h2><p>Add an idea to production to track the script, shoot and release date.</p>'+btn('nav','Browse ideas','primary','0')+'</div>'}`
}

let period='7', viewFormat='Long form'
function analytics(){
  const rows=c.records.filter(r=>r.days===period&&r.format===viewFormat)
  const first=rows[0]
  return `<div class="row intro"><h1>Analytics</h1><div class="actions">${btn('csv','Import CSV','secondary')}${btn('log',icon('plus')+' Log results','primary')}</div></div>
  <div class="row tools"><div class="filters">${format.map(f=>btn('format',f===format[0]?f:'Shorts',viewFormat===f?'selected':'',f)).join('')}</div>
  <div class="filters">${['7','28'].map(d=>btn('period',d+' days',d===period?'selected':'',d)).join('')}</div></div>
  <p>Use the same reporting window and comparable lengths. Compare similar traffic sources in YouTube Studio.</p>
  ${first?`<section class="panel"><span class="accent">Next test · Latest entry</span><h2>${esc(first.title)}</h2><p>${compare(first,rows).tip}</p>
    ${btn('custom','Plan a follow up '+icon('arrow'),'primary','follow')}</section>
    <h2>Upload reviews</h2>${rows.map(r=>{
      const {values,tip,n}=compare(r,rows)
      return `<details class="panel" ${r===first?'open':''}><summary>${esc(r.title)} · ${count(r.views)} views</summary>
        <table><thead><tr><th>Metric</th><th>Video</th><th>Peer median</th></tr></thead><tbody>
        ${values.map(([k,v,m],i)=>`<tr><td>${k}</td>${[v,m].map(x=>'<td>'+(x==null?'N/A':count(x)+(i===2?'':'%'))+'</td>').join('')}</tr>`).join('')}
        </tbody></table>
        <small>${n} other uploads. Each median requires at least three reported values. ${r.impressions!=null?count(r.impressions)+' impressions.':''}</small>
        <p>${tip}</p><p>${esc(r.note)}</p><div class="actions">${btn('revise','Edit','secondary',r.id)}${btn('delete','Delete','secondary',r.id)}</div>
      </details>`}).join('')}`:`<section class="panel empty"><h2>Compare your own uploads</h2><p>Log one video, then add three others to compare how well they attract viewers, hold attention and earn subscribers.</p>${btn('log','Add a video','primary')}</section>`}`
}
function logForm(v,r){
  const f=r?.format||v?.format||viewFormat
  open('Video results',`${field('Video title','title',r?.title||v?.title,'required maxlength="200"')}
    <div class="pair">${select('Format','format',f,format)}${select('Days measured','days',r?.days||period,['7','28'])}</div>
    <div class="pair">${number('Views','views',r?.views).replace('name="views"','name="views" required')}${number('Subscribers gained','subs',r?.subs)}</div>
    <div class="pair">${number('Average viewed (%)','apv',r?.apv,100000,'any')}<div id="rate">${rate(f,r)}</div></div>
    ${number('Impressions','impressions',r?.impressions)}
    ${area('Where did viewers leave? What will you test?','note',r?.note,2)}
    <small>Use percentage points, for example 5.2 for 5.2%. Leave unavailable values blank.</small>`,'Save results','log',r?.id)
}
const rate=(f,r)=>f==='Short'?number('Stayed to watch (%)','stayed',r?.stayed,100,'any'):number('Impression CTR (%)','ctr',r?.ctr,100,'any')
function earnings(){
  const e=c.earn
  return `<div class="row intro"><h1>Monetization</h1>${btn('earn','Update counts','primary')}</div>
  <p>Enter the qualifying counts from <a href="https://studio.youtube.com/" target="_blank" rel="noopener">YouTube Studio → Earn</a>. Windows roll forward each day.</p>
  <div class="pair milestones">${[true,false].map(early=>{
    const {goals,met}=targets(e,early)
    return `<section class="panel"><span class="accent">${met?'Numeric thresholds met':'In progress'}</span><h2>${early?'Fan funding & Shopping':'Ads & Premium'}</h2>
      ${goals.map((goal,i)=>{
        const val=e[['subs','uploads','hours','shorts'][i]]||0
        return goal?`${i===3?'<center>or</center>':''}<div class="progress"><b>${['Subscribers','Public uploads · 90 days','Public watch hours · 365 days','Engaged Shorts views · 90 days'][i]}</b>
        <span>${count(val)} / ${count(goal)}</span><progress value="${Math.min(val,goal)}" max="${goal}"></progress></div>`:''
      }).join('')}
      <small>Meet the subscriber${early?' and upload':''} minimum plus either viewing goal.</small></section>`
  }).join('')}</div>
  <p>Use valid public counts. Shorts feed watch time is excluded from the hours goal. Availability, policies and channel review still apply. <a href="https://support.google.com/youtube/answer/13429240" target="_blank" rel="noopener">Check eligibility ↗</a></p>
  <section class="panel"><h3>Next step</h3><p>${targets(e,false).met?'Check Studio for the relevant ad modules and review your linked AdSense account.':targets(e,true).met?'Check the expanded program in Studio. Consider a membership only if you can sustain a recurring benefit.':'Offer a free checklist tied to the next video. Use viewer questions to decide if a paid guide is worth testing.'}</p>
  <details><summary>Beyond ads</summary><p>When viewers ask about gear, test one clearly disclosed affiliate link. Once a series has consistent reach, pitch a relevant sponsor with the median results of comparable uploads. Pilot a workshop before building a full course.</p></details></section>`
}

function render(){
  const sections=['Ideas','Production','Analytics','Earn']
  $('header').innerHTML=`<div class="wrap">
  <button class="logo" data-do="nav" data-id="0"><svg viewBox="0 0 40 36" aria-hidden="true"><path fill="#fa4828" d="M1 6Q1 1 6 4L25 16Q28 18 25 20L6 32Q1 35 1 30ZM16 3Q18 2 21 4L38 16Q41 18 38 20L21 32Q18 34 16 33L33 18Z"/></svg>Next Upload</button>
  <nav>${sections.map((s,i)=>btn('nav',icon(['grid','film','chart','earn'][i])+s,i===tab?'current':'',i)).join('')}</nav>
  ${btn('channels','<span class="avatar">'+icon(c.demo?'mountain':'film')+'</span><span class="topic">'+esc(c.topic)+'</span>'+icon('down'),'channel')}</div>`
  main.innerHTML=active?brief(find(active)):[planner,production,analytics,earnings][tab]()
  if(tab===0&&!active)cards()
}
function go(i=0){tab=i;active=null;render();window.scrollTo(0,0)}
function reset(){query='';filter='All ideas';limit=6;update();persist();go()}
function download(name,body){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function custom(v,follow){
  const prev=follow?c.records.find(r=>r.days===period&&r.format===viewFormat):null
  open(v?'Edit idea':'New idea',`
    ${field('Working title','title',v?.title||prev?.title,'required')}
    ${select('Format','format',v?.format||prev?.format||format[0],format)}
    ${area('Opening hook','hook',v?.hook,2)}
    ${area('What will you show or test?','why',v?.why||(prev&&compare(prev,c.records).tip),2)}
    ${area('Evidence to collect','source',v?.source,2)}
    ${field('Thumbnail words','words',v?.words.join(' '),'placeholder="Up to three words"')}`,'Save idea','custom',v?.id)
}
document.addEventListener('click',async event=>{
  const el=event.target.closest('[data-do]')
  if(!el)return
  const {do:action,id}=el.dataset,v=find(id),r=c.records.find(x=>x.id===id)
  if(dialog.open)dialog.close()
  switch(action){
    case 'nav':go(+id);break
    case 'channels':open('Your channels',cdata()+btn('new',icon('plus')+' New channel','primary wide')+btn('settings','Edit current channel','secondary wide'));break
    case 'switch':data.current=+id;c=data.channels[data.current];reset();break
    case 'settings':case 'new':channelForm(action==='new');break
    case 'strategy':strategy();break
    case 'custom':custom(v,id==='follow');break
    case 'back':go(tab);break
    case 'save':
      c.saved=c.saved.includes(id)?c.saved.filter(x=>x!==id):[...c.saved,id]
      if(c.saved.includes(id))edit(v,v)
      persist();render();toast(c.saved.includes(id)?'Idea saved':'Removed from saved');break
    case 'brief':active=id;render();window.scrollTo(0,0);break
    case 'queue':if(!c.queue.includes(id))c.queue.push(id);edit(v,v);persist();render();toast('Added to production');break
    case 'studio':go(1);break
    case 'remove':c.queue=c.queue.filter(x=>x!==id);persist();render();toast('Brief kept in Ideas');break
    case 'filter':case 'saved':filter=action==='saved'?(filter==='Saved'?'All ideas':'Saved'):id;limit=6;render();break
    case 'more':limit+=12;cards();break
    case 'backup':download('next-upload.json',JSON.stringify(data,null,2));break
    case 'export':download('video-brief.txt',prompt(c,v)+'\n\n'+checks.map((s,i)=>(v.done?.includes(i)?'[x] ':'[ ] ')+s).join('\n'));break
    case 'copy':case 'script':{
      const s=action==='copy'?prompt(c,v):v.script??draft(v,c)
      try{await navigator.clipboard.writeText(s);toast('Copied to clipboard')}catch{open('Select and copy',area('Text','copy',s,12));dialog.querySelector('textarea').select()}break
    }
    case 'format':viewFormat=id;render();break
    case 'period':period=id;render();break
    case 'log':logForm(v);break
    case 'revise':logForm(null,r);break
    case 'delete':open('Delete results?',`<p>${esc(r.title)}</p>`,'Delete this entry','delete',id);break
    case 'csv':open('Import video results',`<p>Use an English YouTube Studio table CSV for one format and window. Include Video title and Views.</p><small>Optional columns include Impressions, Impressions click-through rate (%), Stayed to watch (%), Average percentage viewed (%) and Subscribers gained. Matching titles in this group are updated.</small>
    <div class="pair">${select('Format','format',viewFormat,format)}${select('Days measured','days',period,['7','28'])}</div><label>Table data<input type="file" name="file" accept=".csv,text/csv" required></label>`,'Import results','csv');break
    case 'earn':open('Qualifying counts',`<p>Copy these totals from the Earn tab.</p>${number('Subscribers','subs',c.earn.subs)}${number('Public uploads in 90 days','uploads',c.earn.uploads)}${number('Valid public watch hours in 365 days','hours',c.earn.hours,1e12,'any')}${number('Valid public engaged Shorts views in 90 days','shorts',c.earn.shorts)}`,'Save counts','earn')
  }
})
function cdata(){return data.channels.map((x,i)=>btn('switch',esc(x.topic)+(x.demo?' · Example':'')+(data.current===i?icon('check'):''),'wide secondary',i)).join('')}
document.addEventListener('input',e=>{
  const el=e.target
  if(el.type==='search'){query=el.value;limit=6;cards()}
  if(active&&main.contains(el)&&['notes','script','date'].includes(el.name)){
    const v=find(active);edit(v,{...v,[el.name]:el.value});persist()
  }
})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.dataset.task!=null){
    const v=find(active)
    edit(v,{...v,done:[...document.querySelectorAll('[data-task]:checked')].map(t=>+t.dataset.task)});persist()
  }
  if(el.name==='format'&&$('#rate'))$('#rate').innerHTML=rate(el.value)
})
dialog.addEventListener('submit',async e=>{
  e.preventDefault()
  const form=e.target,{mode,id}=form.dataset,x=Object.fromEntries(new FormData(form))
  const issue=msg=>form.querySelector('[role=alert]').textContent=msg
  for(const k in x)if(typeof x[k]==='string')x[k]=x[k].trim()
  if(['topic','title'].some(k=>x[k]===''))return issue('Enter a name to continue.')
  if(mode==='settings'||mode==='new'){
    if(x.subjects.split(',').filter(t=>t.trim()).length>10)return issue('Choose up to 10 topics.')
    x.pace=+x.pace
    if(mode==='new'){c=make(x);data.current=data.channels.push(c)-1}
    else Object.assign(c,{...x,demo:c.demo&&x.topic===sample.topic&&x.subjects===sample.subjects})
    dialog.close();reset();return
  }
  if(mode==='custom'){
    const v=find(id)
    const item={...(v||{id:crypto.randomUUID(),kind:'Original',hours:+c.pace,art:c.custom.length+1}),...x,
      subject:v?.subject||x.title,hook:x.hook||'What would change your mind about '+x.title+'?',
      why:x.why||'Start with a prediction, show the test and end with the result.',
      source:x.source||'Collect the original source and film a comparison.',
      words:(x.words||x.title).split(/\s+/).slice(0,3).map(w=>w.slice(0,12))}
    if(v)edit(v,item);else c.custom.unshift(item)
    update();active=item.id;if(tab>1)tab=0;window.scrollTo(0,0)
  }
  if(mode==='delete')c.records=c.records.filter(r=>r.id!==id)
  if(mode==='earn')c.earn=Object.fromEntries(Object.entries(x).map(([k,v])=>[k,+v]))
  if(mode==='log'||mode==='csv'){
    let rows
    if(mode==='csv'){
      if(x.file.size>2000000)return issue('Choose a CSV smaller than 2 MB.')
      try{rows=parseCSV(await x.file.text())}catch(err){return issue(err.message)}
      if(!form.isConnected||!dialog.open)return
    }else{
      for(const k of ['views','impressions','subs','apv','ctr','stayed'])x[k]=x[k]?+x[k]:null
      rows=[x]
    }
    viewFormat=x.format;period=x.days
    const matches=r=>r.format===viewFormat&&r.days===period
    const incoming=new Map(rows.map(row=>[row.title,result(row,viewFormat,period,id||crypto.randomUUID())]))
    if(mode==='csv'){
      for(const old of c.records)if(matches(old)&&incoming.has(old.title)){
        const next=incoming.get(old.title)
        next.id=old.id
        next.note=old.note
      }
    }
    if(mode==='log'&&c.records.some(r=>r.id!==id&&matches(r)&&incoming.has(r.title)))return issue('This title already exists in this window. Edit that entry or use a different title.')
    c.records=[...incoming.values(),...c.records.filter(r=>r.id!==id&&!(matches(r)&&incoming.has(r.title)))]
    tab=2;active=null;window.scrollTo(0,0);toast('Saved '+incoming.size+' result(s)')
  }
  dialog.close();persist();render()
})
update();render()

