'use strict';
const $=id=>document.getElementById(id), movie=$('movie'),g=movie.getContext('2d');
const {sin,cos,PI,abs,tanh,sqrt}=Math;
const stories=[
 ['The Turn','The first fish saw a hook.','The second saw the first fish turn.','By sunrise, the hook was gone.','Three generations later…','They still turn at the same spot.'],
 ['The Signal','One firefly blinked too early.','The others copied her.','For once, the whole valley lit up.','She tried staying dark.','They waited for her.'],
 ['The Crossing','The last boat left without him.','He lit a lantern on the pier.','One by one, lights appeared.','He thought the boat was coming back.','It was the other people left behind.']
];
const beats=[0,3,5.9,8.6,11.6,16];
let id=0,t=0,duration=16,playing=false,recording=false,muted=true,start=0,raf,clip,custom,ac,dest,src,volume,buffer,files=[];
const note=s=>$('progress').textContent=s;
function oval(x,y,w,h,color){g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fillStyle=color;g.fill()}
function path(points,color,width=0){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}else{g.fillStyle=color;g.fill()}}
function glow(x,y,r,c){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,'transparent');oval(x,y,r,r,a)}
function grad(y,b,c,d){let a=g.createLinearGradient(0,y,0,b);a.addColorStop(0,c);a.addColorStop(1,d);g.fillStyle=a;g.fillRect(0,y,720,b-y)}
const rnd=i=>abs(sin(i*745.31)*1432)%1;
function fish(x,y,s,u,h,gold){
 g.save();g.translate(x,y);g.scale(-tanh(u*6)*s,s);
 const c=gold?'#ff8642':'#6ac1c2',l=gold?'#ffedb9':'#d1eee6',m=gold?'#b94513':'#297d8b',w=10*sin(h);
 path([[-41,0],[-87,w-24],[-78,w],[-87,w+24]],c);
 path([[-40,-13],[-18,-35],[20,-16]],m);
 oval(0,0,59,24,l);oval(-1,-4,58,20,c);
 path([[7,2],[-23,-5],[-13,12]],m);
 oval(37,-5,8,8,l);oval(40,-5,5,5,'#09212d');
 for(let j=-3;j<=0;j++)oval(j*11,-11,3,2,l);g.restore()
}
function scene(i,h,caption=true){
 grad(0,1280,['#090f24','#130e29','#2a193d'][i],['#4393a3','#564471','#f18d6b'][i]);
 const horizon=[365,810,600][i],my=[127,205,345][i];
 for(let j=1;j<130;j++)oval(rnd(j)*720,rnd(j+400)*horizon,1.6,1.6,'#fff7ce99');
 glow(489,my,176,'#ffdf9966');oval(489,my,44,44,'#fff1c7');
 for(let k=0;k<3;k++)for(let x=0;x<750;x+=10){
 let y=horizon-93+k*36+38*sin(x/140+k)+rnd(x)*10;
 g.fillStyle=['#294059','#182e42','#0b1c2f'][k];g.fillRect(x,y,11,250);
 let a=rnd(x+1)*55;path([[x-9,y+5],[x+4,y-a],[x+16,y+5]],g.fillStyle)}
 grad(horizon,1280,i===0?'#217d90':'#1a3851','#040d1e');
 for(let j=0;j<60;j++){let x=485+sin(j*36+h)*j*2,y=horizon+j*(i?4:1);path([[x-35,y],[x+35,y]],'#ffedbb55',2)}
 if(i===0){
 for(let j=1;j<75;j++)oval(j*139%720+9*sin(h+j),370+(j*71+900-h*(6+j%22))%610,1+j%3,1+j%3,'#c5fff94a');
 for(let j=0;j<50;j++){let x=j*15,a=120+240*rnd(j);path([[x-20,1280],[x+sin(h+j)*21,1280-a],[x+20,1280]],j%2?'#0b2635':'#103945')}
 let x=548+9*sin(h*2),y=600+6*sin(h*2)-Math.max(0,h-5.55)**2*1200;
 if(y>0){path([[x,0],[x,y]],'#cbe9db',2);g.beginPath();g.moveTo(x,y);g.lineTo(x,y+55);g.arc(x-28,y+55,28,0,PI);g.strokeStyle='#ffedbd';g.lineWidth=6;g.stroke();path([[x-59,y+56],[x-57,y+28],[x-44,y+54]],'#ffedbd')}
 for(let j=41;j>=0;j--)for(let cycle of [0,9.45]){
 let u=h-2.48-(j?Math.ceil(j/5)*.44+rnd(j)*.14:0)-cycle;
 let xx=425-170*(sqrt(u*u+.06)-.245);
 if(xx>-120)fish(xx,668+(j?(j%5-2)*68:0)+94*tanh(u*3)+8*sin(h*3+j),j?.46+.24*rnd(j):.97,u,h*11+j,!j&&!cycle)}
 if(h>8.45&&h<11.55){g.fillStyle='rgba(0,12,28,'+.94*sin(PI*(h-8.45)/3.1)**2+')';g.fillRect(0,0,720,1280)}
 }else if(i===1){
 for(let j=80;j>=0;j--){
 let x=j?rnd(j)*690+20*sin(h+j):357+38*sin(h*1.7),y=j?380+rnd(j+4)*420+20*cos(h+j):550+25*cos(h);
 let on=j===0?h<8.6||h>13.7:h>3+rnd(j)*3&&h<8.9||h>14;
 let b=on?.66+.33*cos(5*h-(h<6?j*.45:0)):0;
 if(on)glow(x,y,(j?70:150)*b,'#ffde57da');
 for(let s of [-1,1])oval(x+s*(j?6:16),y-8,j?5:11,5+abs(sin(25*h))*7,'#c8ddff88');
 oval(x,y,j?5:13,j?7:18,on?'#fff99e':'#15152a')}
 }else{
 let x=398+h*80,y=655+6*sin(3*h);
 path([[x-105,y],[x+105,y],[x+62,y+40],[x-60,y+40]],'#081728');path([[x,y],[x,y-198],[x+78,y-15]],'#ffdcac');
 g.fillStyle='#0d1626';g.fillRect(0,791,720,38);
 for(let j=0;j<9;j++){
 let xx=360+(j%2?-1:1)*Math.ceil(j/2)*82;
 g.fillRect(xx-10,810,20,130);oval(xx,731,24,64,'#0d1626');oval(xx,663,18,22,'#0d1626');
 if(h>(j?5.8+j*.52:3)){glow(xx+26,724,78+8*sin(h*4+j),'#ff932a');g.fillStyle='#fff1b2';g.fillRect(xx+20,714,13,23);for(let k=0;k<10;k++)oval(xx+26+sin(h+k)*9,835+k*9,8,2,'#ffc25f77');g.fillStyle='#0d1626'}}
 }
 if(!caption)return;
 let n=beats.slice(1).findIndex(v=>h<v);if(n<0)n=4;
 let str=$('lines').value.split('\n')[n]||'',rows=[],size=47;
 do{g.font='bold '+size+'px Arial,sans-serif';rows=[''];for(let word of str.split(/\s+/)){let a=rows.at(-1);if(g.measureText(a+' '+word).width>604&&a)rows.push(word);else rows[rows.length-1]=(a+' '+word).trim()}size-=2}while(rows.length>3&&size>20);
 grad(889,1280,'#07131f00','#07131ff5');g.textAlign='center';g.strokeStyle='#091927';g.lineWidth=6;g.lineJoin='round';
 rows.forEach((v,j)=>{let y=1027+(j-(rows.length-1)/2)*(size+10);g.fillStyle=j===rows.length-1?'#ffbd79':'#fff9ec';g.strokeText(v,356,y,606);g.fillText(v,356,y,606)})
}
let rec,stream,busy=false;
function draw(){scene(id,t*16/duration);$('seek').value=t;$('time').textContent=Math.floor(t)+' / '+duration+'s'}
function resetLink(){if(clip)URL.revokeObjectURL(clip);clip=null;$('download').hidden=true;note('')}
function stop(){playing=false;cancelAnimationFrame(raf);$('play').textContent='Play';if(src){src.stop();src=null}}
function tick(now){
 if(!playing)return;
 t=Math.max(0,Math.min(duration,(now-start)/1000));draw();
 if(t>=duration){stop();if(recording)rec.stop();return}
 raf=requestAnimationFrame(tick)
}
function lock(value){busy=value;document.querySelectorAll('button,input,select,textarea').forEach(x=>x.disabled=value);$('render').textContent=value?'Rendering…':'Export video'}
async function run(render=false){
 if(busy)return;
 stop();if(render||t>=duration)t=0;
 lock(true);draw();
 try{
 if(!muted&&(custom||id===0)){
 ac??=new AudioContext();await ac.resume();
 const data=custom||await fetch('/projects/framehouse/water.mp3').then(r=>r.arrayBuffer());
 buffer=await ac.decodeAudioData(data.slice(0));src=ac.createBufferSource();src.buffer=buffer;src.loop=!custom;
 dest=ac.createMediaStreamDestination();src.connect(dest);src.connect(ac.destination);
 }
 if(render){
 resetLink();
 const mimeType=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x));
 if(!mimeType||!movie.captureStream)throw Error('Video export needs a browser with canvas recording. Try current Chrome or Safari.');
 const chunks=[];stream=movie.captureStream(30);
 if(src)stream.addTrack(dest.stream.getAudioTracks()[0]);
 rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4800000});
 rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 rec.onerror=()=>{recording=false;stop();lock(false);note('Export interrupted. Try again in Chrome.')};
 rec.onstop=()=>{
 stream.getTracks().forEach(x=>x.stop());if(!recording)return;
 recording=false;lock(false);
 if(!chunks.length){note('No video recorded. Try another browser.');return}
 const a=$('download');clip=URL.createObjectURL(new Blob(chunks,{type:mimeType}));a.href=clip;a.download=stories[id][0].replaceAll(' ','')+(mimeType.includes('mp4')?'.mp4':'.webm');a.hidden=false;note('Ready · '+a.download);t=0;draw()
 };
 rec.start();recording=true;note('Keep this tab open for '+duration+' seconds.')
 }else lock(false);
 if(src)src.start(0,custom?Math.min(t,buffer.duration):t%buffer.duration);
 start=performance.now()-t*1000;playing=true;$('play').textContent='Pause';raf=requestAnimationFrame(tick)
 }catch(e){if(rec?.state==='recording')rec.stop();recording=false;stream?.getTracks().forEach(x=>x.stop());lock(false);try{stop()}catch{src=null}note(e.message||'Try again with sound off.')}
}
function soundLabel(){$('sound').textContent=!custom&&id!==0?'Add audio':muted?'Sound off':'Sound on'}
function choose(i,lines=stories[i].slice(1).join('\n'),sec=16){
 stop();resetLink();id=i;duration=sec;$('seek').max=duration;$('length').value=duration;$('lines').value=lines;$('title').textContent=stories[i][0];t=0;
 document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));soundLabel();draw()
}
stories.forEach(([name],i)=>{
 let b=document.createElement('button');b.innerHTML='<canvas width="300" height="200"></canvas><span>'+name+'</span>';scene(i,[1.85,7,12][i],false);
 b.firstChild.getContext('2d').drawImage(movie,0,[300,330,380][i],720,480,0,0,300,200);
 b.onclick=()=>{choose(i);run()};document.querySelector('nav').append(b)
});
$('next').onclick=()=>{choose((id+1)%3);run()};
$('reset').onclick=()=>choose(id);
movie.onclick=$('play').onclick=()=>{if(!busy)playing?stop():run()};
$('seek').oninput=e=>{stop();t=+e.target.value;draw()};
$('sound').onclick=()=>{if(!custom&&id!==0){$('audio').click();return}muted=!muted;soundLabel();resetLink();run()};
$('audio').onchange=async e=>{const f=e.target.files[0];if(f){stop();custom=await f.arrayBuffer();muted=false;soundLabel();resetLink();t=0;draw();note(f.name)}};
$('clear').onclick=()=>{stop();custom=null;$('audio').value='';muted=true;soundLabel();resetLink()};
$('lines').oninput=()=>{resetLink();draw();if($('lines').value.split('\n').length!==5)note('Use five lines. Only the first five appear.')};
$('length').onchange=e=>{stop();resetLink();duration=+e.target.value;$('seek').max=duration;t=0;draw()};
$('render').onclick=()=>{if($('lines').value.split('\n').length>5)return note('Trim your script to five lines before exporting.');run(true)};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording){recording=false;rec.stop();stop();lock(false);note('Export stopped. Keep this tab visible while recording.')}});
$('copy').onclick=async()=>{const p='Write five short captions for a '+duration+' second vertical fable. Preserve the actions and timing implied by these five shots, changing the meaning through the narration. Return only five lines, each under 45 characters, without numbers. Shots: '+stories[id].slice(1).join(' / ')+' My idea: ';try{await navigator.clipboard.writeText(p);note('Prompt copied')}catch{$('prompt').hidden=false;$('prompt').value=p;$('prompt').select()}};
const key='framehouse.cuts.v1';
function list(){const h=$('history');h.textContent=files.length?'Captions and timing only.':'No saved versions yet.';files.forEach(v=>{let b=document.createElement('button');b.className='wide';b.textContent=stories[v.id][0]+' · '+v.sec+'s · '+v.date;b.onclick=()=>choose(v.id,v.lines,v.sec);h.append(b)})}
try{files=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
$('save').onclick=()=>{try{let all=[{id,lines:$('lines').value,sec:duration,date:new Date().toLocaleString()},...files];localStorage.setItem(key,JSON.stringify(all));files=all;list();note('Saved on this device')}catch{note('Browser storage unavailable. Export to keep your work.')}};
list();choose(0);muted=false;soundLabel();if(!matchMedia('(prefers-reduced-motion: reduce)').matches){muted=true;soundLabel();run()}
