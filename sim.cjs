const fs=require('fs'),{chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path')
const src=fs.readFileSync('game.js','utf8').replace(/requestAnimationFrame\(frame\)/g,'void 0')
fs.writeFileSync('check.js',src+'\nwindow.dev={get run(){return run},get world(){return world},get progress(){return progress},get mode(){return mode},cam:()=>cam, start:launch,render,movie,finishCut,get cut(){return cut},begin,change,frame,get r(){return renderer}};')
process.argv[2]='check';require('./build.cjs')
;(async()=>{
 const b=await chromium.launch({...require('./browser.cjs'),headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
 try{
 let p=await b.newPage({viewport:{width:1280,height:720}})
 p.setDefaultTimeout(9500)
 p.on('console',m=>console.log(m.type(),m.text().slice(0,2100)));p.on('pageerror',e=>console.log('error',e.stack))
 await p.goto(pathToFileURL(path.resolve('check.html')).href)
 const snap=async name=>await p.screenshot({path:'v2-'+name+'.jpg',quality:93,timeout:30000})
 await p.waitForSelector('#load[hidden]',{state:'attached',timeout:15000})

 await p.selectOption('#quality','low',{force:true,timeout:90}).catch(()=>{})
 await p.click('#start')
 for(let diff of [.62,1])for(let n=0;n<4;n++){
 let r=await p.evaluate(({n,diff})=>{
 const seed=22304+n;let ss=seed;Math.random=()=>((ss=(Math.imul(ss,1664525)+1013904223)>>>0)/4294967296)
 dev.start(n,null);dev.finishCut()
 const {world,run}=dev,{p,s,nav,input,key,enemies,tick}=run
 run.setDifficulty(diff)
 const vec=p.pos.clone(),eye=p.pos.clone(),target=p.pos.clone(),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 let logs=[],last=-1,stuck=0,aiming=0,timer=0,heal=0,pick=0
 for(let i=0;i<9600&&!s.done;i++){
 const g=s.goalEntry
 if(last!==s.stage){
 last=s.stage;logs.push([s.stage,Math.round(s.t),Math.ceil(p.hp),p.guns[0].reserve,Math.round(p.pos.z)]);timer=0}
 timer+=.025
 for(let a of world.gates){if(a.open){a.amount=Math.min(1,a.amount+.01575);a.b.disabled=a.amount>.53}}
 if(!g.boss&&!g.seconds){
 target.set(g.x,0,g.z+(g.leave?1:1.38))
 if(g.action&&D(p.pos,target)<.65&&!p.heal){key('KeyE');continue}
 }
 if(!g.seconds&&s.prompt.includes('MÜHİMMAT')&&p.guns[0].reserve<190){key('KeyE');pick++}
 if(!g.seconds&&s.prompt.includes('ÇANTASI AL')&&p.kits<3){key('KeyE');pick++}
 if(p.hp<50&&p.kits&&!p.heal){key('KeyQ');heal++}
 if(p.guns[0].reserve===0&&p.guns[0].ammo===0&&p.slot===0)key('Digit2')
 let d=18,enemy=null;eye.copy(p.pos);eye.y=1.61
 for(let a of enemies)if(a.hp>0&&a.dist<d&&a.awake){
 vec.copy(a.pos);vec.y+=a.base*.84;vec.sub(eye)
 if(nav.ray(eye,vec.normalize(),24)<a.dist-.15)continue
 enemy=a;d=a.dist
 }
 let go=!g.seconds&&(!enemy||d>8)&&!p.heal
 if(g.boss){target.set(0,0,-39);go=go&&D(target,p.pos)>1}
 if(!g.boss&&D(p.pos,target)<.44)go=false
 let dir=nav.route(p.pos,target,.344)
 if(enemy){
 let dx=enemy.pos.x-p.pos.x,dz=enemy.pos.z-p.pos.z
 let y=enemy.base*(enemy.big?.91:.78)
 p.pitch=Math.atan2(y-p.pos.y-1.62,d)+.027*Math.sin(i*.22);p.yaw=Math.atan2(-dx,-dz)+.027*Math.cos(i*.19)
 if(aiming!==enemy){aiming=enemy;p.wait=Math.max(.2,p.wait)}
 }else{p.pitch=0;p.yaw=Math.atan2(-dir.x,-dir.z);aiming=null}
 input.fire=!!enemy;input.aim=false
 const forward=-dir.x*Math.sin(p.yaw)-dir.z*Math.cos(p.yaw),side=dir.x*Math.cos(p.yaw)-dir.z*Math.sin(p.yaw)
 input.KeyW=go&&forward>.44;input.KeyD=go&&side>.45;input.KeyS=go&&forward<-.44;input.KeyA=go&&side<-.45
 if(g.boss&&s.boss.wind>.01)input.KeyD=true
 if(enemy&&d<1.55&&p.shove<0&&p.reload)key('KeyV')
 if(!enemy&&p.guns[p.slot].ammo<10)key('KeyR')
 if(timer>73)break
 tick(.025)
 }
 return [n,diff,s.done?dev.mode:'stuck',s.t.toFixed(1),s.stage,p.pos.toArray().map(a=>a.toFixed(2)),s.kills,s.teamKills,p.hp,pick,heal,logs]
 },{n,diff})
 console.log(JSON.stringify(r))
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
