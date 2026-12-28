'use strict';
const $=id=>document.getElementById(id);
const cats=['Food & coffee','Going out','Gyms','Sports & media','Buildings & energy','Hotels','Health, dental & vets','Tech & biotech','Home & family'];
const labels={c:'Control',p:'Minority / undisclosed stake',v:'Venture funding',s:'Pending sale',l:'Local or public',u:'Unknown'};
const colors={c:'#006453',p:'#80401e',v:'#562f85',s:'#985108',l:'#245790',u:'#536069'};
const symbol={c:'C',p:'I',v:'V',s:'S',l:'L',u:'?'};
const mark=k=>'<span class="mark" style="--ink:'+colors[k]+'">'+symbol[k]+'</span>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
const owners=p=>[...new Set(p.links.map(l=>l.owner))];
const path=(key,value)=>'#'+key+'='+encodeURIComponent(value);
const link=(key,value,title=value)=>'<a href="'+path(key,value)+'">'+esc(title)+'</a>';
const firmLink=f=>link('firm',f);
const subtitle=p=>[p.address,p.area&&link('area',p.area),cats[p.category]].filter(Boolean).join(' · ');
const mail='mailto:maxlobel1@gmail.com?subject=Boston%20ownership%20correction%20';
let finance={aum:{},other:{},deals:[]},data=[],portfolios=[],map,group,shown=[],previous='',openOwners=new Set(),params=new URLSearchParams();
const badge=k=>'<span class="badge" data-rel="'+esc(k)+'">'+esc(({fund:'Fund managed',seller:'Seller · pending sale',...labels})[k]||'Unknown')+'</span>';
// Trace each record independently. Never infer a new link by joining two different records.
function pathsFor(p){
 if(!p.links.length)return [{root:'Ownership unknown',edges:[],p}];
 function climb(child,edges,visited){
  const parents=p.links.filter(l=>l.child===child&&!visited.has(l.owner));
  if(!parents.length)return [{root:child,edges:edges.slice().reverse(),p}];
  return parents.flatMap(l=>climb(l.owner,[...edges,l],new Set([...visited,l.owner])));
 }
 return climb(p.name,[],new Set([p.name]));
}
function uniquePlaces(paths){return [...new Map(paths.map(x=>[x.p.id,x.p])).values()]}
function buildPortfolios(records){
 const byOwner=new Map();
 for(const p of records)for(const path of pathsFor(p)){
  if(!byOwner.has(path.root))byOwner.set(path.root,[]);
  byOwner.get(path.root).push(path);
 }
 return [...byOwner].map(([name,paths])=>({name,paths,count:uniquePlaces(paths).length})).sort((a,b)=>
  Number(groupedOwner(a.name))-Number(groupedOwner(b.name))||Number(!!finance.aum[b.name])-Number(!!finance.aum[a.name])||(finance.aum[b.name]?.[0]||0)-(finance.aum[a.name]?.[0]||0)||Number(!!finance.other[b.name])-Number(!!finance.other[a.name])||a.name.localeCompare(b.name));
}
function matchesPath(x){
 const p=x.p, firm=params.get('firm'), area=params.get('area'), category=params.get('category'), type=params.get('type'), q=clean($('query').value);
 const names=[x.root,...x.edges.flatMap(l=>[l.owner,l.child])];
 return (!firm||names.includes(firm))&&(!area||p.area===area)&&(!category||cats[p.category]===category)&&(!type||p.status===type)
  &&(!q||clean([p.name,p.address||'',p.area||'',p.city||'',...names].join(' ')).includes(q));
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
 return '<ul class="tree">'+buildTree(paths).map(n=>{
  const tag=badge(n.edge?.rel||'u');
  if(n.leaf)return '<li><a class="place" href="'+path('place',n.p.id)+'"><span><strong>'+esc(n.name)+'</strong><small>'+esc([cats[n.p.category],n.p.area].filter(Boolean).join(' · '))+'</small>'+sharedRoots(n.p,n.paths[0].root)+'</span><span class="leaf-end">'+tag+'<span class="arrow" aria-hidden="true">›</span></span></a></li>';
  return '<li><details class="branch" open><summary><span class="branch-name">'+esc(n.name)+'</span>'+tag+'<span class="branch-count">'+uniquePlaces(n.paths).length+' '+(uniquePlaces(n.paths).length===1?'record':'records')+'</span></summary>'+tree(n.paths)+'</details></li>';
 }).join('')+'</ul>';
}
const groupedOwner=n=>['Local or individual owner','Ownership unknown'].includes(n);
const dollar=n=>'$'+(n>=1000?Number((n/1000).toFixed(3))+'T':n>=1?Number(n.toFixed(3))+'B':Number((n*1000).toFixed(2))+'M');
const financeLabel=entry=>(entry[3]==='~'?'≈':'')+dollar(entry[0])+(entry[3]==='+'?'+':'');
const sourceAnchor=url=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(new URL(url).hostname.replace(/^www\./,''))+' ↗</a>';
function footprint(g){
 const a=finance.aum[g.name], other=finance.other[g.name];
 if(groupedOwner(g.name))return '';
 if(!a&&!other)return '<div class="financial-unavailable">Global AUM not verified</div>';
 if(other)return '<div class="financial-head"><strong>'+esc(other[0])+'</strong><span>'+esc(other[1])+' · not ranked</span></div>';
 const pos=Math.max(0,Math.min(100,(Math.log10(a[0])+1)/6*100));
 return '<div class="financial-head"><strong>'+financeLabel(a)+'</strong><span>'+esc(a[4]||'Global AUM')+'</span></div><div class="money-ruler" role="img" aria-label="'+esc(financeLabel(a))+' on logarithmic global assets scale from 100 million to 100 trillion dollars"><div class="money-track"><i></i><i></i><i></i><i></i><b style="left:'+pos+'%"></b></div></div>';
}
function financialEvidence(g){
 if(groupedOwner(g.name))return '';
 const a=finance.aum[g.name], o=finance.other[g.name];
 if(!a&&!o)return '<p class="financial-source">No verified comparable worldwide AUM figure. This does not mean zero assets or investment.</p>';
 return '<p class="financial-source">'+(a?'Global '+esc(a[4]||'assets under management'):'Reported '+esc(o[1]))+' · '+esc((a?a[1]:o[2])||'Reporting date not stated')+' · '+sourceAnchor(a?a[2]:o[3])+' · Reviewed '+esc(finance.reviewed)+'</p>';
}
function dealDetails(places){
 const ids=new Set(places.map(p=>p.id));
 const deals=finance.deals.filter(d=>ids.has(d.id));
 if(!deals.length)return '';
 return '<div class="deal-box"><h3>Reported transaction values</h3>'+deals.map(d=>'<div class="deal"><strong>'+dollar(d.usdBillions)+'</strong><div><span>'+esc(places.find(p=>p.id===d.id).name)+'</span><small>'+esc(d.type)+' · '+esc(d.municipality)+' · '+esc(d.date)+' · '+sourceAnchor(d.source)+'</small></div></div>').join('')+'<p>Whole transaction prices, not an investor’s equity share, current property value or total Boston holdings.</p></div>';
}
function companyPreview(places){
 const names=places.map(p=>p.name), limit=5, extra=names.length-limit;
 return '<div class="preview company-chips">'+names.slice(0,limit).map(n=>'<span class="company-chip">'+esc(n)+'</span>').join('')+(extra>0?'<span class="company-chip more">+'+extra+'</span>':'')+'</div>';
}
function render(){
 const q=$('query').value.trim(), scoped=!!(q||params.get('firm')||params.get('area')||params.get('category')||params.get('type'));
 const visible=portfolios.map(g=>({...g,paths:g.paths.filter(matchesPath)})).filter(g=>g.paths.length);
 shown=uniquePlaces(visible.flatMap(g=>g.paths));
 $('list').innerHTML=visible.map(g=>{
  const places=uniquePlaces(g.paths);
  const isOpen=scoped||openOwners.has(g.name);
  const groupName=g.name==='Local or individual owner'?'Local and individual owners':g.name;
  const groupNote=g.name==='Local or individual owner'?'<p class="group-note">Independent owners grouped for privacy. These businesses do not necessarily share an owner.</p>':'';
  const pending=g.paths.every(x=>['s','seller'].includes(x.edges[0]?.rel))?' <span class="badge" data-rel="s">Pending sale</span>':'';
  return '<details class="owner" data-owner="'+esc(g.name)+'" '+(isOpen?'open':'')+'><summary><div class="owner-text"><h2>'+esc(groupName)+pending+'</h2>'+footprint(g)+companyPreview(places)+'</div><span class="chevron" aria-hidden="true"></span></summary><div class="portfolio">'+groupNote+financialEvidence(g)+dealDetails(places)+tree(g.paths)+'</div></details>';
 }).join('')||'<p class="empty">No matching owners or businesses. Try a different name.</p>';
 if(scoped&&!visible.length)$('context').textContent='No matches';
 else if(scoped)$('context').textContent=[params.get('firm'),params.get('area'),params.get('category'),params.get('type')&&labels[params.get('type')]].filter(Boolean).join(' · ')||'Search results';
 else $('context').textContent='Owners & investors · largest verified AUM first';
 if(params.get('firm')||params.get('area')||params.get('category')||params.get('type')){
  const a=document.createElement('a');a.href='#';a.textContent=' Clear';$('context').append(a);
 }
 const mapMode=params.get('view')==='map';$('atlas').hidden=!mapMode;
 const next=new URLSearchParams(params);if(mapMode)next.delete('view');else next.set('view','map');
 $('view').href='#'+next;$('view').textContent=mapMode?'Hide map':'Map view';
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
  L.marker(p.point,{icon,title:p.name,alt:p.name}).addTo(group).bindPopup(link('place',p.id,p.name)+'<br>'+badge(p.status)+'<br>'+owners(p).map(firmLink).join(' · '));
 }
 if(located.length)map.fitBounds(group.getBounds(),{padding:[35,35],maxZoom:15,animate:false});
 else map.setView([42.354,-71.062],12);
}
function route(){
 params=new URLSearchParams(location.hash.slice(1));
 const p=data.find(x=>String(x.id)===params.get('place')),detail=p||params.has('method');
 $('intro').hidden=$('explore').hidden=!!detail;
 $('detail').hidden=!detail;
 if(detail){
  $('detail').innerHTML='<a class="back" href="'+esc(previous||'#')+'">← Back to owners</a>'+(p?profile(p):method());
  document.title=(p?p.name:'Methodology')+' | Who owns Boston?';
 }else{
  if(params.get('firm'))openOwners.add(params.get('firm'));
  $('query').value=params.get('query')||'';
  render();previous=location.hash;
  document.title='Who owns Boston? | Max Lobel';
 }
 window.scrollTo(0,0);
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
Promise.all(['/who-owns-boston/records.json','/who-owns-boston/finance.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error('Directory unavailable');return r.json()}))).then(([records,money])=>{
 finance=money;data=records;portfolios=buildPortfolios(data);window.addEventListener('hashchange',route);route();
}).catch(e=>{$('list').textContent='Unable to open the directory. Please reload.';console.error(e)});
function evidence(s,lead=false){
 return '<small><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+(lead?'Research link':'Source')+' · '+new URL(s.url).hostname.replace(/^www\./,'')+' ↗</a>'+(s.period?' · '+esc(s.period):'')+'<br>Last reviewed '+s.checked+'</small>';
}
function profile(p){
 const verb={c:'Owned by',p:'Minority or undisclosed investment from',v:'Funded by',s:'Proposed buyer',l:'Owned by',fund:'Fund managed by'};
 return '<h1>'+esc(p.name)+'</h1><p>'+subtitle(p)+'</p>'+badge(p.status)+
 '<p>'+(p.category===5||p.category===4&&p.id!==46?'This record covers real estate only. Businesses at this address may have different owners.':'Investment in a brand or company does not establish who operates a particular location.')+'</p>'+
 (p.status==='s'?'<p>A sale was announced. Closing has not been verified.</p>':'')+
 dealDetails([p])+'<h2>Ownership and investment evidence</h2><p>Links reflect the cited evidence at the time. Later changes may be missing.</p>'+
 (p.links.map(l=>'<section><p>'+esc(l.child)+'</p>'+ (l.rel==='seller'?'Seller':verb[l.rel])+' <strong>'+firmLink(l.owner)+'</strong><small>'+l.confidence+'</small>'+evidence(p.sources[l.source])+'</section>').join('')||'<section>Unknown. We could not trace ownership with sufficient evidence.'+evidence(p.sources[0],true)+'</section>')+
 '<p><a href="'+mail+encodeURIComponent(p.name)+'">Report a correction</a></p>'
}
function method(){
 return '<h1>How we check ownership</h1><p>This December 2026 directory began with a search for investor holdings. It mixes individual properties, portfolios, businesses and brands. Each counts once. Unknown counts refer only to these entries. No citywide estimate is possible.</p><h2>Financial scale</h2><p>Ranked figures are published global assets under management in US dollars, not the amount owned or invested in Boston. The common logarithmic scale increases by 100 times between labeled ticks. Definitions, currencies and reporting periods vary by firm. Other reported financial metrics are displayed separately and unranked. Missing figures are unknown, not zero. Transaction prices are historical whole-deal values, not current valuations or individual investors’ stakes. They must not be added to AUM or to each other as a measure of local wealth.</p><h2>How to read the map</h2><p>Pins mark approximate locations. Chains, portfolios and addresses without reliable coordinates stay in the list. An area can represent a Boston neighborhood or a separate municipality. Search an owner to isolate its records.</p><h2>Relationships</h2><p>Control means majority ownership or a source naming the owner. Minority / undisclosed stake means an investment whose control is not established. Venture funding records a financing round. Neither establishes control. Pending sales need closing evidence. Local or public groups family, independent and publicly traded owners. We omit private names. Unknown means the available records do not establish an owner.</p><h2>Evidence</h2><p>Confirmed means a participant or primary record documents that event. Reported means secondary coverage. Likely means indirect evidence. We have held back tax mailing matches for further review. A lender, manager or tax contact alone cannot establish ownership.</p><p>Dates beside sources refer to an event or reporting period where known. The review date records when we checked the evidence, not a guarantee of present ownership. Please send a record name, a supporting document and its date.</p><a href="'+mail+'">Send a correction</a>';
}
