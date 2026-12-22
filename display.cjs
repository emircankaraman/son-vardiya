const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({...require('./browser.cjs'),headless:true})
 try{
 let p=await b.newPage({viewport:{width:1928,height:1088}})
 await p.setContent('<style>body{margin:0;background:#090d0e;display:grid;gap:8px;grid-template-columns:960px 960px}img{width:960px;height:540px}</style>'+[0,1,2,3].map(n=>'<img src="data:image/jpeg;base64,'+fs.readFileSync('v2-chapter'+n+'.jpg').toString('base64')+'">').join(''))
 await p.screenshot({path:'dist/Oynanis.jpg',quality:95})
 }finally{await b.close()}
})()
