const {chromium}=require('playwright-core'),{pathToFileURL}=require('url'),path=require('path')
async function run(){
 const b=await chromium.launch({...require('./browser.cjs'),headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
 try{
 let p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('console',m=>console.log(m.type(),m.text().slice(0,1900)));p.on('pageerror',e=>console.log(e.stack))
 await p.goto(pathToFileURL(path.resolve('dist/Son-Vardiya.html')).href)
 const snap=async name=>await p.screenshot({path:name+'.jpg',quality:92,timeout:30000})
 await p.waitForSelector('#load[hidden]',{state:'attached',timeout:18000})
 await snap('menu')
 await require('./smoke.cjs')(p,snap)
 }finally{await b.close()}}
run().catch(e=>{console.error(e);process.exitCode=1})
