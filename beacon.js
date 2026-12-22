import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,{sin,cos,PI,abs,max,min}=Math,TAU=2*PI
const red=0xc74930,cream=0xd5d3bf,navy=0x264556,tar=0x191f24,brass=0xa58547,orange=0xf27330
const fade=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
function child(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}

// Translucent, feathered fans of light use the local cone axis as the fade coordinate.
function shaft(parent,x,y,z,len,width,color,power=.24){
 const geo=new T.CylinderGeometry(width,.08,len,36,1,true)
 geo.translate(0,len*.5,0);geo.rotateX(PI*.5)
 const mat=new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color(color)},alpha:{value:power}},
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying float along;varying vec3 N;varying vec3 view;void main(){along=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);view=-p.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform vec3 tint;uniform float alpha;varying float along;varying vec3 N;varying vec3 view;void main(){float fog=clamp(1.-length(view)/94.,0.,1.);float rim=abs(dot(normalize(view),normalize(N)));gl_FragColor=vec4(tint,alpha*fog*pow(1.-along,1.6)*mix(.12,.95,rim));}'
 })
 mat.forceSinglePass=true
 const mesh=child(parent,new T.Mesh(geo,mat),x,y,z)
 mesh.renderOrder=1;return mesh
}

// A turbine rescue helicopter. Each rigid assembly has its own vertex-colour batch.
function aircraft(api){
 const {scene,glow,shadow,solid,lamp,sign,pi}=api
 const body=child(scene,new T.Group(),0,13,-124)
 const rotor=child(body,new T.Group(),-.28,3.94,0)
 const tailFan=child(body,new T.Group(),6.79,3.17,.213)
 const paint=new T.MeshPhongMaterial({vertexColors:true,specular:0x959da1,shininess:48,side:T.DoubleSide})
 const emit=new T.MeshBasicMaterial({vertexColors:true})
 const white=0xe9e7d9,black=0x172231,glass=0x20415b,rescue=0xee441d,silver=0x778692
 const layers=new Map()
 let part=body
 function bake(geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,light=false){
  if(geo.index)geo=geo.toNonIndexed()
  geo.deleteAttribute('uv')
  if(!geo.attributes.normal)geo.computeVertexNormals()
  geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')));geo.translate(x,y,z)
  const tint=new T.Color(col),arr=[]
  for(let i=0;i<geo.attributes.position.count;i++){
   const lightness=light?1:.92+.11*geo.attributes.normal.getY(i)
   arr.push(tint.r*lightness,tint.g*lightness,tint.b*lightness)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(arr,3))
  const key=part.id+'-'+Number(light)
  if(!layers.has(key))layers.set(key,{parent:part,all:[],mat:light?emit:paint})
  layers.get(key).all.push(geo)
 }
 const b=(c,x,y,z,w,h,d,ax=0,ay=0,az=0,lit=false)=>bake(new T.BoxGeometry(w,h,d),c,x,y,z,ax,ay,az,lit)
 const ball=(c,x,y,z,w,h,d,light=false)=>bake(new T.SphereGeometry(1,18,10).scale(w,h,d),c,x,y,z,0,0,0,light)
 const tube=(c,x,y,z,r,h,ax=0,az=0,n=16,r2=r)=>bake(new T.CylinderGeometry(r,r2,h,n),c,x,y,z,ax,0,az)
 function rod(c,a,d,r=.035){
  const v=new V(...a),to=new V(...d),dir=to.clone().sub(v)
  const g=new T.CylinderGeometry(r,r,dir.length(),10)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir.normalize()))
  bake(g,c,...v.add(to).multiplyScalar(.5).toArray())
 }
 function quad(c,a,b,d,e){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...a,...d,...e],3))
  bake(g,c)
 }
 // Elliptical stations give the hull a deep keel and broad cabin shoulders.
 function skin(stations,paintAt,isCockpit=false){
  const at=([x,y,h,w],j)=>[x,y+h*sin(TAU*j/20),w*cos(TAU*j/20)]
  for(let k=0;k<stations.length-1;k++)for(let j=0;j<20;j++){
   let a=at(stations[k],j),d=at(stations[k+1],j),e=at(stations[k+1],j+1),f=at(stations[k],j+1)
   quad(paintAt(k,j),a,d,e,f)
   if(isCockpit&&k>=2&&k<=4&&j<7&&(j===0||j===5))rod(black,a,d,.044)
   if(isCockpit&&(k===3||k===5)&&j<10)rod(black,a,f,.048)
  }
 }
 skin([[-4.43,1.15,.05,.11],[-4.34,1.16,.36,.57],[-4.04,1.28,.61,.84],[-3.61,1.41,.86,1.06],[-2.84,1.54,1.03,1.21],[-2.29,1.57,1.14,1.27],[-1.23,1.57,1.15,1.27]],
 (k,j)=>j>=12&&j<=17?navy:k>=2&&j<10&&(k<4||j<3||j>6)?glass:j>=10||k===0?rescue:white,true)
 skin([[1.18,1.57,1.15,1.27],[1.7,1.61,1.09,1.2],[2.37,1.74,.89,.96],[2.6,1.8,.79,.86],[3.1,1.92,.59,.68],[4.19,2.04,.41,.46],[6.16,2.22,.22,.24],[6.95,2.27,.2,.19]],
 (k,j)=>k===2||k===5||k===6?rescue:j>=12&&j<=17?navy:white)
 for(let s of [-1,1]){
  // Blue-tinted cockpit glazing, window reveals, access steps and sliding doors.
  b(black,-1.87,1.72,s*1.237,1.09,1.01,.054)
  b(glass,-1.89,1.76,s*1.274,.95,.789,.039)
  b(rescue,-1.91,1.04,s*1.186,1.31,.34,.123)
  b(white,-1.65,1.06,s*1.258,.34,.044,.041)
  rod(black,[-3.63,1.38,s*1.09],[-2.58,1.47,s*1.256],.04)
  rod(black,[-3.58,1.42,s*1.08],[-2.76,2.24,s*.89],.047)
  rod(black,[-2.72,1.41,s*1.23],[-2.63,2.31,s*.891],.045)
  b(white,0,2.44,1.095*s,2.59,.26,.194)
  b(rescue,-1.19,1.57,1.18*s,.175,1.68,.165)
  b(rescue,1.22,1.57,1.18*s,.175,1.68,.165)
  b(black,0,2.31,1.15*s,2.23,.09,.118)
  b(white,1.8,1.52,s*1.29,1.23,1.59,.11)
  b(black,1.82,1.78,s*1.36,.95,.76,.066)
  b(glass,1.82,1.78,s*1.406,.846,.67,.04)
  b(rescue,1.8,1.065,s*1.376,1.28,.35,.08)
  b(black,1.33,1.31,s*1.375,.08,.28,.06)
  b(black,0,.656,s*1.155,2.69,.14,.144)
  b(silver,0,.491,s*1.395,2.31,.083,.402)
  for(let i=0;i<9;i++)b(orange,-1+i*.25,.545,s*1.541,.139,.038,.08)
  for(let x of [-1.59,1.29]){
   rod(silver,[x,.67,s*.8],[x+.19,.136,s*1.26],.068)
   rod(black,[x-.1,.64,s*.82],[x+.053,.308,s*1.144],.088)
  }
  tube(black,-.04,.105,1.26*s,.084,4.81,0,pi/2)
  rod(black,[-2.44,.105,1.26*s],[-2.8,.278,1.26*s],.082)
  tube(silver,-.25,2.925,s*.487,.385,2.79,0,pi/2,22)
  ball(white,-1.39,2.916,s*.487,.673,.386,.384)
  tube(black,-1.923,2.936,s*.487,.281,.21,0,pi/2)
  for(let i=0;i<7;i++)b(silver,-2.036,2.71+i*.071,s*.487,.017,.018,.39)
  tube(black,1.39,2.879,s*.487,.251,.83,0,pi/2)
  tube(silver,1.43,2.879,s*.487,.274,.422,0,pi/2)
  b(rescue,.274,2.937,s*.864,1.5,.36,.078)
  for(let i=0;i<9;i++)b(black,-.35+i*.15,2.943,s*.913,.055,.231,.015,0,0,-.31)
  // Rescue-service markings.
  b(white,-3.11,1.063,s*1.166,.472,.154,.04,0,-s*.18)
  b(white,-3.11,1.093,s*1.166,.153,.39,.041,0,-s*.18)
  ball(s>0?0xff351b:0x40ff95,5.15,2.31,s*1.576,.09,.067,.104,true)
 }
 b(black,0,1.52,-1.164,2.45,1.93,.135)
 b(navy,0,.57,0,2.59,.316,2.4)
 b(white,0,2.55,0,2.67,.292,2.17)
 b(tar,-1.229,1.53,0,.104,1.89,2.22)
 b(tar,1.211,1.53,0,.13,1.89,2.22)
 for(let i=-1;i<=1;i++){
  b(0x534438,i*.696,1.52,-.87,.646,1.04,.251)
  b(black,i*.696,.998,-.604,.672,.176,.802)
  b(orange,i*.696,1.93,-.711,.528,.23,.108)
  for(let s of [-1,1])b(0xbdb8ac,i*.696+s*.151,1.488,-.726,.068,.814,.025,0,0,s*.06)
 }
 b(0xffeda2,0,2.379,.07,1.74,.042,.184,0,0,0,true)
 tube(silver,-.28,3.47,0,.148,.876)
 tube(black,-.28,3.67,0,.297,.127)
 tube(silver,-.28,3.953,0,.388,.212)
 ball(black,-.28,4.076,0,.397,.113,.397)
 b(rescue,6.68,2.84,0,.457,2.106,.17,0,0,-.32)
 b(white,6.858,3.39,0,.505,.319,.191,0,0,-.32)
 b(red,5.16,2.29,0,.556,.085,3.18)
 for(let n=0;n<3;n++)b(white,4.42+n*.31,2.105,.399-n*.03,.125,.53,.042,0,.11,-.33)
 tube(silver,6.79,3.17,.092,.152,.465,pi/2)
 // Nose-mounted FLIR and rescue winch.
 ball(tar,-3.71,.551,0,.295,.311,.31)
 ball(0xfff3af,-3.788,.391,.169,.153,.154,.159,true)
 rod(black,[-1.39,2.641,1.01],[-1.1,2.77,1.69],.074)
 b(orange,-1.12,2.749,1.698,.42,.283,.245)
 rod(black,[-1.12,2.74,1.708],[-1.12,2.082,1.708],.024)
 ball(brass,-1.12,2.02,1.708,.065,.088,.062)
 part=rotor
 for(let i=0;i<4;i++){
  let a=i*pi/2
  b(tar,3.27*cos(a),0,-3.27*sin(a),5.89,.055,.25,.15,a)
  b(orange,6.093*cos(a),.009,-6.093*sin(a),.23,.064,.26,.15,a)
  b(silver,.55*cos(a),.007,-.55*sin(a),.412,.104,.146,0,a)
 }
 part=tailFan
 for(let i=0;i<4;i++){
  let a=i*pi/2
  b(black,.515*cos(a),.515*sin(a),0,.917,.118,.055,0,0,a)
  b(white,.861*cos(a),.861*sin(a),0,.111,.121,.06,0,0,a)
 }
 for(let {parent,all,mat} of layers.values()){
  const m=child(parent,new T.Mesh(mergeGeometries(all),mat))
  m.castShadow=m.receiveShadow=mat===paint
 }
 // Disc blur at operational RPM. Keep it faint to preserve the individual blades.
 const blur=new T.MeshBasicMaterial({color:0x362316,transparent:true,opacity:.088,side:T.DoubleSide,depthWrite:false})
 child(rotor,new T.Mesh(new T.RingGeometry(.71,6.19,64),blur)).rotation.x=pi*.5
 child(tailFan,new T.Mesh(new T.RingGeometry(.152,.969,32),blur))
 const spot=shaft(body,-3.747,.42,.082,14,2.2,0xffeac4,.44)
 spot.rotation.x=1.038
 const signal=glow(0,0,0,2.29,0xff3d20,.95)
 child(body,signal,7.034,3.99,0)
 const cabin=child(body,new T.PointLight(0xffc16c,2.84,3.05),0,2.167,.3)
 const landing=lamp(-3.71,.934,-105.65,0xffc795,41,10)
 const door=lamp(0,1.64,-104,0x49e498,15,6)
 const mark=glow(0,1.42,-104.61,1.64,0x45e590,.55)
 const v=new V()
 solid(-.61,-106.07,6.17,2.84,3.34)
 shadow(-.3,-106,8.4,3.9)
 shadow(0,-104.74,5.11,.623);shadow(0,-107.26,5.11,.623)
 let arrival=0,depart=0
 return (t,dt,gate)=>{
  arrival=gate.open?min(1,arrival+dt/3.2):0
  depart=gate.takeoff?min(1,depart+dt/16.5):0
  const drop=1-fade(arrival,0,1),up=depart,forward=fade(depart,.42,1)
  body.visible=!!gate.open
  body.position.set(10*drop-7*forward,12*drop+.01+13*up+(drop+up)*.187*sin(2.6*t),-106-17*drop-8*forward)
  body.rotation.set(.04*drop,.28*drop-.92*forward,.047*drop+.024*up-.132*sin(forward*pi),'YXZ')
  rotor.rotation.y=t*31;tailFan.rotation.z=t*57
  signal.visible=sin(t*8)>.21
  cabin.intensity=2.73+.373*sin(6*t)
  v.set(-3.71,.94,.451).applyQuaternion(body.quaternion).add(body.position)
  landing.x=v.x;landing.y=v.y;landing.z=v.z;landing.v=gate.open?41:0
  door.v=gate.open&&!gate.takeoff?17:0
  mark.visible=gate.open&&!gate.takeoff&&arrival>.87
 }
}


// A separate deterministic stream keeps the route, loot and rubble unchanged
// if the number of fissures or branches on the headlands changes.
function shoreline(){
 let seed=89714
 const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const signed=()=>random()-.5
 function geometry(vertices,indices,rounding){
   const source=new T.BufferGeometry()
   source.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   source.setIndex(indices);source.computeVertexNormals()
   const g=source.toNonIndexed(),{position:p,normal:n}=g.attributes
   const uv=[],a=new V(),b=new V(),c=new V(),m=new V()
   for(let i=0;i<p.count;i+=3){
     a.fromBufferAttribute(p,i)
     b.fromBufferAttribute(p,i+1).sub(a)
     c.fromBufferAttribute(p,i+2).sub(a)
     b.cross(c).normalize()
     const top=abs(b.y)>.71,side=abs(b.x)>abs(b.z)
     for(let j=i;j<i+3;j++){
       // The exposed faces catch sun independently of the rounded edges.
       m.fromBufferAttribute(n,j).lerp(b,1-rounding).normalize()
       n.setXYZ(j,m.x,m.y,m.z)
       const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
       uv.push(top||!side?x:z,top?z:y+x*.08)
     }
   }
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   return g
 }
 function outcrop(large){
   const v=[],f=[],n=large?19:11
   const dip=signed()*.23,tilt=signed()*.17,phase=random()*TAU
   const profile=Array.from({length:n},(_,i)=>{
     const a=(i+.39*signed())*TAU/n
     // A consistent fracture from foot to summit, with broken shelves across it.
     const width=.46+.047*sin(3*a+phase)+.093*signed()-(random()<.17?.105:0)
     return [sin(a),cos(a),width,.085*signed()+.041*cos(4*a+phase)]
   })
   const layers=large?[[-.53,1.16],[-.08,1.12],[.11,1.03],[.17,.92],
     [.19,.99],[.32,.91],[.38,.84],[.394,.70],[.443,.64],[.48,.4],[.503,.13]]:
     [[-.53,.74],[-.13,1.06],[.18,1.02],[.33,.86],[.426,.64],[.49,.21]]
   for(let j=0;j<layers.length;j++){
     const [level,width]=layers[j]
     for(let i=0;i<n;i++){
       const [sx,sz,r,chip]=profile[i]
       const radius=(r+.066*signed())*width
       const x=sx*radius+dip*level,z=sz*radius+tilt*level
       const y=level+chip*width+tilt*x+dip*z+min(.025,width*.036)*signed()
       v.push(x,y,z)
       if(!j)continue
       const a=j*n+i,b=j*n+(i+1)%n
       if(random()>.5)f.push(a-n,b-n,b,a-n,b,a)
       else f.push(a-n,b-n,a,a,b-n,b)
     }
   }
   const last=v.length/3-n
   for(let j=1;j<n-1;j++)f.push(0,j+1,j,last,last+j,last+j+1)
   return geometry(v,f,.49)
 }
 // Irregular crowns of wind-bent black pines. The bare lower trunk and the
 // gaps between the boughs break up the skyline against the low morning sun.
 function boughs(){
   const v=[],f=[]
   for(let i=0;i<5;i++){
     const a=i*TAU/5,k=i*2,l=(i+1)%5*2
     v.push(.023*sin(a),-.51,.023*cos(a),.008*sin(a),.51,.008*cos(a))
     f.push(k,l,k+1,k+1,l,l+1)
   }
   for(let i=0;i<24;i++){
     const t=i/24,a=i*2.39996+signed()*.39
     const dx=sin(a),dz=cos(a),y=-.237+t*.68
     const reach=(.49-.395*t)*(.76+random()*.48),drop=.052+random()*.094
     const w=reach*(.24+.27*random()),k=v.length/3
     function branch(r,h,z){v.push(dx*r+dz*z,h,dz*r-dx*z)}
     branch(-.052,y+.017,0)
     branch(reach*.61,y-drop,w)
     branch(reach,y-drop*.74,0)
     branch(reach*.59,y-drop,-w)
     branch(reach*.43,y+.071,0)
     branch(reach*.44,y-drop-.047,0)
     for(let j=0;j<4;j++){
       const l=k+j,m=k+(j+1)%4
       f.push(m,l,k+4,l,m,k+5)
     }
   }
   return geometry(v,f,.35)
 }
 return {outcrop,boughs}
}

export function beacon(api){
 const {box,cyl,beam,stamp,wire,glow,lamp,shadow,solid,sign,pi,black,iron,rust,yellow,rand,rr,pick,flames,scene,gate,lootBox}=api
 const plane=new T.PlaneGeometry().toNonIndexed(),rock=new T.DodecahedronGeometry(.5,0)
 const coast=shoreline()
 const stone=[0x484640,0x665f55,0x514a41,0x514b47,0x776d5e,0x474d49]
 const plate=(x,z,w,d,c,y=.007,a=0,mat='plain')=>stamp(plane,x,y,z,w,d,1,c,mat,-pi/2,a)
 const stripe=(x,y,z,w,h,col=yellow)=>{
   box(x,y,z,w,h,.042,tar)
   for(let i=-w/2+.22;i<w/2;i+=.396)box(x+i,y,z+.027,.187,h*1.13,.025,col,'plain',0,0,-.53)
 }
 const block=(x,z,w,d,h,c,mt='plaster')=>{
   box(x,h/2,z,w,h,d,c,mt);solid(x,z,w,d,h);shadow(x,z,w*1.35,d*1.5)
 }
 function breakstone(x,y,z,w,h,d,headland=false){
  const col=pick(stone),rx=rr(-.37,.37),ry=rr(0,TAU),rz=rr(-.63,.63)
  if(w<1)stamp(rock,x,y,z,w,h,d,col,'plain',rx,ry,rz)
  else{
    const tilt=headland?.24:.74
    stamp(coast.outcrop(headland),x,y,z,w,h,d,col,'plaster',rx*tilt,ry,rz*tilt)
  }
 }
 function jersey(x,z,w,col=yellow){
   block(x,z,w,.81,.26,0x99978e);solid(x,z,w,.44,.95)
   const b=api // top section and sloping shoulders
   box(x,.593,z,w,.71,.41,0xc3c3b8,'plaster')
   for(let s of [-1,1])box(x,.357,z+.223*s,w,.418,.165,0xada79c,'plaster',0,-.41*s)
   stripe(x,.771,z+.219,w-.074,.26,col)
   for(let j of [-1,1])box(x+j*w*.38,.043,z+.405,.33,.086,.019,tar)
 }
 // The old bridge: precast seams, patched shoulders and a scraped centre line.
 box(0,-.67,-49.5,21.8,1.34,122.7,0x787775,'asphalt')
 for(let i=0;i<25;i++){
   const z=9.4-i*4.97
   for(let s of [-1,1]){
    if(z>-89){
     plate(8.619*s,z,3.84,4.953,pick([0x968d79,0x938c80,0x8d857b]),.003,0,'plaster')
     plate(6.431*s,z,.142,4.868,0xd7b87c)
     plate(s*.102,z,.086,rr(1.68,3.21),0xd2c7a4)
    }
    if(i%3===1){
     plate(s*6.872,z,.47,1.32,tar,.006)
     for(let j=0;j<10;j++)plate(s*6.872,z-.574+j*.125,.444,.054,iron,.008)
    }
   }
   plate(0,z-2.48,21.2,.029,0x393733,.005)
 }
 for(let s of [-1,1]){
  // Continuous rail with a concrete plinth and salt-stained hazard stripes.
  const x=10.39*s
  box(x,.126,-49.5,.434,.25,121.3,0xa99c85,'plaster')
  for(let i=0;i<42;i++){
   const z=11-i*2.95
   cyl(x,.66,z,.094,1.218,iron)
   cyl(x,.341,z,.141,.242,rust)
   if(i===41)break
   for(let y of [.641,1.19])beam(x,y,z,x,y,z-2.95,.066,y===1.19&&i%4!==3?yellow:iron)
   if(i%5===1){
    box(x-s*.061,.78,z,.13,.815,.182,black)
    for(let y of [.52,.75,.98])box(x-s*.071,y,z,.147,.105,.199,cream)
   }
  }
  for(let z=10;z>-111;z-=3.64){
   let n=rr(2,6.8)
   breakstone(s*rr(11.51,13.4),-1.12,z,n,rr(1.2,3.64),rr(3.3,7.27))
   breakstone(s*rr(13.3,15.85),-1.21,z+rr(-3,3),rr(1.4,4.81),rr(1.35,3.42),rr(2,6))
  }
 }
 for(let z of [11,-110]){
   box(0,.183,z,21.151,.366,.231,0xcac1b3,'plaster')
   for(let i=-10;i<=10;i+=2)cyl(i,.601,z,.091,1.254,iron)
   for(let y of [.646,1.21])beam(-10.3,y,z,10.3,y,z,.066,iron)
 }
 // Wind-worn islets and a dark headland behind the station.
 for(let [x,z,size,height] of [[-31,-11,15,6],[33,-26,17,7.8],[-26,-54,12,4.8],[31,-81,18,6.2],[-32,-118,21,9.2],[37,-127,24,13.3],[-19,-142,12,6.8]]){
   for(let j=0;j<15;j++){
    const dx=rr(-.666,.666)*size,dz=rr(-.41,.41)*size
    const y=height*(1-abs(dx/size))
    breakstone(x+dx,-.93,z+dz,size*.62,2*y,size*.53,true)
    if(j%2===0){
      const h=rr(3.13,5.17),w=rr(1.89,3.53)
      for(let i=0;i<3;i++)stamp(coast.boughs(),x+dx-i*h*.024,y-.931+i*h*.234,z+dz,
        w*(1-i*.218),h*.67,w*(1-i*.237),pick([0x243b2c,0x354538,0x3a4835]),'plain',0,i,.104)
    }
   }
 }
 // Rubble from the failed evacuation and broken kerbs.
 for(let i=0;i<198;i++){
  const x=rr(-9.81,9.81),z=rr(-87,10.7)
  if(i%9===0)plate(x,z,rr(.46,1.97),rr(.58,1.94),0x5f1710,.017,rr(0,pi),'blood')
  else if(i%5===0)plate(x,z,.16,.264,0xb7ac91,.015,rr(0,pi))
  else breakstone(x,.027,z,rr(.064,.238),rr(.031,.119),rr(.099,.266))
 }
 for(let z of [-13.7,-31.9,-55.7,-81.7]){
  for(let j=0;j<3;j++)for(let s of [-1,1])plate(s*.492,z-.68*j,1.24,.151,cream,.013,-s*.537)
 }
 // Lower harbour and emergency lighting.
 function pole(x,z,h,s){
  cyl(x,h*.5,z,.169,h,iron);cyl(x,.61,z,.373,1.22,tar)
  beam(x,h-.69,z,x+1.894*s,h-.017,z,.092,iron)
  box(x+1.793*s,h-.093,z,.779,.201,.41,navy)
  box(x+1.793*s,h-.216,z,.693,.061,.29,0xffeca7,'on')
  const px=x+1.793*s
  glow(px,h-.294,z,2.86,0xffd197,.59);lamp(px,h-.55,z,0xffcf89,82,13)
  solid(x,z,.36,.36,h)
  const ray=shaft(scene,px,h-.178,z,h*1.137,2.28,0xffdfa7,.15)
  ray.rotation.set(1.29,s*.197,0,'YXZ')
 }
 for(let [x,z] of [[-9.81,-1.7],[-9.81,-24.58],[9.81,-15.76],[9.81,-40.92],[-9.81,-44.08],[9.81,-60.34],[-9.81,-83.09]])pole(x,z,5.93,x<0?1:-1)
 for(let [x,z,z1] of [[-9.81,-1.7,-24.58],[9.81,-15.76,-40.92],[9.81,-40.92,-60.34]]){
   for(let n=0;n<2;n++)wire(x,5.7-.28*n,z,x,5.7-.28*n,z1,.79+n*.427)
 }
 function fence(x,z,d){
  const n=Math.ceil(d/2.48)
  for(let j=0;j<=n;j++){
   const a=z-j*d/n
   cyl(x,1.371,a,.087,2.742,iron)
   beam(x,2.64,a,x-.48,3.059,a,.064,iron)
   if(j===n)break
   for(let b of [.248,2.49,2.75,2.94])beam(x-max(0,b-2.64),b,a,x-max(0,b-2.64),b,a-d/n,.037,iron)
   for(let k=0;k<5;k++){
    const f=d/n/5
    for(let s of [-1,1])beam(x,.248,a-f*(s>0?k:k+1),x,2.49,a-f*(s>0?k+1:k),.019,iron,'flat',true)
   }
  }
 }
 fence(-10.27,-12.3,10.98);fence(10.27,-23.45,11.2);fence(-10.27,-69.3,10.58)
 // Steel-framed lookout; its working searchlight scans the entrance.
 function lookout(x,z){
  block(x,z,3.4,3.4,.469,0x8b8278)
  solid(x,z,3.13,3.13,8.68)
  for(let s of [-1,1])for(let k of [-1,1]){
   let a=x+s*1.391,b=z+k*1.391
   box(a,2.47,b,.254,4.576,.254,navy)
   beam(a,.46,b,x-1.391*s,4.768,b,.163,iron,'steel',true)
   beam(a,.46,b,a,4.768,z-1.391*k,.163,iron,'steel',true)
   box(a,5.92,b,.136,2.26,.136,black)
  }
  box(x,4.761,z,4.43,.265,4.43,navy)
  box(x,5.257,z,3.146,.783,3.146,cream,'steel')
  box(x,6.193,z,3.087,1.088,3.087,0xb18754,'glass')
  for(let i=-2;i<=2;i++){
   box(x+i*.734,6.153,z+1.581,.092,1.263,.107,navy)
   box(x-1.581,6.153,z+i*.734,.107,1.263,.092,navy)
   box(x+i*.95,5.33,z+2.105,.061,.985,.061,iron)
   box(x-2.105,5.33,z+i*.95,.061,.985,.061,iron)
  }
  for(let y of [5.33,5.785]){
    box(x,y,z+2.105,4.26,.061,.061,yellow)
    box(x-2.105,y,z,.061,.061,4.26,yellow)
  }
  box(x,6.876,z,4.163,.237,4.163,red,'steel')
  cyl(x+.268,8.37,z,.098,3.17,iron)
  glow(x+.268,9.978,z,1.753,0xff3c20)
  for(let y=5;y>.52;y-=.326)box(x-1.997,y,z,.087,.041,.71,iron)
  for(let k of [-1,1])box(x-1.997,2.631,z+.341*k,.075,4.797,.075,iron)
  sign(x,4.249,z+1.555,3.39,.794,'SAHİL GÜVENLİK','#153748','#f2eee2')
  box(x,4.25,z+1.539,3.443,.852,.023,navy)
  stripe(x,2.071,z+1.493,3.323,.39)
  cyl(x-1.5,7.227,z+1.47,.19,.724,tar)
  cyl(x-1.5,7.58,z+1.47,.622,.751,navy,pi*.5)
  cyl(x-1.5,7.58,z+1.853,.535,.061,0xffedb1,pi*.5,0,'on')
  glow(x-1.5,7.58,z+1.945,3.53,0xffcf8c,.78)
  return shaft(scene,x-1.5,7.58,z+1.879,24,3.61,0xffd39c,.321)
 }
 const lookoutRay=lookout(7.334,-6.9)
 function shed(x,z,w,d,word,roof){
  block(x,z,w,d,3.75,0xbbb3a4)
  box(x,.617,z,w+.087,1.24,d+.087,navy,'steel')
  box(x,3.714,z,w+.486,.223,d+.621,roof,'steel')
  for(let s of [-1,1]){
   box(x+s*w*.25,4.268,z,w*.57,.19,d+.5,roof,'steel',0,0,-s*.337)
   box(x+w*.47*s,1.78,z+d*.5,.175,3.56,.212,iron)
   box(x+s*w*.5,2.122,z,.105,1.463,d*.74,tar)
   for(let i=-2;i<=2;i++){
    box(x+s*(w*.5+.064),2.122,z+i*d*.14,.061,1.172,d*.121,i===-1?0xfab472:0x315461,i===-1?'on':'glass')
   }
  }
  box(x,1.461,z+d*.5+.043,w*.79,2.91,.146,tar)
  box(x,1.414,z+d*.5+.12,w*.741,2.755,.092,0xa6aeab,'shutter')
  box(x,3.259,z+d*.5+.133,w*.861,.654,.141,navy)
  sign(x,3.259,z+d*.5+.212,w*.834,.611,word,'#153444','#ffe2ae',0,true)
  box(x,2.933,z+d*.5+.648,w*.942,.134,1.421,roof,'steel',0,.104)
  for(let s of [-1,1])beam(x+w*.383*s,2.067,z+d*.5,x+w*.383*s,2.8,z+d*.5+1.223,.082,iron)
  lamp(x,2.64,z+d*.5+1,0xffc173,29,7)
 }
 shed(-7.26,-14.05,5.56,5.413,'AKARYAKIT   •   04',rust)
 shed(-7.63,-64.47,4.729,7.22,'KIYI İSTASYONU',navy)
 function drum(x,z,c,fire=false){
  solid(x,z,.711,.711,1);shadow(x,z,1.46,1.46)
  cyl(x,.49,z,.707,.98,c,0,0,'plain')
  for(let y of [.028,.355,.627,.967])cyl(x,y,z,.737,.046,iron)
  cyl(x,.475,z,.718,.192,cream,0,0,'plain')
  cyl(x,.993,z,.645,.02,fire?tar:c)
  if(fire)flames(x,1,z)
 }
 for(let [x,z,c,f] of [[-6.5,-9.61,rust],[-7.38,-9.67,navy],[-6.9,-8.75,red],[5.51,-15.69,red,1],[-4.78,-28.12,iron,1],[7.52,-29.92,iron],[8.22,-28.97,navy],[-7.96,-51.27,red],[7.64,-57,navy],[8.46,-56.8,red],[-6.686,-71.33,red,1],[-6.68,-78.16,navy]])drum(x,z,c,f)
 jersey(3.868,-2.63,4.11);jersey(-3.73,-18.92,4.36,red);jersey(4.426,-21.29,3.67)
 jersey(-3.353,-30.322,4.53,red);jersey(4.803,-54.04,4.99)
 jersey(-2.587,-66.431,3.412);jersey(-4.21,-76.09,3.72,red);jersey(2.937,-82.45,4.274)


 // Jerrycan on a timber cradle, separate so the pickup is visible in the world.
 block(-5,-9.048,1.43,1.126,.729,0x8f6c4c,'steel')
 for(let s of [-1,1])box(-5+s*.592,.389,-9.048,.092,.766,1.162,iron)
 sign(-5,.402,-8.472,1.04,.362,'YAKIT','#69301c','#fff4c4',0,true)
 const can=child(scene,new T.Group(),-5,.733,-8.814)
 const canMat=new T.MeshPhongMaterial({color:red,specular:0xffca95})
 const canEdge=new T.MeshPhongMaterial({color:orange}),canLid=new T.MeshPhongMaterial({color:black})
 function cb(x,y,z,w,h,d,m=canMat,rot=0){
  const k=child(can,new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z)
  k.rotation.z=rot;k.castShadow=true
 }
 cb(0,.354,0,.52,.663,.289)
 for(let s of [-1,1]){
  cb(0,.377,s*.145,.041,.537,.023,canEdge,.76*s)
  cb(.014+.149*s,.715,0,.034,.169,.225,canMat,s*.28)
 }
 cb(0,.032,0,.547,.064,.319,canLid);cb(0,.635,0,.538,.091,.298)
 cb(.03,.803,0,.344,.056,.223);cb(-.219,.721,0,.138,.114,.146,canLid,.226)
 const canGlow=glow(-5,1.185,-8.53,1.771,0xffbb4a,.492)
 lamp(-5,1.728,-8.05,0xffbd4c,13,6)
 // Emergency diesel and the old pumping hut.
 shed(7.507,-32.251,4.17,3.325,'GÜÇ MERKEZİ',0x5f5e53)
 block(4.8,-29.572,2.808,1.643,1.664,0xc68124,'steel')
 box(4.8,1.73,-29.572,2.984,.164,1.757,navy)
 for(let s of [-1,1])box(4.8+s*1.31,.872,-29.566,.166,1.709,1.774,black)
 box(4.8,.87,-28.721,2.286,1.174,.104,tar)
 box(4.32,.792,-28.645,1.16,.777,.085,0x555c5e,'shutter')
 sign(4.795,1.493,-28.63,1.974,.332,'YEDEK JENERATÖR','#3d3224','#ffd689',0,true)
 box(5.396,.841,-28.634,.796,.934,.094,iron)
 box(5.396,1.093,-28.577,.615,.296,.065,tar)
 for(let j=0;j<4;j++)cyl(5.152+j*.159,.669,-28.558,.098,.071,j===1?red:cream,pi*.5)
 const motorGlow=glow(5.414,1.092,-28.505,.971,0xff541b,.76)
 for(let s of [-1,1]){
   cyl(4.8+s*.951,2.038,-29.768,.211,.623,iron)
   cyl(4.8+s*.951,2.44,-29.768,.28,.672,tar)
   cyl(4.8+s*.951,2.867,-29.768,.136,.366,rust)
 }
 stripe(4.8,.208,-28.678,2.306,.166)
 lamp(4.877,2.242,-28.228,0xffb456,18,6)
 gate(-35.5,7.4,4.34,'01   /   KIYI TESİSİ')
 // Runoff zone reserved for the breakwater encounter.
 for(let s of [-1,1]){
  for(let z of [-38.656,-47.566]){
    let x=s*9.029
    block(x,z,1.67,1.566,1.433,0x89684b,'steel')
    for(let k of [-1,1]){
     box(x+.665*k,.729,z,.137,1.47,1.652,iron)
     beam(x+.631*k,.141,z+.801,x-.631*k,1.315,z+.801,.115,0x65513a,'plain',true)
    }
  }
  for(let z=-39;z>-48;z-=1.104)plate(7.45*s,z,1.113,.394,yellow,.016,-s*.74)
 }
 // Coast radio mast, service cage and cabinet.
 const mx=-5.6,mz=-51.985
 block(mx,mz,2.729,2.587,.731,0x9b9889)
 solid(mx,mz,2.474,2.35,12)
 for(let k=0;k<9;k++){
  let y=.698+1.624*k,r=1.13-k*.092,r1=r-.092,cc=k%2?cream:red
  for(let i=0;i<4;i++){
    let ang=TAU*(i+.5)/4,a=mx+r*cos(ang),b=mz+r*sin(ang),c=mx+r1*cos(ang),d=mz+r1*sin(ang)
    beam(a,y,b,c,y+1.624,d,.148,cc)
    beam(a,y,b,mx-r*sin(ang),y,mz+r*cos(ang),.134,cc)
    beam(a,y,b,mx-r1*sin(ang),y+1.624,mz+r1*cos(ang),.089,cc)
  }
 }
 cyl(mx,16.1,mz,.089,5.873,iron)
 for(let j=0;j<3;j++)box(mx,15.02+j*.611,mz,2.473-j*.326,.068,.106,cream)
 const aerial=glow(mx,19.02,mz,2.197,0xff3612,.8)
 for(let j=0;j<2;j++){
  const x=mx-.768,y=8.22+j*3.765,z=mz+.774
  cyl(x,y,z,1.571,.26,cream,pi*.5);cyl(x,y,z+.169,1.286,.15,0x8899a1,pi*.5)
  for(let s of [-1,1])beam(x+s*.496,y,z+.21,x,y,z+.994,.071,iron)
  cyl(x,y,z+.964,.235,.272,black,pi*.5)
 }
 wire(mx,11.13,mz,-9.98,2.9,-69.5,1.45)
 wire(mx,7.865,mz,9.762,5.672,-60.4,1.83)
 block(mx,-50.49,2.36,.86,1.74,navy,'steel')
 box(mx,1.269,-50.032,2.21,.793,.103,black)
 box(mx-.414,1.284,-49.964,.967,.526,.055,0x307b79,'glass')
 for(let j=0;j<17;j++)box(mx-.818+.051*j,1.284,-49.926,.021,rr(.06,.421),.021,0xb7ffdd,'on')
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(mx+.253+i*.172,1.084+j*.161,-49.937,.117,.095,.102,j===2?cream:iron)
 sign(mx,.604,-50.042,1.871,.431,'DENİZ TELSİZİ','#113e47','#aafbec',0,true)
 glow(mx-.41,1.27,-49.9,2.042,0x60ffdc,.47)
 lamp(mx,2.201,-49.45,0x69e4e3,17,8)

 // Fresnel lantern, maintenance gallery and painted lighthouse bands.
 const lx=6.6,lz=-75.5
 const shell=(bottom,top,y,h,c,mt='plaster',facets=32)=>{
   let g=new T.CylinderGeometry(top/bottom*.5,.5,1,facets).toNonIndexed()
   let uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*pi)
   stamp(g,lx,y+h/2,lz,bottom*2,h,bottom*2,c,mt)
 }
 for(let i=-3;i<=3;i++){
  const dz=i*.918
  solid(lx,lz+dz,2*Math.sqrt(3.44**2-dz*dz),.921,18.5)
 }
 shadow(lx,lz,10.44,10.24)
 shell(3.432,3.387,0,.643,0x7f7d76)
 shell(3.276,3.056,.643,2.978,cream)
 shell(3.07,3.05,3.621,.27,navy)
 for(let i=0;i<4;i++)shell(3.019-i*.212,3.019-(i+1)*.212,3.891+2.442*i,2.442,i%2===0?red:cream)
 shell(2.179,2.776,13.659,.531,cream)
 shell(2.831,2.831,14.19,.289,navy)
 shell(2.234,2.234,14.478,.297,red)
 shell(2.107,2.107,14.775,.389,navy)
 shell(2.221,2.221,17.518,.268,navy)
 shell(2.192,.311,17.786,1.372,0x845342,'steel',24)
 cyl(lx,19.588,lz,.24,1.181,brass)
 cyl(lx,20.674,lz,.063,1.841,iron)
 for(let i=0;i<24;i++){
  let a=i*TAU/24,b=(i+1)*TAU/24
  let x=lx+sin(a)*2.736,z=lz+cos(a)*2.736
  cyl(x,15.018,z,.068,1.13,navy)
  for(let h of [14.961,15.556])beam(x,h,z,lx+sin(b)*2.736,h,lz+cos(b)*2.736,.061,navy)
  if(i%2===0){
   cyl(lx+sin(a)*1.964,16.326,lz+cos(a)*1.964,.111,2.39,navy)
   beam(lx+sin(a)*1.964,17.493,lz+cos(a)*1.964,lx+sin(b+TAU/24)*1.964,15.173,lz+cos(b+TAU/24)*1.964,.039,brass)
   beam(lx+sin(a)*2.194,17.838,lz+cos(a)*2.194,lx,19.319,lz,.081,brass)
  }
 }
 for(let j=0;j<3;j++){
  const y=5.121+j*3.126,a=-.767+j*.39,r=2.961-j*.274
  const face=(R,y,w,h,c)=>box(lx+sin(a)*R,y,lz+cos(a)*R,w,h,.163,c,'plain',a)
  face(r,y,.851,1.248,navy);face(r+.044,y,.633,.993,j===2?0xf6ba72:0x4c707b)
  face(r+.073,y,.065,1.128,navy);face(r+.074,y,.782,.086,navy)
  face(r+.054,y-.656,1.024,.115,cream)
 }
 box(lx,1.769,-72.216,2.284,3.576,.58,navy)
 solid(lx,-72.108,2.325,.962,3.73)
 box(lx,1.363,-71.916,1.976,2.743,.124,0x747d76,'steel')
 box(lx,3.067,-71.864,2.156,.665,.16,red)
 sign(lx,3.066,-71.776,2.097,.616,['KUZEY BURNU','1938'],'#753323','#ffecd2')
 box(lx,1.417,-71.772,1.264,1.433,.285,0xe2b346)
 box(lx,1.447,-71.608,1.042,1.144,.066,navy)
 sign(lx,1.823,-71.568,.92,.246,'FENER','#363729','#ffea98',0,true)
 cyl(lx,1.343,-71.555,.456,.116,brass,pi*.5)
 cyl(lx,1.343,-71.487,.363,.113,red,pi*.5)
 for(let s of [-1,1]){
  cyl(lx+s*.875,1.665,-71.783,.071,2.164,iron)
  cyl(lx+s*.391,1.079,-71.541,.104,.061,0xffd673,pi*.5,0,'on')
 }
 box(lx,2.665,-71.72,1.117,.113,.423,black)
 box(lx,2.591,-71.711,.874,.061,.365,0xffedb2,'on')
 lamp(lx,2.36,-71.167,0xffac49,16,7)
 const lens=child(scene,new T.Mesh(new T.CylinderGeometry(1.086,1.086,1.948,20),new T.MeshPhongMaterial({color:0x4a6061,specular:0xffe7b5,shininess:71})),lx,16.34,lz)
 for(let k=-4;k<=4;k++)cyl(lx,16.34+.213*k,lz,2.231,.058,brass)
 const sweep=shaft(scene,lx,16.34,lz,54,5.026,0xffedbd,.83)
 const sweepBack=shaft(scene,lx,16.34,lz,42,4.26,0xffdd95,.51)
 const light=glow(lx,16.34,lz,13.12,0xffde83,.962)
 const signal=glow(lx,21.647,lz,2.21,0xff4821,.77)
 const halo=glow(lx,16.34,lz,6.582,0xfff1ce,1)
 gate(-87.5,7.4,4.327,'02   /   UÇUŞ SAHASI')


 const fly=aircraft(api)
 for(let [x,z,m] of [[-2.73,1.75,0],[5,-13,1],[1,-27,0],[-3,-32,1],[5.5,-48,0],[2.2,-55.8,1],[-3.37,-62.27,0],[3.9,-70,0],[2.55,-70,1],[-2.94,-85,1]])lootBox(x,z,m)
 for(let j=0;j<48;j++){
 let a=j*pi/24
 plate(5.5*cos(a),-103+5.5*sin(a),.24,.715,cream,.023,-a)
 if(j%4===0){
 let x=6.24*cos(a),z=-103+6.24*sin(a)
 cyl(x,.068,z,.245,.122,navy)
 cyl(x,.149,z,.146,.082,0x76ffd4,0,0,'on')
 glow(x,.188,z,1.72,0x87ffcc,.8)
 }}
 for(let s of [-1,1])plate(s*1.44,-103,.69,5.81,cream,.018)
 plate(0,-103,2.8,.69,cream,.018)
 for(let s of [-1,1]){
 for(let z=-90;z>-100;z-=2)plate(s*1.4,z,.171,1.34,yellow,.023)
 for(let j=0;j<4;j++){let z=-91-j*2
 box(8*s,.52,z,1.87,1,.94,0x535c47,'steel')
 for(let u of [-1,1])box(8*s+u*.613,.52,z,.08,1.06,.98,iron)}
 }
 // Rescue cutter at the foot of the north cape
 const boat=new T.Group();scene.add(boat)
 const hull=(x,y,z,w,h,d,color,emit=false)=>{
 let o=new T.Mesh(new T.BoxGeometry(w,h,d),emit?new T.MeshBasicMaterial({color}):new T.MeshPhongMaterial({color}));boat.add(o);o.position.set(x,y,z);return o}
 hull(0,-.11,0,3.31,1.22,9.3,navy);hull(0,.53,0,3.51,.36,9.44,orange)
 hull(0,1.29,0,2.64,1.54,4.5,cream)
 hull(0,1.61,0,2.7,.59,4.57,0xff9e51,true)
 hull(0,2.1,0,2.96,.19,4.81,navy);hull(0,3.61,0,.12,3,.12,iron)
 hull(0,5.14,0,.19,.2,.19,0xff4820,true)
 for(let z=-2;z<2.4;z++)hull(0,1.61,z,2.76,.63,.093,iron)
 return (t,dt,gates)=>{
 const g=gates[1],lit=!!g.lit
 fly(t,dt,g)
 can.visible=canGlow.visible=!gates[0].fuel
 motorGlow.material.color.setHex(gates[0].open?0x25ffa0:0xff3310)
 lookoutRay.rotation.set(.49,-.62+.44*sin(t*.41),0,'YXZ')
 aerial.visible=signal.visible=sin(t*4)>.17
 light.visible=sweep.visible=sweepBack.visible=halo.visible=lit
 lens.material.emissive.setHex(lit?0xffc977:0x080b0d)
 sweep.rotation.set(.093,t*.88,0,'YXZ');sweepBack.rotation.set(.093,t*.88+pi,0,'YXZ')
 boat.visible=lit;boat.position.set(22,-.97+.12*sin(1.2*t),-83+4*cos(.09*t));boat.rotation.set(.027*cos(t),.21,.033*sin(t))
 }
}
