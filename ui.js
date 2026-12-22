import {dispersion,fireModes} from './combat.js'
import {can,rng} from './textures.js'
import {chapters,chapterTitle,addTotals} from './story.js'
import {Vector3} from 'three'
export const el=id=>document.getElementById(id),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
const iv='#f3f0df',coral='#ff5b3c',mint='#86efd9',gold='#ffd37d',rnd=rng(2238),stroke=(c,x,y,w,h,clr)=>{c.fillStyle=clr;c.fillRect(x,y,w,h)}
function wear(c,v){
 let {width:w,height:h}=c.canvas,d=c.getImageData(0,0,w,h)
 for(let i=0;i<d.data.length;i+=4){let f=1-rnd()*.155;if(rnd()<.069)f*=rnd();d.data[i+3]*=f}
 c.putImageData(d,0,0);c.save();c.globalCompositeOperation='destination-out'
 for(let i=0;i<v;i++){
 let x=rnd()*w,y=rnd()*h,s=1+rnd()**3*7
 c.fillStyle='rgba(0,0,0,'+rnd()+')'
 for(let j=0;j<14;j++)c.fillRect(x+(rnd()-.5)*s*7,y+(rnd()-.5)*s*3,rnd()*s,rnd()*s*.68)
 if(i%14===0){c.strokeStyle='rgba(0,0,0,'+rnd()+')';c.lineWidth=1+rnd()*2;c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*154,y-rnd()*47);c.stroke()}}
 c.restore()
}
export function makeMenu(){
 const c=el('title').getContext('2d')
 c.save();c.transform(1,-.031,-.085,1,67,28)
 c.font='900 423px Cond';c.fillStyle='#f4efde';c.fillText('SON',4,276,782)
 c.fillStyle='#f04427';c.font='900 405px Cond';c.fillText('VARDİYA',4,610,1115)
 c.restore();wear(c,1142)
 const b=can(860,180)
 for(let i=0;i<660;i++)stroke(b,rnd()*45+12,14+rnd()*143,722+rnd()*75,1+rnd()*4,'#c13019')
 for(let i=0;i<530;i++){let y=rnd()*175;stroke(b,rnd()*66+2,Math.max(y,17),587+rnd()*178,1+rnd()*3,'#ce321b')}
 wear(b,44);document.documentElement.style.setProperty('--paint','url('+b.canvas.toDataURL()+')')
 el('keys').innerHTML=[['Hareket et / Koş','W A S D  /  SHIFT'],['Ateş et / Nişan al','SOL / SAĞ FARE'],['Silah değiştir','1 • 2  /  TEKERLEK'],['Atış modunu değiştir','B'],['Şarjör değiştir / Fişek yükle','R'],['Çömel / Ayağa kalk','C'],['Nişanda sola / sağa eğil','SAĞ FARE + Q / E'],['İt / Yakın dövüş','V'],['Etkileşim / Arkadaşını kaldır','E'],['İlk yardım çantası kullan','Q'],['El feneri','F'],['Zıpla / İlerlerken engeli aş','BOŞLUK'],['Duraklat / Sahneyi atla','ESC  /  BOŞLUK']].map(([k,a])=>'<p>'+k+'<span><kbd>'+a+'</kbd></span></p>').join('')
 el('controls').onclick=()=>panel('keys');el('config').onclick=()=>panel('settings');el('back').onclick=()=>panel()
 el('full').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{el('status').textContent='Tam ekran için F11 tuşunu kullan.'}}
 const a=el('weather').getContext('2d'),r=Array.from({length:255},(_,i)=>[rnd(),rnd(),rnd(),i%9===0])
 return time=>{
 let w=innerWidth,h=innerHeight;if(a.canvas.width!==w||a.canvas.height!==h){a.canvas.width=w;a.canvas.height=h}
 a.clearRect(0,0,w,h)
 for(let [p,q,f,ember] of r){
 if(ember){
 let t=(time*(.054+.047*f)+p)%1
 a.fillStyle='rgba(255,136,55,'+(Math.sin(t*Math.PI)*.88)+')'
 a.fillRect(w*(.35+q*.44+.03*Math.sin(f*10+t*7)),h*(1-t*.55),.71+f*2,1.8+f*2)
 }else{
 let y=(time*(.42+.81*f)+q)%1,x=(1+p+.04*y)%1
 a.strokeStyle='rgba(172,216,223,'+(.02+f*.14)*Math.min(1,x*1.9)+')';a.beginPath();a.moveTo(x*w,y*h);a.lineTo(x*w+(1+f*3),y*h+(9+f*38));a.stroke()
 }}}
}
export function panel(id=''){
 el('menu').classList.toggle('sub',!!id);el('panel').hidden=!id
 el('heading').textContent={keys:'KONTROLLER',settings:'AYARLAR',parts:'BÖLÜMLER',boxConfirm:'YENİ BAŞLANGIÇ'}[id]||''
 for(let k of ['keys','settings','parts','boxConfirm'])el(k).hidden=id!==k
}
export function showMenu(mode,s,progress={},saved=true){
 panel()
 let title=mode==='title',level=title?(progress.cp?.chapter??0):s.chapter,finished=mode==='win',clear=mode==='clear',pause=mode==='pause'
 el('main').classList.toggle('landing',title);el('menu').hidden=mode==='game';el('hud').hidden=mode!=='game'
 el('home').hidden=el('end').hidden=el('stats').hidden=title
 el('title').hidden=!title;el('status').textContent=saved?'':'Kayıt yalnızca bu oturumda saklanıyor.'
 el('partsBtn').hidden=!title
 el('action').textContent=title?(progress.cp?'DEVAM ET':'HİKÂYEYE BAŞLA'):pause?'DEVAM ET':clear?'SONRAKİ BÖLÜM':finished?'YENİ HİKÂYE':'SON KAYITTAN BAŞLA'
 el('end').textContent=pause?'DURAKLATILDI':clear?'BÖLÜM 0'+(level+1)+'\nTAMAMLANDI':finished?(s.rescued?'HERKES\nKURTULDU':'SESSİZ\nTAHLİYE'):'HAYATINI\nKAYBETTİN'
 el('end').style.color=mode==='lose'?coral:iv
 el('indexText').textContent='BÖLÜM 0'+(level+1)+'   /   04'
 el('levelText').textContent=chapterTitle(level)
 let line=el('caption');line.hidden=!(title&&progress.cp)
 if(title&&progress.cp)line.textContent='SON KAYIT   /   '+chapters[level].goals[progress.cp.stage].objective.toLocaleUpperCase('tr-TR')
 const cp=progress.cp
 if(!title){
 let stat=finished?addTotals(s,s.prior):s
 let note=mode==='game'?'':finished?(s.rescued?'Derya ve on iki hasta botla limana ulaştı.':'Helikopter havalandı. Koydan haber alınamadı.'):clear?'Sıradaki bölüm  •  '+chapters[level+1].name:pause?s.objective:chapters[level].goals[cp?.chapter===level?cp.stage:0]?.objective||chapters[level].name
 el('stats').innerHTML=note+'<br>'+clock(stat.t)+' &nbsp; / &nbsp; '+stat.kills+' öldürme &nbsp; / &nbsp; '+stat.heads+' kafadan vuruş<br>Takım toplamı &nbsp; '+stat.teamKills+' enfekte'
 }
}
export function cinema(title,tag,speaker,text,fade,chapter,t){
 const c=el('hud').getContext('2d'),w=c.canvas.width,h=c.canvas.height,u=Math.min(w/1440,h/810)
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
 const line=(str,x,y,px,co=iv,align='left',weight=700,font='Cond',max=w*.84)=>{
 c.textAlign=align;c.fillStyle=co;c.font=weight+' '+px*u+'px '+font;c.shadowColor='#000';c.shadowBlur=6*u;c.fillText(str,x,y,max);c.shadowBlur=0}
 const black='#040708'
 stroke(c,0,0,w,h*.09,black);stroke(c,0,h*.88,w,h*.12,black)
 let g=c.createLinearGradient(0,h*.59,0,h*.88);g.addColorStop(0,'#05080900');g.addColorStop(1,'#050809c7');stroke(c,0,h*.59,w,h*.29,g)
 c.globalAlpha=clamp(1-fade)
 if(t<6.7){
 c.globalAlpha*=clamp((6.7-t)/1.3)
 line(tag,w*.066,h*.718,22,'#ffa57f')
 line(title,w*.065,h*.826,86,iv,'left',900)
 stroke(c,w*.065,h*.842,160*u,4*u,coral)
 }
 c.globalAlpha=1
 line(chapter,w*.045,h*.056,19,'#bfc8c8')
 line('BOŞLUK    /    SAHNEYİ ATLA',w*.95,h*.056,18,'#c9d4d0','right')
 line(speaker,w*.5,h*.925,19,gold,'center')
 line(text,w*.5,h*.965,22,iv,'center',600,'Body',w*.91)
 if(fade>0){c.globalAlpha=clamp(fade);stroke(c,0,0,w,h,black);c.globalAlpha=1}
}
let v=new Vector3()
export function drawHUD(s,p,cam,allies,loot){
 const c=el('hud').getContext('2d'),w=innerWidth,h=innerHeight,U=Math.max(.66,Math.min(w/1440,h/800)),W=w/U,H=h/U,X=W/2,Y=H/2
 c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);c.clearRect(0,0,W,H)
 const txt=(word,x,y,size,color=iv,align='left',weight=700)=>{
 c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px Cond, sans-serif';c.shadowColor='#000';c.shadowBlur=5;c.fillText(word,x,y);c.shadowBlur=0}
 const rect=(x,y,w,h,clr)=>stroke(c,x,y,w,h,clr)
 function bar(x,y,w,h,r,color){rect(x,y,w,h,'#070b0ce6');rect(x+2,y+2,(w-4)*clamp(r),h-4,color)}
 function diamond(x,y,size,color,icon){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);c.lineWidth=2;c.strokeStyle=color;c.fillStyle='#060d11bf'
 c.fillRect(-size/2,-size/2,size,size);c.strokeRect(-size/2,-size/2,size,size);c.restore()
 if(icon)txt(icon,x,y+5,16,color,'center',900)
 }
 const left=34,bottom=H-35
 const blood=clamp(p.hurt*.91+clamp((38-p.hp)/38)*(.45+.14*Math.sin(s.t*4)))
 if(blood>0){let g=c.createRadialGradient(X,Y,Y*.36,X,Y,Math.max(X,Y)*1.13);g.addColorStop(0,'transparent');g.addColorStop(.6,'rgba(110,0,0,'+blood*.32+')');g.addColorStop(1,'rgba(171,2,0,'+blood+')');rect(0,0,W,H,g)}
 if(p.hurt>.12){c.save();c.translate(X,Y);c.rotate(p.hurtAngle+p.yaw);c.strokeStyle='rgba(246,59,30,'+p.hurt+')';c.lineWidth=6;c.beginPath();c.arc(0,0,117,-1.88,-1.26);c.stroke();c.restore()}
 // Compass marker pinned to the screen edge if the objective is behind the camera
 function project(o,y,edge=false){
 v.set(o.x,y,o.z).project(cam)
 let a=v.x*X,b=-v.y*Y
 if(v.z>1){if(!edge)return null;a=-a;b=0;if(Math.abs(a)<1)a=X*2}
 let off=Math.max(Math.abs(a)/(X-44),Math.abs(b)/(Y-100),v.z>1?Math.abs(a)/(X-44):0)
 if(!edge&&off>1.01)return null
 if(edge&&(off>1||v.z>1)){a/=off||1;b/=off||1}
 return [X+a,Y+b]}
 for(let o of loot)if(!o.used&&o.dist<8&&o.dist>1.8){
 let u=project(o,1.57);if(u)diamond(...u,15,o.med?coral:gold,o.med?'+':'ııı')}
 let lastLabel=null;for(let a of allies){
 let u=project(a.pos,a.hp>0?2.13:1.02);if(u&&(u[0]<42||u[0]>W-42))u=null
 if(u&&a.dist>1.2){if(lastLabel&&Math.abs(lastLabel[0]-u[0])<59&&Math.abs(lastLabel[1]-u[1])<26)u[1]=lastLabel[1]-28;lastLabel=u;txt(a.hp>0?a.name:'KALDIR',u[0],u[1],16,a.hp>0?mint:coral,'center');bar(u[0]-24,u[1]+5,48,6,a.hp/100,mint)}
 }
 const def=!!s.duration
 if(!def&&!s.boss&&s.goalD>(s.goalEntry.leave?1:2.7)){
 let [a,b]=project(s.goal,2.85,true);if(Math.abs(a-X)<110&&Math.abs(b-Y)<95)b=Y-114
 diamond(a,b,22,gold,s.goalEntry.leave?'↑':'!');txt(Math.round(s.goalD)+' m',a,b+36,17,gold,'center')
 }
 const shade=c.createLinearGradient(20,0,438,0);shade.addColorStop(0,'#050a0fd6');shade.addColorStop(1,'#030b0f00')
 rect(22,25,416,76,shade);rect(22,25,4,76,def?coral:gold)
 txt(def?'SÜRÜ SALDIRISI':'0'+(s.chapter+1)+'   /   '+s.title,left+9,50,16,def?coral:gold)
 txt(s.objective,left+9,84,28)
 if(def){txt(clock(Math.ceil(s.timer)),X,72,46,iv,'center',900);bar(X-104,83,208,9,s.timer/s.duration,coral)}
 if(s.saved){c.globalAlpha=clamp(Math.abs(s.saved)*1.7);txt(s.saved>0?'✓   KAYDEDİLDİ':'OTURUM KAYDI',W-35,91,16,mint,'right');c.globalAlpha=1}
 if(s.boss){
 let a=s.boss
 txt(a.wind>0?'HÜCUM  /  YANA KAÇ':'DALGAKIRAN',X,51,24,a.wind>0?gold:iv,'center')
 bar(X-183,63,366,13,a.hp/a.maxHP,coral)
 }
 if(s.isChoice){
 rect(X-302,Y+79,604,132,'#04090bf0')
 rect(X-302,Y+79,604,3,gold)
 txt('KUZEY KOYU   /   SON KARAR'.toLocaleUpperCase('tr-TR'),X,Y+112,20,gold,'center')
 txt('[E]    Feneri yak ve kurtarma botunu 42 saniye koru',X,Y+150,23,iv,'center')
 txt('[X]    Grubu geride bırak ve helikopteri çağır',X,Y+185,21,'#ff907a','center')
 }
 txt('ÖLDÜRÜLEN',W-99,54,15,'#bbc5bf','right');txt(s.kills,W-34,60,34,iv,'right',900)
 for(let i=0;i<2;i++){
 let a=allies[i],y=bottom-137+i*43
 rect(24,y-19,198,40,shade)
 txt(a.name,left+3,y,17,a.hp>0?mint:coral)
 txt(a.hp<=0?'DÜŞTÜ':Math.ceil(a.hp),left+176,y,16,iv,'right')
 bar(left+1,y+5,178,10,a.hp/100,a.hp>30?mint:coral)}
 rect(22,bottom-65,277,81,shade)
 const health=p.hp>55?mint:p.hp>27?gold:coral
 rect(left+1,bottom-39,28,9,health);rect(left+10.5,bottom-48.5,9,28,health)
 txt(Math.ceil(p.hp),left+39,bottom-18,47,iv,'left',900)
 bar(left,bottom-9,205,15,p.hp/100,health)
 txt((p.aim>.5?'':'[Q]   ')+'+'+p.kits,left+205,bottom-22,21,p.kits?iv:'#99a09f','right')
 let gun=p.guns[p.slot]
 // Physical fire selector and stance stay close to the ammunition readout.
 const mode=p.slot?'POMPALI':fireModes[gun.mode]
 const ticks=p.slot||gun.mode===1?1:gun.mode===2?3:5
 const modeInk=p.selectorTime>.15?gold:mint
 rect(W-230,bottom-103,197,32,'#030b0ea3')
 for(let j=0;j<ticks;j++)rect(W-47-j*7,bottom-94,4,13,modeInk)
 txt(mode,W-85,bottom-81,16,modeInk,'right')
 txt(p.slot?'12 KALİBRE':'TAARRUZ TÜFEĞİ',W-37,bottom-49,18,iv,'right')
 if(!p.slot)txt('[B]',W-220,bottom-81,15,iv)
 const stance=p.vault?'ENGEL AŞILIYOR':p.crouched?'ÇÖMELDİN':p.sprint>.63?'KOŞU':''
 if(stance&&!s.isChoice)txt(stance,left+3,bottom-177,16,gold)
 if(p.aim>.68&&!s.isChoice){
   const lean=Math.abs(p.lean)>.1
   const hint=lean?(p.lean<0?'‹  SOL':'SAĞ  ›'):'[Q]  EĞİL  [E]'
   txt(hint,W-37,bottom-115,16,lean?gold:iv,'right')
 }
 txt(gun.ammo,W-123,bottom+7,65,gun.ammo<=gun.size*.24?coral:iv,'right',900)
 txt('/  '+gun.reserve,W-37,bottom+4,30,'#d6dfd6','right')
 for(let i=0;i<gun.size;i++)rect(W-37-(gun.size-i)*195/gun.size,bottom+16,195/gun.size-2,6,i<gun.ammo?iv:'#404741')
 if(!p.flashlight)txt('F  •  FENER KAPALI',W-37,bottom-142,15,gold,'right')
 if(s.noticeTime>0&&!s.isChoice){
 c.globalAlpha=clamp(s.noticeTime*3)
 c.font='700 18px Cond'
 let w=c.measureText(s.notice).width+28
 rect(X-w/2,H-189,w,32,'#060a0fc7');txt(s.notice,X,H-167,18,mint,'center')
 c.globalAlpha=1}
 if(s.hint&&s.hintTime>0&&!s.isChoice){
 c.globalAlpha=clamp(s.hintTime*2)
 let parts=s.hint.split('   /   '),line=parts.pop(),speaker=parts[0],y=H-102
 c.font='700 22px Cond'
 const width=Math.min(W-522,c.measureText(line).width+40)
 rect(X-width/2,y-(speaker?46:24),width,speaker?61:39,'#060a0fc7')
 if(speaker)txt(speaker,X,y-24,16,gold,'center')
 c.save();c.translate(X,0);c.scale(Math.min(1,(width-20)/Math.max(1,c.measureText(line).width*1.47)),1);txt(line,0,y+3,22,iv,'center');c.restore()
 c.globalAlpha=1}
 let action=p.heal?'TEDAVİ':p.reload?(p.slot?'FİŞEK YÜKLENİYOR':'ŞARJÖR DEĞİŞİYOR'):p.revive?'EKİP ARKADAŞI KALDIRILIYOR':s.prompt
 if(action&&action===s.prompt&&p.aim>.4)action='NİŞANI BIRAK   '+action
 if(p.vault)action=''
 if(!action&&gun.ammo===0)action=gun.reserve?'[R]   ŞARJÖR DEĞİŞTİR':'MERMİ BİTTİ   /   SİLAH DEĞİŞTİR'
 if(action&&!s.isChoice){
 let q=Y+133;c.font='700 21px Cond';let tw=c.measureText(action).width+36
 rect(X-tw/2,q-26,tw,38,'#071012cd');txt(action,X,q,21,iv,'center')
 if(p.heal||p.reload||p.revive)bar(X-86,q+19,172,10,p.heal||p.reload||p.revive,mint)}
 if(p.aim<.82&&!p.vault&&!p.heal&&!p.revive&&!p.reload&&p.switchRemaining<.45){
 const size=Y/Math.tan(cam.fov*Math.PI/360)
 let gap=clamp(4+dispersion(p)*size,6,51)+3*p.recoil
 c.save();c.globalAlpha=clamp(1-p.sprint*1.2-p.aim*.85)
 if(p.slot){
  c.strokeStyle='#fff5d59c';c.lineWidth=1.25
  for(let j=0;j<4;j++){
   c.beginPath();c.arc(X,Y,gap,j*Math.PI/2+.2,(j+1)*Math.PI/2-.2);c.stroke()
  }
 }
 for(let i=0;i<4;i++){c.save();c.translate(X,Y);c.rotate(Math.PI*i/2);rect(-2,gap-1,4,10,'#05060699');rect(-1,gap,2,8,iv);c.restore()}
 rect(X-1,Y-1,2,2,iv);c.restore()}
 if(s.rear!=null&&p.hurt<.5){
 c.save();c.translate(X,Y);c.rotate(s.rear);c.translate(0,-102)
 c.globalAlpha=clamp((8-s.rearD)/3)*(.78+.18*Math.sin(s.t*13))
 c.fillStyle=coral;c.shadowColor='#190100';c.shadowBlur=6;c.beginPath()
 c.moveTo(-13,6);c.lineTo(0,-6);c.lineTo(13,6);c.lineTo(0,1);c.closePath();c.fill();c.restore()
 }
 if(s.hit>0){
 c.save();c.translate(X,Y);c.rotate(Math.PI/4)
 c.globalAlpha=clamp(s.hit*14)
 for(let i=0;i<4;i++){
  rect(-1.35,8+5*(1-s.hit/.164),2.7,s.lethal?12:7,s.headHit?gold:s.lethal?coral:iv)
  if(s.headHit&&s.lethal)rect(-1,24,2,4,coral)
  c.rotate(Math.PI/2)
 }
 c.restore()}
}
