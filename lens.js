import * as T from 'three'
import {mistShader,lightUniforms,lightMist} from './atmosphere.js'
const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const gauss=`
 uniform sampler2D src;
 uniform vec2 stepSize;
 uniform float extract;
 varying vec2 v;
 vec3 sampleLight(vec2 uv){
 vec3 rgb=min(vec3(5.),texture2D(src,uv).rgb);
 float y=dot(rgb,vec3(.22,.66,.12));
 return rgb*mix(1.,smoothstep(.29,1.25,y+.16*max(rgb.r,rgb.b)),extract);
 }
 void main(){
 vec3 c=sampleLight(v)*.227027;
 c+=.316216*(sampleLight(v+stepSize*1.384615)+sampleLight(v-stepSize*1.384615));
 c+=.07027*(sampleLight(v+stepSize*3.230769)+sampleLight(v-stepSize*3.230769));
 gl_FragColor=vec4(c,1.);
 }`
const compose=`
 uniform sampler2D src,bloom,mist,zBuf;
 uniform vec2 px;
 uniform float tm,detail,dawn,inside,film,clipN,clipF,focus;
 varying vec2 v;
 ${mistShader}
 float rand(vec2 uv){return fract(52.982762*fract(dot(uv,vec2(.06711056,.00583715))));}
 float depth(vec2 uv){
 float d=texture2D(zBuf,uv).x;
 return (clipN*clipF)/(clipF-d*(clipF-clipN));}
 // Estimate local occlusion from symmetric depth pairs, rejecting silhouettes.
 float occlusion(float z){
 float turn=rand(floor(gl_FragCoord.xy)) * 6.28318;
 mat2 rot=mat2(.362358,.932039,-.932039,.362358);
 vec2 off=vec2(cos(turn),sin(turn));
 float r=clamp(135./(z+.3),3.,39.);
 float sum=0.;
 for(int i=0;i<6;i++){
  vec2 q=off*px*r*(.16+.155*float(i));off=rot*off;
  float L=z-depth(v+q),R=z-depth(v-q);
  float slope=min(abs(L),abs(R));
  float edge=max(L,R)-min(slope,.48)*step(min(L,R),0.);
  sum+=smoothstep(.012,.14,edge)*(1.-smoothstep(.16,.94,edge));
 }
 return sum/6.;
 }
 void main(){
 vec3 col=texture2D(src,v).rgb;
 float z=depth(v);
 vec2 q=v-.5;float r2=dot(q,q);
 vec3 light=texture2D(bloom,v).rgb,veil=texture2D(mist,v).rgb;
 if(detail>.5){
 vec3 neigh=(texture2D(src,v+vec2(px.x,0.)).rgb+texture2D(src,v-vec2(px.x,0.)).rgb+
 texture2D(src,v+vec2(0.,px.y)).rgb+texture2D(src,v-vec2(0.,px.y)).rgb)*.25;
 col+=clamp((col-neigh)*.24,-.07*col,.09*col);
 if(z<26.)col*=1.-occlusion(z)*.58*(1.-smoothstep(14.,26.,z));
 col+=shafts(z);
 // Cinematic focus falloff. Depth rejection prevents foreground edge bleed.
 if(focus>.0){
 float coc=smoothstep(.22,1.9,z-focus);
 if(coc>.01){
 float radius=clamp(4.8*px.y,0.,.005)*coc;
 vec2 dir=vec2(1.,0.);
 vec3 accum=col;
 float mass=1.;
 for(int j=0;j<14;j++){
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 vec2 q=v+dir*vec2(px.x/px.y,1.)*radius*sqrt((float(j)+.5)/14.);
 float weight=smoothstep(focus+.21,focus+.74,depth(q));
 accum+=weight*texture2D(src,q).rgb;mass+=weight;
 }
 col=mix(col,accum/mass,.94*coc);
 }
 }
 }
 // Light spill is mixed before the ACES transform. Local highlights keep their hue.
 col+=light*.245+veil*(.19+film*.12+inside*.13);
 col*=1.-.48*r2;
 col*=mix(vec3(.972,1.024,1.04),vec3(1.08,1.,.96),dawn);
 gl_FragColor=vec4(max(vec3(0.),col),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 color=gl_FragColor.rgb;
 float l=dot(color,vec3(.21,.72,.07));
 color=mix(vec3(l),color,1.036-film*.07);
 color+=(vec3(-.009,.011,.016)*(1.-dawn)+vec3(.011,-.002,-.007)*dawn)*(1.-l);
 color=(color-.37)*(1.034+film*.027)+.37;
 float grit=rand(gl_FragCoord.xy+floor(tm*22.)*vec2(4.1,2.34))-.5;
 color+=grit*(.024+film*.011);
 gl_FragColor.rgb=clamp(color,0.,1.);
 }`
export function createLens(r){
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),cam=new T.OrthographicCamera(-1,1,1,-1,0,1),s=new T.Scene()
 s.add(quad);quad.frustumCulled=false
 const target=(depthBuffer=false)=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer})
 const base=target(true),a=target(),b=target(),c=target(),d=target()
 base.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
 const material=(fragmentShader,props)=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,depthTest:false,depthWrite:false,
 uniforms:Object.fromEntries(Object.entries(props).map(([k,value])=>[k,{value}]))})
 const blur=material(gauss,{src:null,stepSize:new T.Vector2(),extract:0})
 const mix=material(compose,{src:base.texture,zBuf:base.depthTexture,bloom:b.texture,mist:d.texture,
 ...lightUniforms(),px:new T.Vector2(),tm:0,dawn:0,inside:0,film:0,focus:0,detail:0,clipN:.032,clipF:160})
 function pass(mat,to){quad.material=mat;r.setRenderTarget(to);r.render(s,cam)}
 function soften(from,to,x,y,extract=0){
 blur.uniforms.src.value=from.texture;blur.uniforms.stepSize.value.set(x/to.width,y/to.height);blur.uniforms.extract.value=extract
 pass(blur,to)}
 const hdr=r.extensions.has('EXT_color_buffer_float')
 let active=false
 function size(quality){
 let W=r.domElement.width,H=r.domElement.height
 active=hdr&&quality!=='low'
 let high=quality==='high'||quality==='ultra'
 let samples=high?quality==='ultra'?4:2:0
 if(base.samples!==samples){base.dispose();base.samples=samples}
 base.setSize(W,H)
 for(let rt of [a,b])rt.setSize(Math.max(2,W>>2),Math.max(2,H>>2))
 for(let rt of [c,d])rt.setSize(Math.max(2,W>>3),Math.max(2,H>>3))
 mix.uniforms.px.value.set(1/W,1/H)
 mix.uniforms.detail.value=high?1:0
 }
 function draw(scene,camera,time,chapter,film=false,focus=0){
 r.setRenderTarget(active?base:null);r.clear();r.render(scene,camera)
 if(!active)return
 soften(base,a,1.15,0,1);soften(a,b,0,1.15)
 soften(b,c,2.84,0);soften(c,d,0,2.84)
 let u=mix.uniforms;u.tm.value=time;u.focus.value=focus;u.film.value=film?1:0;u.dawn.value=chapter===3?1:0;u.inside.value=chapter===1||chapter===2?1:0
 if(u.detail.value)lightMist(scene,camera,u)
 u.clipN.value=camera.near;u.clipF.value=camera.far
 pass(mix,null)
 }
 return {draw,size}
}
