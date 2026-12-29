'use strict';
const $=id=>document.getElementById(id);
const cats=['Food & coffee','Going out','Gyms','Sports & media','Buildings & energy','Hotels','Health, dental & vets','Tech & biotech','Home & family'];
const labels={c:'Control',p:'Investment',v:'Venture funding',d:'Lender',s:'Pending sale',l:'Local or public',u:'Unknown',buyer:'Buyer',joint:'Joint buyer',seller:'Seller',fund:'Fund manager'};
const colors={buyer:'#245790',c:'#006453',p:'#80401e',v:'#562f85',d:'#54626e',s:'#985108',l:'#245790',u:'#536069'};
const symbol={buyer:'B',c:'C',p:'I',v:'V',d:'D',s:'S',l:'L',u:'?'};
const mark=k=>'<span class="mark" style="--ink:'+colors[k]+'">'+symbol[k]+'</span>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 .replace(/['’]/g,'').replace(/\bsouthie\b/g,'south boston').replace(/\bstreet\b/g,'st')
 .replace(/\bavenue\b/g,'ave').replace(/\bboulevard\b/g,'blvd').replace(/\bsquare\b/g,'sq')
 .replace(/\bcircle\b/g,'cir').replace(/\bfirst\b/g,'1st').replace(/\bwest\b/g,'w')
 .replace(/[^a-z0-9]+/g,' ').trim();
const clean=s=>normalize(s).replaceAll(' ','');
const property=p=>[4,5].includes(p.category)&&p.id!==46;
const direct=p=>p.links.filter(e=>e.child===p.name&&['c','l'].includes(e.rel));
const noControl=p=>!direct(p).length;
const year=(p,edge)=>p.sources[edge.source].period?.match(/\b(?:19|20)\d{2}\b/)?.[0]||'';
const scopeName=p=>property(p)?'Real estate':p.category===0&&![110,19].includes(p.id)?'Brand':cats[p.category];
const lookup='<a href="https://properties.boston.gov/" target="_blank" rel="noopener noreferrer">Boston Property Lookup ↗</a>';
const aliases={0:'Dunkin Donuts',11:'Legal Seafood',27:'Level 99',87:'West Square',99:'291 West First St 295 West First St',104:'The Pru',108:'Ninety Nine Restaurant'};
const path=(key,value)=>'#'+key+'='+encodeURIComponent(value);
const link=(key,value,title=value)=>'<a href="'+path(key,value)+'">'+esc(title)+'</a>';
const firmLink=f=>link('firm',f);
const address=p=>p.name===p.address?'':p.address;
const subtitle=p=>[esc(address(p)||''),p.area&&link('area',p.area),scopeName(p)].filter(Boolean).join(' · ');
const mail='mailto:maxlobel1@gmail.com?subject=Boston%20ownership%20correction%20';
let finance={deals:[]},data=[],portfolios=[],map,group,shown=[],previous='',openOwners=new Set(),params=new URLSearchParams();
const badge=(k,label=labels[k])=>'<span class="badge" data-rel="'+esc(k)+'">'+esc(label||'Unknown')+'</span>';
// Trace each record independently. Never infer a new link by joining two different records.
function pathsFor(p){
 if(!p.links.length)return [{root:'Ownership unknown',edges:[],p}];
 function climb(child,edges,visited){
  const parents=p.links.filter(l=>l.child===child&&!visited.has(l.owner));
  if(!parents.length)return [{root:child,edges:edges.slice().reverse(),p}];
  return parents.flatMap(l=>climb(l.owner,[...edges,l],new Set([...visited,l.owner])));
 }
 const paths=climb(p.name,[],new Set([p.name]));return noControl(p)?[...paths,{root:'Ownership unknown',edges:[],p}]:paths;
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
// Search one documented path at a time so an unrelated lender cannot match a buyer.
function searchMatches(q,fields){
 if(!q)return true;
 const parts=fields.filter(Boolean).map(normalize),words=parts.flatMap(s=>s.split(' '));
 // Keep neighborhood names intact. “South End” in Boston is not South Boston.
 if(/\bsouth boston\b/.test(q)&&!parts.some(s=>s.includes('south boston')))return false;
 if(/\b[a-z] st\b/.test(q)){
  const street=q.match(/\b[a-z] st\b/)[0];
  if(!parts.some(s=>(' '+s+' ').includes(' '+street+' ')))return false;
 }
 const compact=parts.map(s=>s.replaceAll(' ',''));
 const tokenMatch=t=>/^\d+$/.test(t)?words.includes(t):t.length<3?words.some(w=>w===t||w.startsWith(t)&&t.length===2):compact.some(f=>f.includes(t));
 if(/^\d+[a-z]?\s+[a-z](?:\s+st)?$/.test(q))return parts.some(s=>(' '+s+' ').includes(' '+q+' '));
 return q.split(' ').every(tokenMatch)||(!/\d/.test(q)&&compact.some(f=>f===q.replaceAll(' ','')));
}
function matchesPath(x,q){
 const p=x.p,firm=params.get('firm'),area=params.get('area'),category=params.get('category'),type=params.get('type');
 const names=[x.root,...x.edges.flatMap(l=>[l.owner,l.child])];
 if(firm&&!names.includes(firm)||area&&p.area!==area||category&&cats[p.category]!==category)return false;
 if(type==='unknown'?!noControl(p):type&&p.status!==type&&!x.edges.some(l=>l.rel===type))return false;
 return searchMatches(q,[p.name,p.address,p.area,p.city,cats[p.category],aliases[p.id],...names,noControl(p)?'control unknown':'']);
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
function saleFor(p,party){
 return forPlace(p,party).find(d=>d.scope==='boston');
}
function edgeRole(p,edge){
 if(!edge)return 'u';
 const sale=property(p)&&edge.child===p.name&&saleFor(p,edge.owner);
 if(sale)return sale.parties.length>1?'joint':'buyer';
 return edge.rel;
}
function tree(paths){
 return '<ul class="tree">'+buildTree(paths).sort((a,b)=>Number(b.name==="Dunkin'")-Number(a.name==="Dunkin'")||Number(b.name==='Inspire Brands')-Number(a.name==='Inspire Brands')||Number(a.leaf)-Number(b.leaf)).map(n=>{
  const role=edgeRole(n.p,n.edge);
  const tag=badge(role,({d:'Loan',buyer:'Bought',joint:'Joint purchase',s:'Sale pending'})[role]);
  if(!n.leaf)return '<li><details class="branch" open><summary><span class="branch-name">'+esc(n.name)+'</span>'+tag+'</summary>'+tree(n.paths)+'</details></li>';
  const deal=saleFor(n.p,n.paths[0].root);
  const price=deal?'<span class="sale"><small>'+(deal.parties.length>1?'Joint sale total':'Sale price')+' · '+deal.date.slice(0,4)+'</small><b>'+dollar(deal.usdBillions)+'</b></span><span class="local-bar"><i style="width:'+deal.usdBillions*1000/localScale()*100+'%"></i></span>':'';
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
const scopeLabel=d=>d.scope==='boston'?'Whole property':d.scope==='other'?'Outside Boston':d.id===36?'Whole franchise':'Whole company';
const localScale=()=>Math.max(1,...finance.deals.filter(d=>d.scope==='boston').map(d=>d.usdBillions*1000));
const rootRel=x=>['d','s','seller','v','p','l','c','fund'].find(rel=>x.edges.some(e=>e.rel===rel))||'u';
function dealDetails(p){
 const deals=forPlace(p);
 if(!deals.length)return '';
 return '<h2>Transactions</h2>'+deals.map(d=>{
  const company=d.scope==='company';
  const date=esc(d.date),scope=esc(scopeLabel(d));
  const parties=esc(d.id===0?'Inspire Brands':d.parties.join(' + '));
  const title=d.id===0?'Dunkin’ Brands acquisition':d.type[0].toLowerCase()+d.type.slice(1);
  const detail=d.id===36?'The figure covers the entire franchise. Sixth Street’s individual investment is undisclosed.':d.detail.replaceAll('; ','. ').replace(/\. ([a-z])/g,(_,letter)=>'. '+letter.toUpperCase());
  return '<section class="deal"><small>'+scope+' · '+date+'</small><strong>'+dollar(d.usdBillions)+' '+esc(title)+'</strong>'+
   (company?'<div class="scope-warning">Local amount unknown</div>':'')+'<p>'+esc(detail)+'</p>'+
   '<small>'+parties+' · '+sourceAnchor(d.source)+'<br>Reviewed '+esc(d.checked)+'</small></section>';
 }).join('');
}
const relName={c:'Owner',l:'Owner',p:'Investor',v:'Venture funding',d:'Lender',s:'Proposed buyer',seller:'Seller',fund:'Fund manager',buyer:'Buyer',joint:'Joint buyer'};
function answer(p,profile=false){
 const rows=[];
 if(noControl(p))rows.push('<div class="unknown">Controlling owner unknown</div>');
 // Group parties only when they share both a relationship and a target.
 const byRole=new Map();
 for(const e of p.links){
  const role=edgeRole(p,e),date=year(p,e)||saleFor(p,e.owner)?.date.slice(0,4)||'';
  const key=JSON.stringify([e.child,role,date]);
  if(!byRole.has(key))byRole.set(key,{role,date,child:e.child,names:[]});
  byRole.get(key).names.push(e.owner);
 }
 for(const {role,names,child,date} of byRole.values()){
  const party=names.map(n=>profile&&!groupedOwner(n)?firmLink(n):esc(n)).join(', ');
  let title=relName[role]+(names.length>1&&['c','l','p','joint','buyer','d'].includes(role)?'s':'');
  if(role==='l'&&groupedOwner(names[0]))title='Ownership';
  if(child!==p.name)title+=(role==='p'?' in ':' of ')+child;
  if(date)title+=' · '+date;
  rows.push('<div class="relation"><span>'+esc(title)+'</span><strong>'+party+'</strong></div>');
 }
 return rows.join('');
}
function result(p){
 const meta=[address(p),p.area,scopeName(p)].filter(Boolean);
 return '<a class="result" href="'+path('place',p.id)+'"><div><strong>'+esc(p.name)+'</strong><small>'+esc(meta.join(' · '))+'</small><div class="answer">'+answer(p)+'</div></div><span aria-hidden="true">›</span></a>';
}
const tabs=['All categories','Food & drink','Boston property','Sports','Health','Entertainment','Tech','Home','Energy','Regional property'];
function sector(p){
 if(p.id===46)return 8;
 if([4,5].includes(p.category))return p.city==='Boston'?2:9;
 return [1,5,5,3,2,2,4,6,7][p.category];
}
function modeLinks(mode){
 $('modes').innerHTML=[['ownership','Ownership'],['money','Sales'],['map','Map']].map(([key,name])=>{
  const next=new URLSearchParams(params);
  if(key==='ownership')next.delete('view');else next.set('view',key);
  return '<a href="#'+esc(next.toString())+'" '+(mode===key?'aria-current="page"':'')+'>'+name+'</a>';
 }).join('');
}
const picks={'Roark Capital':[0,6,8],'KKR':[42,43,76],'Act III Holdings':[9,10,27]};
function network(visible){
 const firms=visible.filter(g=>!groupedOwner(g.name));
 const priority=['Roark Capital','Act III Holdings','KKR'];
 const order=g=>priority.includes(g.name)?priority.indexOf(g.name):4;
 firms.sort((a,b)=>order(a)-order(b));
 if(!firms.length)return '';
 const index=Math.max(0,firms.findIndex(g=>g.name===params.get('story')));
 const g=firms[index],ids=picks[g.name]||[];
 const examples=[...g.paths].sort((a,b)=>(ids.includes(a.p.id)?ids.indexOf(a.p.id):10)-(ids.includes(b.p.id)?ids.indexOf(b.p.id):10)).slice(0,3);
 const next=step=>{
  const target=new URLSearchParams(params);
  target.set('story',firms[(index+step+firms.length)%firms.length].name);
  return '#'+esc(target.toString());
 };
 const label={c:'Controls',p:'Invests in',d:'Lent to',v:'Funding',s:'Proposed buyer',seller:'Seller',l:'Owns',fund:'Manages',buyer:'Bought',joint:'Joint buyer'};
 const firmUrl=esc(locationFor({firm:g.name,story:null}));
 const primary=examples[0].edges[0];
 const common=examples.length>1&&examples.every(x=>x.edges.length>1&&x.edges[0].child===primary.child&&x.edges[0].rel===primary.rel);
 const trunk=common?'<div class="trunk"><div class="edge rel-'+primary.rel+'"><span>'+esc(label[primary.rel])+'</span></div><a class="node" href="'+path('firm',primary.child)+'">'+esc(primary.child)+'</a></div>':'';
 const columns=examples.map(x=>'<div class="chain">'+x.edges.map((edge,i)=>{
  if(common&&i===0)return '';
  const last=i===x.edges.length-1;
  return '<div class="edge rel-'+edge.rel+'"><span>'+esc(label[edgeRole(x.p,edge)]||'Unknown')+'</span></div><a class="node '+(last?'end':'')+'" href="'+path(last?'place':'firm',last?x.p.id:edge.child)+'">'+esc(edge.child)+'</a>';
 }).join('')+'</div>').join('');
 return '<section class="network"><div class="switcher">'+(firms.length>1?'<a aria-label="Previous firm" href="'+next(-1)+'">‹</a>':'')+'<a class="root" href="'+firmUrl+'">'+esc(g.name)+'</a>'+(firms.length>1?'<a aria-label="Next firm" href="'+next(1)+'">›</a>':'')+'</div>'+trunk+'<div class="chains">'+columns+'</div><a class="full" href="'+firmUrl+'">'+(uniquePlaces(g.paths).length>examples.length?'See all connections':'View connections')+' →</a></section>';
}
const count=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
function locationFor(overrides){
 const update=new URLSearchParams(params);
 for(const [key,value] of Object.entries(overrides)){
  if(value)update.set(key,value);
  else update.delete(key);
 }
 return '#'+update.toString();
}
function action(change,text){
 return '<a href="'+esc(locationFor(change))+'">'+esc(text)+'</a>';
}
function noResults(q){
 const filtered=['area','firm','type','category','browse'].some(k=>params.has(k));
 return '<div class="empty"><strong>'+(filtered?'No matches in this selection':'No matching entry')+'</strong><p>'+
  (filtered?action({area:null,firm:null,type:null,category:null,browse:null,view:null},'Search the full directory'):'This directory covers a selection of places.')+'</p>'+
  '<p>Looking up a building? '+lookup+'</p><a href="'+mail+encodeURIComponent(q)+'">Suggest a place</a></div>';
}
function buyerDeals(groups){
 // A matching property alone does not make its lender a purchaser.
 return finance.deals.filter(d=>d.scope==='boston'&&groups.some(g=>
  d.parties.includes(g.name)&&g.paths.some(x=>x.p.id===d.id&&!x.edges.some(e=>e.rel==='d'))
 )).sort((a,b)=>b.usdBillions-a.usdBillions);
}
function money(deals,groups,q){
 if(finance.failed)return '<div class="empty">Sale prices unavailable. '+action({view:null},'View ownership')+'</div>';
 if(!deals.length){
  const lenders=groups.length&&groups.every(lenderOnly);
  const reason=lenders?'Lender only. No purchase recorded for this firm.':'No Boston property sale on file for this selection.';
  return '<div class="empty"><strong>'+reason+'</strong><p><a href="#view=money">All Boston sales</a></p></div>'+
   (shown.length?'<div class="section-list">'+shown.map(result).join('')+'</div>':noResults(q));
 }
 return '<h2>Boston property sales</h2><p>Full sale prices. Joint purchases appear once.</p>'+
  deals.map(d=>{
   const p=shown.find(p=>p.id===d.id);
   const share=d.usdBillions*1000/localScale()*100;
   return '<a class="compareRow" href="'+path('place',p.id)+'"><span class="buyer">'+esc(d.parties.join(' + '))+'</span><b>'+dollar(d.usdBillions)+'</b>'+
    '<small>'+esc(p.name)+' · '+esc(d.date.slice(0,4))+(d.parties.length>1?' · Joint purchase':d.type.includes('auction')?' · Auction':'')+'</small>'+
    '<span class="track" aria-hidden="true"><i style="width:'+share+'%"></i></span></a>';
  }).join('')+(deals.length<finance.deals.filter(d=>d.scope==='boston').length?'<a class="allSales" href="#view=money">Compare all Boston sales →</a>':'');
}
function ownerCard(g){
 const places=uniquePlaces(g.paths);
 const local=g.name==='Local or individual owner';
 const groupName=local?'Local and individual owners':g.name==='Ownership unknown'?'Control unknown':g.name;
 const note=local?'<p class="group-note">Separate owners grouped for privacy.</p>':'';
 const names=places.slice(0,3).map(p=>p.name).join(' · ')+(places.length>3?' …':'');
 const roles=[...new Set(g.paths.map(x=>edgeRole(x.p,x.edges[0])))];
 const label=roles.length===1?(relName[roles[0]]||''):roles.includes('buyer')?'Buyer & investor':roles.includes('c')&&roles.includes('p')?'Owner & investor':'';
 const role=groupedOwner(g.name)?'':label;
 const body=groupedOwner(g.name)?places.map(result).join(''):tree(g.paths);
 return '<details class="owner" data-owner="'+esc(g.key)+'" '+(openOwners.has(g.key)?'open':'')+'><summary><div class="owner-text"><div class="headline"><h2>'+esc(groupName)+'</h2><small>'+esc(role)+'</small></div><div class="preview">'+esc(names)+'</div></div><span class="chevron" aria-hidden="true"></span></summary><div class="portfolio">'+note+body+'</div></details>';
}
function render(){
 const q=$('query').value.trim(),normalized=normalize(q);
 const firm=params.get('firm'),area=params.get('area'),type=params.get('type');
 $('erase').hidden=!$('query').value;
 const scoped=!!(q||firm||area||params.get('category')||type);
 const tab=Math.max(0,tabs.indexOf(params.get('browse')));
 const mode=['map','money'].includes(params.get('view'))?params.get('view'):'ownership';
 const mapMode=mode==='map',salesMode=mode==='money';
 const visible=portfolios.map(g=>({...g,key:tab+'|'+g.name,paths:g.paths.filter(x=>(!tab||sector(x.p)===tab)&&matchesPath(x,normalized))})).filter(g=>g.paths.length);
 const rank=g=>groupedOwner(g.name)?5:lenderOnly(g)?4:g.paths.every(x=>['seller','s'].includes(rootRel(x)))?3:tab===2?0:g.name==='Roark Capital'?-1:g.paths.some(x=>['c','l'].includes(rootRel(x)))?0:1;
 visible.sort((a,b)=>rank(a)-rank(b)||(tab===2?largestLocal(b)-largestLocal(a):0)||a.name.localeCompare(b.name));
 shown=uniquePlaces(visible.flatMap(g=>g.paths));
 const exact=p=>normalized&&[p.name,p.address,aliases[p.id]].filter(Boolean).some(s=>clean(s)===clean(q));
 shown.sort((a,b)=>(mapMode?Number(!!b.point)-Number(!!a.point):0)||Number(!!exact(b))-Number(!!exact(a))||a.name.localeCompare(b.name));
 const located=shown.filter(p=>p.point),unresolved=shown.filter(noControl).length;
 const sales=salesMode?buyerDeals(visible):[];
 modeLinks(mode);
 $('tabs').selectedIndex=tab;
 $('categories').hidden=salesMode&&!tab;
 const context=count(shown.length,'entry','entries');
 $('context').innerHTML=salesMode?count(sales.length,'sale'):mapMode?located.length+' of '+shown.length+' mapped':
  context+(!type&&unresolved?' · '+action({type:'unknown'},unresolved+' unknown'):'');
 const scope=[firm,area,params.get('category'),type==='unknown'?'Control unknown':labels[type]].filter(Boolean).join(' · ');
 $('scope').hidden=!scope;
 $('scope').innerHTML=scope?'<span>'+esc(scope)+'</span>'+action({firm:null,area:null,type:null,category:null},'Clear'):'';
 $('feature').innerHTML=mode==='ownership'&&!scoped?network(visible):'';
 $('comparison').hidden=!salesMode;
 $('comparison').innerHTML=salesMode?money(sales,visible,q):'';
 $('atlas').hidden=!mapMode;
 $('list').hidden=salesMode;
 if(salesMode){$('list').replaceChildren();return}
 const matchFirm=visible.find(g=>!groupedOwner(g.name)&&(g.name===firm||!firm&&q&&clean(q)===clean(g.name)));
 if(!shown.length)$('list').innerHTML=noResults(q);
 else if(matchFirm&&!mapMode){
  const heading=firm===matchFirm.name?'':'<h2>'+esc(matchFirm.name)+'</h2>';
  $('list').innerHTML='<section class="firm">'+heading+'<div class="portfolio">'+tree(matchFirm.paths)+'</div></section>';
 }else if(scoped||mapMode){
  $('list').innerHTML='<div class="section-list">'+shown.map(result).join('')+'</div>';
 }else $('list').innerHTML=visible.map(ownerCard).join('');
 if(mapMode){
  $('atlas').hidden=!shown.length;
  if(shown.length)draw(located,visible);
 }
}
let loader;
function loadMap(){
 if(loader)return loader;
 if(window.L)return Promise.resolve();
 const css=document.createElement('link');
 css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
 css.integrity='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';css.crossOrigin='anonymous';
 const script=document.createElement('script');
 script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
 script.integrity='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';script.crossOrigin='anonymous';
 loader=Promise.all([css,script].map(el=>new Promise((resolve,reject)=>{
  el.onload=resolve;el.onerror=reject;document.head.append(el);
 })));
 return loader;
}
let drawId=0;
async function draw(located,groups){
 const id=++drawId;
 $('legend').replaceChildren();
 $('map').hidden=!located.length;
 $('map-note').innerHTML=located.length?'Mapped entries appear first.':'No verified pin for this selection. '+action({view:null},'View ownership');
 if(!located.length)return;
 try{await loadMap()}catch{
  if(id===drawId){$('map').hidden=true;$('map-note').textContent='Map unavailable. See matching entries below.'}
  return;
 }
 if(id!==drawId||$('atlas').hidden)return;
 if(!map){
  $('map').replaceChildren();map=L.map('map',{scrollWheelZoom:false});
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
  tiles.on('tileerror',()=>{$('map-note').textContent='Some streets could not load. See the list below.'});
  tiles.addTo(map);group=L.featureGroup().addTo(map);
 }
 map.invalidateSize();group.clearLayers();
 const keys=new Set();
 for(const p of located){
  const paths=groups.flatMap(g=>g.paths.filter(x=>x.p===p));
  const role=paths.every(x=>x.edges.some(e=>e.rel==='d'))?'d':saleFor(p)?'buyer':p.status;
  keys.add(role);
  const icon=L.divIcon({html:mark(role),className:'pin',iconSize:[30,30]});
  L.marker(p.point,{icon,title:p.name+' · '+labels[role],alt:p.name}).addTo(group).bindPopup(link('place',p.id,p.name)+'<div class="answer">'+answer(p)+'</div>');
 }
 $('legend').innerHTML=[...keys].map(k=>'<span>'+mark(k)+esc(labels[k])+'</span>').join('');
 map.fitBounds(group.getBounds(),{padding:[35,35],maxZoom:15,animate:false});
}
let returnY=0,returnAnchor;
document.addEventListener('click',e=>{
 const anchor=e.target.closest('a[href^="#place="],a[href="#method"]');
 if(anchor&&!$('explore').hidden){
  returnY=window.scrollY;
  returnAnchor=anchor.getAttribute('href');
 }
});
function route(){
 const restore=!$('detail').hidden&&location.hash===previous;
 params=new URLSearchParams(location.hash.slice(1));
 const p=data.find(x=>String(x.id)===params.get('place')),detail=p||params.has('method')||params.has('place');
 $('intro').hidden=$('explore').hidden=!!detail;
 $('detail').hidden=!detail;
 if(detail){
  const content=p?profile(p):params.has('method')?method():'<h1>Entry unavailable</h1><a href="#">Search the directory</a>';
  $('detail').innerHTML='<a class="back" href="'+esc(previous||'#')+'">← Back to directory</a>'+content;
  document.title=(p?p.name:params.has('method')?'Methodology':'Entry unavailable')+' | Who owns Boston?';
  $('detail').focus({preventScroll:true});
 }else{
  $('query').value=params.get('query')||'';
  render();previous=location.hash;
  document.title='Who owns Boston? | Max Lobel';
  if(restore&&returnAnchor){
   const target=Array.from(document.querySelectorAll('a')).find(a=>a.getAttribute('href')===returnAnchor&&a.getClientRects().length);
   target?.focus({preventScroll:true});
  }
 }
 window.scrollTo(0,restore?returnY:0);
}
$('tabs').innerHTML=tabs.map((name,i)=>'<option value="'+(i?esc(name):'')+'">'+esc(name)+'</option>').join('');
$('tabs').addEventListener('change',()=>{location.hash=locationFor({browse:$('tabs').value,story:null})});
$('erase').addEventListener('click',()=>{
 $('query').value='';$('query').dispatchEvent(new Event('input'));$('query').focus();
});
$('query').addEventListener('input',()=>{
 const hash=locationFor({story:null,query:$('query').value||null});
 history.replaceState(null,'',hash);previous=location.hash;params=new URLSearchParams(hash.slice(1));render();
});
$('list').addEventListener('toggle',e=>{
 if(!e.target.classList.contains('owner')||!e.target.isConnected)return;
 if(e.target.open)openOwners.add(e.target.dataset.owner);else openOwners.delete(e.target.dataset.owner);
},true);
async function load(name){
 const res=await fetch('/who-owns-boston/'+name+'.json');
 if(!res.ok)throw Error('Unavailable '+name);
 return res.json();
}
Promise.all([load('records'),load('transactions').catch(()=>({deals:[],failed:true}))]).then(([records,money])=>{
 finance=money;data=records;portfolios=buildPortfolios(data);
 if(!location.hash&&$('query').value)history.replaceState(null,'',path('query',$('query').value));
 window.addEventListener('hashchange',route);route();
}).catch(e=>{
 $('list').innerHTML='<p class="empty">Could not open this directory. <a href="/who-owns-boston/">Try again</a></p>';console.error(e);
});
function evidence(s,lead=false){
 return '<small>'+(lead?'Research link':'Source')+' · '+sourceAnchor(s.url)+(s.period?' · '+esc(s.period):'')+'<br>Reviewed '+esc(s.checked)+'</small>';
}
function related(p){
 // An investment in a parent does not establish ownership of each brand.
 const candidate=p.links.find(e=>e.child===p.name&&['c','l','p','v'].includes(e.rel)&&!groupedOwner(e.owner));
 if(!candidate)return '';
 const peers=data.filter(x=>x.id!==p.id&&x.links.some(e=>e.owner===candidate.owner&&e.child===x.name&&e.rel===candidate.rel));
 if(!peers.length)return '';
 const title=({c:'Same owner',l:'Same owner',p:'Shared investor',v:'Shared funder'})[candidate.rel];
 const heading=property(p)&&['c','l'].includes(candidate.rel)?'Other records for':title+' ·';
 return '<h2>'+heading+' '+firmLink(candidate.owner)+'</h2><div class="related">'+peers.map(x=>link('place',x.id,x.name)).join('')+'</div>';
}
function contextNote(p){
 if(property(p)){
  const check=p.city==='Boston'?'<p class="lookup">Check the city record by address in '+lookup+'.</p>':'';
  return '<p>Building only. Occupants may have different owners.</p>'+check;
 }
 if(p.id===28)return '<p>Both financing records cover the company. The amount for Seaport is unknown.</p>';
 if((p.category===0&&p.id!==110&&p.id!==19)||p.category===2||[72,73,74,75].includes(p.id))return '<p>This covers the brand. Individual locations may have separate owners.</p>';
 return '';
}
function profile(p){
 const verb={c:'Owner',p:'Minority or undisclosed stake',v:'Venture funding',d:'Lender',s:'Proposed buyer',l:'Owner',fund:'Fund manager',seller:'Seller',buyer:'Buyer',joint:'Joint buyer'};
 const notes=(p.status==='s'?'<p>Sale announced. Closing unverified.</p>':'')+contextNote(p);
 const evidenceRows=p.links.map(l=>{
  const owner=groupedOwner(l.owner)?esc(l.owner):firmLink(l.owner);
  return '<section><strong>'+owner+'</strong><p>'+verb[edgeRole(p,l)]+' · '+esc(l.child)+'</p><small class="confidence">'+esc(l.confidence)+'</small>'+
   (l.note?'<p>'+esc(l.note)+'</p>':'')+evidence(p.sources[l.source])+'</section>';
 }).join('');
 const sources=p.sources.map((s,i)=>p.links.some(l=>l.source===i)||i===p.researchSource?'':'<section class="additional-source">'+evidence(s,true)+'</section>').join('');
 return '<h1>'+esc(p.name)+'</h1><p class="subtitle">'+subtitle(p)+'</p><div class="answer lead">'+answer(p,true)+'</div>'+
  notes+related(p)+dealDetails(p)+'<h2>Evidence</h2>'+
  (p.researchNote?'<section class="research-note"><p>'+esc(p.researchNote)+'</p>'+evidence(p.sources[p.researchSource])+'</section>':'')+
  evidenceRows+sources+'<p><a href="'+mail+encodeURIComponent(p.name)+'">Report a correction</a></p>';
}
function method(){
 const missing=data.filter(noControl);
 const sales=finance.deals.filter(d=>d.scope==='boston');
 return '<h1>How we check ownership</h1><p>We started by looking for investor holdings. These '+data.length+' entries include businesses, brands, properties and regional portfolios. They cannot tell us what share of Boston any firm owns.</p>'+
 '<h2>Whose name is on the record?</h2><p>'+count(data.length-missing.length,'entry has','entries have')+' a documented direct owner or controlling company in the sources. For '+actionForUnknown(missing.length)+', control is unknown. This includes '+missing.filter(p=>p.links.length).length+' with other connections and '+missing.filter(p=>!p.links.length).length+' with no documented link. Each entry counts once.</p>'+
 '<p>Dates refer to the evidence. A purchase identifies the buyer at that time. Later sales can change ownership. To check a Boston building, search its address in '+lookup+'. A tax contact alone cannot establish control.</p>'+
 '<h2>Relationships</h2><p>Control means majority ownership or a source naming an owner. Investment means a minority or undisclosed share. Venture funding records financial backing. Lenders provide debt. Neither a funding round nor a loan proves control. Proposed sales remain pending until a closing is documented.</p>'+
 '<p>Ownership of a brand, store and building can differ. Local or public includes family, independent and publicly traded owners. We group private owners for privacy.</p>'+
 '<h2>Comparing prices</h2><p>Sales covers '+count(sales.length,'documented Boston property sale')+'. Bars share one scale from zero to the largest sale in the directory. Prices cover whole deals in dollars of that year. They cannot tell us each buyer’s contribution, current value or portfolio size. Each joint sale appears once in Sales.</p>'+
 '<p>Company transactions and regional amounts appear on individual profiles. Local amounts are unknown unless documented. Missing prices are never counted as zero.</p>'+
 '<h2>Directory and map</h2><p>The diagram highlights up to three examples per firm. Under Boston property, firms with a known price appear in order of their largest recorded purchase. Map pins show approximate locations. Entries without a verified point stay in the list.</p>'+
 '<h2>Evidence</h2><p>Confirmed means a participant or primary record documents a link. Reported means secondary coverage. Likely means indirect evidence. A review date records when the source was checked. A research link is a lead.</p><a href="'+mail+'">Report a correction</a>';
}
const actionForUnknown=n=>'<a href="#type=unknown">'+n+' entries</a>';
