const {buildSync}=require('esbuild'),fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const read=file=>fs.readFileSync(file,'utf8'),base=file=>fs.readFileSync(file).toString('base64')
const name=process.argv[2]||'game'
let js=buildSync({entryPoints:[name+'.js'],bundle:true,minify:true,write:false,format:'iife',legalComments:'inline',target:'es2020'}).outputFiles[0].text
const lines=JSON.parse(read('voice/index.json'))
const voices=Object.fromEntries(lines.map(row=>[row.name+'   /   '+row.text,{name:row.name,duration:row.seconds,mp3:base('voice/'+row.file)}]))
const surfaces=Object.fromEntries(fs.readdirSync('surfaces').filter(f=>f.endsWith('.jpg')).map(f=>[f.slice(0,-4),'data:image/jpeg;base64,'+base('surfaces/'+f)]))
js='globalThis.sonMedia='+JSON.stringify({voices,surfaces})+';\n'+js
let fonts=''
for(let [n,k,f] of [['Cond','barlow-condensed',900],['Cond','barlow-condensed',700],['Body','barlow',600]]){
 for(let v of ['latin-ext','latin']){
 let label='node_modules/@fontsource/'+k+'/files/'+k+'-'+v+'-'+f+'-normal.woff2'
 fonts+='@font-face{font-family:'+n+';font-weight:'+f+';src:url(data:font/woff2;base64,'+base(label)+') format("woff2");unicode-range:'+(v==='latin-ext'?'U+0100-024F,U+1E00-1EFF':'U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+FEFF')+';}\n'
 }}
let html=read('page.html').replace('/*FONTS*/',()=>fonts).replace('COVER',()=>'data:image/png;base64,'+base('cover.png')).replace('/*GAME*/',()=>js.replace(/<\/script/gi,'<\\/script'))
html+='\n<!--\n'+read('LICENSE')+'\n\n'+read('README.md').split('## Ses ve görüntü kaynakları').pop().replaceAll('--','- -')+'\n'+['three','@fontsource/barlow','@fontsource/barlow-condensed'].map(z=>z+'\n'+read('node_modules/'+z+'/LICENSE')).join('\n').replaceAll('--','- -')+'\n-->'
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync(name==='game'?'dist/Son-Vardiya.html':name+'.html',html)
