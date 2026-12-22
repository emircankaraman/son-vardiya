import * as T from 'three'
import {createActor,updateActor} from './actors.js'
import {createNav} from './nav.js'
import {clamp} from './ui.js'
const pi=Math.PI,V=T.Vector3,{sin,cos,atan2,hypot,random,min,max,abs}=Math
const dist=(a,b)=>hypot(b.x-a.x,b.z-a.z),rnd=(a,b)=>a+random()*(b-a)
const tv=new V(),td=new V(),motion=new V(),eye=new V()
import {chapters,chapterTitle,totals} from './story.js'
export function campaign(scene,world,cam,audio,weapon,onResult,onSave=()=>false){
 const nav=createNav(world.obstacles),s={},p={},input={},enemies=[],allies=[],pool={},prints=[],trails=[],bits=[]
 let difficulty=1,seq=world.chapter*13
 let markG=new T.PlaneGeometry(1,1);markG.rotateX(-pi*.5)
 let markM=new T.MeshBasicMaterial({map:world.shadowMap,transparent:true,color:0x010206,depthWrite:false,opacity:.94})
 function decal(mat){let o=new T.Mesh(markG,mat);scene.add(o);o.visible=false;o.renderOrder=1;return o}
 for(let i=0;i<30;i++)prints.push(decal(new T.MeshPhongMaterial({color:0x660a04,map:world.blood,specular:0x531113,depthWrite:false,transparent:true})))
 const chip=new T.BoxGeometry(),fleck=new T.IcosahedronGeometry(.56,0),bloodM=new T.MeshPhongMaterial({color:0x770a08,specular:0x6e2424}),sparkM=new T.MeshBasicMaterial({color:0xffca6e})
 for(let i=0;i<135;i++){let o=new T.Mesh(chip,bloodM);o.visible=false;scene.add(o);bits.push({o,v:new V(),life:0})}
 for(let i=0;i<18;i++){
 let o=new T.Mesh(chip,new T.MeshBasicMaterial({color:0xffdb9b,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));scene.add(o);o.visible=false;trails.push({o,time:0})}
 function tracer(a,b,wide=.013){
 let t=trails.shift();trails.push(t);t.time=.067;t.o.visible=true
 t.o.position.copy(a).lerp(b,.5);t.o.lookAt(b);t.o.scale.set(wide,wide,a.distanceTo(b))
 }
 function spray(pos,count,spark=false){
 for(let i=0;i<count;i++){
 let b=bits.shift();bits.push(b)
 b.o.position.copy(pos);b.o.visible=true;b.o.material=spark?sparkM:bloodM;b.o.geometry=spark?chip:fleck
 let sz=spark?.012:rnd(.015,.047)
 b.o.scale.set(sz,sz,sz*rnd(1,3.5));b.v.set(rnd(-2,2),rnd(.38,3),rnd(-2,2));b.life=spark?.14:rnd(.16,.43)
 }}
 function fx(dt){
 for(let t of trails)if(t.o.visible){t.time-=dt;t.o.material.opacity=clamp(t.time*6);if(t.time<=0)t.o.visible=false}
 for(let b of bits)if(b.o.visible){b.life-=dt;b.v.y-=10*dt;b.o.position.addScaledVector(b.v,dt);b.o.rotation.x+=dt*12;b.o.rotation.z+=7*dt
 if(b.life<0||b.o.position.y<.025)b.o.visible=false}
 }
 function create(kind,seed){
 let model=createActor(kind,seed);scene.add(model)
 let shadow=decal(markM);shadow.scale.set(1.58,1,1.25)
 if(kind==='ally'){
 let flash=new T.Sprite(new T.SpriteMaterial({map:world.glowMap,depthWrite:false,blending:T.AdditiveBlending,transparent:true,color:0xffad45}))
 flash.scale.set(.85,.85,1);model.add(flash);flash.position.set(-.16,1.36,1.11);flash.visible=false;model.userData.flash=flash
 }
 return {model,pos:model.position,shadow,kind,seed}
 }
 function spawn(kind,x,z,awake=false){
 let a=(pool[kind]||=[]).shift()||create(kind,++seq)
 const big=kind==='brute'||kind==='titan',fast=kind==='runner'
 let hp=big?305:fast?47:67
 Object.assign(a,{hp,dead:0,attack:0,hurt:0,speed:0,wait:rnd(.12,.66),awake,stagger:0,big,fast,base:big?1.93:fast?1.5:1.62,r:big?.44:.32,maxSpeed:big?2.03:fast?4.56:rnd(1.96,2.87),dist:99,howl:rnd(1.5,6),sway:random()*8})
 a.pos.set(x,0,z);a.model.rotation.y=atan2(p.pos.x-x,p.pos.z-z);a.model.visible=true
 nav.step(a.pos,0,0,a.r);enemies.push(a);return a
 }
 function release(i){
 let [a]=enemies.splice(i,1);a.model.visible=a.shadow.visible=false;pool[a.kind].push(a)
 }
 let queue=[]
 function say(hint,t=2.8){
 const clip=audio.bank[hint]
 if(clip){
 if(hint.includes('Yana kaç!'))queue=[]
 else if(audio.speaking){
 if(!queue.some(item=>item[0]===hint))queue.push([hint,t])
 return
 }
 audio.speak(hint)
 t=max(t,clip.duration+.36)
 }else if(audio.speaking&&s.hintTime>0){
 s.notice=hint;s.noticeTime=t;return
 }
 s.hint=hint;s.hintTime=t
 }
 const chapter=world.chapter,book=chapters[chapter]
 let current
 function save(){
 if(p.hp<=0||s.done||current.seconds)return
 const data={chapter,stage:s.stage,prior:s.prior,stats:totals(s),x:p.pos.x,z:p.pos.z,yaw:p.yaw,slot:p.slot,hp:p.hp,kits:p.kits,
 guns:p.guns.map(g=>({...g})),loot:world.loot.map(b=>b.used),rescued:s.rescued,gates:world.gates.map(g=>g.open),
 actors:enemies.filter(a=>a.hp>0&&a.kind!=='titan').map(a=>[a.kind,a.pos.x,a.pos.z,a.hp,a.awake]),
 friends:allies.map(a=>[a.pos.x,a.pos.z,a.hp])}
 s.saved=onSave(data)?2.3:-2.3
 }
 function mission(stage,restore=false){
 current=book.goals[stage]
 if(chapter===3){world.gates[0].fuel=stage>=1;world.gates[1].lit=stage>=5&&!!s.rescued}
 s.nextTalk=0;s.stage=stage;s.goalEntry=current;s.objective=current.objective;s.goal=new V(current.x||0,0,current.z||0);s.goalD=dist(p.pos,s.goal)
 s.timer=s.duration=current.seconds||0;s.spawn=current.seconds?.4:current.boss?11:7;s.wave=0;s.boss=null;s.isChoice=false
 if(current.seconds){
 audio.play('horde');for(let e of enemies)if(dist(p.pos,e.pos)<28)e.awake=true
 }
 if(current.boss){
 let titan=spawn('titan',current.x,current.z,true)
 titan.hp=titan.maxHP=Math.round(1280+850*difficulty);titan.r=.54;titan.base=2.43;titan.maxSpeed=2.32;titan.cycle=1.87;titan.charge=0;titan.wind=0
 s.boss=titan;audio.play('scream',0,1.23)
 }
 if(stage&&!restore&&!current.seconds)save()
 }
 function complete(fast=false){
 let prev=current
 if(prev.choice)s.rescued=!fast
 let gate=fast?1:prev.gate
 if(gate!==undefined){
 world.gates[gate].open=true;world.gates[gate].rescued=s.rescued
 for(let a of allies)if(a.hp>0)a.hp=min(100,a.hp+28)
 audio.play('pickup')
 }else audio.play('click')
 say(fast?'PİLOT   /   Kalkış izni alındı. Işığı açmazsak bot koya giremez.':prev.reply,5.3)
 audio.radio?.()
 mission(s.stage+(fast?2:1))
 }
 function reset(diff,checkpoint=null,prior={}){
 difficulty=diff;while(enemies.length)release(0)
 for(let [i,g] of world.gates.entries()){
 g.open=g.b.disabled=!!checkpoint?.gates?.[i];g.amount=g.open?1:0;g.takeoff=false;g.rescued=!!checkpoint?.rescued
 }
 for(let [i,b] of world.loot.entries()){b.used=!!checkpoint?.loot?.[i];b.o.visible=b.s.visible=!b.used}
 for(let m of prints)m.visible=false
 for(let o of [...bits,...trails])o.o.visible=false
 nav.reset()
 Object.assign(s,{chapter,title:chapterTitle(chapter),prior:checkpoint?.prior||prior,rescued:!!checkpoint?.rescued,saved:0,t:0,done:false,hit:0,lethal:false,kills:0,teamKills:0,heads:0,prompt:'',nextThunder:10,lightning:0,danger:0,shots:0,threatTimer:0,rear:null,...checkpoint?.stats})
 Object.assign(p,{pos:new V(0,0,6),yaw:0,pitch:0,aim:0,recoil:0,moving:0,sprint:0,flash:0,reload:0,heal:0,revive:0,slot:0,wait:0,shove:0,hurt:0,hurtAngle:0,hp:100,kits:1,flashlight:true,stride:0,foot:0,yVel:0,guns:[{size:30,ammo:30,reserve:240},{size:8,ammo:8,reserve:56}]})
 if(checkpoint){
 p.pos.set(checkpoint.x,0,checkpoint.z);p.yaw=checkpoint.yaw;p.slot=checkpoint.slot
 p.hp=max(65,checkpoint.hp);p.kits=max(1,checkpoint.kits)
 p.guns=checkpoint.guns.map((g,i)=>({...g,reserve:max(g.reserve,i?20:90)}))
 }
 if(allies.length===0)allies.push(create('ally',0),create('ally',1))
 for(let i=0;i<2;i++){
 let a=allies[i],f=checkpoint?.friends?.[i]
 Object.assign(a,{hp:f?max(45,f[2]):100,wait:checkpoint?.5:1.85,dead:0,attack:0,hurt:0,speed:0,dist:2,name:i?'ECE':'BORA',r:.32})
 a.model.rotation.y=pi;a.model.userData.flash.visible=false;a.pos.set(f?f[0]:(i?2.3:-2),0,f?f[1]:4.47);nav.step(a.pos,0,0,.32);place(a,0)}
 if(checkpoint){
 for(let [kind,x,z,hp,awake] of checkpoint.actors){
 if(hypot(x-p.pos.x,z-p.pos.z)<5)continue
 let a=spawn(kind,x,z,awake);a.hp=hp;a.wait=1.1
 }
 }else {
 for(let [x,z,k] of [[-.58,-3,0],[1.53,-5.2,0],[-1.62,-7.85,0],[3.16,-11,1],[-6.36,-13,0],[.55,-15,0],[-5.39,-17,1],[-.63,-23,0],[5.41,-23,0],[1.26,-26,1],[-3,-28.13,0],[7.41,-35,0],[-2.37,-46,0],[2.18,-51,1],[-3.71,-53,0],[.32,-55,2],[2.11,-58,0],[-5.74,-63,1],[4.68,-60.4,0],[-.3,-65,0],[7.28,-69,1],[-5.75,-71.81,0],[1.63,-77,0],[-.4,-80.42,2],[5.57,-78.97,0],[-1.34,-85,0],[-6.3,-87.25,1],[3.55,-91,0],[.12,-95.43,1]]){
 if(chapter===3&&z<-90)continue
 let b=new V(x,0,z)
 if(chapter){
 let n=enemies.length,offset=(chapter+n*7)*1.89
 b.x+=sin(offset)*2.89;b.z-=.62+cos(offset)*1.32
 if(n<6)b.z-=chapter===2?2.3:chapter===1?1.34:.63
 if(n===chapter+1)k=1
 if(n===6+chapter&&chapter<3)k=2
 if(!nav.free(b.x,b.z,.46))b.set(x,0,z)
 }
 nav.step(b,0,0,.46)
 if(nav.free(b.x,b.z,.44))spawn(['infected','runner','brute'][k],b.x,b.z,b.z>-9)}
 }
 mission(checkpoint?.stage||0,true)
 queue=[];s.noticeTime=0
 s.hint=checkpoint?'Kayıt yüklendi.  /  '+s.objective:''
 s.hintTime=checkpoint?4.85:0
 clearInput();positionCamera(0,0);interact(false)
 for(let a of enemies){a.dist=dist(a.pos,p.pos);place(a,0)}
 }
 function clearInput(){for(let k in input)delete input[k]}
 function facing(delta){return delta.x*(-sin(p.yaw))+delta.z*(-cos(p.yaw))}
 function pan(o){let dx=o.x-p.pos.x,dz=o.z-p.pos.z;return (dx*cos(p.yaw)-dz*sin(p.yaw))/max(1,hypot(dx,dz))}
 function sight(a,b,y=1.32){
 eye.copy(a);eye.y+=y;td.subVectors(b,a);td.y=0;let l=td.length()
 return nav.ray(eye,td.normalize(),l)>=l-.04}
 function switchTo(i){
 if(p.slot===i)return
 p.slot=i;p.reload=p.heal=p.aim=p.recoil=0;p.wait=.27;audio.play('click')
 }
 function reload(){
 let g=p.guns[p.slot];if(p.heal||p.revive||p.reload||g.size===g.ammo||!g.reserve)return
 p.reload=.001;audio.play('reload')
 }
 let option=null
 function interact(doIt){
 s.goalD=dist(p.pos,s.goal);s.prompt='';option=null
 s.isChoice=!!current.choice&&s.goalD<=2.7
 if(current.action&&s.goalD<=2.7){option='mission';s.prompt=current.choice?'':'[E]   '+current.action}
 for(let a of allies)if(!option&&a.hp<=0&&dist(a.pos,p.pos)<2.55){option=a;s.prompt='[E]   '+(a.name==='ECE'?'ECE’Yİ':'BORA’YI')+' KALDIR  •  BASILI TUT'}
 let d=2.05,loot=null
 for(let b of world.loot){
 b.dist=dist(b,p.pos);if(!b.used&&b.dist<d){d=b.dist;loot=b}}
 if(loot&&!option){option=loot;s.prompt=loot.med?'[E]   İLK YARDIM ÇANTASI AL':'[E]   MÜHİMMAT AL'}
 if(!doIt||p.heal)return
 if(option==='mission'){complete();s.prompt=''}
 else if(option&&option===loot){
 if(loot.med&&p.kits>=3){say('En fazla 3 çanta taşıyabilirsin.');return}
 if(loot.med){p.kits++;say('İlk yardım çantası alındı.   [Q]   Kullan',1.5)}
 else{
 p.guns[0].reserve+=150;p.guns[1].reserve+=24;say('+150 tüfek mermisi   /   +24 fişek',1.7)}
 loot.used=true;loot.o.visible=loot.s.visible=false;audio.play('pickup')
 }}
 function key(code){
 if(code==='Digit1'||code==='Digit2'||code==='Wheel')switchTo(code==='Wheel'?1-p.slot:code==='Digit1'?0:1)
 if(code==='KeyF'){p.flashlight=!p.flashlight;audio.play('click')}
 if(code==='KeyR')reload()
 if(code==='KeyE')interact(true)
 if(code==='KeyX'&&s.isChoice&&!p.heal){complete(true);s.prompt=''}
 if(code==='KeyQ'&&!p.heal){
 if(!p.kits)say('İlk yardım çantası bulmalısın.',1.55)
 else if(p.hp>=100)say('Sağlığın tam.',1.35)
 else{p.heal=.001;p.reload=0;audio.play('heal')}}
 if(code==='Space'&&p.pos.y===0)p.yVel=4.89
 if(code==='KeyV'&&p.shove<=0){
 p.shove=.79;p.wait=max(p.wait,.31);p.heal=p.reload=0;audio.play('step',0,1.25)
 let hit=false
 for(let a of enemies)if(a.hp>0&&dist(a.pos,p.pos)<2.55&&sight(p.pos,a.pos)){
 let delta=tv.subVectors(a.pos,p.pos);delta.y=0;delta.normalize()
 if(facing(delta)<.22)continue
 let force=a.big?.52:1.75;a.stagger=a.big?.28:.86;nav.step(a.pos,delta.x*force,delta.z*force,a.r)
 damage(a,a.big?23:38,true,false);hit=true}
 if(hit){audio.play('hit');audio.play('hurt',0,.3)}}}
 function damage(a,n,byPlayer,head){
 if(a.hp<=0)return
 if(a===s.boss&&a.stagger>0)n*=1.74
 a.hp-=n;a.hurt=1;a.awake=true
 if(byPlayer){s.hit=.136;s.lethal=s.lethal||a.hp<=0}
 if(a.hp<=0){
 if(byPlayer){s.kills++;if(head)s.heads++}s.teamKills++
 let o=prints.shift();prints.push(o);o.visible=true;o.position.copy(a.pos);o.position.y+=.025;o.rotation.y=random()*pi;o.scale.set(rnd(.85,1.6),1,rnd(1.2,2.1))
 }}
 // Ray/sphere contacts for heads and overlapping body volumes, capped by solid geometry
 function sphere(o,d,x,y,z,r){
 let ax=x-o.x,ay=y-o.y,az=z-o.z,v=ax*d.x+ay*d.y+az*d.z
 let q=r*r-ax*ax-ay*ay-az*az+v*v
 if(q<0||v<0)return Infinity
 return max(.01,v-Math.sqrt(q))
 }
 const rayDir=new V(),strike=new V(),start=new V()
 function shoot(){
 let g=p.guns[p.slot],sg=p.slot===1
 if(!g.ammo){p.wait=.32;if(g.reserve)reload();else audio.play('empty');return}
 g.ammo--;s.shots++;p.wait=(sg?.79:.104)+Math.max(-.02,p.wait);p.flash=1
 let hit=false,skull=false
 audio.play(sg?'shotgun':'rifle');weapon.fire()
 for(let k=0;k<(sg?10:1);k++){
 let spread=sg?.084-.032*p.aim:(.0035+p.recoil*.014+.012*p.moving)*(1-p.aim*.8)
 let phi=random()*pi*2,r=Math.sqrt(random())*spread
 rayDir.set(r*sin(phi),r*cos(phi),-1).normalize().applyQuaternion(cam.quaternion)
 let origin=cam.position,limit=nav.ray(origin,rayDir,60),target=null,head=false
 for(let a of enemies){
 if(a.hp<=0||a.dist>limit+2)continue
 let m=a.pos,off=a.kind==='titan'?.415:a.big?.31:a.fast?.23:.17,rad=a.kind==='titan'?.33:a.big?.256:.201
 let hx=m.x+sin(a.model.rotation.y)*off,hz=m.z+cos(a.model.rotation.y)*off
 let hd=sphere(origin,rayDir,hx,m.y+a.base,hz,rad)
 let n=a.kind==='titan'?.608:a.big?.461:.323
 let body=min(sphere(origin,rayDir,m.x,m.y+a.base*.775,m.z,n),sphere(origin,rayDir,m.x,m.y+a.base*.55,m.z,n*.93),sphere(origin,rayDir,m.x,m.y+.484,m.z,n*.9),sphere(origin,rayDir,m.x,m.y+.214,m.z,n*.73))
 if(hd<limit||body<limit){target=a;head=hd<limit;limit=min(hd,body)}
 }
 strike.copy(origin).addScaledVector(rayDir,limit)
 if(target){
 hit=true;skull=skull||head
 damage(target,(sg?23:34)*(head?(target===s.boss?1.92:3.1):1)*(sg?clamp(1.36-limit/24,.35,1):1),true,head)
 if(!sg||k<5)spray(strike,head?10:5)
 }else if(limit<59&&k<3)spray(strike,4,true)
 if(k===0&&limit>2&&(sg||s.shots%3===0)){
 start.set(.23,-.18,-.95).applyQuaternion(cam.quaternion).add(origin);tracer(start,strike)}
 }
 if(hit)audio.play(skull?'head':'hit',0,.82)
 p.recoil=1
 for(let a of enemies)if(a.dist<23)a.awake=true
 }

 function positionCamera(dt,shake){
 let bob=sin(p.stride*2)*.024*p.moving*shake
 let curb=chapter?0:clamp((abs(p.pos.x)-7.03)*5)*.1
 cam.position.copy(p.pos);cam.position.y+=1.626+bob+curb
 let shock=p.hurt*.015*shake
 cam.rotation.set(p.pitch+shake*p.recoil*(p.slot?.036:.009)+sin(51*s.t)*shock,p.yaw+cos(32*s.t)*shock,sin(p.stride)*.009*p.moving*shake+shock,'YXZ')
 cam.updateMatrixWorld()
 }
 function movePlayer(dt,shake){
 let a=Number(!!input.KeyD)-Number(!!input.KeyA),b=Number(!!input.KeyW)-Number(!!input.KeyS)
 let mag=max(1,hypot(a,b));a/=mag;b/=mag
 p.recoil*=Math.exp(-(p.slot?10:20)*dt);p.flash=max(0,p.flash-dt*15);p.hurt=max(0,p.hurt-1.52*dt)
 p.shove-=dt;p.wait-=dt;p.foot-=dt
 let aim=input.aim&&!p.reload&&!p.heal&&!p.revive?1:0
 let sprint=(input.ShiftLeft||input.ShiftRight)&&!input.fire&&!aim&&!p.heal&&!p.reload&&b>0?1:0
 p.aim+=(aim-p.aim)*min(1,dt*16);p.sprint+=(sprint-p.sprint)*min(1,dt*12)
 let move=!!(a||b),speed=(p.heal||p.revive?1.34:aim?2.54:sprint?6.56:4.26)
 p.moving+=((move?1:0)-p.moving)*min(1,11*dt)
 if(move){
 p.stride+=dt*speed*1.99
 motion.set(a*cos(p.yaw)-b*sin(p.yaw),0,-a*sin(p.yaw)-b*cos(p.yaw)).multiplyScalar(speed*dt)
 nav.step(p.pos,motion.x,motion.z,.344)
 if(p.foot<=0&&p.pos.y<=0){audio.play('step',0,sprint?.85:.52);p.foot=sprint?.274:.385}}
 p.yVel-=13.2*dt;p.pos.y=max(0,p.pos.y+p.yVel*dt);if(!p.pos.y)p.yVel=0
 positionCamera(dt,shake)
 interact(false)
 if(input.KeyE&&option&&allies.includes(option)&&!p.heal){
 p.revive+=dt/1.68;p.reload=0
 if(p.revive>=1){option.hp=55;option.dead=0;p.revive=0;audio.play('heal');say(option.name+' yeniden ayakta.',1.6)}}
 else p.revive=0
 if(p.heal){
 p.heal+=dt/1.73
 if(p.heal>=1){p.heal=0;p.hp=min(100,p.hp+74);p.kits--;audio.play('pickup')}}
 if(p.reload){
 p.reload+=dt/(p.slot?2.08:1.54)
 if(p.reload>=1){let g=p.guns[p.slot],n=min(g.size-g.ammo,g.reserve);g.ammo+=n;g.reserve-=n;p.reload=0}}
 if((input.fire||input.tap)&&p.wait<=0&&!p.heal&&!p.revive&&!p.reload){shoot();input.tap=false}
 if(!p.guns[p.slot].ammo&&p.wait<0&&!p.reload&&!p.heal)reload()
 }
 function place(a,dt){
 a.attack=max(0,a.attack-3.85*dt);a.hurt=max(0,a.hurt-dt*5.1)
 if(a.hp<=0)a.dead+=dt*1.77
 a.pos.y=!chapter&&abs(a.pos.x)>7.21?.1:0
 a.shadow.position.copy(a.pos);a.shadow.position.y+=.022;a.shadow.visible=a.dist<34
 a.model.visible=a.dist<49;a.model.children[0].castShadow=a.dist<21&&a.hp>0
 if(a.model.visible)updateActor(a.model,s.t,a.speed,a.attack,a.hurt,clamp(a.dead),audio.mouth(a.name))
 }
 function face(a,dx,dz,dt){
 let theta=atan2(dx,dz)-a.model.rotation.y
 a.model.rotation.y+=atan2(sin(theta),cos(theta))*min(1,dt*13)
 }
 function walk(a,dest,speed,dt,turn=true){
 let u=nav.route(a.pos,dest,a.r)
 if(turn&&(u.x||u.z))face(a,u.x,u.z,dt)
 nav.step(a.pos,u.x*dt*speed,u.z*dt*speed,a.r)
 a.speed=min(1,speed/3.1)
 }
 function repel(a,b,minD,dt){
 let dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z
 if(abs(dx)>minD||abs(dz)>minD)return
 let l=hypot(dx,dz)
 if(l<minD&&l>.001){let k=(minD-l)*min(1,dt*9)/l;nav.step(a.pos,dx*k,dz*k,a.r)}}
 function squad(dt){
 for(let i=0;i<2;i++){
 let a=allies[i];a.dist=dist(a.pos,p.pos);a.wait-=dt;a.speed=0
 if(a.hp>0){
 let aim=null,d=18
 for(let b of enemies)if(b.hp>0&&b.awake&&b.dist<32){
 let l=dist(a.pos,b.pos);if(l<d&&sight(a.pos,b.pos)){aim=b;d=l}}
 if(a.dist>2.82)walk(a,p.pos,min(6.87,2.45+(a.dist-2)*1.1),dt,!aim)
 else if(!aim)face(a,-sin(p.yaw),-cos(p.yaw),dt)
 if(aim){
 face(a,aim.pos.x-a.pos.x,aim.pos.z-a.pos.z,dt)
 if(a.wait<=0&&cos(a.model.rotation.y-atan2(aim.pos.x-a.pos.x,aim.pos.z-a.pos.z))>.76){
 a.wait=rnd(.27,.49)*(difficulty<.8?.92:1);a.attack=1;audio.play('ally',pan(a.pos),.48*clamp(1-a.dist/24,.21,1))
 start.copy(a.pos);start.y+=1.35;start.x+=sin(a.model.rotation.y)*.91;start.z+=cos(a.model.rotation.y)*.91
 strike.copy(aim.pos);strike.y+=rnd(.86,1.54)
 if(random()<(d<6?.86:.69)){
 damage(aim,17,false,false);spray(strike,3)
 }else strike.x+=.67
 if(d>1.8)tracer(start,strike,.009)
 }}
 repel(a,p,1.92,dt);repel(a,allies[1-i],1.63,dt)
 for(let e of enemies)if(e.hp>0)repel(a,e,.94,dt)
 }
 a.model.userData.flash.visible=a.hp>0&&a.attack>.78
 place(a,dt)
 }}
 function hurt(v,a){
 let hit=a.kind==='titan'?23:a.big?19:a.fast?6:8
 v.hp=max(0,v.hp-hit*difficulty);v.hurt=1
 if(v===p){
 audio.play('hurt',pan(a.pos),.82);v.hurtAngle=atan2(a.pos.x-p.pos.x,p.pos.z-a.pos.z)
 if(v.hp>0&&v.hp<34&&v.kits&&s.hintTime<=0)say('Yaralandın.   [Q]   İlk yardım çantası kullan.',2)
 }else if(v.hp<=0)say(v.name+' düştü! Yanına git ve [E] tuşunu basılı tut.',3.4)
 }
 function infected(dt){
 let danger=0;s.rearD=8;s.rear=null
 for(let i=enemies.length-1;i>=0;i--){
 let a=enemies[i];a.dist=dist(a.pos,p.pos)
 if(a.dead>8.8||a.hp<=0&&a.dist>32){release(i);continue}
 a.speed=0
 if(a.hp<=0){place(a,dt);continue}
 if(a.dist>46){a.model.visible=a.shadow.visible=false;continue}
 if(!a.awake&&(a.dist<12.5||a.dist<17&&sight(a.pos,p.pos)))a.awake=true
 if(a.awake){
 a.wait-=dt;a.howl-=dt;a.stagger-=dt
 let target=p,d=a.dist
 for(let b of allies)if(b.hp>0){
 let l=dist(a.pos,b.pos);if(l<d*.93){target=b;d=l}}
 let reach=a.big?1.76:1.26
 if(a.dist<14)danger+=1-a.dist/16
 if(a.dist<s.rearD&&a.dist>1&&sight(a.pos,p.pos)){
 let theta=atan2(a.pos.x-p.pos.x,p.pos.z-a.pos.z)+p.yaw
 if(cos(theta)<.18){s.rear=theta;s.rearD=a.dist}
 }
 if(a.howl<0&&a.dist<12){
 audio.play(a.fast?'scream':'growl',pan(a.pos),clamp((1-a.dist/16)*.72,.19,.85));a.howl=rnd(3,8)}
 if(a===s.boss){
 a.cycle-=dt
 if(a.wind>0){
 a.wind-=dt;a.attack=.78
 if(a.wind<=0){a.charge=.82;audio.play('scream',pan(a.pos),1.04)}
 place(a,dt);continue
 }
 if(a.charge>0){
 a.charge-=dt;a.speed=1
 let before=a.pos.clone();nav.step(a.pos,a.dx*dt*11.3,a.dz*dt*11.3,a.r)
 if(dist(before,a.pos)<.03*dt)a.charge=0
 for(let victim of [p,...allies])if(victim.hp>0&&dist(a.pos,victim.pos)<1.63&&sight(a.pos,victim.pos)){
 hurt(victim,a);a.charge=0;a.wait=1.25;nav.step(victim.pos,a.dx*1.54,a.dz*1.54,.35);break}
 if(a.charge<=0){a.stagger=2.01;audio.play('thunder',pan(a.pos),.45)}
 place(a,dt);continue
 }
 if(a.cycle<=0&&a.dist>2.15&&a.dist<15&&sight(a.pos,p.pos)){
 a.wind=1.54;a.cycle=6.6;a.dx=(p.pos.x-a.pos.x)/a.dist;a.dz=(p.pos.z-a.pos.z)/a.dist
 a.model.rotation.y=atan2(a.dx,a.dz);audio.play('growl',pan(a.pos),1.45);say('BORA   /   Üzerine koşacak! Yana kaç!',1.66)
 }
 }
 if(a.stagger<=0){
 if(d<=reach&&sight(a.pos,target.pos)){
 face(a,target.pos.x-a.pos.x,target.pos.z-a.pos.z,dt)
 if(a.wait<=0){
 a.wait=a.big?1.32:a.fast?.79:1.08;a.attack=1;hurt(target,a)
 }}else{
 let speed=a.maxSpeed*(a.hurt>.2&&!a.big?.49:1)*(difficulty<.8?.86:difficulty>1?1.1:1)
 walk(a,target.pos,speed,dt)}
 }
 for(let b of enemies)if(b!==a&&b.hp>0)repel(a,b,a.r+b.r+.093,dt)
 repel(a,p,.855,dt)
 for(let b of allies)if(b.hp>0)repel(a,b,.86,dt)
 }
 place(a,dt)
 }
 s.danger=danger
 }
 function wave(){
 let def=!!current.seconds
 let count=enemies.filter(a=>a.hp>0&&a.dist<32).length
 let intensity=difficulty<.8?.72:difficulty>1?1.21:1
 let num=def?min(24-count,Math.round((chapter===3?7:chapter?6:5)*intensity)+(s.wave===0?2:0)):count>=8?0:2
 for(let i=0;i<num;i++){
 let type=def&&i===0&&(s.wave===2||chapter>=2&&s.wave%3===1)?'brute':random()<(def?.32:.16)?'runner':'infected'
 for(let j=0;j<49;j++){
 let x=rnd(-9.5,9.5),z=p.pos.z+rnd(9,21)*(random()>.72?-1:1)
 let gate=world.gates.find(g=>!g.open)
 if(z>10||z<(gate?gate.b.z+1.5:-108)||!nav.free(x,z,.5))continue
 let route=nav.route({x,z},p.pos,type==='brute'?.44:.32)
 if(!route.x&&!route.z)continue
 if(enemies.some(a=>a.hp>0&&hypot(a.pos.x-x,a.pos.z-z)<.83))continue
 if(j<32&&z<p.pos.z&&sight(p.pos,{x,y:0,z}))continue
 spawn(type,x,z,true);break
 }}
 s.wave++
 s.spawn=def?(chapter===3?3.96:4.38):current.boss?12:8.6
 }
 function tick(dt,shake=1){
 if(s.done)return
 s.t+=dt;s.saved=Math.sign(s.saved)*max(0,abs(s.saved)-dt);s.hintTime-=dt;s.noticeTime-=dt
 if(queue.length&&!audio.speaking)say(...queue.shift())
 s.hit-=dt;if(s.hit<=0)s.lethal=false
 s.nextThunder-=dt;s.lightning=max(0,s.lightning-dt*3.5)
 if(!chapter&&s.nextThunder<=0){s.lightning=1;audio.play('thunder',.15,.53);s.nextThunder=rnd(15,29)}
 movePlayer(dt,shake)
 squad(dt);infected(dt);fx(dt)
 if(current.seconds){
 s.timer-=dt
 const radio=book.calls?.[s.stage]
 if(radio&&radio[s.nextTalk]&&s.duration-s.timer>radio[s.nextTalk][0]&&s.hintTime<=0){
 say(radio[s.nextTalk++][1],4.35);audio.radio()
 }
 if(s.timer<=0)complete()
 }
 if(s.boss&&s.boss.hp<=0)complete()
 s.spawn-=dt;if(s.spawn<=0&&!current.leave&&!s.isChoice)wave()
 s.threatTimer-=dt
 if(s.threatTimer<=0){s.threatTimer=.28;audio.setThreat(clamp(s.danger*.14+(current.seconds||current.boss?.53:.08)))}
 if(p.hp<=0||current.leave&&s.goalD<=current.radius){s.done=true;onResult(p.hp>0?'win':'lose')}
 }
 function acting(t,cam,speaker){
 for(let a of [...allies,...enemies]){
 const d=dist(a.pos,cam.position)
 a.model.visible=a.shadow.visible=(a.name===speaker||d>1.23)&&d<48
 if(a.model.visible)updateActor(a.model,t,0,0,0,0,audio.mouth(a.name))
 }}
 return {s,p,input,allies,enemies,nav,tick,clearInput,reset,key,say,save,acting,setDifficulty(n){difficulty=n}}
}
