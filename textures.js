import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
export function rng(seed=1023){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const r=rng(), pi=Math.PI;
export function can(w,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
export function tex(c,tiles=false){const t=new T.CanvasTexture(c.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(tiles)t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function cloud(n,k){let c=can(n);c.fillStyle='#808080';c.fillRect(0,0,n,n)
for(let a=4;a<=n;a*=2){let b=can(a),d=b.createImageData(a,a)
 for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=r()*255;d.data[i+3]=255}
 b.putImageData(d,0,0);c.globalAlpha=k(a);c.drawImage(b.canvas,0,0,n,n)
}c.globalAlpha=1;return c}
function grime(c,v=1){const {width:w,height:h}=c.canvas;c.save()
 for(let i=0;i<160*v;i++){
 let x=r()*w,y=r()*h,b=r()*r()*34+2,l=r()*h*.6
 let g=c.createLinearGradient(x,y,x,y+l)
 g.addColorStop(0,'rgba(29,19,12,'+r()*.24+')');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x,y,b,l)}
 c.restore()}
export function distress(c,v=1){let {width:w,height:h}=c.canvas;let im=c.getImageData(0,0,w,h),d=im.data;for(let i=0;i<d.length;i+=4){
 let a=(r()-.55)*v*63;if(r()<.04)a-=v*r()*64;for(let j=0;j<3;j++)d[i+j]+=a}
 c.putImageData(im,0,0)}
export function makeMap(type){
 const N=512,c=can(N);c.fillStyle='#d0cec6';c.fillRect(0,0,N,N);
 if(type==='brick'){
 for(let y=0;y<N;y+=16)for(let x=-24*(y/16%2);x<N;x+=48){
 let lum=r()*32+49;c.fillStyle='hsl('+~~(r()*22+9)+'deg '+~~(r()*14+15)+'% '+lum+'%)';c.fillRect(x,y,47,15);c.fillStyle='#23191950';c.fillRect(x,y,47,2)}
 }else if(type==='steel'||type==='shutter'){
 if(type==='shutter'){c.translate(N,0);c.rotate(pi/2)}
 for(let x=0;x<N;x+=32){c.fillStyle='#5a5853';c.fillRect(x,0,14,N);c.fillStyle='#eeeeee';c.fillRect(x+14,0,2,N);c.fillStyle='#282723';c.fillRect(x,0,4,N)
 for(let y=8;y<N;y+=124){c.fillStyle='#2a2524';c.fillRect(x+21,y,4,4);c.fillStyle='#dedede';c.fillRect(x+21,y,3,2)}}
 c.resetTransform()
 }else if(type==='asphalt'){
 c.fillStyle='#b3b2ac';c.fillRect(0,0,N,N)
 for(let j=0;j<12;j++){let x=r()*N,y=r()*N;c.beginPath();c.moveTo(x,y)
 for(let i=0;i<35;i++){x+=r()*11-2;y+=r()*15-5;c.lineTo(x,y)}c.strokeStyle='#22242099';c.lineWidth=r()*2;c.stroke()}
 }else if(type==='plaster'){
 for(let i=0;i<150;i++){let x=r()*N,y=r()*N;c.fillStyle=i%2?'#211d1721':'#eee9db33';c.fillRect(x,y,r()*34,r()*4)}
 for(let x of [6,262])for(let y=12;y<N;y+=128){c.fillStyle='#463e3577';c.beginPath();c.arc(x,y,3,0,pi*2);c.fill()}
 c.fillStyle='#1b181653';c.fillRect(0,0,2,N);c.fillRect(256,0,1,N);c.fillRect(0,0,N,2)
 }
 if(type!=='asphalt')grime(c,type==='plain'?.24:1)
 let noise=cloud(N,a=>a>128?.24:.42)
 c.globalCompositeOperation='overlay';c.globalAlpha=type==='plain'?.45:.96
 c.drawImage(noise.canvas,0,0);c.drawImage(noise.canvas,0,0);
 c.globalCompositeOperation='source-over';c.globalAlpha=1
 distress(c,type==='asphalt'?1.95:type==='plain'?.58:.9)
 return tex(c,true)}
export function label(lines,bg,fg,w=512,h=144){
 let c=can(w,h);c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(7,7,w-14,h-14)
 c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
 if(!Array.isArray(lines))lines=[lines]
 lines.forEach((l,i)=>{c.font='900 '+(h*.76/lines.length)+'px Cond,Arial';c.fillText(l,w/2,h*(i+.46)/lines.length,w*.91)})
 grime(c,.36);distress(c,.86);return tex(c)}
export function radial(mode){
 let c=can(128);let g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [stop,a] of (mode==='glow'?[[0,1],[.09,.74],[.25,.32],[.55,.085],[1,0]]:mode==='smoke'?[[0,.64],[.45,.32],[.8,.11],[1,0]]:[[0,1],[.32,.79],[1,0]])){g.addColorStop(stop,'rgba(255,255,255,'+a+')')}c.fillStyle=g;c.fillRect(0,0,128,128)
 if(mode==='smoke'){c.globalCompositeOperation='source-atop';c.drawImage(cloud(128,()=>.33).canvas,0,0)}
 if(mode==='blood'){c.clearRect(0,0,128,128);c.fillStyle='#fff';for(let i=0;i<210;i++){let a=r()*pi*2,s=r()*60;c.beginPath();c.ellipse(64+s*Math.cos(a),64+s*Math.sin(a),r()*(1+12*(1-s/60)**2),r()*(2+9*(1-s/60)**2),a,0,pi*2);c.fill()}}
 return tex(c)}
export function reflection(scene,indoor=false){
 let m=cloud(512,a=>a<16?.67:a<100?.26:.12),n=cloud(512,a=>a<128?.45:.37);
 let d=m.getImageData(0,0,512,512),b=n.getImageData(0,0,512,512).data;for(let i=0;i<b.length;i+=4){
 d.data[i+1]=b[i];d.data[i+2]=b[(i+512*4)%b.length]}
 m.putImageData(d,0,0);let t=tex(m,true);t.colorSpace=T.NoColorSpace
 let s=Reflector.ReflectorShader
 const mirror=new Reflector(new T.PlaneGeometry(32,138),{textureWidth:960,textureHeight:540,multisample:0,clipBias:.0001,shader:{
 uniforms:{...s.uniforms,noiseMap:{value:null},phase:{value:0},rainfall:{value:indoor?0:1}},
 vertexShader:'varying vec2 wp;\n'+s.vertexShader.replace('vUv =','wp = position.xy; vUv ='),
 fragmentShader:`uniform sampler2D tDiffuse;
 uniform sampler2D noiseMap;
 uniform float phase;uniform float rainfall;
 varying vec4 vUv;
 varying vec2 wp;
 void main(){
 vec3 texel=texture2D(noiseMap,wp*.084).rgb;
 vec2 noise=texture2D(noiseMap,wp*vec2(.36,.72)).gb-.5;
 float wet=smoothstep(.36,.66,texel.r);
 vec2 drops=texture2D(noiseMap,wp*.84+vec2(phase*.03,0.)).gb-.5;
 vec2 cell=floor(wp*2.2);
 float phaseShift=fract(sin(dot(cell,vec2(55.729,87.122)))*1453.023);
 float life=fract(phase*1.39+phaseShift);
 vec2 dp=fract(wp*2.2)-vec2(.34+.32*phaseShift,.67-.34*phaseShift);
 float edge=length(dp)-life*.34;
 float ring=1.-smoothstep(.0,.027,abs(edge));
 float secondary=.42*(1.-smoothstep(.0,.016,abs(edge+.087)));
 float pulse=rainfall*(ring+secondary)*(1.-life)*smoothstep(.3,.58,texel.r);
 vec2 st=vUv.xy/vUv.w+dp*.12*pulse+(noise*.09+drops*.023)*vec2(.42,1.3)*(1.18-wet*.65);
 vec3 col=texture2D(tDiffuse,st).rgb;
 col+=texture2D(tDiffuse,st+vec2(0.,.005)).rgb;
 col+=texture2D(tDiffuse,st-vec2(0.,.005)).rgb;
 col=col/3.+vec3(.14,.18,.19)*pulse;
 float fresnel=pow(1.-clamp(cameraPosition.y/max(.1,vUv.w),0.,1.),3.);
 gl_FragColor=vec4(col*.89,(.078+wet*.39)*(.79+.21*rainfall)*(.79+fresnel*.37)*smoothstep(0.,2.,vUv.w));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}})
 mirror.position.set(0,.003,-50);mirror.rotation.x=-pi/2;mirror.material.uniforms.noiseMap.value=t;mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=-3;scene.add(mirror);return mirror
}
export function sky(scene,sunrise=false){
 let c=cloud(512,a=>a<32?.6:a<128?.22:.085),t=tex(c,true)
 const sphere=new T.Mesh(new T.SphereGeometry(112,28,18),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{sky:{value:t},horizon:{value:scene.fog.color},day:{value:sunrise?1:0}},
 vertexShader:`varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform float day;uniform vec3 horizon;uniform sampler2D sky;varying vec3 p;void main(){
 vec3 d=normalize(p);float h=max(0.,d.y);float f=texture2D(sky,d.xz/(h+.09)*.14).r;
 float k=distance(d,normalize(vec3(.18,.33,-1.)));
 vec3 overcast=vec3(.019,.043,.064)*(.6+f*3.)*(1.-h*.8);
 vec3 col=mix(horizon,overcast,smoothstep(0.,.45,h));
 col+=vec3(.33,.61,.76)*(f+.09)*(pow(max(.0,1.-k),6.)+3.*(1.-smoothstep(.038,.04,k)));
 if(day>.5){
  vec3 sunDir=normalize(vec3(-.41,.183,-1.));
  float q=distance(d,sunDir);
  float top=smoothstep(.0,.41,h);
  float strat=texture2D(sky,d.xz/(h+.16)*vec2(.48,.81)).r;
  float clouds=smoothstep(.14,.43,f*.72+strat*.6);
  vec3 smoke=mix(vec3(.62,.20,.12),vec3(.106,.128,.19),top);
  vec3 base=mix(horizon*1.4,vec3(.096,.18,.27),top);
  col=mix(base,smoke*1.2,clouds*.8);
  col+=vec3(1.,.42,.13)*pow(max(0.,1.-q*.74),4.)*(1.16-.75*clouds);
  col+=vec3(1.,.58,.21)*((1.-smoothstep(.036,.04,q))*4.+.09/(.045+q*q*7.))*(1.-.59*clouds);
 }
 col=mix(horizon*.87,col,smoothstep(-.07,.046,d.y));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 scene.add(sphere);return sphere
}
