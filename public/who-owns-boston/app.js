'use strict';
const $=id=>document.getElementById(id);
const cats=['Food & coffee','Going out','Gyms','Sports & media','Buildings & energy','Hotels','Health, dental & vets','Tech & biotech','Home & family'];
const labels={c:'Control',p:'Investment',v:'Funding',d:'Lender',s:'Pending sale',l:'Local or public',u:'Unknown'};
const colors={c:'#006453',p:'#80401e',v:'#562f85',d:'#54626e',s:'#985108',l:'#245790',u:'#536069'};
const symbol={c:'C',p:'I',v:'V',d:'D',s:'S',l:'L',u:'?'};
const mark=k=>'<span class="mark" style="--ink:'+colors[k]+'">'+symbol[k]+'</span>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>s.normalize('NFD').toLowerCase().replace(/\bsouthie\b/g,'south boston').replace(/\bstreet\b/g,'st').replace(/\bavenue\b/g,'ave').replace(/\bboulevard\b/g,'blvd').replace(/[^a-z0-9]/g,'');
const owners=p=>[...new Set(p.links.map(l=>l.owner))];
const path=(key,value)=>'#'+key+'='+encodeURIComponent(value);
const link=(key,value,title=value)=>'<a href="'+path(key,value)+'">'+esc(title)+'</a>';
const firmLink=f=>link('firm',f);
const subtitle=p=>[p.address,p.area&&link('area',p.area),cats[p.category]].filter(Boolean).join(' · ');
const mail='mailto:maxlobel1@gmail.com?subject=Boston%20ownership%20correction%20';
let finance={deals:[]},data=[],portfolios=[],map,group,shown=[],previous='',openOwners=new Set(),params=new URLSearchParams();
const badge=k=>'<span class="badge" data-rel="'+esc(k)+'">'+esc(({fund:'Fund managed',seller:'Seller · pending sale',...labels})[k]||'Unknown')+'</span>';
// Trace each record independently. Never infer a new link by joining two different records.
function pathsFor(p){
 if(!p.links.length)return [{root:'Ownership unknown',edges:[],p}];
 function climb(child,edges,visited){
  const parents=p.links.filter(l=>l.child===child&&!visited.has(l.owner));
  if(!parents.length)return [{root:child,edges:edges.slice().reverse(),p}];
  return parents.flatMap(l=>climb(l.owner,[...edges,l],new Set([...visited,l.owner])));
 }
 const paths=climb(p.name,[],new Set([p.name]));return p.status==='u'?[...paths,{root:'Ownership unknown',edges:[],p}]:paths;
}
function uniquePlaces(paths){return [...new Map(paths.map(x=>[x.p.id,x.p])).values()]}
function buildPortfolios(records){
 const byOwner=new Map();
 for(const p of records)for(const path of pathsFor(p)){
  if(!byOwner.has(path.root))byOwner.set(path.root,[]);
  byOwner.get(path.root).push(path);
 }
 return [...byOwner].map(([name,paths])=>({name,paths,count:uniquePlaces(paths).length})).sort((a,b)=>
  groupTier(a)-groupTier(b)||largestLocal(b)-largestLocal(a)||a.name.localeCompare(b.name));
}
function matchesPath(x){
 const p=x.p, firm=params.get('firm'), area=params.get('area'), category=params.get('category'), type=params.get('type'), q=clean($('query').value);
 const names=[x.root,...x.edges.flatMap(l=>[l.owner,l.child])];
 return (!firm||names.includes(firm))&&(!area||p.area===area)&&(!category||cats[p.category]===category)&&(!type||p.status===type||x.edges.some(l=>l.rel===type))
  &&(!q||clean([p.name,p.address||'',p.area||'',p.city||'',cats[p.category],...names].join(' ')).includes(q));
}
function buildTree(paths){
 const nodes=new Map();
 for(const x of paths){
  const edge=x.edges[0], leaf=x.edges.length<=1, name=leaf?x.p.name:edge.child, key=JSON.stringify([name,edge?.rel,leaf?x.p.id:null]);
  if(!nodes.has(key))nodes.set(key,{name,edge,leaf,p:x.p,paths:[]});
  nodes.get(key).paths.push({...x,edges:x.edges.slice(1)});
 }
 return [...nodes.values()].sort((a,b)=>Number(a.leaf)-Number(b.leaf)||a.name.localeCompare(b.name));
}
function sharedRoots(p,root){
 const peers=[...new Set(pathsFor(p).map(x=>x.root))].filter(n=>n!==root&&!groupedOwner(n));
 return peers.length?'<small class="peers">Other documented connections: '+esc(peers.join(', '))+'</small>':'';
}
function tree(paths){
 return '<ul class="tree">'+buildTree(paths).sort((a,b)=>Number(b.name==="Dunkin'")-Number(a.name==="Dunkin'")||Number(b.name==='Inspire Brands')-Number(a.name==='Inspire Brands')||Number(a.leaf)-Number(b.leaf)).map(n=>{
  const tag=badge(n.edge?.rel||'u');
  if(!n.leaf)return '<li><details class="branch" open><summary><span class="branch-name">'+esc(n.name)+'</span>'+tag+'</summary>'+tree(n.paths)+'</details></li>';
  const deal=forPlace(n.p,n.paths[0].root).find(d=>d.scope==='boston');
  const price=deal?'<span class="sale"><small>'+esc(deal.type.replace('Joint property purchase','Joint sale total'))+' · '+deal.date.slice(0,4)+'</small><b>'+dollar(deal.usdBillions)+'</b></span><span class="local-bar"><i style="width:'+deal.usdBillions*1000/localScale()*100+'%"></i></span>':'';
  return '<li><a class="place" href="'+path('place',n.p.id)+'"><span class="pair"><strong>'+esc(n.name)+'</strong>'+tag+'<span aria-hidden="true">›</span></span>'+price+'</a></li>';
 }).join('')+'</ul>';
}
const groupedOwner=n=>['Local or individual owner','Ownership unknown'].includes(n);
const dollar=n=>'$'+(n>=1000?Number((n/1000).toFixed(3))+'T':n>=1?Number(n.toFixed(3))+'B':Number((n*1000).toFixed(2))+'M');
const sourceAnchor=url=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(new URL(url).hostname.replace(/^www\./,''))+' ↗</a>';
const lenderOnly=g=>g.paths.every(x=>x.edges.some(l=>l.rel==='d'));
const forPlace=(p,root)=>finance.deals.filter(d=>(d.id===p.id||(d.relatedIds||[]).includes(p.id))&&(!root||d.parties.includes(root)));
const forGroup=g=>finance.deals.filter(d=>d.parties.includes(g.name)&&g.paths.some(x=>x.p.id===d.id||(d.relatedIds||[]).includes(x.p.id)));
const largestLocal=g=>Math.max(0,...forGroup(g).filter(d=>d.scope==='boston').map(d=>d.usdBillions));
const groupTier=g=>lenderOnly(g)?3:g.name==='Ownership unknown'?4:g.name==='Local or individual owner'?2:largestLocal(g)>0?0:1;
const scopeLabel=d=>d.scope==='boston'?'Boston property deal':d.scope==='other'?'Outside Boston / regional deal':'Whole company or franchise';
const localScale=()=>Math.max(1,...finance.deals.filter(d=>d.scope==='boston').map(d=>d.usdBillions*1000));
const rootRel=x=>['d','s','seller','v','p','l','c','fund'].find(rel=>x.edges.some(e=>e.rel===rel))||'u';
function dealDetails(places,root){
 const ids=new Set(places.map(p=>p.id));
 const deals=finance.deals.filter(d=>(ids.has(d.id)||(d.relatedIds||[]).some(id=>ids.has(id)))&&(!root||d.parties.includes(root)));
 if(!deals.length)return '<p class="financial-source">No documented transaction amount for this selection. Unknown does not mean zero.</p>';
 return '<div class="deal-box"><h3>Documented transactions</h3>'+deals.map(d=>'<div class="deal"><div class="deal-value"><strong>'+dollar(d.usdBillions)+'</strong><small>'+esc(scopeLabel(d))+'</small>'+(d.scope==='company'?'<small class="scope-warning">Boston amount unknown</small>':'')+'</div><div><span>'+esc(data.find(p=>p.id===d.id)?.name||'')+' · '+esc(d.type)+'</span><small>'+esc(d.date)+' · '+esc(d.parties.join(' + '))+' · '+sourceAnchor(d.source)+'</small><small>'+esc(d.detail)+'</small><small>Reviewed '+esc(d.checked)+'</small></div></div>').join('')+'</div>';
}

function answer(p){
 const roles={c:'Owner',l:'Owner',v:'Funding',p:'Investor (share unknown)',d:'Lending',s:'Proposed buyer',seller:'Seller',fund:'Fund manager'};
 const rows=p.status==='u'?['Ownership unknown']:[];
 for(const edge of p.links){
  rows.push(edge.child===p.name?(roles[edge.rel]||'Connection')+' · '+edge.owner:edge.child+' · '+(roles[edge.rel]||'Connection')+' · '+edge.owner);
 }
 return rows.map(row=>'<span>'+esc(row)+'</span>').join('');
}
function result(p){
 const local=forPlace(p).find(d=>d.scope==='boston');
 return '<a class="result" href="'+path('place',p.id)+'"><div><strong>'+esc(p.name)+'</strong><small>'+esc([p.address,p.area,cats[p.category]].filter(Boolean).join(' · '))+'</small><div class="answer">'+answer(p)+'</div>'+(local?'<small>'+dollar(local.usdBillions)+' whole property price · '+esc(local.date.slice(0,4))+'</small>':'')+'</div><span aria-hidden="true">›</span></a>';
}
const tabs=['All','Food & drink','Boston property','Sports','Health','Entertainment','Tech','Home','Energy','Regional property'];
function sector(p){
 if(p.id===46)return 8;
 if([4,5].includes(p.category))return p.city==='Boston'?2:9;
 return [1,5,5,3,2,2,4,6,7][p.category];
}
function comparison(tab, scoped){
 const panel=$('comparison');
 const deals=finance.deals.filter(d=>d.scope==='boston'&&shown.some(p=>p.id===d.id))
  .sort((a,b)=>b.usdBillions-a.usdBillions);
 panel.hidden=deals.length<2;
 if(panel.hidden){panel.innerHTML='';return}
 const rows=deals.map(d=>{
  const p=shown.find(x=>x.id===d.id);
  const kind=d.parties.length>1?'Joint purchase':d.type.includes('auction')?'Auction':'Purchase';
  return '<a class="compareRow" href="'+path('place',p.id)+'"><span class="buyer">'+esc(d.parties.join(' + '))+'</span><b>'+dollar(d.usdBillions)+'</b><small>'+esc(p.name)+' · '+kind+' · '+esc(d.date.slice(0,4))+'</small><span class="track" aria-hidden="true"><i style="width:'+100*d.usdBillions*1000/localScale()+'%"></i></span></a>';
 });
 const compact=!tab&&!scoped;
 panel.innerHTML='<h2>Boston property sales</h2><p>Full sale prices · Buyer contributions unknown</p>'+rows.slice(0,compact?3:rows.length).join('')+
  (compact&&rows.length>3?'<a class="allSales" href="#browse=Boston+property">Compare all '+rows.length+' sales →</a>':'');
}
const visited=new Set();
function render(){
 const q=$('query').value.trim(), scoped=!!(q||params.get('firm')||params.get('area')||params.get('category')||params.get('type'));
 const tab=tabs.indexOf(params.get('browse'))>0?tabs.indexOf(params.get('browse')):0;
 $('tabs').innerHTML=tabs.map((label,i)=>{
  const next=new URLSearchParams(params);
  if(i)next.set('browse',label);else next.delete('browse');
  return '<a href="#'+esc(next.toString())+'" '+(i===tab?'aria-current="page"':'')+'>'+esc(label)+'</a>';
 }).join('');
 const visible=portfolios.map(g=>({...g,key:tab+'|'+g.name,paths:g.paths.filter(x=>(!tab||sector(x.p)===tab)&&matchesPath(x))})).filter(g=>g.paths.length);
 shown=uniquePlaces(visible.flatMap(g=>g.paths));
 comparison(tab,scoped);
 const rank=g=>groupedOwner(g.name)?5:lenderOnly(g)?4:g.paths.every(x=>['seller','s'].includes(rootRel(x)))?3:tab===2?0:g.name==='Roark Capital'?-1:g.paths.some(x=>['c','l'].includes(rootRel(x)))?0:1;
 visible.sort((a,b)=>rank(a)-rank(b)||(tab===2?largestLocal(b)-largestLocal(a):0)||a.name.localeCompare(b.name));
 if(!scoped&&visible.length&&!visited.has(tab)){openOwners.add(visible[0].key);visited.add(tab)}
 const ownerCard=g=>{
  const places=uniquePlaces(g.paths);
  const isOpen=openOwners.has(g.key);
  const groupName=g.name==='Local or individual owner'?'Local and individual owners':g.name;
  const groupNote=g.name==='Local or individual owner'?'<p class="group-note">Independent owners grouped for privacy. These businesses do not necessarily share an owner.</p>':'';
  const names=lenderOnly(g)?'Financing · '+places.map(p=>p.name).join(' · '):places.slice(0,3).map(p=>p.name).join(' · ')+(places.length>3?' …':'');
  const role=g.name==='Ownership unknown'?places.length+' entries':'';
  const body=groupedOwner(g.name)?places.map(result).join(''):tree(g.paths);
  return '<details class="owner" data-owner="'+esc(g.key)+'" '+(isOpen?'open':'')+'><summary><div class="owner-text"><div class="headline"><h2>'+esc(groupName)+'</h2><small>'+role+'</small></div><div class="preview">'+esc(names)+'</div></div><span class="chevron" aria-hidden="true"></span></summary><div class="portfolio">'+groupNote+body+'</div></details>';
 };
 if(scoped){
  const exact=p=>clean(p.name)===clean(q)||clean(p.address||'')===clean(q);
  shown.sort((a,b)=>Number(exact(b))-Number(exact(a))||a.name.localeCompare(b.name));
  $('list').innerHTML=shown.length?'<div class="section-list">'+shown.map(result).join('')+'</div>':'<p class="empty">No entry found. Coverage is incomplete. Try a shorter name or <a href="'+mail+encodeURIComponent(q)+'">suggest a place</a>.</p>';
 }else $('list').innerHTML=visible.map(ownerCard).join('');
 $('context').textContent=scoped?[params.get('firm')||params.get('area')||'',shown.length+' '+(shown.length===1?'result':'results')].filter(Boolean).join(' · '):shown.length+' entries · '+shown.filter(p=>p.status==='u').length+' ownership unknown';

 if(scoped){const clear=document.createElement('a');clear.href='#';clear.textContent=' Clear';$('context').append(clear)}
 const mapMode=params.get('view')==='map';$('atlas').hidden=!mapMode;
 const next=new URLSearchParams(params);if(mapMode)next.delete('view');else next.set('view','map');
 $('view').href='#'+next;$('view').textContent=mapMode?'Hide map':'Map';
 if(mapMode)requestAnimationFrame(draw);
}
function draw(){
 const located=shown.filter(p=>p.point);
 $('legend').innerHTML=[...new Set(located.map(p=>p.status))].map(badge).join('');
 $('map-note').textContent=located.length+' mapped locations. Brands and records without coordinates remain in the directory.';
 if(!window.L){$('map').textContent='Map unavailable. All entries remain in the directory.';return}
 if(!map){
  $('map').replaceChildren();map=L.map('map',{scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  group=L.featureGroup().addTo(map);
 }
 map.invalidateSize();group.clearLayers();
 for(const p of located){
  const icon=L.divIcon({html:mark(p.status),className:'pin',iconSize:[30,30]});
  L.marker(p.point,{icon,title:p.name,alt:p.name}).addTo(group).bindPopup(link('place',p.id,p.name)+'<br>'+badge(p.status)+'<div class="answer">'+answer(p)+'</div>');
 }
 if(located.length)map.fitBounds(group.getBounds(),{padding:[35,35],maxZoom:15,animate:false});
 else map.setView([42.354,-71.062],12);
}
let returnY=0;
document.addEventListener?.('click',e=>{if(e.target.closest('a[href^="#place="],a[href="#method"]')&&!$('explore').hidden)returnY=window.scrollY});
function route(){
 const restore=!$('detail').hidden&&location.hash===previous;
 params=new URLSearchParams(location.hash.slice(1));
 const p=data.find(x=>String(x.id)===params.get('place')),detail=p||params.has('method');
 $('intro').hidden=$('explore').hidden=!!detail;
 $('detail').hidden=!detail;
 if(detail){
  $('detail').innerHTML='<a class="back" href="'+esc(previous||'#')+'">← Back to directory</a>'+(p?profile(p):method());
  document.title=(p?p.name:'Methodology')+' | Who owns Boston?';
 }else{
  if(params.get('firm'))openOwners.add(params.get('firm'));
  $('query').value=params.get('query')||'';
  render();previous=location.hash;
  document.title='Who owns Boston? | Max Lobel';
 }
 window.scrollTo(0,restore?returnY:0);
}
$('query').addEventListener('input',()=>{
 // Typing starts a fresh search while keeping the optional map setting.
 const mapMode=params.get('view');params=new URLSearchParams();
 if(mapMode)params.set('view',mapMode);
 if($('query').value)params.set('query',$('query').value);
 history.replaceState(null,'','#'+params);previous=location.hash;render();
});
$('list').addEventListener('toggle',e=>{
 if(!e.target.classList.contains('owner')||!e.target.isConnected)return;
 if(e.target.open)openOwners.add(e.target.dataset.owner);else openOwners.delete(e.target.dataset.owner);
},true);
Promise.all(['/who-owns-boston/records.json','/who-owns-boston/transactions.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Directory unavailable');return r.json()}))).then(([records,money])=>{
 finance=money;data=records;portfolios=buildPortfolios(data);window.addEventListener('hashchange',route);route();
}).catch(e=>{$('list').textContent='Unable to open the directory. Please reload.';console.error(e)});
function evidence(s,lead=false){
 return '<small><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+(lead?'Research link':'Source')+' · '+new URL(s.url).hostname.replace(/^www\./,'')+' ↗</a>'+(s.period?' · '+esc(s.period):'')+'<br>Last reviewed '+s.checked+'</small>';
}
function related(p){
 const parent=p.links.find(l=>l.child===p.name&&l.rel==='c'&&!groupedOwner(l.owner))?.owner;
 if(!parent)return '';
 const peers=data.filter(x=>x.id!==p.id&&x.links.some(l=>l.rel==='c'&&l.owner===parent&&l.child===x.name));
 return peers.length?'<h2>Also owned by '+esc(parent)+'</h2><div class="related">'+peers.map(x=>link('place',x.id,x.name)).join('')+'</div>':'';
}
function profile(p){
 const verb={c:'Owned by',p:'Minority or undisclosed investment from',v:'Growth funding from',d:'Financed by (not ownership)',s:'Proposed buyer',l:'Owned by',fund:'Fund managed by'};
 return '<h1>'+esc(p.name)+'</h1><p>'+subtitle(p)+'</p><div class="answer lead">'+answer(p)+'</div>'+
 '<p>'+(p.category===5||p.category===4&&p.id!==46?'This record covers real estate only. Businesses at this address may have different owners.':'Investment in a brand or company does not establish who operates a particular location.')+'</p>'+
 related(p)+(p.status==='s'?'<p>A sale was announced. Closing has not been verified.</p>':'')+
 (p.researchNote?'<section class="research-note"><p>'+esc(p.researchNote)+'</p>'+evidence(p.sources[p.researchSource])+'</section>':'')+(forPlace(p).length?dealDetails([p]):'')+'<h2>Ownership and financing evidence</h2><p>Links reflect the cited evidence at the time. Later changes may be missing.</p>'+
 (p.links.map(l=>'<section><p>'+esc(l.child)+'</p>'+ (l.rel==='seller'?'Seller':verb[l.rel])+' <strong>'+firmLink(l.owner)+'</strong><small>'+l.confidence+'</small>'+(l.note?'<p>'+esc(l.note)+'</p>':'')+evidence(p.sources[l.source])+'</section>').join('')||'<section>Unknown. We could not trace ownership with sufficient evidence.'+evidence(p.sources[0],true)+'</section>')+
 (p.links.length? p.sources.map((s,i)=>p.links.some(l=>l.source===i)||i===p.researchSource?'':'<section class="additional-source"><p>Additional research source</p>'+evidence(s,true)+'</section>').join(''):'')+'<p><a href="'+mail+encodeURIComponent(p.name)+'">Report a correction</a></p>'
}
function method(){
 return '<h1>How we check ownership</h1><p>This December 2026 directory began with a search for investor holdings. It mixes individual properties, portfolios, businesses and brands. Each counts once. Unknown counts refer only to these entries. No citywide estimate is possible.</p><h2>Reading the dollar amounts</h2><p>Boston property transactions are historical prices for whole properties located in Boston. They may include joint buyers and debt; they do not establish invested equity or current value. The opening example is an editorial selection. Boston property sorts firms by their largest listed transaction. Counts cover distinct entries. A place can have multiple connections. The same joint deal can appear under multiple participants; never add those amounts. Each bar starts at zero and uses the largest listed Boston property sale as its maximum. The comparison shows each transaction once, including joint buyers together. Historical prices are in nominal dollars. They do not measure the current size of each portfolio. Company acquisitions, financing rounds, commitments, and deals outside Boston appear separately and are not ranked. A company-level amount is not a Boston allocation. Unknown is not zero. We do not use global assets under management as a proxy for Boston investment.</p><h2>How to read the map</h2><p>Pins mark approximate locations. Chains, portfolios and addresses without reliable coordinates stay in the list. An area can represent a Boston neighborhood or a separate municipality. Search an owner to isolate its records.</p><h2>Relationships</h2><p>Control means majority ownership or a source naming the owner. Minority / undisclosed stake means an investment whose control is not established. Growth or venture funding records a financing round. Neither establishes control. Lenders provide debt financing and are shown separately from owners. The loan amount does not establish equity ownership. Pending sales need closing evidence. Local or public groups family, independent and publicly traded owners. We omit private names. Unknown means the available records do not establish an owner.</p><h2>Evidence</h2><p>Confirmed means a participant or primary record documents that event. Reported means secondary coverage. Likely means indirect evidence. We have held back tax mailing matches for further review. A lender, manager or tax contact alone cannot establish ownership.</p><p>Dates beside sources refer to an event or reporting period where known. The review date records when we checked the evidence, not a guarantee of present ownership. Please send a record name, a supporting document and its date.</p><a href="'+mail+'">Send a correction</a>';
}

