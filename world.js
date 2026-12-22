import * as T from 'three'
import {rng,tex,radial,label,sky,makeMap,reflection} from './textures.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {surface,bounceLight} from './materials.js'
import {burning} from './atmosphere.js'
import {createSupplies} from './supplies.js'
import {vehicles} from './vehicles.js'
import {metro} from './metro.js'
import {hospital} from './hospital.js'
import {beacon as lighthouse} from './beacon.js'
import {city} from './city.js'
const V=T.Vector3,pi=Math.PI
const black=0x252831,iron=0x505456,rust=0x8a4a34,yellow=0xe3a539
export function createWorld(scene,chapter=0){
 const rand=rng(92819+381*chapter),pick=a=>a[~~(rand()*a.length)],rr=(a,b)=>a+rand()*(b-a)
 const indoor=chapter===1||chapter===2,sunrise=chapter===3
 scene.background=new T.Color(0x41606b);scene.fog=new T.FogExp2(0x3b5864,.032)
 scene.fog.color.setHex([0x304e5b,0x1c343b,0x24414a,0xc58e77][chapter])
 scene.fog.density=[.029,.041,.037,.023][chapter]
 scene.background.copy(scene.fog.color)
 scene.environment=bounceLight(chapter);scene.environmentIntensity=indoor?.57:sunrise?.25:.41
 const dome=sky(scene,sunrise),hemi=new T.HemisphereLight(0xb7deff,0x574345,1.18)
 const sun=new T.DirectionalLight(0xaeecff,1.48);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-22,right:22,bottom:-24,top:24,near:.5,far:98})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.028;sun.shadow.radius=2
 if(indoor){dome.visible=false;hemi.color.set(0x99d3d5);hemi.groundColor.set(0x607276)}
 if(sunrise){sun.color.set(0xffcb91);hemi.color.set(0xaad7fa);hemi.groundColor.set(0xaa6954)}
 scene.add(hemi,sun,sun.target)
 const obstacles=[],lamps=[],glows=[],fires=[],batches=new Map(),mats={},gates=[],loot=[]
 scene.userData.lamps=lamps
 const placeSupplies=createSupplies(scene)
 const glowMap=radial('glow'),smokeMap=radial('smoke'),blood=radial('blood'),shade=radial('shadow')
 for(let k of ['plain','brick','steel','shutter','asphalt','plaster']){
 const scan=surface(k)
 if(scan){mats[k]=scan;continue}
 const map=makeMap(k)
 mats[k]=new T.MeshPhongMaterial({map,vertexColors:true,bumpMap:map,bumpScale:k==='asphalt'?.047:.024,specular:k==='asphalt'?0x383a3d:k==='steel'?0x333333:0x151515,shininess:k==='asphalt'?26:14})
 }
 mats.flat=new T.MeshPhongMaterial({vertexColors:true,specular:0x252525,shininess:22})
 mats.glass=new T.MeshPhongMaterial({vertexColors:true,specular:0x666666,shininess:62})
 mats.on=new T.MeshBasicMaterial({vertexColors:true})
 mats.shade=new T.MeshBasicMaterial({map:shade,vertexColors:true,transparent:true,depthWrite:false,opacity:.9})
 mats.blood=new T.MeshPhongMaterial({map:blood,vertexColors:true,transparent:true,depthWrite:false,opacity:.92,specular:0x401818})
 const cube=new T.BoxGeometry().toNonIndexed(),plane=new T.PlaneGeometry().toNonIndexed(),cylinder=new T.CylinderGeometry(.5,.5,1,12).toNonIndexed()
 const rot=new T.Quaternion(),mat4=new T.Matrix4(),tmpcol=new T.Color()
 function stamp(base,x,y,z,w,h,d,col,mt,rx=0,ry=0,rz=0,q=null){
 let g=base.clone(),uv=g.attributes.uv,normal=g.attributes.normal,clr=new Float32Array(uv.count*3)
 let mat=typeof mt==='object'?mt:mats[mt||'plain']
 let rep=({brick:1.62,plaster:3.2,steel:2.3,shutter:3.1,asphalt:3.7,plain:2.7})[mt]
 tmpcol.set(col)
 let u=rand(),v=rand()
 for(let i=0;i<uv.count;i++){
   if(rep){
    let a=Math.abs(normal.getX(i)),b=Math.abs(normal.getY(i)),isBox=base===cube
    uv.setXY(i,u+uv.getX(i)*(isBox&&a>.5?d:w)/rep,v+uv.getY(i)*(isBox&&b>.5?d:h)/rep)
   }
   let light=mat===mats.on?1:(base===cube&&g.attributes.position.getY(i)<0?.82:1)
   clr[i*3]=tmpcol.r*light;clr[i*3+1]=tmpcol.g*light;clr[i*3+2]=tmpcol.b*light
 }
 g.setAttribute('color',new T.BufferAttribute(clr,3))
 g.applyMatrix4(mat4.compose(new V(x,y,z),q||rot.setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new V(w,h,d)))
 let key=mat.id+'_'+Math.floor((z+14)/33)
 if(!batches.has(key))batches.set(key,{mat,geo:[]})
 batches.get(key).geo.push(g)
 }
 const box=(x,y,z,w,h,d,col,mt='plain',ry=0,rx=0,rz=0)=>stamp(cube,x,y,z,w,h,d,col,mt,rx,ry,rz)
 const cyl=(x,y,z,w,h,col,rx=0,rz=0,mt='flat')=>stamp(cylinder,x,y,z,w,h,w,col,mt,rx,0,rz)
 function beam(x,y,z,a,b,c,w,col,mt='flat',square=false){
 let n=new V(a-x,b-y,c-z),l=n.length();let q=rot.setFromUnitVectors(new V(0,1,0),n.normalize())
 stamp(square?cube:cylinder,x+(a-x)*.5,y+(b-y)*.5,z+(c-z)*.5,w,l,w,col,mt,0,0,0,q)}
 function sign(x,y,z,w,h,str,bg='#203e40',fg='#ffefce',angle=0,lit=false){
 let map=label(str,bg,fg,512,Math.min(600,~~(512*h/w)))
 const m=lit?new T.MeshBasicMaterial({map,vertexColors:true}):new T.MeshPhongMaterial({map,vertexColors:true})
 stamp(plane,x,y,z,w,h,1,0xffffff,m,0,angle)
 }
 function shadow(x,z,w,d){stamp(plane,x,.009,z,w,d,1,0x030405,'shade',-pi/2)}
 function solid(x,z,w,d,h=5,extra={}){let b={x,z,w,d,h,x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,...extra};obstacles.push(b);return b}
 function glow(x,y,z,size,color,a=.65){
 let s=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,transparent:true,opacity:a,color,depthWrite:false,fog:false}))
 s.scale.set(size,size,1);s.position.set(x,y,z);scene.add(s);glows.push([s,a]);return s}
 function lamp(x,y,z,col,power=70,range=15,mode=''){
 let l={x,y,z,col,power,range,mode,v:power};lamps.push(l);return l}
 const nearLight=new T.Color(),lightTint=new T.Color()
 const points=Array.from({length:8},()=>{let p=new T.PointLight(0xffffff,0,16);scene.add(p);return p})
 function wire(x,y,z,x2,y2,z2,sag,width=.036,col=0x1a1919){
 let a=x,b=y,c=z;for(let j=1;j<=12;j++){
 let t=j/12,d=x+(x2-x)*t,e=y+(y2-y)*t-sag*Math.sin(t*pi),f=z+(z2-z)*t
 beam(a,b,c,d,e,f,width,col,'flat',true);a=d;b=e;c=f}}
 function flames(x,y,z){
 let lights=lamp(x,y+.9,z,0xff5217,35,11,'fire')
 let s=glow(x,y+.6,z,4.4,0xff5b12,.5)
 let list=[];for(let i=0;i<25;i++){
 let smoke=i>14
 let a=new T.Sprite(new T.SpriteMaterial({map:smoke?smokeMap:glowMap,color:smoke?0x2c2e30:(i%2?0xff9a19:0xff5113),depthWrite:false,transparent:true,blending:smoke?T.NormalBlending:T.AdditiveBlending}))
 list.push({a,smoke,p:rand(),j:rr(-.67,.67),k:rr(-.48,.48)});scene.add(a)}
 fires.push({x,y,z,list,lights,s,animate:burning(scene,x,y,z,sunrise)})
 }
 const api={box,cyl,solid,stamp,glow,lamp,shadow,beam,sign,pi,black,iron,rust,yellow,wire,rand,rr,pick,flames,scene,gate,lootBox}
 const puddle=reflection(scene,indoor)
 if(sunrise)puddle.material.uniforms.rainfall.value=0
 const beacon=new T.PointLight(0x3586ff,0,8);scene.add(beacon)
 let beacons=[],special=null
 solid(0,12,32,2,18);solid(0,-111,32,2,12)
 solid(-12,-49,3.2,134,24);solid(12,-49,3.2,134,24)
 // Waves and moored boats behind the guard rail.
 const sea=new T.Mesh(new T.PlaneGeometry(84,116,152,138),new T.ShaderMaterial({
 uniforms:{clock:{value:0},fogColor:{value:scene.fog.color}},
 vertexShader:`uniform float clock; varying vec3 at; varying float height;
 void main(){vec3 p=position;float t=clock; vec2 w=p.xy;
 p.z=.08*sin(w.x*2.13+t*1.28+w.y*.66)+.057*sin(w.y*4.52+t*2.62+w.x*4.15);
 at=(modelMatrix*vec4(p,1.)).xyz;height=p.z;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
 fragmentShader:`uniform vec3 fogColor;varying vec3 at; varying float height;
 void main(){
 vec3 N=normalize(cross(dFdx(at),dFdy(at)));
 vec3 r=reflect(normalize(at-cameraPosition),N);
 float shine=pow(max(.0,dot(r,normalize(vec3(.75,.4,-.4)))),27.);
 vec3 col=vec3(.012,.038,.049)+vec3(.09,.18,.22)*(height+.13)+shine*vec3(.6,.9,1.);
 float d=length(at-cameraPosition);
 gl_FragColor=vec4(mix(col,fogColor,1.-exp(-d*d*.0011)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 sea.rotation.x=-pi*.5;sea.position.set(sunrise?0:51.9,-1.17,sunrise?-50:-84);scene.add(sea);sea.visible=!indoor
 if(sunrise)sea.scale.set(2.25,1.65,1)
 if(chapter===0){
 city(api);vehicles(api)
 box(-2.55,-.13,-49,26.9,.26,132,0x616362,'asphalt')
 for(let [x,z] of [[18,-68],[22,-90],[16,-109]]){
 box(x,.03,z,5.2,2.94,13.55,0x4c372e,'steel')
 box(x,1.48,z,5.35,.23,13.62,0x908271)
 box(x,2.7,z-2.26,4.73,2.34,6.48,0xb0a788,'plaster')
 for(let q=-2;q<=2;q++){
 box(x-2.38,3.01,z-2.32+q*1.17,.038,.82,.92,0xe7ae62,'on')
 box(x+q*.815,3.01,z+1,.66,.82,.038,0xc19c60,'on')}
 box(x,3.91,z-2.2,5.06,.2,6.97,iron)
 cyl(x,5.22,z-3.18,.132,8.72,iron)
 box(x,7.2,z-3.18,3.99,.12,.12,iron)
 glow(x,9.66,z-3.18,2.37,0xff301b)
 wire(x,9.46,z-3.18,x,1.66,z+6.49,.65,.045)
 for(let q=-6;q<=6;q+=2)cyl(x-2.47,2.06,z+q,.078,.99,iron)
 beam(x-2.47,2.54,z+6,x-2.47,2.54,z-6,.077,iron)
 }
 beacons=[[-4.5,-3.4,1],[6.18,-27.8,-1],[3.33,-66.2,1]].map(([x,z,s])=>{
 const a=glow(x+.61*s,1.98,z+.84*s,2.31,0xff381d,.43),b=glow(x-.61*s,1.98,z+.84*s,2.31,0x309fff,.43)
 return {a,b,x,z,s}})

  for(let side of [-1,1]){
 for(let z=12;z>-111;z-=2){
 box(9.18*side,.049,z,3.9,.098,1.976,0x92908b,'plaster')
 box(7.2*side,.069,z,.27,.14,1.96,0xa2a299,'plaster')
 if(rand()<.8)box(side*6.74,.003,z,.108,.006,1.97,0xcead64)
 if(z%12===0){
 box(side*6.94,.009,z,.28,.015,.7,0x141515)
 for(let a=-.3;a<.32;a+=.07)box(side*6.94,.02,z+a,.27,.01,.023,iron,'flat')
 }}
 }
 for(let z=10;z>-102;z-=5)for(let s of [-1,1])box(s*.116,.003,z,.115,.006,rr(1.8,3.16),0xbcb699)
 for(let i=0;i<440;i++){
 let x=rr(-6.81,6.81),z=rr(-103,9)
 if(i%6===0)box(x,.016,z,.13,.008,.21,pick([0xb8b49d,0xa99777,0x837b6c]),'plaster',rand()*pi)
 else if(i%7===0)stamp(plane,x,.014,z,rr(.7,2),rr(.4,2.5),1,0x61110d,'blood',-pi/2,rand()*pi)
 else box(x,.018,z,rr(.04,.25),rr(.023,.086),rr(.05,.14),pick([rust,black,iron,0x706e63]),'flat',rand()*pi)
 }
 box(0,4,11.4,25,8,1,0x5d6061,'brick')
 sign(0,2.62,10.89,6.5,1.53,'GİRİŞ YASAK','#70281d','#eddaa1',pi)
 for(let z=-54;z>-110;z-=3){
 cyl(10.45,.58,z,.115,1.15,iron)
 for(let y of [.45,1.1])beam(10.45,y,z,10.45,y,z-3,.065,iron)
 }
 for(let i=0;i<9;i++){
 let s=i%2===0?-1:1,z=2-i*13.1,x=s*7.65
 cyl(x,3.73,z,.182,7.46,iron);cyl(x,.54,z,.342,1.08,black)
 box(x,6.9,z,1.64,.14,.21,iron);beam(x,5.2,z,x-2.26*s,6.28,z,.107,iron)
 let l=x-2.35*s
 box(l,6.25,z,.84,.2,.38,black);box(l,6.13,z,.72,.065,.32,0xffe6ab,'on')
 let co=i%3===1?0x98e2ff:0xffae61
 glow(l,6.06,z,3.4,co,.75);lamp(l,5.83,z,co,125,17)
 if(i<7)for(let k of [-.65,.27,.66])wire(x+k,7.05,z,x+k,7.05,z-26.2,rr(.83,1.98))
 if(i%2===0&&i<8)for(let a=0;a<3;a++)wire(x,7.12-a*.26,z,-x,7.1-a*.23,z-13,rr(1.3,2.1))
 }

 }
 function gate(z,w,h,word){
 let width=11-w/2
 for(let s of [-1,1]){
 box(s*(11-width/2),h*.56,z,width,h*1.12,2.2,0x9b9280,'plaster')
 solid(s*(11-width/2),z,width,2.2,9)
 box(s*(w/2+.31),h*.5,z,.62,h,2.45,0x495052,'steel')
 for(let y=.28;y<h-.22;y+=.67)box(s*(w/2+.31),y,z+1.259,.62,.32,.045,yellow,'plain',0,0,.28)
 sign(s*(w/2+2.61),2.13,z+1.12,2.54,1.96,['DİKKAT','KARANTİNA'],'#7b241b','#dfd6ba')
 }
 box(0,h+.79,z,22.2,1.68,2.6,0x6c7878,'steel')
 for(let y of [h+.07,h+1.63,h+2.68,h+2.32])box(0,y,z+1.32,22.3,.09,.128,iron)
 for(let i=-11;i<=11;i++)box(i,h+2.21,z+1.32,.055,1.23,.071,iron)
 sign(0,h+.847,z+1.33,w+2.21,1.38,word,'#303833','#e5d7ac',0,true)
 let b=solid(0,z,w,.55,h,{gate:true})
 let o=new T.Mesh(new T.BoxGeometry(w,h,.54),new T.MeshPhongMaterial({color:0x6e726f,map:mats.shutter.map}))
 o.position.set(0,h*.5,z);o.castShadow=true;o.receiveShadow=true;scene.add(o)
 let p=lamp(0,h-.49,z+1.9,0xff2512,48,12),s=glow(0,h-.19,z+1.62,3.7,0xff2012)
 box(0,h-.19,z+1.43,.81,.18,.24,0xffbaa6,'on')
 gates.push({o,b,h,p,s,amount:0,open:false})}
 if(chapter===0){
 gate(-40,7.32,4.3,'01    /    SINIR KAPISI');gate(-99,6.22,4.14,'02    /    TAHLİYE')
 box(-3.6,.626,-34,1.74,1.25,1.16,0xd49a31,'steel')
 solid(-3.6,-34,1.74,1.16,1.29);shadow(-3.6,-34,2.91,2)
 for(let k of [-1,1])box(-3.6+.83*k,.655,-34,.148,1.34,1.24,black)
 box(-3.6,1.267,-34,1.86,.13,1.23,0x333638)
 box(-3.6,.76,-33.378,1.36,.71,.095,0x353537,'shutter')
 sign(-3.63,.937,-33.318,1.16,.25,'JENERATÖR','#423710','#ffdf89',0,true)
 for(let i=0;i<4;i++)cyl(-3.982+i*.241,.633,-33.31,.123,.13,i%2?0x1b1412:0xff4021,pi/2,0,i%2?'flat':'on')
 cyl(-4.23,1.67,-34,.15,2.23,iron)
 lamp(-3.63,1.93,-33.18,0xfdae43,13,5)
 box(4,.61,-85,2.12,1.22,1.22,0x4f5d4b,'steel');solid(4,-85,2.12,1.22,1.93)
 box(4,1.548,-85,1.026,.64,.716,0x222621)
 box(4,1.58,-84.62,.716,.26,.048,0x25cde4,'on')
 sign(4,.825,-84.379,1.65,.43,'TELSİZ','#1a3737','#acf9ec',0,true)
 cyl(4.87,2.94,-85,.054,5.87,iron);glow(4.87,5.9,-85,.96,0xff2817)
 lamp(4,2.22,-84.38,0x45ddff,17,7);glow(4,1.57,-84.49,1.63,0x65eeff,.45)
 // Rescue boat stern and gangway
 for(let s of [-1,1]){
 box(4.77*s,1.14,-112.43,6.5,2.28,5.3,0x894336,'plain')
 box(4.77*s,2.22,-112.43,6.69,.16,5.5,0xe5dbb2)
 box(4.77*s,.26,-112.43,6.66,.51,5.46,0x2d3b43)
 box(4.77*s,1.86,-109.742,6.6,.11,.19,0xf7d099)
 for(let i=0;i<4;i++){
 let x=(1.9+i*1.87)*s
 cyl(x,2.78,-109.78,.064,1.06,iron)
 if(i>1){
 let ring=new T.TorusGeometry(.32,.104,7,22).toNonIndexed()
 stamp(ring,x,1.173,-109.57,1,1,1,0xe34b1b,'plain')
 for(let k of [-1,1]){
 box(x+k*.32,1.173,-109.57,.218,.145,.22,0xf4ead8)
 box(x,1.173+k*.32,-109.57,.145,.218,.22,0xf4ead8)}
 }}
 for(let u of [3.31,2.82])beam(1.9*s,u,-109.78,7.58*s,u,-109.78,.07,iron)
 box(s*1.61,1.16,-109.65,.14,2.33,.35,0xc9ccc8)
 box(s*1.66,.07,-107.53,.105,.15,4.28,yellow)
 for(let i=0;i<4;i++)cyl(s*1.65,.54,-105.45-i*1.31,.066,1.08,iron)
 beam(1.65*s,1.05,-105.45,1.65*s,1.05,-109.37,.073,iron)
 }
 box(0,.018,-107.52,3.28,.033,4.32,0x52595a,'shutter')
 for(let i=0;i<3;i++)for(let k of [-1,1])box(k*.232,.04,-105.99-i*1.21,.59,.012,.128,0xffed8a,'on',k*-.51)
 box(0,1.16,-114.09,4,2.31,.5,0x52756f,'shutter')
 box(0,2.21,-111.66,3.45,.21,4.35,iron)
 box(0,2.056,-111.77,.86,.1,.53,0xffecae,'on')
 lamp(0,1.8,-111.86,0xffaf64,17,5)

 box(0,4.25,-114,11.3,4,6.6,0xc9cdc6,'plaster')
 box(0,5.16,-110.68,10.4,1.18,.15,0xfcda80,'on')
 for(let i=-5;i<=5;i++)box(i,5.16,-110.57,.155,1.25,.21,iron)
 box(0,6.32,-113.66,12,.24,7.26,black)
 cyl(-2,8,-113,.3,7,iron);cyl(2,8,-113,1.65,4.76,rust)
 cyl(0,7.91,-112,.14,3.42,iron)
 box(0,9.02,-112,3,.072,.12,iron)
 wire(-4.2,6.4,-111.4,0,9.3,-112,.69,.052)
 wire(4.2,6.4,-111.4,0,9.3,-112,.69,.052)
 glow(0,9.64,-112,1.25,0xff2720)
 for(let k of [-1,1]){lamp(k*2,2.26,-107.95,0x33ffbc,38,11);glow(k*2,2.29,-109.46,4,0x31f7af)}
 sign(0,3.072,-109.41,4.14,.89,'KURTARMA','#115543','#c7fce4',0,true)
 for(let [x,z,med] of [[-2.4,2.3,0],[6.15,-16.81,1],[2.06,-30,0],[3.34,-30,1],[-4.5,-45.1,0],[-2.75,-62.3,1],[.63,-73,0],[6.09,-83.22,0],[6.17,-85.68,1],[-3.24,-94.35,1]])lootBox(x,z,med)
 }else special=[null,metro,hospital,lighthouse][chapter](api)
 function lootBox(x,z,med){
 const o=placeSupplies(x,z,med)
 solid(x,z,.95,.69,.64);shadow(x,z,1.6,1.24)
 let s=glow(x,.956,z,1.54,med?0xfe5436:0xffd276,.235)
 loot.push({x,z,med:!!med,o,s,used:false})
 }
 for(let {mat,geo} of batches.values()){
 let g=mergeGeometries(geo),obj=new T.Mesh(g,mat);scene.add(obj)
 obj.castShadow=!mat.transparent&&mat!==mats.asphalt&&mat!==mats.on;obj.receiveShadow=!mat.transparent;obj.matrixAutoUpdate=false
 if(mat.transparent)obj.renderOrder=-1
 }
 batches.clear()

 const rain=new Float32Array(1750*6),rainGeo=new T.BufferGeometry(),colors=new Float32Array(rain.length)
 for(let i=0;i<rain.length;i+=6){
 rain[i]=rr(-13,13);rain[i+1]=rr(0,12);rain[i+2]=rr(-16,16)
 const shine=rr(.32,.98)
 colors.set([shine*.82,shine*.93,shine,shine*.04,shine*.08,shine*.12],i)
 }
 rainGeo.setAttribute('position',new T.BufferAttribute(rain,3).setUsage(T.DynamicDrawUsage))
 rainGeo.setAttribute('color',new T.BufferAttribute(colors,3))
 let drops=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbadbed,vertexColors:true,transparent:true,opacity:.29,depthWrite:false}))
 drops.frustumCulled=false;scene.add(drops)
 const haze=[]
 for(let i=0;i<30;i++){
 let o=new T.Sprite(new T.SpriteMaterial({map:smokeMap,transparent:true,opacity:.26,color:0xacc2c9,depthWrite:false,blending:T.AdditiveBlending}));o.scale.set(rr(5,14),rr(1.26,4.3),1);o.position.set(rr(-9,9),rr(.13,1.52),rr(-104,6));scene.add(o);haze.push({o,x:o.position.x})}
 function update(cam,t,dt,lightning=0){
 let P=cam.position
 dome.position.copy(P);sun.target.position.set(P.x,0,P.z-4);sun.position.set(P.x+12,30,P.z-24)
 if(sunrise)sun.position.set(P.x-18,17,P.z-36)
 hemi.intensity=[.82,.57,.67,1.12][chapter]+lightning*1.65
 sun.intensity=[1.54,.17,.31,2.18][chapter]+lightning*4.1
 sea.material.uniforms.clock.value=t
 let closest=Infinity
 for(let l of beacons){
 const d=P.distanceTo(l.a.position)
 if(d<closest){
 closest=d
 let v=Math.sin(t*5)
 let unit=v>0?l.a:l.b
 beacon.position.copy(unit.position);beacon.position.y+=.23;beacon.position.z+=.43*l.s
 beacon.color.copy(unit.material.color)
 beacon.intensity=Math.pow(Math.abs(v),3)*6.6*Math.max(0,1-d/15)
 }
 }
 puddle.material.uniforms.phase.value=t
 for(let g of gates){
 g.amount=g.open?Math.min(1,g.amount+dt*.63):0;g.o.position.y=g.h*(.5+g.amount);g.b.disabled=g.amount>.53
 g.p.col=g.open?0x36ff9a:0xff2811;g.s.material.color.setHex(g.p.col);g.p.v=g.open?46:22+19*Math.sin(t*5)
 }
 if(typeof special==='function')special(t,dt,gates)
 for(let f of fires){
 let near=Math.abs(P.z-f.z)<42
 f.animate(t,near)
 f.lights.v=47+Math.sin(t*23)*5+Math.sin(t*9)*9
 for(let i=0;i<f.list.length;i++){
 let {a,smoke,p,j,k}=f.list[i];a.visible=near;if(!near)continue
 let n=(t*(smoke?.34:1.43)+p)%1,sz=smoke?1.62+4*n:.66-.55*n
 a.position.set(f.x+j+Math.sin(i+2*t)*n*.27+n*n*(smoke?1.65:0),f.y+n*(smoke?5:1.37),f.z+k)
 a.scale.set(sz,sz*(smoke?1:1.85),1);a.material.opacity=smoke?.78*Math.sin(n*pi):.41*(1-n*n)
 }}
 for(let [o,a] of glows){let d=P.distanceTo(o.position);o.material.opacity=a*Math.max(0,1-d/51)}
 for(let l of beacons){l.a.material.opacity*=1+Math.sin(5*t);l.b.material.opacity*=1-Math.sin(5*t)}
 for(let l of lamps)l.metric=((P.x-l.x)**2+(P.z-l.z)**2+(P.y-l.y)**2*.42+4)/Math.max(4,l.range)
 lamps.sort((a,b)=>a.metric-b.metric);nearLight.setRGB(0,0,0)
 for(let i=0;i<points.length;i++){
 let l=lamps[i],p=points[i];if(!l){p.intensity=0;continue}p.position.set(l.x,l.y,l.z);p.intensity=l.v;p.distance=l.range;p.color.setHex(l.col)
 let atten=Math.min(1.54,l.v/Math.max(1,3.5*p.position.distanceToSquared(P)))*Math.max(0,1-p.position.distanceTo(P)/l.range)
 nearLight.add(lightTint.copy(p.color).multiplyScalar(atten))}
 for(let b of haze)b.o.position.x=b.x+Math.sin(b.x+t*.22)*3
 if(drops.visible){
 const gust=1.94+Math.sin(t*1.62)*.67+Math.sin(t*.41)*1.16
 drops.material.opacity=.29+lightning*.29
 for(let i=0;i<rain.length;i+=6){
 const speed=10+i%7,blur=.013+.0015*(i%11)
 rain[i]+=dt*gust;rain[i+1]-=dt*speed;rain[i+2]-=dt*.42
 if(rain[i+1]<0){rain[i+1]+=12;rain[i]=P.x+rr(-13,13)}
 rain[i]-=26*Math.round((rain[i]-P.x)/26)
 rain[i+2]-=32*Math.round((rain[i+2]-P.z)/32)
 rain[i+3]=rain[i]-gust*blur;rain[i+4]=rain[i+1]+speed*blur;rain[i+5]=rain[i+2]+.42*blur}
 rainGeo.attributes.position.needsUpdate=true
 }
 }
 return {obstacles,gates,loot,update,nearLight,chapter,indoor,sunrise,shadowMap:shade,blood,glowMap,mirror:puddle,sun,drops}
}
