import * as T from 'three'
import {prepareSurfaces} from './materials.js'
import {createWorld} from './world.js'
import {createWeapon} from './weapon.js'
import {Soundscape} from './audio.js'
import {createLens} from './lens.js'
import {chapters,chapterTitle,ending,addTotals} from './story.js'
import {makeMenu,cinema,showMenu,drawHUD,panel,clamp,el} from './ui.js'
import {campaign} from './campaign.js'
const audio=new Soundscape(),canvas=el('game'),prefs=['difficulty','quality','sense','volume','dub','fov','shake']
let mode='title',renderer,world,cam,scene,view,vc,weapon,run,menu,spot,burst,locked=false,requestTime=0,prior=0,tip=0,pausedAt=0,prevVolume=70
const num=id=>+el(id).value
let lens,cut=null,saveOK=true,progress={max:0,cp:null,completed:false}
const cacheKey='sonVardiya.hikaye.1'
function storeCheckpoint(cp){
 progress.cp=cp
 if(cp)progress.max=Math.max(progress.max,cp.chapter)
 try{localStorage.setItem(cacheKey,JSON.stringify(progress));saveOK=true}catch{saveOK=false}
 return saveOK
}
function restore(){
 try{
 const x=JSON.parse(localStorage.getItem(cacheKey)||'{}')
 if(x.max>=0&&x.max<4&&Number.isInteger(x.max)){
 progress.max=x.max;progress.completed=!!x.completed
 if(x.cp&&chapters[x.cp.chapter]?.goals[x.cp.stage]&&Array.isArray(x.cp.guns)&&Array.isArray(x.cp.actors)&&Number.isFinite(x.cp.x)&&Number.isFinite(x.cp.z))progress.cp=x.cp
 }
 }catch{saveOK=false}
}
function preferences(){
 try{let stored=JSON.parse(localStorage.getItem('sonVardiya.values')||'{}')
 for(let k of prefs)if(stored[k]!=null){let v=el(k).value;el(k).value=stored[k];if(!el(k).value)el(k).value=v}}catch{}
 for(let k of prefs)el(k).addEventListener('input',save)
 function save(){
 let state={};for(let k of prefs)state[k]=el(k).value
 try{localStorage.setItem('sonVardiya.values',JSON.stringify(state))}catch{}
 let vol=num('volume');audio.setVolume(vol*.01);audio.setDub(num('dub')*.01)
 el('waves').setAttribute('d',vol?'M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14':'M16 9l6 6m0-6-6 6')
 el('mute').title=vol?'Sesi kapat':'Sesi aç';el('mute').setAttribute('aria-label',el('mute').title)
 if(renderer)resize();run?.setDifficulty(num('difficulty'))
 }
 el('mute').onclick=()=>{let a=el('volume');if(+a.value){prevVolume=+a.value;a.value='0'}else a.value=prevVolume;save()}
 save()
}
function resize(){
 const quality=el('quality').value,w=innerWidth,h=innerHeight,cap=quality==='low'?980:quality==='medium'?1536:quality==='high'?2048:3200
 renderer.setPixelRatio(Math.min(devicePixelRatio,cap/w,1.55));renderer.setSize(w,h,false)
 let f=Math.min(devicePixelRatio,2);el('hud').width=Math.round(w*f);el('hud').height=Math.round(h*f)
 if(!world)return
 cam.aspect=vc.aspect=w/h;cam.fov=num('fov');cam.updateProjectionMatrix();vc.updateProjectionMatrix()
 world.mirror.visible=quality!=='low';world.drops.visible=quality!=='low'&&!world.indoor&&!world.sunrise
 renderer.shadowMap.enabled=quality==='high'||quality==='ultra'
 spot.castShadow=renderer.shadowMap.enabled
 lens.size(quality)
}
function initWorld(){
 renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.autoClear=false;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.21
 lens=createLens(renderer);cam=new T.PerspectiveCamera(num('fov'),innerWidth/innerHeight,.032,160)
 view=new T.Scene();vc=new T.PerspectiveCamera(74,cam.aspect,.025,8);view.add(vc)
 weapon=createWeapon(vc)
 loadLevel(0)
}
function disposeScene(){
 if(!world)return
 let materials=new Set(),geos=new Set(),textures=new Set()
 scene.traverse(o=>{
 if(o.shadow)o.shadow.dispose()
 if(o.isSkinnedMesh)o.skeleton.dispose()
 if(o.isInstancedMesh)o.dispose()
 if(o.geometry)geos.add(o.geometry)
 if(o.material)for(let m of [].concat(o.material))materials.add(m)
 })
 for(let m of materials){
  for(let val of Object.values(m))if(val?.isTexture)textures.add(val)
  if(m.uniforms)for(let u of Object.values(m.uniforms))if(u?.value?.isTexture)textures.add(u.value)
  m.dispose()
 }
 scene.environment?.dispose()
 for(let t of textures)t.dispose()
 for(let g of geos)g.dispose()
 world.mirror.getRenderTarget().dispose();renderer.renderLists.dispose()
}
function loadLevel(chapter){
 if(world?.chapter===chapter)return
 disposeScene()
 scene=new T.Scene()
 world=createWorld(scene,chapter);audio.setLocation(chapter)
 spot=new T.SpotLight(0xfff1d7,68,32,.437,.8,1.04);burst=new T.PointLight(0xff9545,0,7)
 spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.00043;spot.shadow.normalBias=.017;spot.shadow.camera.near=.24
 scene.add(spot,spot.target,burst)
 run=campaign(scene,world,cam,audio,weapon,result,storeCheckpoint)
 resize()
}
function render(dt){
 const {s,p,allies}=run
 let f=num('fov')-p.aim*(p.slot?14:20)+p.sprint*3
 if(Math.abs(cam.fov-f)>.01){cam.fov=f;cam.updateProjectionMatrix()}
 spot.intensity=p.flashlight?16:0;spot.position.set(.09,-.067,.62).applyQuaternion(cam.quaternion).add(cam.position)
 spot.target.position.set(0,-.28,-13).applyQuaternion(cam.quaternion).add(cam.position)
 burst.position.set(.25,-.1,-1.36).applyQuaternion(cam.quaternion).add(cam.position);burst.intensity=14*p.flash
 world.update(cam,s.t,dt,s.lightning)
 vc.fov=74-8*p.aim;vc.updateProjectionMatrix()
 let shove=p.shove>.41?Math.sin((.79-p.shove)/.38*Math.PI):0
 weapon.update(dt,{chapter:s.chapter,ambient:world.nearLight,storm:s.lightning,time:s.t,shove,lean:p.lean,crouch:p.crouch,strafe:p.strafe,land:p.land,vault:p.vault||0,
 swayX:p.swayX,swayY:p.swayY,airborne:p.airborne,stride:p.stride,shake:num('shake'),switchRemaining:p.switchRemaining,moving:p.moving,sprint:p.sprint,recoil:p.recoil,flash:p.flash,heal:p.heal||p.revive,aim:p.aim,slot:p.slot,reload:p.reload})

 lens.draw(scene,cam,s.t,world.chapter);renderer.clearDepth();renderer.render(view,vc)
 drawHUD(s,p,cam,allies,world.loot)
}
function change(state){
 if(state!=='game'&&state!=='pause')audio.stopVoice()
 mode=state;showMenu(mode,run?.s,progress,saveOK)
 run?.clearInput()
 if(state!=='game'){
 if(document.pointerLockElement)document.exitPointerLock()
 locked=false;audio.setThreat(0)
 if(state==='title'||state==='pause')audio.pause(true)
 }else{prior=performance.now();requestTime=prior;audio.unlock();audio.pause(false);el('start').blur()
 try{let req=canvas.requestPointerLock();if(req&&req.catch)req.catch(fallback)}catch{fallback()}}
}
function launch(n,checkpoint,prior={}){
 audio.stopVoice()
 loadLevel(n)
 run.reset(num('difficulty'),checkpoint,prior)
 weapon.update(.5,{slot:run.p.slot})
 change('game')
 if(!checkpoint){
 run.save()
 cut={t:0,last:-1,rows:chapters[n].intro,out:false}
 }else cut=null
}
function begin(){
 if(!run||mode==='game')return
 if(mode==='pause'){change('game');return}
 let cp=progress.cp
 if(mode==='clear'){launch(run.s.chapter+1,null,addTotals(run.s,run.s.prior));return}
 if(cp&&cp.fresh){launch(cp.chapter,null,cp.prior);return}
 if(cp){launch(cp.chapter,cp);return}
 launch(0,null)
}
function result(state){
 if(state==='lose'){change('lose');audio.play('lose');return}
 if(run.s.chapter===3){
 audio.stopVoice()
 cut={t:0,last:-1,rows:ending(run.s.rescued),out:true}
 world.gates[1].takeoff=true
 run.clearInput()
 for(let a of [...run.enemies,...run.allies]){a.model.visible=false;a.shadow.visible=false}
 audio.setThreat(0)
 }else{
 const n=run.s.chapter+1,prior=addTotals(run.s,run.s.prior)
 progress.max=Math.max(progress.max,n)
 storeCheckpoint({fresh:true,stage:0,chapter:n,prior,x:0,z:6,guns:[],actors:[]})
 change('clear');audio.play('win')
 }
}
function finishCut(){
 if(!cut)return
 const out=cut.out;cut=null;audio.stopVoice()
 for(const a of run.allies)a.model.rotation.y=Math.PI
 burst.color.setHex(0xff9545)
 run.clearInput()
 if(out){
 progress.completed=true;storeCheckpoint(null)
 change('win');audio.play('win')
 }else{
 run.say(chapters[run.s.chapter].start,5.5)
 run.s.saved=saveOK?2.4:-2.4
 }
}
const eye=new T.Vector3(),look=new T.Vector3()
function movie(dt){
 const {s}=run,n=s.chapter,info=chapters[n],len=5.5
 cut.t+=dt
 const i=Math.min(cut.rows.length-1,Math.floor(cut.t/len))
 const [speaker,text,a,b,target]=cut.rows[i],line=speaker+'   /   '+text
 const duration=i===cut.rows.length-1?Math.max(len,(audio.bank[line]?.duration||0)+.5):len
 const f=(cut.t-i*len)/duration
 if(f>=1){finishCut();return}
 if(cut.last!==i){cut.last=i;audio.score(cut.out?4:n,i);audio.speak(line)}
 let k=f*f*(3-2*f)
 cam.position.fromArray(a).lerp(eye.fromArray(b),k*.7+.3*f)
 look.fromArray(target)
 const close=!cut.out&&i===[2,1,-1,2][n]
 for(const ally of run.allies)ally.model.rotation.y=Math.PI
 if(close){
 const actor=run.allies.find(a=>a.name===speaker),side=speaker==='ECE'?1:-1
 actor.model.rotation.y=side*(4.18+.1*Math.sin(k*3))
 const at=actor.pos
 cam.position.set(at.x-side*(1.36-.25*k),1.57+.074*k,at.z+.48-.52*k)
 look.set(at.x,side>0?1.46:1.53,at.z-.32)
 }
 cam.lookAt(look)
 cam.fov=(cut.out?56:close?41:61)-f*3
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 spot.intensity=world.indoor?4:0;spot.position.copy(cam.position);spot.target.position.copy(look)
 burst.intensity=0
 if(close){
 spot.intensity=0
 const side=speaker==='ECE'?1:-1
 burst.color.setHex(n===3?0xffd8b8:0xb4d9ee)
 burst.position.copy(cam.position);burst.position.z-=1.42;burst.position.y+=.64
 burst.position.x-=side*.13;burst.intensity=5.8
 }
 if(!cut.out)run.acting(cut.t,cam,close?speaker:null)
 world.update(cam,s.t+cut.t,dt,0)
 lens.draw(scene,cam,s.t+cut.t,n,true,close?1.28-.23*k:0)
 let fade=Math.max(0,1-f*14,1-(1-f)*14)
 cinema(cut.out?(s.rescued?'GÜVENLİ SULAR':'SON UÇUŞ'):chapterTitle(n),cut.out?'SON SÖZ    /    KUZEY BURNU':'BÖLÜM 0'+(n+1)+'    /    '+info.time+'    /    '+info.tag.toLocaleUpperCase('tr-TR'),speaker,text,fade,'SON VARDİYA    /    '+(cut.out?'FİNAL':info.subtitle.toLocaleUpperCase('tr-TR')),cut.t)
}
function showChapters(){
 let list=el('parts');list.replaceChildren()
 for(let [i,ch] of chapters.entries()){
 let btn=document.createElement('button'),open=i<=progress.max
 btn.disabled=!open;btn.innerHTML='<b>0'+(i+1)+'</b><span>'+chapterTitle(i)+'</span><small>'+(open?ch.synopsis:'Önce bir önceki bölümü tamamla.')+'</small>'
 btn.onclick=()=>{
 if(!progress.cp){launch(i,null);return}
 el('confirmText').textContent=ch.name+' bölümünü baştan oynarsan mevcut kayıt noktan değişecek. Açtığın bölümler korunacak.'
 el('confirm').onclick=()=>launch(i,null)
 panel('boxConfirm')
 }
 list.append(btn)
 }
 panel('parts')
}
function fallback(){
 if(mode!=='game'||document.pointerLockElement)return
 run.say('Fareyi yakalamak için oyun alanına tıkla.   [P]   Duraklat',3.2)
}
function pause(){
 if(mode==='game'){pausedAt=performance.now();change('pause')}}
function inputs(){
 el('start').onclick=begin;el('home').onclick=()=>{cut=null;change('title')}
 el('partsBtn').onclick=showChapters
 document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement===canvas){locked=true;if(mode!=='game')document.exitPointerLock()}
 else if(locked){locked=false;pause()}
 })
 document.addEventListener('pointerlockerror',fallback)
 window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(mode!=='game'){
 if(e.code==='Escape'&&!el('panel').hidden){panel();e.preventDefault()}
 else if(e.code==='KeyP'&&mode==='pause'&&el('panel').hidden&&performance.now()-pausedAt>320)begin()
 else if(e.code==='Enter'&&el('panel').hidden&&document.activeElement===document.body)begin()
 return}
 if(e.code==='KeyP'||e.code==='Escape'){pause();return}
 if(e.code==='F11'||e.code==='F12')return
 e.preventDefault();if(e.repeat)return
 if(cut){if(e.code==='Space'||e.code==='Enter')finishCut();return}
 run.input[e.code]=true;run.key(e.code)
 })
 addEventListener('keyup',e=>{if(run)run.input[e.code]=false})
 addEventListener('mousemove',e=>{
 if(cut||mode!=='game'||!locked&&!(e.buttons&1)&&!(e.buttons&2))return
 let p=run.p,k=.00217*(num('sense')/75)*(1-.38*p.aim)
 p.swayX=clamp(p.swayX+e.movementX*k*3.6,-1,1)
 p.swayY=clamp(p.swayY+e.movementY*k*3.6,-1,1)
 p.yaw-=e.movementX*k;p.pitch=clamp(p.pitch-e.movementY*k,-1.36,1.36)
 })
 document.addEventListener('contextmenu',e=>e.preventDefault())
 addEventListener('mousedown',e=>{
 if(mode!=='game')return
 if(!locked&&performance.now()-requestTime>600){requestTime=performance.now()
 try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}}
 if(cut)return
 if(e.button===0)run.input.tap=run.input.fire=true
 if(e.button===2)run.input.aim=true
 if(e.button===1)run.key('KeyV')
 })
 addEventListener('mouseup',e=>{if(!run)return;if(e.button===0)run.input.fire=false;if(e.button===2)run.input.aim=false})
 addEventListener('wheel',e=>{if(!cut&&mode==='game'&&tip<performance.now()){run.key('Wheel');tip=performance.now()+250}})
 window.addEventListener('resize',resize)
}
let prevMenu=0
function frame(time){
 let dt=clamp((time-prior)/1000,0,.125);prior=time
 if(mode==='game'&&cut)movie(dt)
 else if(mode==='game'){
 let n=Math.max(1,Math.ceil(dt/.025));for(let i=0;i<n;i++)run.tick(dt/n,num('shake'))
 if(mode==='game'&&!cut)render(dt)
 }else if(time-prevMenu>33){menu(time/1000);prevMenu=time}
 requestAnimationFrame(frame)
}
async function start(){
 restore();preferences()
 await Promise.all([prepareSurfaces(),...['900 120px Cond','700 24px Cond','600 23px Body'].map(font=>document.fonts.load(font,'ŞĞÖİSAVR'))])
 menu=makeMenu();menu(0)
 initWorld();inputs()
 run.reset(num('difficulty'));run.tick(.01);render(0)
 showMenu('title',run.s,progress,saveOK)
 el('load').hidden=true
 requestAnimationFrame(frame)
}
start().catch(e=>{
 console.error(e);el('load').textContent='Oyun açılamadı. WebGL 2 destekli güncel Chrome veya Edge kullan. '+e.message
})
