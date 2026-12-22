import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V=T.Vector3, PI=Math.PI, H=PI*.5, mix=T.MathUtils.lerp;
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const gunmetal=0x434c4f, phosphate=0x292f33, black=0x121617, rubber=0x202728, steel=0x788187, olive=0x636254, tape=0xe09c34, glove=0x514e43, suede=0x71654e;
const zAxis=new V(0,0,1), yAxis=new V(0,1,0), zero=new V(), unit=new V(1,1,1);
function attach(parent,child,x=0,y=0,z=0){
  parent.add(child);child.position.set(x,y,z);return child;
}
function group(parent,...xyz){return attach(parent,new T.Group(),...xyz)}

// The modeling scale is millimeters. Each rigid material layer becomes one draw call.
class Layer{
  constructor(parent,material){
    this.parent=parent;this.material=material;this.p=[];this.n=[];this.c=[];this.uv=[];this.idx=[];this.edge=[];
  }
  add(g,hex,v,q,scale=unit,bevel=false){
    const color=new T.Color(hex);
    const first=this.p.length/3;
    const point=new V(),n=new V(), nm=new T.Matrix3().getNormalMatrix(new T.Matrix4().compose(zero,q,scale));
    const {position,normal,weave,occlusion}=g.attributes;
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).multiply(scale);
      n.fromBufferAttribute(normal,i);
      const u=weave?weave.getX(i):(point.z+point.x*.74-point.y*.07+v.z+v.x*.74)/175;
      const t=weave?weave.getY(i):(point.y+point.x*.78+v.y+v.x*.78)/175;
      const polished=bevel && Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z))<.93;
      const gain=(1+.12*n.y)*(polished?1.16:1)*(occlusion?occlusion.getX(i):1);
      const shine=polished?.007:0;
      if(this.material.userData.worn)this.edge.push(polished?1:0);
      this.c.push(color.r*gain+shine,color.g*gain+shine,color.b*gain+shine);
      this.uv.push(u,t);
      point.applyQuaternion(q).add(v);
      n.applyMatrix3(nm).normalize();
      this.p.push(point.x,point.y,point.z);
      this.n.push(n.x,n.y,n.z);
    }
    if(g.index)for(const i of g.index.array)this.idx.push(i+first);
    else for(let i=0;i<position.count;i++)this.idx.push(i+first);
    g.dispose();
  }
  box(c,x,y,z,w,h,d,b=0,rx=0,ry=0,rz=0){
    const detail=b>=8&&d>=90?2:1;
    this.add(b?new RoundedBoxGeometry(w,h,d,detail,b):new T.BoxGeometry(w,h,d),c,new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),unit,!!b);
  }
  ell(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    this.add(new T.SphereGeometry(1,12,8),c,new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(w,h,d));
  }
  tube(c,x,y,z,r,len,n=16,axis='z',r2=r){
    const q=new T.Quaternion();
    if(axis==='z')q.setFromAxisAngle(new V(1,0,0),H);
    else if(axis==='x')q.setFromAxisAngle(zAxis,-H);
    this.add(new T.CylinderGeometry(r,r2,len,n),c,new V(x,y,z),q);
  }
  rod(c,a,b,r1,r2=r1,n=10){
    const a1=new V(...a), b1=new V(...b),axis=b1.clone().sub(a1);
    this.add(new T.CylinderGeometry(r2,r1,axis.length(),n),c,a1.add(b1).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(yAxis,axis.normalize()));
  }
  ring(c,x,y,z,r,b,rx=0,ry=0,rz=0){
    this.add(new T.TorusGeometry(r,b,8,24),c,new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
  }
  done(){
    if(!this.p.length)return;
    const g=new T.BufferGeometry();
    for(const [attr,arr,k] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]]){
      g.setAttribute(attr,new T.Float32BufferAttribute(arr,k));
    }
    if(this.edge.length)g.setAttribute('edgeWear',new T.Float32BufferAttribute(this.edge,1));
    g.setIndex(this.idx);
    const mesh=attach(this.parent,new T.Mesh(g,this.material));
    mesh.frustumCulled=false; return mesh;
  }
}
function texture(w,h,paint,wrap=false){
  const cn=document.createElement('canvas');cn.width=w;cn.height=h;
  paint(cn.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(cn);
  tex.colorSpace=T.SRGBColorSpace;
  if(wrap)tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;
  return tex;
}
function distress(fabric){
  let seed=71;
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const map=texture(512,512,(c,w,h)=>{
    const img=c.createImageData(w,h);
    const noise=Float32Array.from({length:65536},rng);
    const sample=(x,y,k)=>{
      x/=k;y/=k;
      const i=x|0,j=y|0;
      const n=512/k;
      const e=(a,b)=>noise[((a%n+253*(b%n))&65535)];
      return mix(mix(e(i,j),e(i+1,j),x-i),mix(e(i,j+1),e(i+1,j+1),x-i),y-j)-.5;
    }
    for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++){
      const cloth=fabric?((x+(y>>1))%4<2?17:-17)+(y%2?7:-7)+(x%24<2||y%24<2?12:0):0;
      const stain=sample(x,y,64)*.7+sample(x,y,16)*.5+sample(x,y,4)*.35;
      const v=219+stain*91+(rng()-.5)*(fabric?54:38)+cloth;
      const dirt=Math.max(0,-stain-.05);
      img.data[p++]=v+19*dirt;img.data[p++]=v;img.data[p++]=v-24*dirt;img.data[p++]=255;
    }
    c.putImageData(img,0,0);
    for(let i=0;i<(fabric?830:2600);i++){
      let a=rng()*PI,x=rng()*w,y=rng()*h,l=1+rng()**5*(fabric?16:70);
      if(!fabric&&i%3===0)a=rng()*.09;
      c.strokeStyle=rng()>.54?'#fff':'#211913';c.globalAlpha=.19+rng()*.67;
      c.lineWidth=.45+1.45*rng()**3;c.beginPath();c.moveTo(x,y);
      c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();
    }
  },true);
  // Normal XY, chipped finish and roughness share one mipmapped texture.
  const src=map.image.getContext('2d').getImageData(0,0,512,512).data;
  const data=new Uint8ClampedArray(src.length);
  const height=(x,y)=>src[4*((x&511)+512*(y&511))+1];
  const scale=fabric?.39:.18;
  for(let y=0,p=0;y<512;y++)for(let x=0;x<512;x++){
    const h=height(x,y);
    data[p++]=128+scale*(height(x-1,y)-height(x+1,y));
    data[p++]=128+scale*(height(x,y+1)-height(x,y-1));
    data[p++]=Math.max(0,(h-220)*6);
    data[p++]=Math.max(48,(fabric?210:116)+(215-h)*.97);
  }
  // A few raised beads of water on the blued surfaces.
  if(!fabric)for(let i=0;i<560;i++){
    const cx=rng()*512,cy=rng()*512,r=1.25+rng()**3*4.2;
    for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){
      const u=(x-cx)/r,v=(y-cy)/r;
      if(u*u+v*v>1)continue;
      const p=4*((x&511)+512*(y&511));
      data[p]=128+u*75;data[p+1]=128-v*75;data[p+2]=0;data[p+3]=58;
    }
  }
  const normalMap=new T.DataTexture(new Uint8Array(data.buffer),512,512);
  normalMap.flipY=true;
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
  normalMap.magFilter=T.LinearFilter;normalMap.minFilter=T.LinearMipmapLinearFilter;
  normalMap.generateMipmaps=true;normalMap.anisotropy=2;normalMap.needsUpdate=true;
  return {map,normalMap};
}
function surface(fabric,sky,wall){
  const m=new T.MeshStandardMaterial({...distress(fabric),vertexColors:true,metalness:fabric?.045:.61});
  m.userData.worn=!fabric;
  m.customProgramCacheKey=()=>fabric?'woven':'blued';
  m.onBeforeCompile=shader=>{
    shader.uniforms.skyTint={value:sky};
    shader.uniforms.wallTint={value:wall};
    if(!fabric)shader.vertexShader='attribute float edgeWear; varying float vEdge;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEdge = edgeWear;');
    // Analytical sky and storefront reflections in camera space follow the
    // chapter lighting without a second world render or dynamic cube map.
    shader.fragmentShader='uniform vec3 skyTint, wallTint;\n'+(fabric?'':'varying float vEdge;\n')+
      shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        vec4 detail = texture2D(normalMap, vNormalMapUv);
        vec2 slope = detail.xy * 2.0 - 1.0;
        normal = normalize(tbn * vec3(slope, 1.0));
        roughnessFactor = detail.a;
        ${fabric?'':`
          float polish = smoothstep(0.24,0.79,vEdge) * (0.055 + 0.8 * detail.b);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.48,.50,.51),polish);
          roughnessFactor = mix(roughnessFactor,.31,polish);
          metalnessFactor = mix(metalnessFactor,.9,polish);`}
      `).replace('#include <lights_fragment_maps>',`
        #include <lights_fragment_maps>
        vec3 ray = reflect(-geometryViewDir, geometryNormal);
        float sky = smoothstep(-.28,.65,ray.y);
        float strip = 1.0 - smoothstep(.0,.09+.4*material.roughness,abs(ray.y-.43-.16*ray.x));
        float windows = smoothstep(.44,.85,ray.x) * (1.0-smoothstep(.0,.48,abs(ray.y-.18)));
        radiance += (skyTint * (.085 + .28*sky + 1.3*strip) + wallTint * (.10 + 1.7*windows)) *
          (1.0 - .81 * material.roughness);
      `);
  };
  return m;
}
function stamp(parent,text,x,y,z,w,h,angle=-H,ink='#e7e2ca'){
  const t=texture(512,96,(c,W,L)=>{
    c.font='900 80px monospace';c.textBaseline='middle';c.textAlign='center';
    c.fillStyle=ink;c.fillText(text,W/2,L/2,W-6);
    for(let i=0;i<900;i++)c.clearRect(Math.random()*W,Math.random()*L,Math.random()*6,Math.random()*4);
  });
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.72});
  attach(parent,new T.Mesh(new T.PlaneGeometry(w,h),m),x,y,z).rotation.y=angle;
}
function bolt(m,x,y,z,r=5){
  m.tube(black,x,y,z,r+1.4,1.8,16,'x');
  m.tube(steel,x-1,y,z,r,2.2,12,'x');
  m.tube(black,x-2.4,y,z,r*.48,.8,6,'x');
}
function rail(m,z0,z1,y){
  m.box(phosphate,0,y,z0*.5+z1*.5,22,6,z1-z0,1);
  for(let z=z0+4;z<z1;z+=11)m.box(gunmetal,0,y+5,z,29,5.5,6.7,1.1);
}
// Thin, coated, non-magnifying glass. The projected reticle and the bezel
// move independently: lifting the stock up to the cheek reveals the emitter.
function sights(parent,m,d,front,back,shotgun){
  const y=shotgun?82:88, radius=shotgun?30:34;
  const base=y-radius-6, frame=group(parent,0,y,back);
  m.box(black,0,base-9,back-8,55,16,74,3);
  m.box(gunmetal,0,base-3,back-8,65,10,68,2.8);
  m.box(phosphate,0,base+2,back-4,72,9,58,2);
  m.box(black,0,base+2,back+25,55,6,6,1);
  for(const side of [-1,1]){
    m.box(phosphate,side*26,base-13,back-8,13,11,76,2);
    for(const offset of [-29,13])bolt(m,-34,base-9,back+offset,4);
    m.tube(steel,side*31,base+1,back+26,3.7,2.2,12);
    m.tube(black,side*31,base+1,back+27.3,2,1,6);
    // Low-profile folded forward sight.
    m.box(phosphate,side*11,23,front+11,7,10,52,2);
    m.tube(gunmetal,side*15,23,front-11,6.5,5,12,'x');
  }
  m.box(gunmetal,0,22,front-8,30,12,21,2);
  const shape=new T.Shape();
  if(shotgun){
    const r=radius+3;
    for(const z of [-19,-11,-4,3,11,17])m.ring(z===17?gunmetal:phosphate,0,y,back+z,r,4.5);
    m.ring(black,0,y,back+18,30.3,1.6);
    m.ring(steel,0,y,back+20,32.4,.58);
    shape.absarc(0,0,radius,0,2*PI);
    for(let i=0;i<32;i++){
      const a=i*PI/16;
      m.box(rubber,36*Math.sin(a),y+36*Math.cos(a),back,2.5,5,16,.8,0,0,-a);
    }
  }else{
    const path=[[-29,-28],[29,-28],[36,-19],[36,18],[25,29],[-25,29],[-36,18],[-36,-19]];
    for(let i=0;i<path.length;i++){
      const [x1,y1]=path[i],[x2,y2]=path[(i+1)%path.length];
      if(i===0)shape.moveTo(x1,y1);else shape.lineTo(x1,y1);
      const x=(x1+x2)*.5,h=(y1+y2)*.5,len=Math.hypot(x2-x1,y2-y1);
      const angle=Math.atan2(y2-y1,x2-x1);
      m.box(phosphate,x*1.08,y+h*1.08,back-2,len*1.13+2,6.5,35,2.2,0,0,angle);
      m.box(gunmetal,x*1.08,y+h*1.08,back+15,len*1.14+1,5.8,4,1,0,0,angle);
      m.box(black,x,y+h,back+12,len+2,2.5,7,.7,0,0,angle);
      m.box(0x577474,x*.985,y+h*.985,back+11,len,.7,2,0,0,0,angle);
    }
    m.box(phosphate,0,base+6,back,76,11,46,3);
    m.box(black,0,base+8,back+12,28,8,24,2);
    m.box(gunmetal,0,base+8,back+24,23,5,1,.6);
    m.box(black,0,base+8,back+24.6,14,2,1);
    stamp(parent,'S • 01',-39,base+6,back+1,28,7);
  }
  // Battery cap, detents, brightness dial and alignment tick.
  const knobY=y-11;
  m.tube(phosphate,40,knobY,back-1,12,10,20,'x');
  m.tube(black,44,knobY,back-1,13,8,20,'x');
  m.tube(steel,48,knobY,back-1,9,1.2,20,'x');
  for(let j=0;j<18;j++){
    const a=PI*j/9;
    m.box(gunmetal,45,knobY+13*Math.cos(a),back-1+13*Math.sin(a),7,2,2.2,.5,a);
  }
  d.box(0xf1a735,45,knobY,back+13,5,1.4,1);
  m.box(phosphate,-38,y-13,back,7,21,28,2);
  for(const s of [-1,1]){
    m.tube(rubber,-43,y-13,back+6*s,5.3,5,14,'x');
    d.box(0xada987,-45.6,y-13,back+6*s,.5,1.4,5);
    if(s>0)d.box(0xada987,-45.6,y-13,back+6*s,.5,5,1.4);
  }
  const coat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 at;
    void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 at;
    void main(){
      vec2 q=at/vec2(${shotgun?'30.,30.':'37.,30.'});
      float edge=smoothstep(.24,1.12,length(q));
      float glint=1.-smoothstep(0.,.44,abs(q.y-q.x*.48-.79));
      gl_FragColor=vec4(mix(vec3(.07,.34,.36),vec3(.57,.86,.97),glint),.04+.17*edge+.09*glint);
    }`
  });
  const glass=attach(frame,new T.Mesh(new T.ShapeGeometry(shape,30),coat),0,0,8);
  glass.renderOrder=1;
  const lens=texture(256,256,c=>{
    c.translate(128,128);
    const g=c.createRadialGradient(0,0,0,0,0,98);
    for(const [r,col] of [[0,'#ffecd4'],[.075,'#fff8bd'],[.12,'#ff3520'],[.17,'#fc160c'],[.2,'#ff190db0'],[.43,'#ff1a1150'],[1,'#ff150000']])g.addColorStop(r,col);
    c.fillStyle=g;c.fillRect(-128,-128,256,256);
    c.lineCap='round';c.lineWidth=7;c.strokeStyle='#ff3429e8';
    for(let i=0;i<4;i++){
      if(shotgun){
        c.beginPath();c.arc(0,0,109,.24,PI/2-.24);c.stroke();
      }else if(i!==3){
        c.beginPath();c.moveTo(61,0);c.lineTo(99,0);c.stroke();
      }
      c.rotate(H);
    }
  });
  const reticle=attach(frame,new T.Mesh(new T.PlaneGeometry(shotgun?27:18,shotgun?27:18),new T.MeshBasicMaterial({
    map:lens,transparent:true,depthWrite:false,toneMapped:false
  })),0,0,11);
  reticle.renderOrder=2;
  return {reticle,eye:y,opticalZ:back+11};
}
function lamp(m,d,z){
  m.box(rubber,-34,-3,z,22,24,70,3);
  m.tube(phosphate,-55,0,z,17,103,16);
  m.tube(gunmetal,-55,0,z-46,21,24,16,'z',23);
  m.tube(rubber,-55,0,z-60,22.8,10,24);
  for(let i=0;i<6;i++)m.tube(gunmetal,-55,0,z-25+i*5,18,2.5,16);
  for(let i=0;i<3;i++)m.tube(olive,-55,0,z+12+i*4,18.5,2,16);
  m.tube(black,-55,0,z+46,19,15);
  m.tube(gunmetal,-55,0,z+54,13,3);
  m.tube(rubber,-55,0,z+57,9,4);
  d.tube(0xbcffec,-55,12,z+54,1.3,1,8);
  // Coiled tape switch lead.
  let a=[-55,0,z+59];
  for(let i=1;i<=13;i++){
    const t=i/13;
    const b=[-55+25*t,13*Math.sin(t*PI),z+58+t*41+Math.sin(t*PI)*14];
    m.rod(black,a,b,2.1);a=b;
  }
}
function rifle(p,mat){
  const m=new Layer(p,mat.steel), f=new Layer(p,mat.grip),d=new Layer(p,mat.dot);
  // Forged receiver, cover, take-down pins and charging latch.
  m.box(phosphate,0,-17,-111,54,67,238,8);
  m.box(gunmetal,0,3,-112,56,46,235,9);
  m.box(black,0,-14,-116,56,4,230,1);
  m.box(phosphate,0,-34,-167,57,58,119,4);
  m.box(gunmetal,0,-63,-167,61,10,121,2);
  m.box(rubber,-28,4,-118,2,21,160,1);
  m.box(0x596264,-29,4,-155,2.2,16,76,1);
  const boltHandle=group(p), latch=new Layer(boltHandle,mat.steel);
  latch.box(phosphate,-30,5,-93,4,18,47,2);
  latch.box(gunmetal,-35,6,-78,16,12,21,3);
  latch.box(gunmetal,-46,6,-75,14,19,31,4);
  for(let i=0;i<4;i++)latch.box(black,-53.2,5,-84+i*6,1,14,2);
  latch.box(0x71797a,-50,15.5,-75,1.8,1.4,24);
  latch.done();
  for(let i=0;i<4;i++)m.box(0x606668,-36,25.2,8+i*2.75,6,.6,1.1);
  m.box(gunmetal,-28,-27,-64,6,14,76,3);
  m.tube(phosphate,-34,-27,-51,10,7,14,'x');
  m.box(steel,-38,-24,-62,5,6,28,1,.25);
  d.box(0xe74831,-32,-18,-81,1.4,3,4);
  for(const [y,z,r] of [[-30,-11,5],[4,-27,5],[-23,-94,4],[-27,-208,4],[4,-210,4],[-18,-138,3]])bolt(m,-29,y,z,r);
  for(let i=0;i<5;i++)m.box(gunmetal,-28.7,-46,-119-i*9,2.4,22,3,0,.13);
  m.box(phosphate,0,12,1,56,21,28,5);
  m.box(gunmetal,0,18,11,75,10,12,2);
  m.box(black,-33,18,12,16,14,15,2);
  stamp(p,'AR-57  5.56',-29,-38,-185,56,11);
  stamp(p,'NR. 06-127',-29,-50,-185,48,7);
  stamp(p,'07',0,15,18,30,9,0,'#fff2bd');
  rail(m,-221,-7,28);
  // Buffer and taped cheek rest.
  m.tube(phosphate,0,-2,72,23,144);
  m.tube(gunmetal,0,-2,16,28,12);
  m.tube(black,0,-2,25,26,7);
  f.box(0x353834,0,-8,149,57,59,208,12);
  f.box(olive,0,-33,170,49,43,161,5);
  for(let i=0;i<4;i++)f.box(i>0&&i<3?0xac792e:0x6d5535,0,-7,66+9*i,59,61,11,8,0,.04*i,.03);
  for(let i=0;i<5;i++)f.box(0x212527,0,21.5,130+13*i,27,3,6,1.2);
  for(let s of [-1,1]){
    f.box(0x1b1c1a,s*15.1,21.4,166,1,1,107);
    for(let i=0;i<16;i++)f.box(0x736b54,s*15.2,21.93,117+6.4*i,.67,.45,3.7);
  }
  // Grip, trigger guard, sling point.
  f.box(rubber,0,-93,-37,40,119,51,9,-.24);
  m.box(phosphate,0,-80,-87,17,7,71,2);
  m.box(phosphate,0,-65,-118,17,33,7,2);
  m.box(gunmetal,0,-61,-83,9,25,7,2,-.2);
  m.ring(phosphate,-27,-39,7,11,3,.3,H);
  // Fluted handguard, elongated vents and bright tape bands.
  m.tube(gunmetal,0,0,-244,35,30,12);
  for(let i=0;i<4;i++)m.tube(phosphate,0,0,-237-i*6,36,3,12);
  f.box(0x4c514b,0,-4,-375,61,66,246,11);
  rail(m,-495,-252,29);
  for(let i=0;i<10;i++){
    const z=-269-23*i;
    m.box(black,-30.9,12,z,2,9,16,1);
    m.box(black,-30.9,-14,z,2,9,16,1);
    m.box(phosphate,-13,27.8,z,8,3.8,15,1);
  }
  m.box(phosphate,-32,-2,-391,7,11,202,1);
  for(let i=0;i<17;i++)m.box(gunmetal,-36,-2,-303-i*11,6,18,6,1);
  for(let i=0;i<3;i++)f.box(i===1?tape:0xb98332,0,-3,-281+i*9,66,70,10,10,0,.09,.01);
  m.box(phosphate,0,-2,-495,63,66,20,9);
  lamp(m,d,-475);
  m.tube(phosphate,0,0,-592,13,202);
  m.tube(gunmetal,0,17,-539,6,94);
  m.tube(phosphate,0,0,-571,20,27,12);
  m.tube(gunmetal,0,0,-676,18,51,12);
  for(let i=0;i<3;i++)m.tube(black,0,0,-666-i*11,19,5,14);
  const sight=sights(p,m,d,-570,-56,false);
  const mag=group(p,0,-61,-168);
  const b=new Layer(mag,mat.grip);
  b.box(0x383f3f,0,-76,-8,41,156,84,6,.13);
  for(let i=0;i<4;i++)b.box(black,-21,-71,-32+15*i,3,114,7,1.4,.13);
  b.box(black,0,-149,-18,47,20,92,4,.13);
  b.box(0xbd8030,0,-115,-13,45,24,88,4,.17);
  m.done();f.done();d.done();b.done();
  return {mag,length:706,bolt:boltHandle,...sight,wrist:-378};
}
function shotgun(p,mat){
  const m=new Layer(p,mat.steel), f=new Layer(p,mat.grip),d=new Layer(p,mat.dot);
  m.box(0x414546,0,-10,-104,62,76,232,11);
  m.box(phosphate,0,-35,-105,61,36,223,7);
  m.box(gunmetal,0,12,-98,57,28,220,9);
  m.box(black,-31,0,-118,2,28,167,1);
  m.box(steel,-32,0,-77,3,23,77,1);
  m.tube(gunmetal,43,0,-103,6,24,12,'x');
  m.tube(phosphate,55,0,-103,9,13,14,'x');
  m.box(black,0,25,-120,22,5,120,1);
  m.box(gunmetal,0,28,-120,20,4,111,1);
  m.box(phosphate,0,-66,-90,18,7,64,2);
  m.box(phosphate,0,-53,-122,18,31,8,2);
  m.box(gunmetal,0,-57,-89,8,17,5,2,-.2);
  for(const [y,z] of [[-23,-201],[3,-22],[-16,-33],[-36,-102]])bolt(m,-31,y,z,5);
  f.box(0x392f25,0,-95,-42,46,117,53,9,-.28);
  // Canvas cheek pad sewn to a low, sloping stock.
  f.box(0x463426,0,-16,110,55,67,211,13,.11);
  f.box(0x493732,0,5,152,54,21,103,9,.11);
  for(let s of [-1,1]){
    f.box(0x261b18,s*16,15.55,152,1.2,.8,88,0,.11);
    for(let i=0;i<15;i++){
      const z=112+5.7*i;
      f.box(0x997b51,s*16,16-.11*(z-152),z,.7,.6,3.2,0,.11);
    }
  }
  f.box(rubber,0,-10,19,59,73,12,10);
  for(let i=0;i<4;i++)f.box(i%2?0x191c1e:0x212222,0,-9-i,62+12*i,61,70,15,11,.11,.05*i);
  m.tube(phosphate,0,0,-494,17,558,24);
  m.tube(gunmetal,0,-37,-467,17,526,20);
  m.tube(phosphate,0,-37,-714,21,34,16);
  m.tube(black,0,-37,-730,17,11,16);
  m.tube(phosphate,0,-37,-223,19,21,16);
  m.tube(gunmetal,0,0,-726,20,20,16);
  for(let i=0;i<3;i++)m.tube(black,0,0,-734-i*5,18,2,16);
  m.box(phosphate,0,-18,-725,39,68,21,8);
  m.box(gunmetal,0,18,-453,9,5,486,1);
  for(let i=0;i<19;i++)m.box(phosphate,0,21,-234-25*i,10,2.8,10,.6);
  lamp(m,d,-629);
  const slide=group(p,0,0,-400);
  const b=new Layer(slide,mat.grip);
  b.box(0x80442c,0,-36,0,64,56,221,13);
  b.box(0x623421,0,-13,0,57,23,213,8);
  b.box(rubber,0,-33,-104,66,61,18,12);
  for(let i=0;i<19;i++)b.box(0x4a2c1e,0,-35,-91+i*10,65,59,4,9);
  b.box(phosphate,0,-33,102,65,61,17,12);
  // A five-shell side saddle with red paper cases and brass caps.
  f.box(rubber,-37,-22,-133,18,34,137,4);
  for(let i=0;i<5;i++){
    const z=-184+i*25;
    f.tube(i===3?0xa03326:0xb92b1f,-47,-19,z,10,60,16,'y');
    m.tube(0xc18b43,-47,9,z,10.5,15,16,'y');
    m.tube(0xdeaa5c,-47,17,z,11.3,2.4,20,'y');
    m.tube(0x95622e,-47,18.2,z,9.4,.3,20,'y');
    m.tube(0xd9a15a,-47,18.36,z,8.65,.36,20,'y');
    m.tube(0x523a23,-47,18.4,z,4.6,1,12,'y');
    m.tube(0xcdaf83,-47,19,z,3.7,1,12,'y');
    f.tube(phosphate,-47,-23,z,12,24,14,'y');
  }
  stamp(p,'P-12',0,0,13,37,11,0,'#edb260');
  const sight=sights(p,m,d,-726,-55,true);
  m.done();f.done();d.done();b.done();
  return {slide,length:780,...sight,wrist:-400};
}
function leftHand(p,mat){
  const m=new Layer(p,mat.grip);
  m.ell(glove,-42,-44,3,29,29,65,.16,-.12,-.34);
  m.ell(rubber,-51,-40,1,19,25,51,.12,-.12,-.34);
  m.ell(glove,-59,-55,35,34,28,34);
  for(let i=0;i<4;i++){
    const z=-38+i*23;
    const y=-50-i*1.5;
    m.rod(glove,[-43,y,z],[-4,y-11,z],11,10.4);
    m.ell(glove,-5,y-11,z,12,11,11);
    m.rod(suede,[-3,y-11,z],[31,y-7,z-3],10,10.5);
    m.ell(suede,31,y-7,z-3,11,11,10.5);
    m.rod(glove,[31,y-6,z-3],[44,y+18-i*3,z-5],10,9);
    m.ell(rubber,44,y+18-i*3,z-5,9,10,9);
    m.ell(phosphate,-54,y,z,16,13,12,.1,-.16,-.4);
    m.ell(glove,-64,y+1,z,8,10,10);
    m.rod(olive,[-64,y+7,z-4],[-67,y-4,z],1.6);
  }
  m.rod(glove,[-53,-35,32],[-50,-11,6],19,14);
  m.ell(glove,-50,-11,5,14,14,16);
  m.rod(suede,[-50,-11,6],[-45,2,-28],14,13);
  m.ell(suede,-45,1,-28,13,13,15);
  m.rod(glove,[-45,2,-27],[-42,3,-44],13,11);
  m.ell(rubber,-42,3,-44,11,11,12);
  m.rod(olive,[-60,-12,4],[-55,-2,-25],2.5);
  m.rod(black,[-57,-5,-24],[-46,12,-18],1.6);
  m.ell(0x3b3931,-49,10,-32,8,5,11,.05,-.2,.4);
  for(let i=0;i<4;i++)m.rod(0x252724,[-60,-5-i*2,-7+i*6],[-53,8-i*2,-6+i*6],1.25,1.25,6);
  m.rod(rubber,[-49,-52,32],[-75,-69,65],29,34);
  m.ell(glove,-66,-61,49,34,30,29,.1,.4,.15);
  m.done();
}
function rightHand(p,mat){
  const m=new Layer(p,mat.grip);
  m.ell(glove,22,-85,-29,39,50,36,-.26);
  m.ell(rubber,36,-84,-32,24,38,36,-.26);
  m.rod(glove,[41,-96,-26],[63,-115,2],31,37);
  for(let i=0;i<3;i++){
    const y=-83-i*19,z=-64+i*5;
    m.rod(glove,[27,y,z+17],[-12,y,z],10,10);
    m.ell(suede,-13,y,z,11,11,11);
    m.rod(suede,[-13,y,z],[-25,y,z+19],11,10);
    m.ell(black,-25,y,z+19,10,10,10);
  }
  m.rod(suede,[40,-73,-34],[30,-59,-84],11,10);
  m.rod(glove,[30,-59,-84],[1,-63,-93],10.5,9.5);
  m.rod(glove,[15,-73,-7],[-25,-57,-13],14,13);
  m.ell(suede,-25,-57,-13,14,13,14);
  m.rod(suede,[-25,-57,-13],[-31,-54,-48],13,11);
  m.ell(rubber,-31,-54,-48,11,11,11);
  m.ell(0x453e32,-34,-49,-32,5,10,15,-.08,.09,.69);
  for(let i=0;i<5;i++)m.rod(0x9d886b,[-38,-52,-43+i*5],[-40,-49,-42+i*5],.7,.7,6);
  m.done();
}
// A continuous shell keeps the forearm silhouette intact as the elbow moves.
function jacket(m,left){
  const rings=left?63:39,sides=left?26:18;
  const positions=[],tint=[],uv=[],idx=[];
  const {sin,cos}=Math;
  for(let j=0;j<=rings;j++){
    const t=j/rings,y=57+301*(t*.63+t*t*.37);
    const band=left?1-smooth(Math.abs(y-100),17,23):0;
    const swell=smooth(y,55,69);
    for(let i=0;i<=sides;i++){
      const a=2*PI*i/sides-H;
      const fold=y*.167+2.5*sin(a*2+y*.025)+.8*cos(3*a-y*.042);
      const crease=Math.pow(.5+.5*cos(fold),3);
      const pleat=sin(y*.076+3.9*cos(a+.034*y))+cos(a*6+y*.032);
      const seam=Math.abs(i-.385*sides)<.4;
      const profile=55+30*smooth(y,65,360)+2.8*pleat+3*sin(fold)-6.2*crease+(seam?1.7:0);
      const r=mix(42,mix(profile,55+.055*(y-100),band),swell);
      positions.push(r*sin(a),y+sin(a*3+.016*y)*1.8,r*cos(a));
      const shade=(.98+.088*pleat-.41*crease)*(1-.5*band);
      tint.push(shade*(seam?.66:1));
      uv.push(3*i/sides,y/135);
      if(i<sides&&j<rings){
        const k=j*(sides+1)+i;
        idx.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);
      }
      if(left&&seam&&y>123&&y<257){
        const k=positions.length;
        const x=positions[k-3]+2.1*sin(a),z=positions[k-1]+2.1*cos(a);
        m.box(0x8d8871,x,positions[k-2],z,1.4,2.1,1.3);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('occlusion',new T.Float32BufferAttribute(tint,1));
  g.setAttribute('weave',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  m.add(g,0x414e4e,zero,new T.Quaternion());
}
function fieldWatch(p,mat){
  const mount=group(p,49,48,-10),housing=group(mount);
  housing.rotation.set(-.24,H+.21,PI,'YXZ');
  const m=new Layer(housing,mat.steel),d=new Layer(housing,mat.dot);
  // Raised lugs, a knurled crown and a recessed charcoal dial.
  m.box(phosphate,0,0,0,29,33,8,3);
  m.tube(gunmetal,0,0,5,21.3,10,30);
  m.tube(black,0,0,10,19.5,2,30);
  m.tube(0x1a2324,0,0,11,16.9,1.3,30);
  m.tube(steel,21.7,0,6,4.4,5,10,'x');
  m.tube(0xba6333,-20,9,6,3,5,10,'x');
  for(let i=0;i<12;i++){
    const a=i*PI/6,x=Math.sin(a),y=Math.cos(a);
    m.box(olive,x*20.7,y*20.7,6,2.1,2.3,8,0,0,0,-a);
    d.box(i===0?0xd18a32:0x73978c,x*14.2,y*14.2,11.9,i%3?1.3:2.4,3,.4,0,0,0,-a);
  }
  d.box(0xa6d8c4,-3.2,2.2,12.3,1.6,10,.35,0,0,0,.96);
  d.box(0xa6d8c4,5.2,3.4,12.7,1.3,14,.35,0,0,0,-.98);
  m.tube(steel,0,0,13,1.9,1,10);
  m.done();d.done();return mount;
}
// Local +Y points from glove cuff to elbow.
function sleeve(p,mat,left){
  const m=new Layer(p,mat.grip);
  m.tube(rubber,0,10,0,39,50,16,'y',33);
  m.tube(glove,0,5,0,37,18,16,'y',35);
  m.tube(black,0,25,0,42,22,16,'y',39);
  m.tube(olive,0,26,0,42,14,16,'y',41);
  m.tube(0x232929,0,48,0,46,35,24,'y',41);
  jacket(m,left);
  if(left){
    m.tube(black,0,48,0,48,24,24,'y',46);
    m.tube(0x454741,0,48,0,49,19,24,'y',48);
    p.userData.watch=fieldWatch(p,mat);
    m.tube(0x492c25,0,100,0,60,33,32,'y',58);
    m.tube(0x9a452b,0,108,0,61,12,32,'y',60);
    m.tube(0x7b3928,0,91,0,59.9,11,32,'y',59);
    m.tube(0x292829,0,99,0,60,5,32,'y',59);
    m.box(0x242a29,59,100,-9,7,33,21,2,0,.14);
    m.box(0x70382b,63,100,-10,4.2,26,13,1,0,.14);
    m.box(0x776958,65.4,100,-10,1.5,26,4,0,0,.14);
    for(let i=0;i<21;i++){
      const a=.5+i*.115;
      for(let y of [88,112]){
        const r=y===88?59.8:61.3;
        m.box(0xd09b6e,r*Math.sin(a),y,r*Math.cos(a),3.9,1.1,1.1,0,a);
      }
    }
  }
  m.done();
}

// Soft, low-contrast residue, scattered independently from the recoiling barrel.
function smokePuffs(camera){
  const map=texture(128,128,c=>{
    let seed=0x6928;
    const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    for(let i=0;i<24;i++){
      const a=next()*2*PI,r=next()*29,x=64+r*Math.sin(a),y=64+r*Math.cos(a),size=9+next()*26;
      const g=c.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,'#dee9ee99');g.addColorStop(.4,'#d6e5f42a');g.addColorStop(1,'#bbcad300');
      c.fillStyle=g;c.fillRect(0,0,128,128);
    }
  });
  let cursor=0;
  const pool=Array.from({length:4},()=>{
    const puff=attach(camera,new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true,toneMapped:false})));
    puff.visible=false;
    return {puff,age:0,power:0,twist:0};
  });
  function emit(view,length,slot){
    const p=pool[cursor++%pool.length];
    p.age=0;p.power=slot?.29:.15;p.twist=Math.random()*2-1;
    p.puff.visible=true;
    p.puff.position.set(0,0,-.001*(length+38)).applyQuaternion(view.quaternion).add(view.position);
  }
  function tick(dt){
    for(const p of pool){
      if(!p.puff.visible)continue;
      p.age+=dt;
      const t=p.age/.34;
      if(t>=1){p.puff.visible=false;continue;}
      p.puff.scale.setScalar(.11+.49*t);
      p.puff.material.opacity=p.power*(1-t)**2;
      p.puff.material.rotation=p.twist*(1+t*1.45);
      p.puff.position.y+=dt*.39;
      p.puff.position.z-=dt*.64*(1-t);
      p.puff.position.x+=dt*p.twist*.23;
    }
  }
  return {emit,tick};
}
function flashMap(){
  return texture(256,256,(c)=>{
    c.translate(128,128);
    const glow=c.createRadialGradient(0,0,0,0,0,128);
    glow.addColorStop(0,'#fff');glow.addColorStop(.13,'#fff9db');glow.addColorStop(.28,'#ffb449b0');
    glow.addColorStop(.58,'#ee510735');glow.addColorStop(1,'#d3340100');
    c.fillStyle=glow;c.fillRect(-128,-128,256,256);
    for(let i=0;i<15;i++){
      c.rotate(.34+Math.random()*.22);
      const f=c.createLinearGradient(0,0,120,0);
      f.addColorStop(0,'#fffef8');f.addColorStop(.39,'#fff195ca');f.addColorStop(1,'#ff5d0000');
      c.fillStyle=f;c.beginPath();c.moveTo(0,-9);c.lineTo(38+Math.random()*90,Math.random()*26-8);c.lineTo(0,8);c.fill();
    }
  });
}
function assemble(parent,mat,slot){
  const gun=group(parent);
  const setup=slot?shotgun(gun,mat):rifle(gun,mat);
  const support=group(gun,0,0,setup.wrist);
  leftHand(support,mat);
  if(slot){
    const round=group(support,-19,-21,-10);
    const b=new Layer(round,mat.steel);
    b.tube(0xc23825,0,0,0,11,57);
    b.tube(0xe7b96b,0,0,28,11.2,11);
    b.tube(0xb87e3d,0,0,34,12,2);
    b.tube(0x6d451b,0,0,35,4,1);
    b.done();
    setup.round=round;
  }
  rightHand(gun,mat);
  return {gun,support,...setup};
}
export function createWeapon(camera){
  const sky=new T.Color(0xbde3ff),wall=new T.Color(0xffbd80);
  const mat={
    steel:surface(false,sky,wall),
    grip:surface(true,sky,wall),
    dot:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  };
  const view=group(camera);view.scale.setScalar(.001);
  const models=[assemble(view,mat,0),assemble(view,mat,1)];
  const left=group(view),right=group(view);
  sleeve(left,mat,true);sleeve(right,mat,false);
  const fill=attach(camera,new T.HemisphereLight(0xb0ccdf,0x564a42,1.62));
  const keyLight=attach(camera,new T.DirectionalLight(0xbde3ff,2.3),-.4,.9,-.65);
  const rimLight=attach(camera,new T.DirectionalLight(0xffbd80,1.05),.9,.4,.3);
  const burst=attach(view,new T.Sprite(new T.SpriteMaterial({map:flashMap(),transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending})));
  burst.visible=false;
  const plume=smokePuffs(camera);
  const bounce=attach(camera,new T.PointLight(0xff943b,0,1.55));
  const casingMat=new T.MeshStandardMaterial({metalness:.55,roughness:.35,vertexColors:true});
  const cases=Array.from({length:6},(_,i)=>{
    const body=group(camera);
    body.scale.setScalar(.001);body.visible=false;
    const b=new Layer(body,casingMat);
    b.tube(i<4?0xb58a44:0xab2720,0,0,0,i<4?5:10,i<4?38:62);
    b.tube(0xe7b96b,0,0,i<4?17:28,i<4?5.8:10.6,6);
    b.tube(black,0,0,i<4?-19.2:-31.2,i<4?3.8:8.5,1);
    const base=i<4?21:32,r=i<4?5.4:11;
    b.tube(0xcc9247,0,0,base,r,1.2,16);
    b.tube(0x6c4123,0,0,base+.7,r*.57,.6,12);
    b.tube(0xdeb993,0,0,base+1,r*.45,.4,12);
    b.done();
    return {body,velocity:new V(),age:0};
  });
  const end=new V(),tmpQ=new T.Quaternion(),pos=new V(),handEnd=new V();
  function setArm(sleeve,x,y,z,eX,eY,eZ){
    sleeve.position.set(x,y,z);
    end.set(eX,eY,eZ).sub(view.position).multiplyScalar(1000).applyQuaternion(tmpQ.copy(view.quaternion).invert()).sub(sleeve.position);
    sleeve.scale.y=Math.min(1.75,Math.max(.7,end.length()/340));
    if(sleeve.userData.watch)sleeve.userData.watch.scale.y=1/sleeve.scale.y;
    sleeve.quaternion.setFromUnitVectors(yAxis,end.normalize());
  }
  let kickSpeed=0,loadPose=0,targetSlot=0,recoil=0,flash=0,slot=0,switchTime=0,pump=-1,step=0,caseIndex=0,scheduledEject=false;
  function eject(){
    const shell=cases[slot?4+caseIndex%2:caseIndex%4];caseIndex++;
    shell.age=0;shell.body.visible=true;
    shell.body.position.set(.042,0,-.115).applyQuaternion(view.quaternion).add(view.position);
    shell.velocity.set(1.4+Math.random()*.7,.77+Math.random()*.78,(Math.random()-.5)*.7).applyQuaternion(view.quaternion);
    shell.body.quaternion.copy(view.quaternion);
  }
  function fire(){
    flash=1;recoil=.31;kickSpeed=slot?37:69;burst.material.rotation=Math.random()*PI;
    plume.emit(view,models[slot].length,slot);
    if(slot){pump=0;scheduledEject=true;}else eject();
  }
  function update(dt,state){
    if(state.ambient){
      const n=state.chapter,light=state.ambient
      keyLight.color.setHex([0xbde3ff,0x8dcecd,0x9ec5e0,0xffc891][n])
      keyLight.intensity=[1.79,1.21,1.07,2.93][n]+(state.storm||0)*3
      fill.intensity=[1.35,1.05,.91,1.97][n]
      rimLight.color.setRGB(.34+light.r*.78,.23+light.g*.78,.15+light.b*.78)
      rimLight.intensity=1.37
      sky.copy(keyLight.color).multiplyScalar(.28+.35*keyLight.intensity)
      wall.copy(rimLight.color).multiplyScalar(rimLight.intensity)
    }
    const {time=0,moving=0,aim=0,sprint=0,heal=0,reload=0,lean=0,crouch=0,land=0,
      swayX=0,swayY=0,strafe=0,airborne=0,shake=1,vault=0}=state;
    const requested=state.slot===1?1:0;
    if(requested!==targetSlot){
      switchTime=1;targetSlot=requested;
      pump=-1;scheduledEject=false;recoil=flash=kickSpeed=loadPose=0;
    }
    switchTime=state.switchRemaining??Math.max(0,switchTime-dt/.38);
    if(switchTime<.62||dt>.36)slot=targetSlot;
    const swap=switchTime>.62?smooth(1-switchTime,0,.38):smooth(switchTime,0,.62);
    const model=models[slot];
    models[0].gun.visible=!slot;models[1].gun.visible=!!slot;
    const {support,mag,slide,eye,wrist,length,reticle,opticalZ}=model;
    const run=sprint*(1-aim);
    step=state.stride??(step+dt*(9.4+run*3.3));
    const lower=Math.sin(PI*heal)**.6;
    const vaulting=Math.sin(PI*vault);
    const strike=state.shove||0;
    // The receiver stays tilted between consecutive individual-shell reloads.
    const hold=slot&&reload>0?1:smooth(reload,0,.2)*(1-smooth(reload,.78,1));
    loadPose+=(hold-loadPose)*(1-Math.exp(-dt*(hold?24:32)));
    const handling=slot?loadPose:hold;
    const pull=smooth(reload,.22,.43)*(1-smooth(reload,.51,.74));
    const hand=smooth(reload,.025,.24)*(1-smooth(reload,.74,.97));
    const a=smooth(aim,0,.96)*(1-(handling<.005?0:handling))*(1-lower)*(1-swap)*(1-strike)*(1-vaulting);
    const move=moving*(1-a*.97)*(1-airborne*.75);
    const idle=1-a;
    // Analytic damped recoil spring, stable even when several ticks share a frame.
    const settle=slot?14:29,omega=slot?17:28;
    const advance=Math.min(dt,.065),phase=advance*omega,drag=Math.exp(-settle*advance);
    const v=(kickSpeed+settle*recoil)/omega;
    const u=drag*(recoil*Math.cos(phase)+v*Math.sin(phase));
    kickSpeed=drag*omega*(v*Math.cos(phase)-recoil*Math.sin(phase))-settle*u;
    recoil=u;
    const kick=shake?mix(recoil,state.recoil||0,.19):0;
    const back=kick*(slot?55:29);
    const dx=shake*(Math.sin(step)*move*(8+run*16)+Math.sin(time*1.34)*idle*1.8);
    const dy=shake*(Math.cos(step*2)*move*(4+run*8)+Math.sin(time*2.04)*idle*2.2);
    const ratio=Math.min(1,camera.aspect/1.35);
    const sx=shake*swayX,sy=shake*swayY;
    const jump=shake*(airborne*.43+land);
    const roll=lean*.135+dx*.0015-.042*strafe*shake+.035*sx;
    const cant=run*.39+swap*.46+vaulting*.86;
    const boltTap=slot?0:smooth(reload,.77,.83)*(1-smooth(reload,.84,.92));
    const push=slot?smooth(reload,.41,.57)*(1-smooth(reload,.59,.73)):0;
    view.rotation.set(
      idle*.024+kick*(slot?.13:.055)*(1-.52*a)+dy*.00085-.24*run+.22*handling-.25*lower-.58*swap
          -.31*vaulting-.13*jump+.029*sy-.033*boltTap+.034*push,
      strike*.33+idle*.097*ratio+.44*run+.41*handling+.46*swap+dx*.00057+.64*vaulting+.039*sx,
      strike*.76+idle*.014+kick*.02-cant-(slot?.99:.76)*handling+roll+.025*push,
      'YXZ'
    );
    // Rotate around the optical axis to keep the dot over the raycast origin
    // throughout recoil, leaning and any residual sway.
    const pivot=end.set(0,eye*.001,opticalZ*.001).applyQuaternion(view.quaternion);
    pos.set(
      (202*ratio+dx-72*run+37*handling+kick*3-14*sx-10*strafe+18*lean+16*crouch
        -67*swap+75*vaulting)*.001,
      (-176+dy-36*run-282*lower-291*swap-16*handling+kick*7-39*jump-19*sy-14*crouch
        -150*vaulting+6*push)*.001,
      (mix(-339,-286,a)+back+36*run+24*handling+13*boltTap+41*swap+80*vaulting)*.001
    );
    pos.x=mix(pos.x,-pivot.x,a);pos.y=mix(pos.y,-pivot.y,a);
    view.position.copy(pos);
    view.position.x-=strike*.12;view.position.z-=strike*.17;view.position.y+=strike*.082;
    reticle.visible=a>.53;
    reticle.material.opacity=smooth(a,.53,.89);
    let slideZ=0;
    if(slot){
      if(pump>=0){
        pump+=dt;
        if(pump>.19&&scheduledEject){eject();scheduledEject=false;}
        slideZ=84*smooth(pump,.09,.265)*(1-smooth(pump,.293,.475));
        if(pump>.51)pump=-1;
      }
      slide.position.z=wrist+slideZ;
    }else{
      // The charging latch cycles on discharge and after seating the magazine.
      model.bolt.position.z=43*Math.max(0,recoil)+boltTap*50;
      const out=smooth(reload,.32,.48)*(1-smooth(reload,.5,.67));
      mag.position.set(-pull*32-59*out,-61-222*pull-104*out+7*boltTap,-168+pull*28+19*out);
      mag.rotation.set(-.34*pull,.23*out,-.24*pull);
    }
    support.position.set(0,slot?-11:0,wrist+slideZ);
    if(slot){
      const feed=smooth(reload,.14,.47)*(1-smooth(reload,.66,.91));
      const reach=smooth(reload,.0,.21)*(1-smooth(reload,.77,.997));
      model.round.visible=reload>.14&&reload<.65;
      model.round.position.set(-12,-27+6*feed,8-43*push);
      model.round.rotation.x=.13-.21*feed;
      support.position.lerp(handEnd.set(-51+61*feed,-182+129*feed,-89-54*feed-14*push),reach);
      support.rotation.set(-.12*reach,-.24*reach,-.32*reach);
    }else{
      handEnd.set(7,-65,-6).applyQuaternion(mag.quaternion).add(mag.position);
      support.position.lerp(handEnd,hand);
      support.position.y-=Math.sin(hand*PI)*34;
      const grab=smooth(reload,.72,.81)*(1-smooth(reload,.86,.969));
      support.position.lerp(handEnd.set(-14,9,-52+model.bolt.position.z),grab);
      support.rotation.set((H+mag.rotation.x)*hand*(1-grab),-.21*grab,mag.rotation.z*hand);
    }
    handEnd.set(-71,-66,58).applyQuaternion(support.quaternion).add(support.position);
    setArm(left,handEnd.x,handEnd.y,handEnd.z,-.247,-.345,-.26);
    setArm(right,56,-112,-3,.404,-.393,-.133);
    plume.tick(dt);
    const intensity=reload||heal||vault||swap?0:Math.max(flash,state.flash||0);
    burst.visible=intensity>.02;
    if(burst.visible){
      burst.position.set(0,0,-length-36);
      burst.scale.setScalar((slot?436:309)*(.56+.44*intensity)*(1-.26*a));
      burst.material.opacity=intensity*.98;
      bounce.position.set(0,.09,-length*.001+.21).applyQuaternion(view.quaternion).add(view.position);
    }
    bounce.intensity=intensity*(slot?2.85:1.69);
    for(const c of cases){
      if(!c.body.visible)continue;
      c.age+=dt;
      c.velocity.y-=6.8*dt;
      c.body.position.addScaledVector(c.velocity,dt);
      c.body.rotation.x+=dt*16;c.body.rotation.y-=dt*21;
      if(c.age>.57)c.body.visible=false;
    }
    flash=Math.max(0,flash-dt*20);
  }
  update(0,{slot:0});
  return {fire,update};
}
