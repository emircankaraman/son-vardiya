import * as T from 'three'

// The navigation hit boxes are approximate. Only paint the mark if a solid
// rendered surface sits near the simulated hit, never on a future moving gate.
export function createImpacts(scene,world,audio){
  const excluded=new Set([...world.gates.map(g=>g.o),...world.loot.map(l=>l.o)])
  const solids=scene.children.filter(o=>o.isMesh&&!excluded.has(o)&&
    (o.material.isMeshStandardMaterial||o.material.isMeshPhongMaterial)&&
    !o.material.transparent&&o.matrixAutoUpdate===false)
  const ray=new T.Raycaster(),normal=new T.Vector3(),rotation=new T.Matrix3()
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d')
  ctx.translate(64,64)
  for(let i=0;i<46;i++){
    const a=i*2.39996,r=28+Math.sin(i*23.1)*17
    ctx.fillStyle=i%4?'#21190ed5':'#ccbda899'
    ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r,1+i%4,1+i%5)
  }
  for(const [size,color] of [[32,'#292722aa'],[27,'#d4c6b1ce'],[23,'#493e34'],[18,'#0c0906']]){
    ctx.fillStyle=color;ctx.beginPath()
    for(let i=0;i<19;i++){
      const a=i*2*Math.PI/19,r=size*(1+.2*Math.sin(i*56.84))
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r+size*.07)
    }
    ctx.closePath();ctx.fill()
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const markMaterial=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1})
  const marks=new T.InstancedMesh(new T.PlaneGeometry(1,1),markMaterial,74)
  marks.count=0;marks.frustumCulled=false;marks.renderOrder=1;scene.add(marks)
  const axis=new T.Vector3(0,0,1),transform=new T.Object3D()
  let next=0
  const dust=Array.from({length:12},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({map:world.glowMap,transparent:true,depthWrite:false,color:0xcbbaa2}))
    sprite.visible=false;scene.add(sprite)
    return {sprite,v:new T.Vector3(),age:1}
  })
  function hit(origin,dir,point,dist,loud){
    if(loud&&dist<36)audio.play('impact',0,.4/(1+dist*.05))
    if(dist>27||dist<.14)return
    const cloud=dust.shift();dust.push(cloud)
    cloud.age=0;cloud.sprite.visible=true
    cloud.sprite.position.copy(point).addScaledVector(dir,-.08)
    cloud.v.copy(dir).multiplyScalar(-.39);cloud.v.y+=.46
    if(!loud)return
    ray.set(origin,dir);ray.near=Math.max(.08,dist-.48);ray.far=dist+.53
    const hit=ray.intersectObjects(solids,false)[0]
    if(!hit?.face)return
    normal.copy(hit.face.normal).applyMatrix3(rotation.getNormalMatrix(hit.object.matrixWorld)).normalize()
    transform.position.copy(hit.point).addScaledVector(normal,.006)
    transform.quaternion.setFromUnitVectors(axis,normal)
    transform.rotateZ(next*2.397)
    transform.scale.setScalar(.13+.01*(next%4));transform.updateMatrix()
    marks.setMatrixAt(next,transform.matrix)
    marks.count=Math.min(marks.count+1,marks.instanceMatrix.count)
    next=(next+1)%marks.instanceMatrix.count
    marks.instanceMatrix.needsUpdate=true
  }
  function tick(dt){
    for(const puff of dust)if(puff.sprite.visible){
      puff.age+=dt
      if(puff.age>.33){puff.sprite.visible=false;continue}
      puff.sprite.position.addScaledVector(puff.v,dt)
      puff.sprite.scale.setScalar(.24+1.96*puff.age)
      puff.sprite.material.opacity=.49*(1-puff.age/.33)**2
    }
  }
  function reset(){
    marks.count=next=0
    for(const puff of dust)puff.sprite.visible=false
  }
  return {hit,tick,reset}
}
