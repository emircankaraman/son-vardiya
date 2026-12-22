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
 await p.evaluate(()=>dev.frame(50));await snap('menu')
 await p.click('#partsBtn');await snap('parts');await p.click('#back')
 await p.click('#start')
 for(let i=0;i<=3;i++){
 console.log('chapter',i)
 for(let j=0;j<3;j++){
 await p.evaluate(j=>{dev.cut.t=j*5.5+2;dev.movie(.1)},j)
 await snap('cinema'+i+'-'+j)
 }
 await p.keyboard.press('Space')
 await p.evaluate(()=>{dev.run.tick(.02);dev.render(.02)})
 await snap('chapter'+i)
 const go=async(stage)=>{
 let result=await p.evaluate(({stage,i})=>{
 const {run,world}=dev,{s,p,input,key,tick,nav}=run
 let a=s.goalEntry
 const advance=(t=1)=>{for(let k=0;k<t;k++)tick(.02)}
 if(s.stage!==stage)throw Error('Unexpected stage '+s.stage+' not '+stage)
 if(a.boss){
   for(let j=0;j<80;j++){advance();if(j%4===0)world.update(dev.cam(),s.t,.08)}
   p.pos.set(0,0,-37);p.yaw=0;advance();dev.render(.02);return {boss:true}
 }
 if(a.seconds){
 s.timer=.009;advance()
 for(let j=0;j<5;j++)world.update(dev.cam(),s.t,1)
 return {hold:true}
 }
 let target={x:a.x,z:a.z+(a.leave?1:1.38)}
 nav.step(target,0,0,.35)
 let path={x:p.pos.x,z:p.pos.z},left=999
 for(let u=0;u<1200;u++){
 let d=nav.route(path,target,.344);nav.step(path,d.x*.093,d.z*.093,.344)
 left=Math.hypot(path.x-target.x,path.z-target.z)
 if(left<.14)break
 }
 if(left>.15)throw Error('unreachable goal '+stage+' '+JSON.stringify({target,path,left}))
 p.pos.set(target.x,0,target.z);p.yaw=0;p.pitch=a.leave?0:-.1
 advance()
 if(a.leave)return {exit:true,mode:dev.mode,cut:!!dev.cut}
 if(!s.prompt&&!s.isChoice)throw Error('No action at '+stage+' '+s.goalD)
 dev.render(.03);return {use:s.prompt,choice:s.isChoice}
 },{stage,i})
 console.log('objective',stage,JSON.stringify(result))
 if(result.exit)return false
 if(result.hold)return true
 if(result.boss){await snap('boss');await p.evaluate(()=>{dev.run.s.boss.hp=0;dev.run.tick(.01)});return true}
 if(result.choice||stage===0||i===2&&stage===2)await snap('action'+i+'-'+stage)
 await p.keyboard.press('e');await p.evaluate(()=>dev.world.update(dev.cam(),dev.run.s.t,2));return true}
 for(let stage=0;stage<10;stage++){if(!await go(stage))break}
 if(i<3){await snap('clear'+i);await p.click('#start')}
 }
 await p.evaluate(()=>dev.movie(2));await snap('takeoff')
 await p.evaluate(()=>dev.movie(5.5));await snap('takeoff2')
 await p.keyboard.press('Space');await snap('win')
 console.log('end',await p.evaluate(()=>[dev.mode,dev.progress,dev.r.info.memory]))
 await p.click('#home');await p.click('#partsBtn');await snap('allparts')
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
