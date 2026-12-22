import * as T from 'three'

// A sheet in the wind and a second sheet at right angles. Both are anchored
// in world space so that they also appear correctly in the puddle reflection.
export function burning(scene,x,y,z,small){
 const clock={value:0}
 const mat=new T.ShaderMaterial({
  uniforms:{clock},side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;
   void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float clock;
   varying vec2 p;
   float hash(vec2 f){
    vec3 r=fract(f.xyx*vec3(.1047,.1932,.1134));
    r+=dot(r,r.yzx+17.31);
    return fract((r.x+r.y)*r.z);
   }
   float noise(vec2 v){
    vec2 ip=floor(v),f=fract(v);f=f*f*(3.-2.*f);
    return mix(mix(hash(ip),hash(ip+vec2(1,0)),f.x),mix(hash(ip+vec2(0,1)),hash(ip+1.),f.x),f.y);
   }
   void main(){
    vec2 uv=vec2(2.*p.x-1.,p.y);
    float t=clock;
    vec2 w=vec2(uv.x*3.7,uv.y*4.5-3.7*t);
    uv.x+=uv.y*(noise(w*.47+t*.31)-.68)*.78;
    float flame=noise(w+noise(1.9*w+t*.2)*.76)*.56+.29*noise(2.4*w)+.15*noise(5.7*w-t);
    float a=(1.-abs(uv.x))*(1.-uv.y)*.8+flame*.69-.45;
    float k=smoothstep(.0,.1,uv.y)*(1.-smoothstep(.48,1.,abs(2.*p.x-1.)))*(1.-smoothstep(.72,1.,p.y));
    float hot=smoothstep(.16,.57,a);
    vec3 heat=mix(vec3(1.9,.135,.003),vec3(4.9,2.7,.31),hot);
    gl_FragColor=vec4(heat,k*smoothstep(.128,.186,a)*(.26+hot*.5));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const root=new T.Group(),shape=new T.PlaneGeometry(2.5,2.57)
 scene.add(root);root.position.set(x,y,z)
 if(small)root.scale.setScalar(.65)
 for(let a of [0,1.57]){
 const face=new T.Mesh(shape,mat);face.position.y=1.016;face.rotation.y=a;root.add(face)
 }
 const geo=new T.BufferGeometry(),points=[]
 for(let i=0;i<58;i++)points.push(i*.382,i*1.594,i*.943)
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const sparks=new T.Points(geo,new T.ShaderMaterial({uniforms:{clock},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
 vertexShader:`uniform float clock;varying float glow;
 void main(){
 float k=fract(clock*(.34+fract(position.x)*.23)+position.z);
 vec3 d=vec3(.7*sin(position.y*12.+clock*2.2)+k*k,3.9*k,.58*cos(position.x+4.*k));
 vec4 pos=modelViewMatrix*vec4(d,1.);
 gl_Position=projectionMatrix*pos;gl_PointSize=clamp(27./max(1.,-pos.z),1.,5.);
 glow=(1.-k)*(.74+.26*sin(clock*9.+position.y));
 }`,
 fragmentShader:`varying float glow;void main(){
 gl_FragColor=vec4(2.7,.65,.12,glow*(1.-smoothstep(.11,.49,length(gl_PointCoord-.5))));
 }`
 }))
 sparks.frustumCulled=false;root.add(sparks)
 return (t,visible)=>{root.visible=visible;clock.value=t+x}
}

// Integrate illuminated mist over the portion of each camera ray in front
// of the nearest surface, so a passing character occludes the shaft.
export const mistShader=`
 uniform mat3 cameraBasis;
 uniform vec2 tangent;
 uniform vec3 beamPos[5],beamTint[5];
 vec3 shafts(float z){
 vec3 r=cameraBasis*vec3((v*2.-1.)*tangent,-1.);
 float extent=length(r)*z;r=normalize(r);
 vec3 fog=vec3(0.);
 for(int i=0;i<5;i++){
 vec3 l=beamPos[i];
 float t=dot(l.xz,r.xz)/max(.08,dot(r.xz,r.xz));
 float h=l.y-r.y*t;
 if(t<-.9||t>extent+4.||h<-.7||h>10.)continue;
 float radius=clamp(.22+.57*h,.08,4.6);
 vec2 offset=t*r.xz-l.xz;
 float d=dot(offset,offset)/(radius*radius);
 float through=smoothstep(-radius,radius,extent-t)*smoothstep(-radius,radius,t);
 float power=through*(1.-smoothstep(.02,1.12,d))*smoothstep(-.13,.31,h)*(1.-smoothstep(4.,8.5,h));
 fog+=beamTint[i]*power/(1.+.81*h);
 }
 return fog;
 }`
export function lightUniforms(){
 const list=()=>Array.from({length:5},()=>new T.Vector3())
 return {cameraBasis:new T.Matrix3(),tangent:new T.Vector2(),beamPos:list(),beamTint:list()}
}
const tint=new T.Color()
export function lightMist(scene,cam,u){
 u.cameraBasis.value.setFromMatrix4(cam.matrixWorld)
 const proj=cam.projectionMatrix.elements
 u.tangent.value.set(1/proj[0],1/proj[5])
 let n=0
 for(const lamp of scene.userData.lamps||[]){
 if(lamp.y<3.1||lamp.v<40||lamp.mode==='fire')continue
 let l=u.beamPos.value[n].set(lamp.x,lamp.y+.24,lamp.z).sub(cam.position)
 let dist=l.length()
 if(dist>44)continue
 tint.setHex(lamp.col).multiplyScalar(.00142*lamp.v*(1-T.MathUtils.smoothstep(dist,9,44)))
 u.beamTint.value[n].set(tint.r,tint.g,tint.b)
 if(++n===5)break
 }
 for(;n<5;n++)u.beamTint.value[n].setScalar(0)
}
