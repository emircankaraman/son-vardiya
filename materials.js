import * as T from 'three'

// The three scans share UVs. ARM packs ambient occlusion, roughness and metalness.
const scans={
 asphalt:['asphalt_02',.65,.46,0,[3.38,3.44,3.65]],
 brick:['red_brick_03',.63,1,0,[1.79,1.83,1.88]],
 plaster:['concrete_wall_007',1.28,.94,0,[1.48,1.66,2.33]],
 steel:['rusty_metal_04',.83,.84,.77,[2.37,2.63,3.24]]
}
const images={}
export async function prepareSurfaces(){
 const sources=globalThis.sonMedia?.surfaces||{}
 await Promise.all(Object.entries(sources).map(async ([key,src])=>{
 const img=new Image()
 img.src=src
 try{await img.decode();images[key]=img}
 catch{console.warn('Yüzey yüklenemedi',key)}
 }))
}
export function surface(kind){
 if(!scans[kind])return
 const [name,strength,roughness,metalness,tint]=scans[kind]
 const load=type=>{
 const img=images[name+'-'+type]
 if(!img)return
 const t=new T.Texture(img)
 t.colorSpace=type==='Diffuse'?T.SRGBColorSpace:T.NoColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 t.needsUpdate=true
 return t
 }
 const map=load('Diffuse'),normalMap=load('nor_gl'),packed=load('arm')
 if(!map||!normalMap||!packed)return
 const material=new T.MeshStandardMaterial({
  vertexColors:true,map,normalMap,normalScale:new T.Vector2(strength,strength),
  roughnessMap:packed,roughness,metalnessMap:metalness?packed:null,metalness,
  aoMap:packed,aoMapIntensity:.6
 })
 material.color.setRGB(...tint)
 return material
}

// A low resolution, linear HDR dome for the specular and indirect light lobes.
// Tall windows at night, fluorescent strips inside, the eastern sky at sunrise.
export function bounceLight(chapter){
 const W=256,H=128,pixels=new Uint16Array(W*H*4)
 const half=T.DataUtils.toHalfFloat
 const indoor=chapter===1||chapter===2,dawn=chapter===3
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++){
 const a=(x+.5)/W,b=(y+.5)/H
 const h=Math.sin(Math.PI*(b-.5)),w=Math.sqrt(1-h*h)
 const dx=w*Math.cos((a-.5)*Math.PI*2),dz=w*Math.sin((a-.5)*Math.PI*2)
 let blue=.018,amber=.008
 if(indoor){
 blue+=.024*Math.max(0,h)
 if(h>.48&&Math.abs(Math.abs(dx/h)-.66)<.072&&Math.abs(dz/h)<1.78)blue+=2.5
 if(h>.09&&h<.23&&Math.cos(a*24*Math.PI)>.48)amber+=.31
 }else if(dawn){
 blue+=.27*Math.max(0,h)
 amber+=.15*Math.exp(-6*Math.abs(h))+.056
 const dot=-.41*dx+.34*h-.847*dz
 amber+=1.3*Math.pow(Math.max(0,dot),12)+14*Math.pow(Math.max(0,dot),310)
 }else{
 blue+=.14*Math.max(0,h)+.062*Math.exp(-10*Math.abs(h))
 if(h>0&&h<.66&&Math.abs(dx)>.5){
 blue*=.57
 if(Math.cos(a*Math.PI*68)>.53&&Math.cos(b*38*Math.PI)>.16)amber+=.54
 }
 if(h>.16&&h<.21&&Math.abs(dx)<.28)blue+=1.6
 }
 pixels[i++]=half(.48*blue+amber)
 pixels[i++]=half(.8*blue+.51*amber)
 pixels[i++]=half(blue+.23*amber)
 pixels[i++]=half(1)
 }
 let t=new T.DataTexture(pixels,W,H,T.RGBAFormat,T.HalfFloatType)
 t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true
 return t
}
