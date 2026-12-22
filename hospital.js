import * as T from 'three'

// Kıyı Hastanesi. The upper storey is scenery, the complete escape route is
// on the ground floor. Obstacles follow the same footprint as the scene.
export function hospital(api) {
 const {box,cyl,beam,stamp,wire,glow,lamp,shadow,solid,sign,pi,black,iron,rust,yellow,rand,rr,pick,gate,lootBox}=api
 const plane=new T.PlaneGeometry().toNonIndexed()
 const cream=0xbdbdb0, white=0xd3d4ce, mint=0x719896, jade=0x356b70, coal=0x202c32
 const ox=0x842b29, ice=0xb7efff, amber=0xffbe67, vermilion=0xff392a, red='#821d20',blue='#133c45'
 const dark='#142326', light='#e0e7da', mintInk='#88f6de'
 function painted(w,h,draw,lit=false,beam=false){
  if(typeof document==='undefined')return 'flat'
  const cv=document.createElement('canvas');cv.width=w;cv.height=h
  const c=cv.getContext('2d')
  draw(c)
  const t=new T.CanvasTexture(cv);t.anisotropy=4;t.colorSpace=T.SRGBColorSpace
  const opt={map:t,vertexColors:true}
  if(beam)Object.assign(opt,{blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide})
  return lit?new T.MeshBasicMaterial(opt):new T.MeshPhongMaterial({...opt,specular:0x444342,shininess:42})
 }
 const surface=painted(512,512,c=>{
  c.fillStyle='#404b4d';c.fillRect(0,0,512,512)
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const x=i*64,y=j*64
   c.fillStyle=(i%4===0&&j%4===0)?'#627379':pick(['#929d9c','#8c9491','#8d9694','#969e9d','#858f8c'])
   c.fillRect(x+1,y+1,63,63)
   c.strokeStyle='#c5d0c344';c.strokeRect(x+1.5,y+1.5,61,61)
  }
  for(let n=0;n<4200;n++){
   c.fillStyle=rand()<.6?'#16211d36':'#eeebdb2d'
   c.fillRect(rand()*512,rand()*512,rr(.3,2.2),rr(.3,2.2))
  }
  for(let i=0;i<9;i++){
   let x=rr(0,512),y=rr(0,512);c.beginPath();c.moveTo(x,y)
   for(let j=0;j<16;j++){x+=rr(-5,8);y+=rr(-4,8);c.lineTo(x,y)}
   c.strokeStyle='#2b251e88';c.lineWidth=rr(.3,1.4);c.stroke()
  }
 })
 if(surface.map){
  surface.map.wrapS=surface.map.wrapT=T.RepeatWrapping
  surface.map.repeat.set(4,24)
  surface.bumpMap=surface.map;surface.bumpScale=.016
 }
 const rays=painted(256,256,c=>{
  for(let x=0;x<256;x++){
   const a=.16*Math.sin(pi*x/255)**2*(.23+rand()*.21+.6*Math.abs(Math.sin(x*.048)))
   const g=c.createLinearGradient(0,0,0,256)
   g.addColorStop(0,'rgba(204,247,255,'+a+')');g.addColorStop(.84,'rgba(132,216,255,'+.22*a+')')
   g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x,0,1,256)
  }
  for(let i=0;i<210;i++){
   c.fillStyle='rgba(220,247,255,'+rr(.04,.27)+')'
   c.fillRect(rand()*256,rand()*256,.6,.6)
  }
 },true,true)
 const glass=painted(256,256,c=>{
  const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'#8fbfc4');g.addColorStop(.55,'#527782');g.addColorStop(1,'#1c3944')
  c.fillStyle=g;c.fillRect(0,0,256,256)
  for(let j=0;j<30;j++){
   const x=rr(0,256),y=rr(90,232)
   c.fillStyle='#20394499';c.fillRect(x,y,rr(5,22),256)
   for(let k=0;k<3;k++){c.fillStyle=rand()<.23?'#ffd49188':'#425f6b';c.fillRect(x+2,y+rr(3,60),2,2)}
  }
  for(let i=0;i<2300;i++){
   c.fillStyle=rand()>.48?'#15282f23':'#b7dce627';c.fillRect(rr(0,256),rr(0,256),rr(.25,2),rr(1,16))
  }
  for(let j=0;j<12;j++){
   let x=49,y=169,cx=rr(-8,9),cy=rr(-9,8)
   c.beginPath();c.moveTo(x,y)
   for(let i=0;i<12;i++){x+=cx+rr(-3,3);y+=cy+rr(-3,3);c.lineTo(x,y)}
   c.strokeStyle='#c3e9ef66';c.stroke()
  }
 },true)
 const monitor=painted(384,256,c=>{
  c.fillStyle='#071719';c.fillRect(0,0,384,256)
   c.fillStyle='#82d0c7';c.font='bold 15px Consolas';c.fillText('KIYI    /    ACİL SERVİS                  03:14',12,23)
  for(let i=0;i<3;i++){
   const y=65+i*72
   c.fillStyle=c.strokeStyle=['#8dff8b','#58d8ea','#f1b24c'][i]
   c.font='bold 36px Consolas';c.fillText(['082','96','124'][i],304,y+9)
   c.beginPath()
   for(let p=0;p<=278;p++){
    const a=p%61, v=i===0?(a<29?.2*Math.sin(a*.23):a<32?-.27:a<35?1:a<39?-.42:0):Math.sin(a*.102)*(i===2?.45:.92)
    c.lineTo(p+11,y-23*v+rand()*2)
   }
   c.lineWidth=2.5;c.stroke()
  }
 },true)
 const xray=painted(256,320,c=>{
  c.fillStyle='#152731';c.fillRect(0,0,256,320)
  c.fillStyle='#d9eddb';c.font='bold 15px Consolas';c.fillText('R    03／16                  KH–217',10,22)
  for(let s of [-1,1]){
   c.fillStyle='#37535c';c.beginPath();c.ellipse(128+s*50,172,49,110,s*.12,0,2*pi);c.fill()
   for(let j=0;j<12;j++){
    c.beginPath();c.moveTo(128,50+j*17)
    c.bezierCurveTo(128+s*(64+j*3),17+j*18,128+s*(166-j*5),98+j*17,128+s*11,106+j*16)
    c.lineWidth=6;c.strokeStyle='#bbdbd665';c.stroke()
    c.fillStyle='#d2e8d277';c.fillRect(122,42+j*19,14,16)
   }
  }
 },true)
 const id=painted(350,200,c=>{
  c.fillStyle='#f9f9df';c.fillRect(0,0,350,200)
  c.fillStyle='#b32d31';c.fillRect(0,0,350,47);c.fillStyle='#fff'
  c.font='bold 28px Arial';c.fillText('+   KIYI HASTANESİ',12,34)
  c.fillStyle='#577684';c.fillRect(12,60,95,120);c.fillStyle='#213239'
  c.beginPath();c.arc(59,106,22,0,pi*2);c.fill();c.fillRect(25,136,69,43)
  c.font='bold 30px Arial';c.fillText('PERSONEL',128,103)
  for(let x=128;x<315;x+=6)c.fillRect(x,131,rr(1,5),44)
 },true)
 function decal(x,y,z,w,h,mat,ry=0,rx=0,rz=0,col=0xffffff){
  stamp(plane,x,y,z,w,h,1,col,mat,rx,ry,rz)
 }
 function pool(x,z,w,d=w){
  decal(x,.018,z,w,d,'blood',0,-pi/2,rr(-pi,pi),pick([0x590e09,0x410e10,0x6a1715]))
 }
 function block(x,z,w,d,h,col,mt='plain'){
  box(x,h*.5,z,w,h,d,col,mt);solid(x,z,w,d,h);shadow(x,z,w+.85,d+.79)
 }
 function cross(x,y,z,size,col=vermilion,lit=true){
  const mat=lit?'on':'flat'
  box(x,y,z,size,size*.31,.078,col,mat);box(x,y,z+.003,size*.31,size,.079,col,mat)
 }
 function wall(x,z,w,d,h=5.85,tint=jade){
  block(x,z,w,d,h,cream,'plaster')
  box(x,.69,z,w+.02,1.38,d+.02,tint)
  box(x,1.23,z,w+.092,.125,d+.092,iron,'flat')
  box(x,.082,z,w+.041,.163,d+.041,coal,'flat')
  box(x,2.66,z,w+.012,.08,d+.012,tint,'flat')
 }
 function door(x,z,label,h=5.82,w=3.9){
  for(const s of [-1,1])box(x+s*w*.5,1.55,z,.12,3.1,.52,iron,'flat')
  box(x,(h+3.04)*.5,z,w,h-3.04,.36,cream,'plaster')
  box(x,3.04,z,w+.12,.13,.5,iron,'flat')
  sign(x,3.52,z+.2,w-.16,.67,label,blue,light,0,true)
 }
 function overhead(x,z,h,c=ice,lit=true,angle=0){
  box(x,h,z,2.62,.13,.48,coal,'flat',0,0,angle)
  for(const k of [-1,1])
   box(x,h-.083,z+k*.12,2.46,.054,.092,lit?c:cream,lit?'on':'flat',0,0,angle)
  if(lit){lamp(x,h-.32,z,c,c===vermilion?21:43,9);glow(x,h-.17,z,2.8,c,.23)}
 }
 function shaft(x,y,z,span,h,a){
  decal(x,y,z,span,h,rays,0,0,a)
  decal(x+.15,y,z+.27,span*.72,h,rays,.81,0,a)
 }
 function windowBay(s,z,h=3.22,y=3.28,w=4.7){
  const x=s*10.28
  box(x,y,z,.17,h+.24,w+.23,coal,'flat')
  decal(x-s*.1,y,z,w,h,glass,-s*pi/2)
  for(let k of [-1,0,1])box(x-s*.14,y,z+k*w*.246,.1,h,.074,iron,'flat')
  box(x-s*.14,y+.22,z,.11,.08,w,iron,'flat')
  box(x-s*.08,y-h*.5-.08,z,.41,.13,w+.22,white,'plain')
 }
 function ecg(x,y,z){
  box(x,y,z,.68,.48,.135,coal,'flat')
  decal(x,y,z+.071,.6,.39,monitor)
  box(x,y-.324,z,.083,.22,.083,iron,'flat')
 }
 function files(x,y,z,n=5){
  for(let j=0;j<n;j++)box(x+rr(-.08,.08),y+.006*j,z+rr(-.06,.06),.22,.007,.31,pick([cream,0x948672,white]),'flat',rr(-.63,.63))
 }
 function bed(x,z,s=1,bloody=false){
  solid(x,z,2.32,1.15,1);shadow(x,z,3.42,1.91)
  box(x,.43,z,1.83,.098,.79,iron,'flat')
  box(x,.69,z,2.22,.12,.99,cream,'flat')
  box(x,.825,z,2.14,.16,.96,white)
  box(x+s*.76,.958,z,.43,.16,.74,cream,'plain',0,0,.14*s)
  box(x-s*.29,.95,z,1.34,.15,.992,pick([mint,0x777e86,0x5b7a80]))
  if(bloody){decal(x,.1+ .928,z,.96,.77,'blood',0,-pi/2,0,0x711610);pool(x-.7,z+.64,1.67)}
  for(const k of [-1,1]){
   box(x+1.09*k,.878,z,.072,.41,1.06,mint)
   box(x+1.09*k,1.079,z,.09,.06,1.12,cream)
   for(const b of [-1,1]){
    cyl(x+.78*k,.138,z+.39*b,.238,.071,coal,pi/2)
    box(x+.78*k,.381,z+.39*b,.072,.53,.069,iron,'flat')
   }
   box(x,.99,z+.54*k,1.43,.045,.036,iron,'flat')
  }
  cyl(x+s,.98,z-.46,.03,1.87,iron)
  box(x+.92*s,1.86,z-.46,.32,.031,.033,iron)
  box(x+.81*s,1.69,z-.46,.113,.27,.068,bloody?ox:cream)
 }
 function drawer(x,z,n=4){
  block(x,z,1.38,.64,1.14,pick([mint,cream,0x8c4546]))
  box(x,1.159,z,1.46,.072,.72,white,'flat')
  for(let i=0;i<n;i++){
   box(x,.26+i*.22,z+.326,1.29,.19,.032,iron)
   box(x,.293+i*.22,z+.36,.45,.035,.055,cream,'flat')
  }
  files(x+.35,1.199,z)
  for(let j=0;j<4;j++)cyl(x-.51+.113*j,1.29,z+rr(-.18,.18),.086,.18,pick([cream,0xc3bd8d,0x734d23]))
 }
 function chairs(x,z,n){
  const w=.721*n
  solid(x,z,w,.83,.912);shadow(x,z,w+.55,1.42)
  box(x,.29,z,w,.094,.121,iron,'flat')
  for(const k of [-1,1])box(x+(w*.5-.29)*k,.18,z,.11,.36,.43,iron,'flat')
  for(let j=0;j<n;j++){
   const a=x+(j-(n-1)*.5)*.72, c=pick([0x416769,0x557b7a,0x455967])
   box(a,.409,z,.64,.118,.65,c)
   box(a,.69,z-.31,.64,.55,.102,c,'plain',0,-.16)
   box(a-.33,.55,z,.04,.063,.5,iron,'flat')
  }
 }
 function privacy(x,z){
  solid(x,z,.27,2.59,2.36)
  box(x,2.35,z,.063,.05,2.69,iron,'flat')
  for(const s of [-1,1])cyl(x,1.18,z+s*1.28,.049,2.36,iron)
  for(let j=0;j<15;j++){
   const h=rr(1.94,2.05)
   box(x,2.3-h*.5,z-1.19+j*.17,.063,h,.22,j%2?0x69978d:0x779f95,'plain',j%2?.49:-.49)
  }
 }
 // Glazed lobby, emergency wards, operating theatres and ambulance tunnel.
 box(0,-.12,-49.5,21.4,.24,122,0xffffff,surface)
 box(0,5.08,11.32,21.4,10.16,.64,cream,'plaster')
 box(0,5.49,10.96,12,5.07,.08,0x405d60,'glass')
 for(let i=-3;i<=3;i++)box(i*1.94,5.52,10.89,.104,5.14,.22,iron,'flat')
 sign(0,2.09,10.94,4,.7,'ACİL GİRİŞİ',red,light,pi,true)
 for(let s of [-1,1]){
  const x=s*10.62
  box(x,5.05,-49.5,.44,10.1,122,cream,'plaster')
  box(x-.26*s,.689,-49.5,.1,1.38,122,jade)
  box(x-.36*s,1.21,-49.5,.12,.135,122,iron,'flat')
  box(x-.33*s,.08,-49.5,.1,.16,122,coal,'flat')
  box(x-.301*s,2.65,-49.5,.13,.095,122,jade,'flat')
  for(let z of [6.7,.2,-7,-13.8,-22.3,-30.6,-45.3,-52,-63,-72,-89])windowBay(s,z)
  for(let z of [5,-3.5,-12])windowBay(s,z,3.6,7.55,7.2)
 }
 box(0,10.26,-3.46,21.4,.36,29.04,iron,'plaster')
 box(0,10.04,-3,10,.1,26,0x4f717b,'on')
 for(let z=10;z>-18;z-=2.45)box(0,9.912,z,20.9,.19,.13,iron,'flat')
 for(let x=-5;x<=5;x+=2.5)box(x,9.78,-3,.17,.32,26,coal,'flat')
 box(0,6.05,-64.3,21.4,.38,92.6,0x777e78,'plaster')
 for(let z=-19;z>-110;z-=5){
  box(0,5.52,z,20.82,.71,.21,iron,'plaster')
  for(let x of [-7,7])box(x,4.45,z,.32,1.53,.36,cream,'plaster')
 }
 for(let x of [-4,-3.73,4.3,4.68])beam(x,5.02,-18,x,5.02,-109,x<0?.146:.211,x===4.3?ox:iron)
 for(let z of [-23,-41,-53,-69,-83,-101]){
  wire(-5.2,5.29,z,3.8,5.1,z-.77,rr(.74,1.83),.037)
  wire(-5.18,5.29,z,3.8,5.1,z-.77,rr(.72,1.6),.023)
 }
 // Upper balcony and steps. A collapsed stair barrier keeps the route flat.
 for(let s of [-1,1]){
  const x=s*8.64, length=s<0?28.6:12.8,z=s<0?-3.32:4.64
  box(x,4.76,z,3.71,.42,length,0x8c958b,'plaster')
  box(s*6.82,4.71,z,.22,.49,length,jade)
  box(s*6.78,5.9,z,.082,.08,length,iron,'flat')
  box(s*6.78,5.31,z,.053,.058,length,iron,'flat')
  for(let n=0;n<length;n+=1.36)box(6.78*s,5.4,z-length/2+n,.062,1.01,.071,iron,'flat')
  for(let u of [6,-2.1,-14.22]){
   block(s*6.89,u,.65,.74,4.67,cream,'plaster')
   box(s*6.89,1.33,u,.71,2.67,.8,jade)
   box(s*6.89,2.725,u,.72,.11,.81,ox,'flat')
  }
 }
 box(0,4.76,-15.82,20.95,.42,3.54,0x9da49a,'plaster')
 box(0,4.76,-13.98,21,.41,.14,jade,'flat')
 for(let i=-10;i<=10;i++)box(i,5.43,-14.12,.068,1.03,.069,iron,'flat')
 for(let y of [5.32,5.92])box(0,y,-14.12,20.92,.065,.074,iron,'flat')
 solid(8.68,-8.06,3.32,11.8,4.94)
 for(let j=0;j<25;j++){
  const z=-2.45-j*.47
  box(8.67,.1*(j+1),z,3.29,.2*(j+1),.476,0x9ea099,'plaster')
  box(8.67,.2*j+.194,z+.221,3.28,.037,.071,iron,'flat')
  if(j%3===0)cyl(7.12,.2*j+.66,z,.069,1.02,iron)
 }
 beam(7.12,1.13,-2.31,7.12,6,-13.91,.077,iron)
 for(const k of [-1,1]){
  box(8.67,.87,-2.146,3.23,.16,.073,yellow,'plain',0,0,k*.19)
  box(8.67+k*1.47,.71,-2.26,.088,1.43,.088,iron,'flat')
 }
 sign(8.67,.89,-2.07,1.43,.44,'KAPALI',red,light,0,true)
 shaft(1.29,5.24,-6,4.2,11,.38)
 shaft(-3,5.2,-11,2.46,11,.38)
 lamp(.35,4.27,-5,ice,48,12)
 for(let s of [-1,1]){
  wire(s*6.88,8.83,-2.11,s*6.9,5.59,-14.36,1.55)
  overhead(s*4.6,-.38,4.24,s>0?vermilion:ice)
  overhead(s*4.6,-12.8,4.28,ice,s<0)
 }
 // Reception desk and personnel credential.
 block(-4.94,-8.21,4.72,1.02,1.09,jade)
 box(-4.94,1.117,-8.21,4.91,.107,1.11,cream)
 box(-4.94,.21,-7.684,4.72,.133,.081,iron,'flat')
 sign(-4.94,.693,-7.682,3.28,.47,'HASTA KABUL',blue,light,0,true)
 ecg(-6.45,1.61,-8.26);ecg(-3.56,1.61,-8.26)
 files(-5.82,1.183,-8.17);files(-4.26,1.184,-8.19)
 box(-5,1.38,-8,.49,.38,.055,coal,'flat')
 decal(-5,1.38,-7.969,.433,.265,id)
 glow(-5,1.49,-7.82,1.19,amber,.64);lamp(-5,1.86,-7.37,amber,5.4,4)
 drawer(-8.83,-11.21);chairs(-5,-10.13,3)
 chairs(-4.8,1.31,4);chairs(-4.8,-2.27,4);chairs(4.29,-5.85,4);chairs(4.29,-8.69,4)
 bed(-1.29,-11.57,-1,true);bed(5.47,-12.06,1)
 box(0,7.8,-17.76,20.94,4.55,.41,0x748787,'plaster')
 box(0,7.54,-17.43,11.35,2.31,.34,coal,'plain')
 cross(-4.24,7.54,-17.18,1.42);glow(-4.24,7.54,-16.94,3,vermilion,.44)
 sign(.82,7.55,-17.23,8.09,1.48,'KIYI HASTANESİ',blue,light,0,true)
 wall(-7.98,-17.69,5,.38);wall(2.38,-17.69,6,.38);wall(9.94,-17.69,1.12,.38)
 door(-3.05,-17.69,'ACİL SERVİS',5.86,4.86);door(7.38,-17.69,'TRİYAJ',5.86,4)
 sign(2.38,2.24,-17.475,4,.68,'←  YOĞUN BAKIM',red,light,0,true)
 decal(.61,1.55,-17.45,1.21,1.82,'blood',0,0,0,0x580b08)
 // Triage lanes, curtained bays, isolation checkpoint.
 overhead(-3,-18.6,4.6,vermilion);overhead(4.4,-20,4.58,ice,false)
 overhead(6.2,-26.1,4.55,ice,true,.14);overhead(-5.6,-30.2,4.72,ice)
 for(const s of [-1,1]){
  for(let z of [-22.3,-27.2,-32.6])bed(s*8.6,z,s,rand()<.6)
  for(let z of [-24.1,-30.1])privacy(s*7.1,z)
 }
 wall(-5.71,-25.3,9.5,.36)
 wall(5.85,-28.5,9.24,.36)
 drawer(-3.26,-24.73);drawer(6.6,-27.86);drawer(8.13,-27.86)
 for(let i=0;i<3;i++)decal(-7.56+i*1.18,2.32,-25.09,.99,1.24,xray)
 sign(4.4,2.26,-28.28,4,.81,'KART OKUYUCU  ↙',blue,light,0,true)
 cross(-1.86,2.28,-25.04,1.18);glow(-1.86,2.29,-24.88,2.6,vermilion,.43)
 bed(-3.46,-31,1,true);chairs(-7.41,-35.5,4)
 shaft(-7.75,2.5,-22.26,3,7,-.88)
 gate(-38,6.4,3.8,'01     /     PERSONEL GEÇİŞİ')
 block(3.9,-34.14,1.2,.77,1.43,coal,'steel')
 box(3.9,1.493,-34.14,1.26,.13,.82,iron,'flat')
 box(3.9,1.65,-33.98,.86,.81,.26,coal)
 sign(3.9,1.79,-33.83,.75,.24,'KART OKUT',blue,mintInk,0,true)
 box(3.9,1.565,-33.83,.51,.07,.055,0x5cfff6,'on')
 glow(3.9,1.58,-33.71,1.24,ice,.52);lamp(3.9,1.96,-33.21,ice,12,6)
 wire(3.89,1.34,-34.52,4.72,.86,-36.83,.73,.037)
 // Intensive care and a glass-walled evacuation control room on the right.
 overhead(.37,-42.93,4.72,ice)
 overhead(-6,-49.9,4.38,vermilion)
 overhead(6.4,-47.76,4.6,ice,false)
 overhead(-1.84,-56.29,4.47,ice,true,-.11)
 overhead(5.29,-54,4.44,ice)
 overhead(-7,-63,4.73,ice)
 for(const z of [-44,-49.4,-54.4,-59.8,-65.3]){
  bed(-8.63,z,-1,rand()<.51)
  if(z!==-65.3)privacy(-6.68,z-1.68)
 }
 for(const z of [-42.51,-46.95])bed(8.46,z,1,z<-44)
 wall(-.75,-46.6,8.61,.35)
 wall(-2.66,-57.68,8.64,.35)
 wall(-5.92,-49.08,.32,4.61)
 sign(-.25,2,-46.391,5,.87,'TAHLİYE ODASI   →',blue,light,0,true)
 sign(-2.66,2.12,-57.462,4.46,.8,'AMELİYATHANE   →',blue,light,0,true)
 drawer(-2.2,-46.03);ecg(-2.53,1.62,-45.97)
 drawer(-3.72,-46.03)
 drawer(-4.42,-57.08);drawer(-2.99,-57.08)
 bed(.8,-52.45,1,true)
 bed(-3.34,-62.05,-1,true)
 shaft(-7.93,2.2,-63.4,3.35,6.8,-.92)
 function partition(x,z,d){
  block(x,z,.21,d,1.03,jade)
  box(x,1.994,z,.137,1.92,d,0x24414a,'glass')
  solid(x,z,.2,d,5.8)
  for(let y of [1.03,1.67,2.94])box(x,y,z,.27,.082,d,iron,'flat')
  for(let k=-2;k<=2;k++)box(x,2,z+d*.23*k,.23,1.94,.083,iron,'flat')
  box(x,4.4,z,.25,2.89,d,cream,'plaster')
 }
 partition(2.38,-54.51,7.1)
 partition(2.38,-64.21,4.05)
 wall(3.08,-51,1.59,.36)
 wall(9.16,-51,2.54,.36)
 door(5.89,-51,'TAHLİYE ODASI',5.82,4.08)
 wall(6.43,-66.12,8.14,.36)
 sign(6.38,3,-65.92,5.27,.98,'ACİL KOORDİNASYON',red,light,0,true)
 for(let i=-2;i<=2;i++)decal(6.46+i*1.42,1.86,-65.908,1.25,.84,i%2?monitor:xray)
 block(5.97,-60.24,4.85,1.28,1.05,0x5b655b)
 box(5.97,1.107,-60.24,4.97,.119,1.34,white,'flat')
 ecg(4.14,1.59,-60.48);ecg(7.51,1.59,-60.48)
 files(5.03,1.18,-60.08);files(7.73,1.18,-59.9)
 chairs(5.97,-62.26,4)
 // High-visibility marine voyage recorder.
 box(6,1.41,-60,1.06,.47,.67,0xf16822)
 box(6,1.67,-60,1.09,.069,.69,0xe56214,'flat')
 for(const s of [-1,1])box(6+s*.427,1.418,-60,.071,.56,.708,cream,'flat')
 sign(6,1.447,-59.634,.72,.218,'VARDİYA',dark,light,0,true)
 cyl(6.32,1.7,-60,.068,.174,amber,0,0,'on')
 glow(6.33,1.85,-59.91,1.89,amber,.58);lamp(6,2.06,-59.12,amber,11,6)
 wire(6.48,1.47,-60.3,7.49,1.3,-60.76,.22,.019)
 // Two surgery stations in a vaulted, partially flooded theatre.
 wall(-7.74,-70.8,5.44,.36)
 wall(.11,-70.8,2.86,.36)
 wall(8.08,-70.8,4.79,.36)
 door(-3.17,-70.8,'AMELİYATHANE 1',5.83,3.73)
 door(3.6,-70.8,'AMELİYATHANE 2',5.83,4.14)
 cross(.11,2,-70.55,1.44)
 overhead(.26,-68.17,4.43,vermilion)
 const alerts=[]
 for(const s of [-1,1]){
  const x=s*5.94,z=s<0?-77.31:-81.9
  block(x,z,1.2,.76,.65,coal)
  box(x,.72,z,2.57,.16,.93,iron,'flat');solid(x,z,2.59,.96,1.12)
  box(x,.86,z,2.36,.21,.87,0x3e625d)
  box(x+s*.91,1.01,z,.52,.11,.77,cream,'plain',0,0,s*.17)
  decal(x,.974,z,1.13,.81,'blood',0,-pi/2,0,0x671a13)
  pool(x,z+.8,2.77)
  drawer(x+s*2.1,z-.24);ecg(x+s*2.1,1.61,z-.24)
  wire(x+s*2,1.44,z-.21,x+s*.9,1.1,z-.14,.52,.018)
  cyl(x+s,4.4,z,.16,2.69,cream)
  beam(x+s,3.17,z,x,2.91,z,.127,iron)
  cyl(x,2.87,z,1.19,.19,cream)
  cyl(x,2.766,z,1.08,.051,coal)
  for(let k=0;k<8;k++){
   const a=k*pi/4
   cyl(x+.366*Math.sin(a),2.723,z+.366*Math.cos(a),.222,.053,ice,0,0,'on')
  }
  glow(x,2.6,z,2.03,ice,.31);lamp(x,2.49,z,ice,17,6.4)
  shaft(x,1.61,z,1.48,2.19,.065)
  for(let u of [-74,-87]){
   const p=lamp(s*8.9,2.69,u,vermilion,19,8.4)
   const flare=glow(s*9.84,2.89,u,3.32,vermilion,.62)
   box(s*10.06,2.89,u,.21,.27,.48,vermilion,'on')
   alerts.push({p,flare})
  }
 }
 partition(.1,-76.21,7.46)
 partition(2.81,-86.95,4.98)
 privacy(-3.03,-80.63);privacy(8.71,-76.61)
 overhead(.7,-83.1,4.48,ice,false,-.31)
 overhead(4.6,-90.5,4.4,ice)
 overhead(-3.7,-84.21,4.6,ice,true,.16)
 gate(-94,6.8,3.8,'02     /     AMBULANS TÜNELİ')
 block(-5.6,-88.11,1.73,1.06,1.85,0x88754b,'steel')
 box(-5.6,1.16,-87.532,1.47,1.19,.137,iron)
 box(-5.6,1.138,-87.439,1.33,1.04,.091,coal,'flat')
 sign(-5.6,1.48,-87.37,1.19,.284,'YEDEK GÜÇ',dark,'#ffcb66',0,true)
 for(let k=-1;k<=1;k++)cyl(-5.09,1.083+k*.163,-87.334,.083,.11,k===1?vermilion:yellow,pi/2,0,'on')
 block(-7.26,-88.04,1.43,1.03,1.49,iron,'shutter')
 const handle=new T.Mesh(new T.BoxGeometry(.58,.146,.143),new T.MeshPhongMaterial({color:yellow}))
 handle.position.set(-5.7,.88,-87.21);api.scene?.add(handle)
 for(let k of [-1,1])box(-5.7+k*.21,1.064,-87.3,.069,.39,.11,iron,'flat')
 for(let x of [-6.24,-5.8,-5.33])wire(x,1.76,-88.46,x+.13,3.48,-92.67,.88,.054,black)
 lamp(-5.6,2.37,-86.84,amber,14,7);glow(-5.6,1.84,-87.51,1.76,amber,.43)
 // Flood-stained ambulance tunnel. A green path leads to the cliff exit.
 box(0,2.9,-110.43,21.4,5.8,.86,iron,'plaster')
 box(0,1.67,-109.934,4.66,3.35,.32,coal,'steel')
 for(let s of [-1,1]){
  block(7.52*s,-102.66,3.57,6.62,2.7,cream)
  box(7.52*s,1.2,-102.61,3.65,.36,6.69,ox,'flat')
  for(let k of [-1,1]){
   box(7.52*s+.72*k,1.52,-99.3,1.34,1.87,.16,white)
   box(7.52*s+.72*k,1.85,-99.18,1.12,.73,.13,coal,'glass')
   box(7.52*s+.72*k,1.1,-99.164,1.34,.23,.124,ox,'flat')
   box(7.52*s+1.61*k,.93,-99.274,.16,.54,.26,vermilion,'on')
   box(7.52*s+1.08*k,2.84,-99.97,.73,.24,.26,k>0?0x448cff:vermilion,'on')
   glow(7.52*s+1.08*k,2.94,-99.71,2.6,k>0?0x448cff:vermilion,.51)
  }
  cross(s*7.53,2.14,-99.1,.52,ox,false)
  for(let x of [4.6,9.84])box(x*s,.01,-102.68,.112,.016,7.7,yellow,'flat')
  box(1.11*s,1.59,-109.72,2.12,3.15,.137,0x72a499)
  box(1.11*s,2,-109.642,1.73,.86,.047,0x6fcbb2,'on')
  box(1.11*s,1.24,-109.576,1.86,.11,.157,iron,'flat')
  lamp(2.12*s,2.66,-108.5,0x63ffd9,24,8)
 }
 sign(0,3.91,-109.82,5.86,1.01,'ÇIKIŞ   /   FENER YOLU','#145e4c',light,0,true)
 overhead(0,-99,4.71,ice);overhead(0,-105,4.34,0x72ffdc)
 for(let i=0;i<6;i++)for(let s of [-1,1])box(.31*s,.009,-97-i*2.07,.8,.014,.1,0x97ddbb,'flat',-s*.5)
 // Aged floor paint, scattered charts, splashes and a drag trail.
 for(let z of [3,-9,-21,-33,-41,-55,-67,-79,-91]){
  for(let k of [-1,1])box(k*2.14,.002,z,.105,.003,11.84,z>-38?ox:jade,'flat')
 }
 for(let i=0;i<160;i++){
  const x=rr(-9.86,9.86), z=rr(-106,9)
  if(i%11===0)pool(x,z,rr(.43,2.87))
  else box(x,.012,z,rr(.04,.237),.014,rr(.091,.33),pick([white,0x948f79,0xb2b8aa,coal,cream,iron]),'flat',rand()*pi)
 }
 for(let i=0;i<36;i++)pool(Math.sin(i*.45)*.77-1.1,1-i*.34,rr(.18,.44),.58)
 for(let i=0;i<22;i++)pool(rr(3.5,4.16),-51-i*.37,rr(.13,.33),rr(.17,.52))
 for(const [x,z,med] of [[-2.6,-1,0],[3.86,-14.6,1],[-5.8,-32.9,0],[3.4,-42.16,1],[-1.26,-60,0],[8.63,-63,1],[-3.84,-73.78,0],[.76,-86.11,1],[-3.16,-90.35,0]])lootBox(x,z,!!med)
 return (t,dt,gates)=>{
  const on=gates[1]?.open
  handle.position.y=on?1.21:.88
  for(let i=0;i<alerts.length;i++){
   const {p,flare}=alerts[i]
   const v=on?.11:.58+.4*Math.sin(4.82*t+.68*i)
   p.v=28*v
   flare.scale.setScalar(1.8+v*2.13)
  }
 }
}
