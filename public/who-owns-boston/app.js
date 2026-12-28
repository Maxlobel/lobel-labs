'use strict';
const $=id=>document.getElementById(id);
const cats=['Food & coffee','Going out','Gyms','Sports & media','Buildings & energy','Hotels','Health, dental & vets','Tech & biotech','Home & family'];
const labels={c:'Control',p:'Investment',v:'Venture funding',s:'Pending sale',l:'Local or public',u:'Unknown'};
const colors={c:'#006453',p:'#80401e',v:'#562f85',s:'#985108',l:'#245790',u:'#536069'};
const symbol={c:'C',p:'I',v:'V',s:'S',l:'L',u:'?'};
const mark=k=>'<span class="mark" style="--ink:'+colors[k]+'">'+symbol[k]+'</span>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clean=s=>s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
const owners=p=>[...new Set(p.links.map(l=>l.owner))];
const path=(key,value)=>'#'+key+'='+encodeURIComponent(value);
const link=(key,value,title=value)=>'<a href="'+path(key,value)+'">'+esc(title)+'</a>';
const firmLink=f=>f==='Local or individual owner'?f:link('firm',f);
const subtitle=p=>[p.address,p.area&&link('area',p.area),cats[p.category]].filter(Boolean).join(' · ');
const mail='mailto:maxlobel1@gmail.com?subject=Boston%20ownership%20correction%20';
let data=[],map,markers,group,shown=[],previous='',savedScroll=0;
function draw(){
 if(!window.L||$('explore').hidden)return;
 if(!map){
  $('map').replaceChildren();
  map=L.map('map',{scrollWheelZoom:false});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  group=L.featureGroup().addTo(map);
 }
 map.invalidateSize();group.clearLayers();markers={};
 for(const p of shown.filter(p=>p.point)){
  const icon=L.divIcon({html:mark(p.status),className:'pin',iconSize:[30,30]});
  const pin=L.marker(p.point,{icon,title:p.name,alt:p.name}).addTo(group);
  pin.bindPopup(link('place',p.id,p.name)+'<br>'+labels[p.status]+'<br>'+owners(p).map(firmLink).join(' · '));
  markers[p.id]=pin;
 }
 if(group.getLayers().length)map.fitBounds(group.getBounds(),{padding:[32,32],maxZoom:16,animate:false});
 else map.setView([42.354,-71.062],13);
}
const fields=['query','category','type','area','firm'];
function filter(){
 const [q,c,t,a,f]=fields.map(id=>$(id).value);
 shown=data.filter(p=>(!c||cats[p.category]===c)&&(!a||p.area===a)&&(!f||owners(p).includes(f))&&(!t||p.status===t)&&clean([p.name,p.address,p.area,p.city,cats[p.category],...owners(p)].join(' ')).includes(clean(q)));
 const count=shown.filter(p=>p.point).length;
 $('counts').textContent=shown.length+' records · '+count+' mapped · '+shown.filter(p=>p.status==='u').length+' unknown';
 $('list').innerHTML=shown.map(p=>'<div class="row"><div><b>'+link('place',p.id,p.name)+'</b><small>'+subtitle(p)+'</small><small>'+mark(p.status)+labels[p.status]+' · '+(owners(p).map(firmLink).join(', ')||'Owner untraced')+'</small></div>'+(p.point&&window.L?'<button data-id="'+p.id+'" aria-label="Show '+esc(p.name)+' on map">Map</button>':'')+'</div>').join('')||'<div class="row">No matching records. <a href="#">Reset</a></div>';
 $('list').scrollTop=0;
 document.querySelector('.atlas').hidden=!count;
 document.querySelector('.atlas').style.display=count?'flex':'none';
 document.querySelector('.layout').style.gridTemplateColumns=count?'':'1fr';
 $('legend').innerHTML=Object.keys(labels).filter(k=>shown.some(p=>p.point&&p.status===k)).map(k=>'<span>'+mark(k)+labels[k]+'</span>').join('');
 if(count)draw()
}
function evidence(s,lead=false){
 return '<small><a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+(lead?'Research link':'Source')+' · '+new URL(s.url).hostname.replace(/^www\./,'')+' ↗</a>'+(s.period?' · '+esc(s.period):'')+'<br>Last reviewed '+s.checked+'</small>';
}
function profile(p){
 const verb={c:'Owned by',p:'Investment from',v:'Funded by',s:'Proposed buyer',l:'Owned by',fund:'Fund managed by'};
 return '<h1>'+esc(p.name)+'</h1><p>'+subtitle(p)+'</p>'+mark(p.status)+labels[p.status]+
 '<p>'+(p.category===5||p.category===4&&p.id!==46?'This record covers real estate only. Businesses at this address may have different owners.':'Investment in a brand or company does not establish who operates a particular location.')+'</p>'+
 (p.status==='s'?'<p>A sale was announced. Closing has not been verified.</p>':'')+
 '<h2>Ownership and investment history</h2><p>Links reflect the cited evidence at the time. Later changes may be missing.</p>'+
 (p.links.map(l=>'<section><p>'+esc(l.child)+'</p>'+ (l.rel==='seller'?'Seller':verb[l.rel])+' <strong>'+firmLink(l.owner)+'</strong><small>'+l.confidence+'</small>'+evidence(p.sources[l.source])+'</section>').join('')||'<section>Unknown. We could not trace ownership with sufficient evidence.'+evidence(p.sources[0],true)+'</section>')+
 '<p><a href="'+mail+encodeURIComponent(p.name)+'">Report a correction</a></p>'
}
function method(){
 return '<h1>How we check ownership</h1><p>This December 2026 directory began with a search for investor holdings. It mixes individual properties, portfolios, businesses and brands. Each counts once. Unknown counts refer only to these entries. No citywide estimate is possible.</p><h2>How to read the map</h2><p>Pins mark approximate locations. Chains, portfolios and addresses without reliable coordinates stay in the list. An area can represent a Boston neighborhood or a separate municipality. Select a firm to isolate its records.</p><h2>Relationships</h2><p>Control means majority ownership or a source naming the owner. Investment means a minority or undisclosed stake. Venture funding records a financing round. Neither establishes control. Pending sales need closing evidence. Local or public groups family, independent and publicly traded owners. We omit private names. Unknown means the available records do not establish an owner.</p><h2>Evidence</h2><p>Confirmed means a participant or primary record documents that event. Reported means secondary coverage. Likely means indirect evidence. We have held back tax mailing matches for further review. A lender, manager or tax contact alone cannot establish ownership.</p><p>Dates beside sources refer to an event or reporting period where known. The review date records when we checked the evidence, not a guarantee of present ownership. Please send a record name, a supporting document and its date.</p><a href="'+mail+'">Send a correction</a>';
}
function route(){
 const params=new URLSearchParams(location.hash.slice(1)),p=data.find(x=>String(x.id)===params.get('place')),detail=p||params.has('method');
 $('intro').hidden=$('explore').hidden=!!detail;
 $('detail').hidden=!detail;
 if(detail){
  $('detail').innerHTML='<a href="'+esc(previous||'#')+'">← Directory</a>'+(p?profile(p):method());
  document.title=(p?p.name:'Method')+' | Who owns Boston?';
 }else{
  for(let id of fields)$(id).value=params.get(id)||'';
  const title=$('firm').value||$('area').value||'Who owns Boston?';
  document.querySelector('h1').textContent=title;
  document.title=title+' | Max Lobel';
  filter();
  if(previous===location.hash)$('list').scrollTop=savedScroll;
  previous=location.hash;
 }
 window.scrollTo(0,0);
}
function update(){
 const params=new URLSearchParams();
 for(let id of fields)if($(id).value)params.set(id,$(id).value);
 history.replaceState(null,'','#'+params);
 previous=location.hash;
 document.querySelector('h1').textContent=$('firm').value||$('area').value||'Who owns Boston?';
 filter()
}
$('list').onclick=e=>{
 savedScroll=$('list').scrollTop;
 const pin=markers?.[e.target.dataset.id];
 if(pin){$('map').scrollIntoView({block:'center'});map.setView(pin.getLatLng(),17,{animate:false});pin.openPopup()}
};
fetch('/who-owns-boston/records.json').then(r=>r.json()).then(records=>{
 data=records.sort((a,b)=>Number(!!b.point)-Number(!!a.point)||a.name.localeCompare(b.name));
 const options=(id,arr)=>[...new Set(arr)].sort().forEach(v=>$(id).add(new Option(v,v)));
 options('area',data.map(p=>p.area).filter(Boolean));options('firm',data.flatMap(owners).filter(f=>f!=='Local or individual owner'));options('category',cats);
 for(const [k,label] of Object.entries(labels))$('type').add(new Option(label,k));
 fields.forEach(id=>$(id).oninput=update);
 window.onhashchange=route;route();
 if(!window.L)window.addEventListener('load',()=>{if(window.L&&!$('explore').hidden)filter()});
}).catch(e=>{console.error(e);$('counts').textContent='Unable to open records. Please reload.'});
