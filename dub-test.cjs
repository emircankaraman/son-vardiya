const {chromium}=require('playwright-core'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),path=require('node:path')
const src=fs.readFileSync('game.js','utf8').replace(/requestAnimationFrame\(frame\)/g,'void 0')
fs.writeFileSync('dubcheck.js',src+'\nwindow.dev={launch,audio,chapters,ending,get run(){return run},get mode(){return mode},movie,frame,change,begin,get cut(){return cut},render};')
process.argv[2]='dubcheck';require('./build.cjs')
;(async()=>{
 const b=await chromium.launch({...require('./browser.cjs'),headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
 const errors=[]
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
 await p.route(/^https?:/,route=>{errors.push('network');route.abort()})
 await p.goto(pathToFileURL(path.resolve('dubcheck.html')).href)
 await p.waitForSelector('#load[hidden]',{state:'attached',timeout:20000})
 await p.click('#start')
 const stats=await p.evaluate(async()=>{
 const {audio,chapters,ending}=dev
 const required=new Set()
 for(let c of chapters){
  required.add(c.start)
  c.intro.forEach(([name,text])=>required.add(name+'   /   '+text))
  c.goals.forEach(g=>g.reply&&required.add(g.reply))
  Object.values(c.calls).flat().forEach(([t,line])=>required.add(line))
 }
 for(let branch of [true,false]) for(let [name,text] of ending(branch))required.add(name+'   /   '+text)
 required.add('BORA   /   Üzerine koşacak! Yana kaç!')
 required.add('PİLOT   /   Kalkış izni alındı. Işığı açmazsak bot koya giremez.')
 if(Object.keys(audio.bank).length!==required.size)throw Error('manifest')
 let seconds=0,count=0,min=100,max=0
 for(const key of required){
  const buf=await audio.decode(key)
  if(Math.abs(audio.bank[key].duration-buf.duration)>.12)throw Error('duration '+key)
  const data=buf.getChannelData(0)
  const rms=Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length)
  min=Math.min(min,rms);max=Math.max(max,rms)
  if(!(rms>.065&&rms<.25))throw Error('bad level '+key)
  seconds+=buf.duration;count++
 }
 // Render every cue on a disconnected audio clock and verify the complete mix.
 const mix=new OfflineAudioContext(1,Math.ceil((seconds+.1)*22050),22050)
 let cursor=0
 for(const key of required){
 const src=mix.createBufferSource()
 src.buffer=await audio.decode(key);src.connect(mix.destination)
 src.start(cursor);cursor+=src.buffer.duration
 }
 const rendered=await mix.startRendering()
 const samples=rendered.getChannelData(0)
 let pos=0
 for(const key of required){
 const b=await audio.decode(key),end=pos+b.duration*rendered.sampleRate
 let signal=0
 for(let i=Math.floor(pos);i<end;i+=16)signal+=Math.abs(samples[i])
 if(signal<10)throw Error('missing voice '+key)
 pos=end
 }
 return {count,seconds,min,max}
 })
 console.log(stats)
 await p.evaluate(()=>dev.movie(.016))
 await p.waitForFunction(()=>dev.audio.speaking?.source&&dev.audio.speaking.name==='NÖBETÇİ')
 await p.keyboard.press('p')
 await p.waitForFunction(()=>dev.audio.ctx.state==='suspended')
 await p.click('#config')
 await p.screenshot({path:'dubsettings.jpg',quality:92})
 await p.evaluate(()=>{
 const input=document.getElementById('dub');input.value=0;input.dispatchEvent(new Event('input'))
 if(dev.audio.dubLevel!==0||dev.audio.volume===0||JSON.parse(localStorage.getItem('sonVardiya.values')).dub!=='0')throw Error('slider')
 input.value=90;input.dispatchEvent(new Event('input'))
 })
 await p.click('#back');await p.click('#start')
 await p.waitForFunction(()=>dev.audio.ctx.state==='running')
 await p.evaluate(()=>{if(dev.audio.speaking?.name!=='NÖBETÇİ')throw Error('resume');dev.movie(5.5)})
 await p.waitForFunction(()=>dev.audio.speaking?.name==='DERYA'&&dev.audio.speaking.source)
 await p.keyboard.press('Space')
 await p.waitForFunction(()=>dev.audio.speaking?.name==='BORA'&&dev.audio.mouth('BORA')>.1)
 await p.evaluate(()=>{
 const {audio,run}=dev
 if(audio.mouth('ECE')!==0||audio.mix.gain.value>.235)throw Error('ducking or speech')
 run.say('BORA   /   Üzerine koşacak! Yana kaç!',1.66)
 if(!audio.speaking.line.includes('Yana kaç!'))throw Error('priority')
 })
 await p.waitForFunction(()=>!dev.audio.speaking&&dev.audio.mix.gain.value>.239)
 await p.keyboard.press('p');await p.click('#home')
 await p.click('#config');await p.selectOption('#quality','low');await p.click('#back')
 await p.evaluate(async()=>{
 dev.launch(0,null)
 const {audio}=dev
 for(const rescued of [false,true]){
 const cut=dev.cut
 if(!cut)throw Error('Missing intro')
 cut.out=true;cut.rows=dev.ending(rescued);cut.t=11;cut.last=-1
 dev.movie(.015)
 await Promise.resolve()
 if(audio.speaking?.name!=='NÖBET DEFTERİ')throw Error('Missing epilogue')
 const clip=audio.bank[audio.speaking.line]
 dev.movie(clip.duration)
 if(dev.mode!=='game')throw Error('Early fade')
 if(rescued){
 dev.movie(.62);if(dev.mode!=='win'||audio.speaking)throw Error('Final transition')
 }
 }
 })
 if(errors.length)throw Error(errors.join(' '))
 console.log('pause, resume, skip, dub slider, mouth, priority cue, mix OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
