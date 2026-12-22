import * as THREE from 'three';

// Geometry and textile maps are shared across the crowd. A pose uses one draw.
const looks = new Map();
const {sin, cos, PI, max, min, abs} = Math;
const mix = (a,b,t) => a + t*(b-a);
function randomizer(state) {
  return () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296;
}

// Tiling fibre grain, grime, and a separate spatter mask. Working in rest
// space keeps all of the dirt on the cloth as the skeleton animates.
let cloth;
function textile() {
  if (cloth) return cloth;
  const rand = randomizer(124), n = 256;
  const pix = new Uint8Array(n*n*4), splat = new Float32Array(n*n);
  const noise = Float32Array.from({length:n*n},rand);
  const idx = (x,y) => (x & 255) + ((y&255)<<8);
  const turbulence = (x,y,s) => {
    const i = x&-s, j = y&-s;
    return mix(mix(noise[idx(i,j)],noise[idx(i+s,j)],(x-i)/s),
               mix(noise[idx(i,j+s)],noise[idx(i+s,j+s)],(x-i)/s),(y-j)/s);
  };
  function drop(x,y,w,h) {
    for(let i=-Math.ceil(w);i<=w;i++)
      for(let j=-Math.ceil(h);j<=h;j++) {
        const k=idx(i+x,j+y), dist=(i*i)/(w*w)+(j*j)/(h*h);
        splat[k]=max(splat[k],min(1,(1-dist)*2+rand()*.39));
      }
  }
  for(let a=0;a<14;a++){
    let x=rand()*n|0,y=rand()*n|0;
    for(let i=0;i<45;i++){
      const w=.5+rand()**4*5, dx=(rand()-.5)*60,dy=(rand()-.5)*52;
      drop(Math.round(x+dx),Math.round(y+dy),w,w*.93);
    }
    drop(x,y-15,1.3,17);
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const k=idx(x,y), grit=rand()-.5, large=turbulence(x,y,32);
    const dirty=.34*turbulence(x,y,8)+.23*turbulence(x,y,2)+.43*large;
    pix[k*4]=min(255,max(5,192+(dirty-.5)*228+grit*109+(k%2)*6));
    pix[k*4+1]=min(255,max(0,255*(dirty*.69+splat[k]*.42+grit*.24)));
    pix[k*4+2]=min(255,max(0,255*(dirty+grit*.25)));
    // Channel A is a directional weave. Long vertical streaks also serve as
    // the grain of a wet hair clump. Both are filtered in the same texture.
    const thread=.19*sin(x*PI*.5)+.1*cos(y*PI*.5)+.095*sin((x+y)*PI*.25);
    pix[k*4+3]=min(255,max(0,255*(.29+.4*turbulence(x,(y>>2)+(x>>4),2)+thread+.13*grit)));
  }
  cloth = new THREE.DataTexture(pix,n,n);
  cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping;
  cloth.magFilter=THREE.LinearFilter;
  cloth.minFilter=THREE.LinearMipmapLinearFilter;
  cloth.generateMipmaps=true;
  cloth.needsUpdate=true;
  return cloth;
}

function dye(shader) {
  const varyings='varying vec3 vPattern; varying vec3 vProjection; varying vec3 vWear;\n';
  shader.vertexShader = 'attribute vec3 wear; '+varyings +
    shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vWear = wear; vPattern=vec3(vMapUv,1.4*position.z); vProjection=normal;');
  shader.fragmentShader = varyings+shader.fragmentShader
    .replace('#include <map_fragment>', '')
    .replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 axis=vProjection*vProjection;
      axis*=axis;
      axis/=max(.0001,dot(axis,vec3(1.)));
      vec4 grain = texture2D(map, vPattern.xy) * axis.z
                 + texture2D(map, vPattern.zy) * axis.x
                 + texture2D(map, vPattern.xz) * axis.y;
      vec3 dyeColor = diffuseColor.rgb;
      float fabric = max(0., vWear.z);
      float hairMask = max(0., -vWear.z);
      float stain = grain.g + vWear.y + .105*(grain.a-.5);
      float dried = smoothstep(.61,.87,stain);
      float wet = smoothstep(.84,1.04,stain);
      diffuseColor.rgb *= mix(.27,1.24, grain.r) *
        (1. + (grain.a-.5)*(.36*fabric + hairMask));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.057,.012,.009)*grain.b,dried*.68);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.129,.007,.006)*grain.b,.92*wet);
      totalEmissiveRadiance = vec3(emissive.r,0.,emissive.b) + dyeColor * vWear.x * emissive.g;
    `)
    .replace('#include <specularmap_fragment>', 'float specularStrength = .23 + .42*grain.b + wet*.92 - fabric*.18;')
    .replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      // Fine surface relief from the same triplanar grain, in view space.
      vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
      vec3 across = cross(dpdy,normal), along = cross(normal,dpdx);
      float relief = .00055*grain.b + .00038*wet + .00033*grain.a*fabric;
      float det = dot(dpdx,across);
      vec3 slope = dFdx(relief)*across + dFdy(relief)*along;
      normal = normalize(normal-sign(det)*slope/max(.000002,abs(det)));
    `);
}
const flesh=0x8f2630, tar=0x311216, black=0x17191c, gun=0x383e40, hardware=0x93918a;
const aqua=0x37ece4;
const designs = [
  // shirt, trousers, skin, hair
  [0xb8ad93,0x464c55,0xa49d83,0x372b27], [0x793f39,0x333b41,0x9a928a,0x241e22],
  [0x587078,0x4b4440,0x9f9884,0x3d322c], [0xc88633,0x35373b,0x887766,0x202021],
  [0x475447,0x656058,0x9e999e,0x493b2c], [0x65675c,0x4c5361,0xafa48e,0x343130]
];

function build(kind,variant) {
  const ally=kind==='ally', big=kind==='brute'||kind==='titan', fast=kind==='runner';
  const ece=ally && variant===1, vest=!ally&&!big&&!fast&&variant===3;
  const style=ally ? (ece ? [0x8e3e2b,0x37404a,0xbf8963,0x321918] :
    [0x56645d,0x4a4945,0x90644d,0x231d1a]) :
    big ? [0x514939,0x454343,0x917d73,0x3a2620] :
    fast ? designs[variant===0?1:3] : designs[variant];
  const [shirt,trouser,skin,hair]=style;
  const warmSkin=new THREE.Color(skin).multiplyScalar(.64).getHex();
  const shade=new THREE.Color(shirt).multiplyScalar(.42).getHex();
  const grime=ally ? -.28 : .166;
  const rand=randomizer(95641+variant*45+(fast?483:0));
  const positions=[], indices=[], colors=[], weights=[], joints=[], uv=[], extras=[], rig=[];
  const tint=new THREE.Color();
  // Dimensions use centimetres in each bone's rest frame.
  let joint, surface=0;
  function pivot(name,parent,x,y,z) {
    const home=parent ? parent.home : [0,0,0];
    joint={name,local:[x,y,z],parent:parent?.id??-1,id:rig.length,
           home:[home[0]+x,home[1]+y,home[2]+z]};
    rig.push(joint);
    return joint;
  }
  function vertex(x,y,z,brightness,blood,glow){
    const [cx,cy,cz]=joint.home;
    x+=cx; y+=cy; z+=cz;
    positions.push(x*.01,y*.01,z*.01);
    const c=brightness*(.83+rand()*.25);
    colors.push(tint.r*c,tint.g*c,tint.b*c);
    uv.push(x*.014+variant*.117,y*.014);
    extras.push(glow,blood,surface);
    weights.push(1,0,0,0); joints.push(joint.id,0,0,0);
  }
  // Ring tuples: height, x/z radii, forward, sideways, light, wetness, fraying.
  function loft(color,rows,sides=10,stain=grime,glow=0,mat=null) {
    const start=positions.length/3;
    surface=color===hair ? -1 : color===shirt || color===trouser || color===shade ? 1:0;
    tint.set(color);
    for(let r=0;r<rows.length;r++) {
      const [y,a,b,dz=0,dx=0,light=1,blood=stain,rip=0]=rows[r];
      for(let i=0;i<sides;i++){
        const angle=2*PI*i/sides;
        let shift=rand()*rip;
        let x=dx+sin(angle)*a, z=dz+cos(angle)*b;
        // Subtle asymmetric folds around a sleeve, waist or trouser cuff.
        if(surface===1 && !mat && rows.length>4){
          const phase=angle*5+y*.61+variant*3.14;
          const ripple=sin(phase)*.024+cos(3*angle-.36*y)*.019;
          x+=(x-dx)*ripple; z+=(z-dz)*ripple;
          shift+=.49*sin(2*angle-y*.45)+.34*cos(angle-y*.12);
        }
        if(mat){
          const [ux,uy,uz,vx,vy,vz,wx,wy,wz,ox,oy,oz]=mat;
          vertex(ox+x*ux+y*vx+z*wx,oy+x*uy+y*vy+z*wy,oz+x*uz+y*vz+z*wz,light,blood,glow);
        }else vertex(x,y-shift,z,light,blood,glow);
        if(r>0){
          const j=start+r*sides+i, k=start+r*sides+(i+1)%sides;
          indices.push(j-sides,k-sides,k, j-sides,k,j);
        }
      }
    }
    const end=start+(rows.length-1)*sides;
    for(let i=1;i<sides-1;i++) indices.push(start,start+i+1,start+i,end,end+i,end+i+1);
  }
  function lump(c,x,y,z,w,h,d,stain=grime,glow=0,sides=7){
    loft(c,[[y-h,w*.32,d*.33,z,x,.7],[y-.34*h,w*.95,d*.91,z,x,.9],
            [y+h*.35,w,d,z,x],[y+h,.35*w,.35*d,z,x]],sides,stain,glow);
  }
  function strut(c,a,b,r,s=r,stain=grime,n=6,glow=0){
    const v=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a));
    const h=v.length(); v.normalize();
    const u=new THREE.Vector3().crossVectors(v,abs(v.z)<.95?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0)).normalize();
    const w=new THREE.Vector3().crossVectors(u,v);
    loft(c,[[0,r,r],[h,s,s]],n,stain,glow,[...u,...v,...w,...a]);
  }
  function block(c,x,y,z,w,h,d,rz=0,stain=grime,glow=0){
    surface=0;
    tint.set(c);
    const dirs=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
    for(const face of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[7,6,2,3],[0,4,7,3],[5,1,2,6]]){
      const base=positions.length/3;
      for(const k of face){
        const [a,b,m]=dirs[k], dx=a*w*.5,dy=b*h*.5;
        vertex(x+dx*cos(rz)-dy*sin(rz),y+dy*cos(rz)+dx*sin(rz),z+m*d*.5,b>0?1:.84,stain,glow);
      }
      indices.push(base,base+1,base+2,base,base+2,base+3);
    }
  }

  const hip=pivot('hip',null,0,88,0);
  loft(trouser,[[-10,12,8,-1],[-6,16,10,-1.5],[2,17,12,-1.5],[9,15,10]],12);
  loft(black,[[4,17.4,12,-1],[8,16.4,11.2,-.5]],12);
  block(hardware,0,6,11,5.3,3.6,1);
  for(let s of [-1,1]){
    joint=hip;
    if(ally || big) {
      block(shade,15*s,5,4,6,10,10,s*.08);
      block(black,15*s,6.5,9.2,5,1.5,1);
    }
    const thigh=pivot('thigh'+s,hip,8.65*s,0,0);
    const p=ally || big ? 1.1:1;
    const torn=!ally&&(variant+s)%3===0;
    loft(trouser,[[-43,6*p,6.3,1,0,.85],[-38,6.2*p,7,1,0,.65,torn?.46:.08],
      [-35,7.2*p,7.3,1,-.7*s,1,torn?.65:grime],[-32,6.7*p,7,1,.5*s,.83],
      [-28,7.25*p,7,.5],[-12,8.4*p,9,0,0,1.14],[-4,9.1*p,10.4,-.8],[3,8,9,-.7]],9);
    if(torn) lump(flesh,.5,-36,6,4,4,2.5,.27);
    loft(trouser,[[-46,4.8,5,1],[-42,6.46,6.25,.8],[-39,6.4,6.4,1],[-36,5,5.6,1]],8);
    if(ally||big) {
      block(shade,s*8,-17,0,4,13,11,s*.04);
      block(black,s*8.6,-13,0,4.2,4,11.7,s*.04);
    }
    const shin=pivot('shin'+s,thigh,0,-41,0);
    loft(trouser,[[-36,6,6.3,-1,0,.5],[-33,6.75,7,-1,0,1,grime,3],
      [-30,6.25,6,-1,0,.75],[-25,6.3,6,-1],[-14,6.9,7.7,-1],
      [-6,6,6.7,-.6,0,.86],[0,6.5,7,1],[4,5,6,1]],8);
    if(ally) {
      lump(black,0,-.4,6,6.7,8,3.4);
      block(gun,0,-1,9,8,7,1.6);
      loft(black,[[-9,7,7.7,-.5],[-6,6.8,7.45,-.4]],8);
    }
    pivot('foot'+s,shin,0,-39,0);
    loft(black,[[-7.9,5.9,13.9,5],[-5.7,6.15,14.5,5,0,1.7],[-4.5,6.2,14.3,5,0,.56],
      [-1,5.83,13.2,4.8],[2,5.6,9.9,1.3],[7,5.75,7.5,-.75],[10,5.85,6.9,-1]],10,ally?-.3:.03);
    strut(gun,[-3.5,.6,12],[3.5,.6,12],.6,.6,0,5);
    strut(gun,[-3.5,2.1,10],[3.5,2.1,10],.6,.6,0,5);
  }

  const chest=pivot('chest',hip,0,6,0);
  const bulk=big?1.22:ece?.94:1, shoulder=20.4*bulk;
  function trunk(c,rings){
    loft(c,rings.map(([y,x,z,...extras])=>[y,x*bulk,z*bulk,...extras]),18);
  }
  trunk(big?skin:shirt,[
    [-1.8,15.8,11,0,0,.77,grime,ally?0:5],[2,17,12,0,0,.92],
    [5.6,16,11,0,0,.66],[7,17.12,11.85,.42,0,1.09],
    [9.3,16.75,11.5,.25],[11.7,15.52,10.92,.25,0,.76],
    [13.6,16.06,11.3,.25,0,1],[15,15.1,10.75,0,0,.88],
    [20,16,11,.5,0,.96],[22,16.7,11.6,.65],[23.9,16.7,11.28,.72,0,.77],
    [29,18.3,12,1,0,1.02,ally?grime:.36],
    [35,20.2,13,.6,0,1.14,ally?grime:.32],[42,21.5,12,0,0,1,ally?grime:.48],
    [46.6,20.1,10.46,-.54],[48.5,16,9.7,-.82,0,1.08],
    [51,10.35,8.65,-.9,0,.91],[52,7,6.8,-.4,0,.52]
  ]);
  loft(warmSkin,[[46,8.75,8.2,.43],[50,7.2,7.9,.67,0,.9],
    [53,6.45,7.32,1.16],[57,6.02,6.63,1.85,0,.74],[60,6.1,6.24,2.56,0,.65],
    [64,6.66,6.56,3,0,.48]],14,ally?grime:.29);
  if(ally){
    // Chest carrier, segmented straps, glow tape, pack with an antenna
    loft(shade,[[44,12,11.89,.17],[46,12.1,11.53,-.3],[48.6,11.6,10.58,-.23],
      [49.36,10.88,10.47,-.3,0,.72],[50.72,11.19,10.93,-.41],
      [52.28,10.53,10.35,-.54],[54.77,9.27,9.17,-.66,0,.61]],18);
    loft(0x393a35,[[53,9.7,9.28,0],[54.13,9.66,9.52,0],[55,9.2,9.12,0,0,.73],
      [56.16,9.46,9.64,.07],[58.16,8.91,8.87,0],[59,8,8.6,0]],18);
    loft(0x2c3130,[[10,16,12,.3],[15,18,13,.5],[35,21,15,.6],[41,20,13,.25]],12);
    block(0x2d3635,0,29,-17,29,36,13);
    block(0x424b48,0,31,-23,25,27,6);
    block(black,0,31,-26,22,8,1.6);
    block(aqua,0,31,-27,16,2.7,.55,0,0,.45);
    strut(black,[10,42,-20],[11,65,-24],.46,.25);
    for(let s of [-1,1]){
      // Shoulder webbing curves down into the chest carrier.
      loft(0x40443e,[[27,2.62,1.58,12.91,s*11.46],[36,2.74,1.47,12.25,s*11.36],
         [40,2.74,1.39,11.29,s*11.64],[43,2.68,1.42,10.67,s*11.87],
         [46.42,2.75,1.44,9.08,s*12.09],[49,2.93,2.42,6.46,s*12.4],
         [50.63,3.16,4.38,2.14,s*12.45],[51.59,2.94,4.83,-1.24,s*12.49],
         [52,1.57,2.41,-1.63,s*12.36]],12);
      strut(0x343834,[s*12.44,49.65,.75],[s*12.22,48.1,-13.3],2.71,2.62,-.2,12);
      for(let y of [43.54,45.25])block(black,s*11.97,y,11.4-(y-43.54)*.49,4.39,.58,1.17,s*.03);
      block(black,s*11,39,13.2,5.6,4.3,1);
      block(aqua,s*11,39,14,4.6,2.2,.7,0,0,.5);
      block(black,s*8,30,-26,2.1,32,1.5);
    }
    for(let j=-1;j<=1;j++){
      block(0x474d41,j*8,22,14-abs(j)*1.1,7,12,5);
      block(black,j*8,24,16-abs(j)*1.1,3,7,2);
    }
  }else if(big){
    for(let s of [-1,1]){
      lump(skin,s*11,37,10,11,10,6,.31);
      lump(warmSkin,s*12,46,-7,12,10,10,.43);
      strut(0x544b39,[s*14,5,8],[s*16,28,13.7],2.79,2.8,.25,5);
      strut(0x544b39,[s*16,28,13.7],[s*19,42,14.6],2.8,2.76,.25,5);
      strut(0x544b39,[s*19,42,14.6],[s*18,52,4],2.76,3,.25,5);
      strut(0x544b39,[s*18,52,4],[s*18,52,-9],3,3,.25,5);
      strut(0x544b39,[s*18,52,-9],[s*17,41,-15],3,2.8,.25,5);
      strut(0x544b39,[s*17,41,-15],[s*13,6,-8],2.8,2.8,.25,5);
      block(gun,s*18,39,16,7,6,5,-s*.12);
      block(0x72664f,s*18,39,18.6,4,2.4,.4,-s*.12);
      for(let j=0;j<3;j++) strut(warmSkin,[s*2,26-j*4,13],[s*14,28-j*4,10],1,2,.35);
    }
    strut(black,[-19,45,14],[3,20,14],3.2,3,.22,7);
    strut(black,[3,20,14],[17,8,10],3,2.8,.22,7);
    for(let j=0;j<7;j++){
      const x=-14+2.7*j, y=39-2.94*j;
      block(0x524c42,x,y,16.9,3.42,8.6,3.1,.72,.18);
      block(0x837762,x-1.17,y+1.2,18.53,3.5,1.44,.44,.72,.18);
    }
    lump(flesh,11,47,8,6,6,4,.25);
    if(kind==='titan'){
      // A burst rescue harness, coral growth and exposed signal flares.
      for(let s of [-1,1]){
        strut(0xb9561f,[s*17,12,11],[s*20,49,11],4.4,6.8,.23,9)
        for(let i=0;i<3;i++)block(i===1?0xf6b832:0x3f3733,s*19.2,31+i*5,16.7,9.2,3.6,2.2,s*.06,.26,i===1?.27:0)
        for(let i=0;i<10;i++){
          let x=s*(9+rand()*19),y=37+rand()*14,z=-7+rand()*13
          lump(i%3===0?0x8a3626:0x455050,x,y,z,6,5,6,.36)
          strut(i%2===0?0x7a5344:0xa89075,[x,y,z],[x+s*rand()*15,y+9+rand()*12,z-7],2+rand()*2,.13,.46,7)
        }
        for(let i=0;i<4;i++){
          lump(0x372321,s*(10+i*3),45-i,14,3.1,3.1,2.3,.22)
          lump(0xfc390f,s*(10+i*3),45-i,16,1.1,1.6,1.24,-.2,.89)
        }
      }
    }
  }else{
    // A tilted collar nestles against the neck and dips between the clavicles.
    const neckline=positions.length;
    loft(shade,[[48.8,11.41,10.12,.4,0,.6],[50.06,10.46,9.99,.4],
      [51.25,9.22,9.36,.21],[51.4,8.64,8.89,.24,0,.75],
      [50,7.51,8.37,.24,0,.28]],20,.19);
    for(let i=neckline;i<positions.length;i+=3){
      const z=positions[i+2]*100;
      positions[i+1]-=.01*max(0,z-1)*.27;
    }
    for(const s of [-1,1]){
      strut(warmSkin,[s*1.63,49.55,8.04],[s*5.29,60,4.53],.89,.99,.27,7);
    }
    if(vest){
      for(let y of [13,18]) trunk(0xbec1a7,[[y,16.6,11.9,.36],[y+3,16.7,11.9,.5]]);
      for(let s of [-1,1]) block(0xbec1a7,s*12,33,10.1,4.2,28,1.9,-s*.08,.27);
    }else if(fast || variant===1 || variant===4){
      loft(shade,[[33,7.5,3.2,-10],[39,13.2,6.9,-10],[45,16.2,8.9,-9.45],
        [48.21,15.49,9.76,-10],[49,14,8.74,-10,0,.53],[51,14.6,8.7,-9.85],
        [53.72,12.83,6.39,-8.12],[55,7.38,4.66,-7.21]],14,.17);
      for(let s of [-1,1]) {
        strut(shade,[s*2.3,44.5,10.9],[s*9.13,49.35,4.41],1.57,3.32,.24,9);
        strut(shade,[s*9.13,49.35,4.41],[s*10.71,51,-7],3.3,4.31,.19,9);
        strut(0xb2997b,[s*5,46,11.6],[s*5.53,36,14],.273,.27,.07,5);
        strut(0xb2997b,[s*5.53,36,14],[s*6.23,28-s*2,13.72],.27,.25,.07,5);
        strut(gun,[s*6.13,29-s*2,13.72],[s*6.32,27-s*2,13.7],.33,.34,.03,6);
      }
    }else{
      for(let s of [-1,1]){
        // Folded shirt collar with a dark seam and one raised point.
        loft(shirt,[[40, .48,.47,12.36,s*5.7],[44,3.12,1.18,10.9,s*6.47],
          [47.7,4.76,2.36,8.04,s*7.04],[50.3,3.62,3.61,4.99,s*8.14],
          [51.71,2.06,4.17,2.22,s*8.29]],9,.22);
      }
      block(shade,-9,32,11.09,8.49,8.44,1.33,.08,.28);
      block(shirt,-9,32.2,11.36,8.09,8,1.35,.08,.21);
      block(shirt,-9,35,11.87,8.27,2.45,1.35,.08,.18);
      for(let i=0;i<4;i++) block(hardware,0,39-i*7,13.82-i*.45,1,1,.6);
    }
    strut(shade,[0,41,13],[0,17,11.75],.58,.6,.23,4);
    // Open tears with stained edges and hanging strips.
    const side=variant%2?1:-1;
    if(variant%2===0) {
      for(let i=0;i<3;i++){
        const x=side*(5+i*2.65);
        strut(i===0?tar:flesh,[x,41,12.1-i*.92],[x-side*4,32-i*1.9,13.9-i*.65],.6,.14,.5,5);
      }
    }
    for(let i=0;i<4;i++){
      const x=(rand()-.5)*24,z=(rand()>.5?1:-1)*9;
      strut(shirt,[x,5,z],[x-1,-3-rand()*8,z+1],1+rand()*2,.25,.31,4);
    }
  }

  if(ally){
    pivot('gun',chest,0,43,0);
    // Contiguous cross sections give cuffs a clean edge where they meet
    // gloves. Each section is a distance along the arm and its two radii.
    function sleeve(c,a,b,profile,n=14,glow=0){
      const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const len=v.length();v.normalize();
      const u=new THREE.Vector3().crossVectors(v,new THREE.Vector3(0,0,1)).normalize();
      const w=new THREE.Vector3().crossVectors(u,v);
      loft(c,profile.map(([t,r,d=r,light=1])=>[len*t,r,d,0,0,light]),
        n,-.28,glow,[...u,...v,...w,...a]);
    }
    const fabric=0x303736,leather=0x24292a,steel=0x646b6d;
    for(const s of [-1,1]){
      const a=[s*shoulder,0,0], b=[s*26,s>0?-17:-22,s>0?24:15],
            c=s>0?[-6.84,-4.25,53]:[-12.54,-6.78,30.44];
      sleeve(shirt,a,b,[[-.28,1.52],[-.25,4.21],[-.18,6.69],[-.1,7.98],
        [0,8.41,8.66],[.11,8.5,8.71],[.27,8.19,8.33],[.32,8.1],
        [.68,7.33],[.73,7.08,7.23,.72],[.77,7.31,7.64,1.09],
        [.83,6.94,6.87,.78],[.89,7.11,7.19],[1.03,6.37,6.5,.79]],16);
      sleeve(shade,a,b,[[.33,8.25],[.345,8.5],[.655,7.95],[.67,7.56]],16);
      sleeve(aqua,a,b,[[.444,8.48],[.536,8.34]],16,.46);
      sleeve(black,a,b,[[.91,6.75],[1,6.88],[1.14,5.63],[1.2,3.09],[1.21,1.09]]);
      sleeve(shirt,b,c,[[-.027,5.58],[.047,6.38],[.112,6.68],[.163,6.21,6.39,.76],
        [.21,6.73,6.47],[.36,6.31,6.03],[.48,5.79,5.57],[.57,5.3,5.43,.74],
        [.61,5.63,5.6],[.68,5.23,5.15],[.712,5.37,5.46],[.741,4.68,4.66,.72]]);
      sleeve(leather,b,c,[[.724,5.36],[.742,5.48],[.831,4.83],[.85,4.37],[.945,4.16],[1,3.82]]);
      sleeve(fabric,b,c,[[.762,5.51],[.804,5.23]],14);
      lump(leather,...c,4.26,4.67,5.43,-.28,0,11);
      // The right hand wraps the grip; the support hand curls under the rails.
      for(let j=0;j<4;j++){
        const z=49.3+2.05*j,y=-5.03-1.71*j;
        const from=s>0?[-7,-5.9,z]:[-13,y,30];
        const bend=s>0?[-12.5,-5.17,z+.15]:[-11.3,y,33.92];
        const end=s>0?[-13.48,-1.6-.28*j,z+.16]:[-8.45,y-.19,33.61];
        strut(fabric,from,bend,1.18,1.04,-.33,7);
        strut(leather,bend,end,1.07,.79,-.33,7);
      }
      strut(leather,s>0?[-6,-4,49]:[-13,-4,29],s>0?[-6.6,.2,53]:[-10,-3,34],1.83,1.15,-.35,8);
    }
    // Chamfered receiver, rail, handguard and optical housing.
    function casing(color,z0,z1,y,w,h,r){
      const start=positions.length/3;
      tint.set(color);surface=0;
      for(const z of [z0,z1]){
        for(const [x,v] of [[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r],
          [-w+r,-h],[w-r,-h],[w,-h+r]])vertex(-10+x,y+v,z,v>0?1:.73,-.38,0);
      }
      for(let i=0;i<8;i++){
        const k=start+i,l=start+(i+1)%8;
        indices.push(k,l,l+8,k,l+8,k+8);
      }
      for(let i=1;i<7;i++)indices.push(start,start+i+1,start+i,start+8,start+i+8,start+i+9);
    }
    casing(leather,4,24,-1.14,2.42,3.59,1.32);
    casing(black,17,25,.7,2.79,3.48,.86);
    casing(0x42494c,23,45.3,.74,2.84,3.82,.92);
    casing(black,22.5,45.65,4.31,2.44,.63,.28);
    casing(gun,43.74,64.3,1.46,3.04,3,.94);
    for(let j=0;j<22;j++)block(gun,-10,5.06,23+j*1.89,4.18,.76,1.1);
    for(let s of [-1,1]){
      const x=-10+s*2.87;
      block(black,x,2.1,34,.34,2.13,9.36);
      block(steel,x+s*.17,2.11,35,.29,1.28,5.94);
      block(black,x+s*.34,2.11,36,.48,.75,2.67);
      block(steel,x,-1.69,39,.29,.46,7.32);
      for(const z of [25.32,28.31,42.64])
        strut(black,[x,-.36,z],[x+.33*s,-.36,z],.51,.48,-.28,8);
      for(let j=0;j<6;j++){
        const z=46.31+j*2.95;
        block(black,-10+s*3.06,2.36,z,.26,.93,2.13);
        block(leather,-10+s*3.19,.28,z,.53,1.93,1.35);
      }
    }
    block(black,-10,-8,40,4.24,14,7);
    block(leather,-10,-13,40,4.64,2.52,7.34);
    for(let i=-1;i<=1;i++)block(gun,-10,-8,40+i*1.68,4.39,8.1,.61);
    strut(black,[-10,1.65,64],[-10,1.65,84],1.22,1.08,-.31,12);
    for(const z of [64.3,66.79,78.35])
      strut(gun,[-10,1.65,z],[-10,1.65,z+.61],1.48,1.48,-.27,12);
    strut(gun,[-10,1.65,79],[-10,1.65,85],1.78,1.73,-.28,14);
    for(const z of [80.21,82.33])strut(black,[-10,1.65,z],[-10,1.65,z+.81],1.83,1.81,-.27,14);
    strut(black,[-10,1.65,84.8],[-10,1.65,85.09],1.22,1.22,-.3,12);
    block(black,-10,6,61,3.42,1.78,2.71);
    for(const x of [-11.06,-8.94])block(gun,x,7.57,61,.38,2.27,1.24);
    block(black,-10,6.48,31,3.9,2.36,6.6);
    strut(black,[-10,9,27],[-10,9,37],2.42,2.42,-.2,16);
    for(const z of [26.3,29.22,34.28,36.1])
      strut(gun,[-10,9,z],[-10,9,z+1.17],2.62,2.62,-.3,16);
    strut(0x386268,[-10,9,37],[-10,9,37.34],2.04,2.04,-.2,16);
    strut(gun,[-10,10,31.91],[-10,12.2,31.91],1.22,1.15,-.31,12);
    strut(black,[-7,.08,58],[-7,.08,70],1.69,1.69,-.27,12);
    strut(gun,[-7,.08,66.52],[-7,.08,70.3],2.03,2.11,-.25,14);
    strut(0xfff4d9,[-7,.08,70.3],[-7,.08,70.4],1.56,1.56,0,14,.85);
  }else{
    for(const s of [-1,1]) {
      const u=big?1.47:fast?.93:1, v=big?1.54:1;
      const arm=pivot('arm'+s,chest,s*shoulder,43,0);
      const torn=big||((s+variant+1)%3===0);
      loft(skin,[[-32,4.5*u,5*u,0,0,.78],[-27,5*u,5.9*u],[-19,5.2*u,6.9*u,1],
         [-11,6.3*u,6.9*u,.5],[-5,6.6*u,6.8*u],[1,7*u,7.4*u],[6,4.2*u,5*u]],9,.25);
      if(!big) {
        const end=torn?-7:-20;
        const start=positions.length;
        loft(shirt,[[end,7,7.6,0,0,.7,.4,5],[end+1.72,7.25,8,0,0,.89,.32],
          [end+2.65,7,7.58,0,0,.66,.27],
          ...torn ? [] : [[-15,7.01,7.87],[-12,7.27,8.45,.06],[ -10,6.89,8.17,.11,0,.78]],
          [-4,7.8,8.2],[.3,7.81,8.7,0,-s*.73],[3.16,7.34,8.43,0,-s*1.6],
          [5.66,6.19,6.95,0,-s*3.17],[6.89,4.47,5.39,0,-s*4.82],
          [7.2,2.81,4.41,0,-s*6.07]],12);
        // The inner seam stays anchored to the chest as the arm swings up.
        for(let i=start;i<positions.length;i+=3){
          const x=positions[i]*s*100,y=positions[i+1]*100-arm.home[1];
          const t=min(1,max(0,(21.61-x)/6.47))*min(1,max(0,(y+5)/10.5));
          const j=i/3*4;
          joints[j+1]=chest.id;weights[j]=1-t;weights[j+1]=t;
        }
        if(vest || fast){
          loft(vest?0xc9c5ad:0xae9b80,[[end+1,7.38,8.2],[end+3,7.65,8.55]],9,.2);
        }
      }else{
        lump(skin,0,2,0,12,11,11,.41);
        lump(warmSkin,1,-13,5,8,11,7,.35);
      }
      const elbow=pivot('elbow'+s,arm,0,-29,0);
      loft(skin,[[-29,3.3*v,3.7*v],[-24,3*v,3.45*v,0,0,.84,.47],
         [-17,3.85*v,4.1*v,.6],[-9,5.1*v,5.5*v,.55,.25],[0,4.7*v,4.8*v],
         [3,4*v,4.2*v]],9,.35);
      if(big || variant===2) loft(gun,[[-24,3.6*v,4.1*v],[-20,4.05*v,4.45*v]],8,.14);
      if(big) for(let i=0;i<3;i++)
        strut(hardware,[s*5.5,-7-i*5,0],[s*9,-5-i*5,-4],1.6,.17,.19,5);
      // Splayed, curled fingers and dirty nails.
      pivot('wrist'+s,elbow,0,-26,0);
      loft(warmSkin,[[-10,2.13*v,4.18*v,0,-s*.65],[-7,2.66*v,4.47*v,0,-s*.16],
        [-4,2.94*v,4.16*v],[-2,2.94*v,3.84*v],[1.7,2.84*v,3.24*v]],9,.36);
      const palm=big?-10:-9;
      for(let i=0;i<4;i++){
        const d=(i-1.5)*2.05*v, y=palm-(4.7-abs(i-1.4)) *v;
        strut(warmSkin,[0,palm+1,d],[-s,y,d*1.18],1.16*v,.95*v,.42,6);
        strut(i===1?flesh:warmSkin,[-s,y+.5,d*1.18],[-s*3.7,y-3.37*v,d*1.22],v,.51*v,.41,6);
        strut(0x67554e,[-s*2.02,y-1.76*v,d*1.22],[-s*3.34,y-3.71*v,d*1.25],.62*v,.27*v,.24,4);
      }
      strut(warmSkin,[0,-3,2],[-s*3.36,-6,5.8],2.25*v,1.54*v,.33,6);
      strut(warmSkin,[-s*3.12,-5.59,5.64],[-s*6.6,-9.22,6.11],1.57*v,.87*v,.35,6);
    }
  }

  // One continuous surface from the lower lip over the cheeks and eye sockets.
  // More samples on the front keep the silhouette smooth without tessellating
  // the back of the skull. The jaw shares its boundary vertices with the face.
  const head=pivot('head',chest,0,55,3.7);
  const jaw=pivot('jaw',head,0,9,1.2);
  joint=head;
  const clamp=x=>min(1,max(0,x)), bell=x=>Math.exp(-x*x);
  const skinTint=new THREE.Color(skin),bruise=new THREE.Color(0x432e34);
  const lip=new THREE.Color(0x542327), throat=new THREE.Color(0x180a0c);
  const shapes=[
    // height, radius, depth, forward shift
    [1.95,2,3,5.4],[2.5,4.1,4.9,4.9],[3.4,5.5,6.3,4.2],[4.55,6.2,7,3.18],
    [5,6.38,7.3,3.06],[5.36,6.54,7.5,3.13],[5.66,6.7,7.6,3],
    [5.94,6.85,7.8,2.4],[6.62,7.08,8.25,2],[7.38,7.22,8.5,1.94],
    [7.66,7.34,8.7,1.92],[8.06,7.42,8.9,1.8],[8.44,7.51,9.1,1.45],
    [9.2,7.62,9.35,1.2],[10,7.7,9.6,.98],[10.76,7.86,9.7,.78],
    [11.2,8.03,9.78,.68],[11.71,8.25,9.9,.53],[12.35,8.46,10,.42],
    [13.35,8.56,10,.27],[14.1,8.56,10.1,.14],[14.65,8.6,10.1,.08],
    [15.45,8.63,10.24,0],[16.13,8.67,10.28,0],[16.7,8.68,10.47,0],
    [17.22,8.7,10.55,0],[17.8,8.72,10.62,0],[18.48,8.75,10.63,-.06],
    [19.4,8.82,10.58,-.13],[20.35,8.9,10.45,-.17],[22,8.96,10.24,-.4],
    [24,8.71,9.8,-.63],[26.1,7.75,8.83,-.7],[27.7,6.2,7.6,-.76],
    [28.95,4.12,5.37,-.84],[29.6,2.35,3.15,-.8],[29.86,.71,.8,-.8]
  ];
  // A respirator covers the allies' lower faces and goggles cover their eyes.
  const rows=ally ? shapes.filter((row,i)=>i%4===0||i>=31):shapes;
  const half=ally?6:15, sides=half*2+(ally?10:12);
  const first=positions.length/3;
  surface=0;
  const bite=big ? 1.07:fast?.98:.93+.12*rand(), jawWidth=big?1.07:fast?.95:.94+.12*rand();
  const sneer=(variant%2?1:-1)*(.14+.17*rand());
  const beard=!ally && !fast && (variant===2||variant===5);
  for(let r=0;r<rows.length;r++) {
    const [y0,rx,rz,offset]=rows[r];
    for(let k=0;k<sides;k++){
      const front=k<=half*2, u=(k-half)/half;
      const a=front ? 1.571*u*(.674+.326*u*u) : PI*(.5+(k-half*2)/(sides-half*2));
      let x=sin(a)*rx, y=y0, z=offset+cos(a)*rz;
      let light=.87+.1*cos(a)+.08*clamp((y-8)/5),stain=ally?-.3:.16;
      let weight=clamp((10.7-y)/6)*clamp((z+6)/10);
      tint.copy(skinTint);
      if(front && !ally){
        const q=abs(x), ridge=bell((q-3.6)/3.15), eyeLine=15.43+.117*(q-3.3);
        const socket=ridge*bell((y-eyeLine)/1.45);
        const brow=bell((y-17-.27*q)/.77)*bell((q-3.1)/3.1);
        const cheek=bell((q-5.45)/2.36)*bell((y-12.87)/1.37);
        const hollow=bell((q-5.91)/1.6)*bell((y-9.15)/2.47);
        const furrow=bell((q-.83)/.41)*bell((y-18.54)/1.18);
        const underEye=bell((y-13.14-.134*q)/.38)*ridge;
        const bridge=bell(q/1.08)*bell((y-13.78)/3.11);
        const tip=bell(q/1.18)*bell((y-11.74)/.94);
        const wing=bell((q-1.58)/.75)*bell((y-11.25)/.68);
        const nostril=bell((q-1.12)/.54)*bell((y-10.87)/.36);
        const fold=bell((q-2.24-(11.1-y)*.59)/.38)*bell((y-9.5)/2.19);
        const upperLip=bell((q-.63)/.34)*bell((y-9.59)/.97);
        z+=brow*1.17-socket*.91+cheek*1.42-hollow*.79-.39*fold-.26*furrow-.22*underEye
          +2.35*bridge+1.88*tip+1.61*wing-.61*nostril+.29*upperLip;
        light*=1-.71*socket+.1*brow+.11*cheek-.4*hollow-.49*fold-.34*furrow-.28*underEye;
        light*=1-.91*nostril-.38*bell((y-10.43)/.51)*bell(q/2.16);
        tint.lerp(bruise,min(.96,.86*socket+.29*underEye+.38*hollow+.26*wing));
        if(beard) tint.lerp(bruise,.47*clamp((9-y+.59*q)/3));
        const scab=bell((x-4.52+.39*(y-14))/.32)*bell((y-14)/4.1);
        stain+=.46*scab+.15*socket+.19*fold;
        // Rings turn inwards to the gums. Wrapping the teeth in this recess
        // preserves the profile at grazing angles, even with the jaw open.
        const t=q/(bite*3.65), lips=clamp((1.12-t)*4.3);
        const corner=bell((t-.98)/.17)*bell((y-6.66)/1.23);
        const ring=bell((y-6.59)/2.41), inner=y>=5.94&&y<=7.38;
        const warp=clamp((9.26-y)/1.75)*clamp((y-3)/2)*clamp(1.65-t);
        y+=warp*((6.65-y)*.52*min(1,t*t)+.34*(1-min(1,t*t))+sneer*x*.29);
        if(y0>=5.66&&y0<=8.44)y+=.14*bell((q-.98)/.75);
        const inset=inner?y0===6.62?2.48:1.09:0;
        z+=ring*lips*(.95-.32*t*t)-inset*lips-.49*corner;
        x*=1+(jawWidth-1)*clamp((10.5-y)/6);
        if(inner)tint.lerp(throat,lips);
        else tint.lerp(lip,lips*(.88*bell((y0-5.54)/.63)+.88*bell((y0-7.8)/.63)));
        light*=1-.33*ring-.24*corner-.32*lips*bell((y0-6.6)/1.08);
        stain+=.38*ring*clamp(1.39-t)+.15*corner;
        if(inner)stain-=.56*lips;
        weight=mix(weight,clamp((7.35-y0)/1.45),clamp((8.1-q)/4.2));
      }
      vertex(x,y,z,light,stain,0);
      const i=weights.length-4;
      joints[i+1]=jaw.id;
      weights[i]=1-weight;weights[i+1]=weight;
      if(r){
        const j=first+r*sides+k,l=first+r*sides+(k+1)%sides;
        indices.push(j-sides,l-sides,l,j-sides,l,j);
      }
    }
  }
  const top=first+(rows.length-1)*sides;
  for(let i=1;i<sides-1;i++)indices.push(first,first+i+1,first+i,top,top+i,top+i+1);
  for(const s of [-1,1]){
    loft(warmSkin,[[10.52,.48,.47,-.21,s*8.44],[11.4,.95,1.25,-.03,s*8.73],
      [14.5,1.15,1.69,-.39,s*8.88],[16.3,.9,1.27,-.62,s*8.82],[16.9,.47,.77,-.78,s*8.84]],9,ally?-.23:.13);
    if(ally) continue;
    lump(0x55332f,s*9.19,13.81,.48,.54,1.58,.74,.18,0,8);
    // Wrap lids around the cornea and darken their inner edges.
    const iris=big?0xd75c23:fast?0x958867:0x70776b, sclera=big?0xe7ae84:0xb8b6a6;
    const eyeStart=positions.length/3, segments=14;
    const open=big?.78:fast?.93:.78+rand()*.13;
    for(const [w,h,d,c,glow] of [
      [2.46,1.38,-.86,warmSkin,0],[2.11,.91,-.36,0x5c4641,0],
      [1.8,.68,.1,0x351d21,0],[1.64,.56,.05,0x130d11,0],
      [1.46,.54,.08,sclera,.085],[.68,.52,.36,sclera,.15],
      [.52,.51,.39,0x322923,.09],[.45,.455,.43,iris,big?.72:.31],
      [.22,.24,.46,iris,.42],[.19,.22,.47,0x141113,.01],[.01,.01,.477,0x0d0c0c,0]
    ]){
      tint.set(c);
      const ring=positions.length/3;
      for(let i=0;i<segments;i++){
        const a=i*2*PI/segments, dx=cos(a)*w, dy=sin(a)*h*open;
        const z=9.27+d-.424*dx*s-.068*dx*dx;
        const tilt=dx*s*(dy>0?.22:.071);
        vertex(s*3.49+dx,15.45+dy+tilt,z,1-.33*max(0,sin(a)),-.39,glow);
        if(ring!==eyeStart){
          const j=ring+i,l=ring+(i+1)%segments;
          indices.push(j-segments,l-segments,l,j-segments,l,j);
        }
      }
    }
    lump(0xffedd2,s*3.49+.126,15.61,9.74-s*.054,.077,.079,.049,-.35,.82,6);
    strut(hair,[s*1.17,17.3,11.16],[s*3.37,18.13,10.74],.17,.39,.04,6);
    strut(hair,[s*3.37,18.13,10.74],[s*5.14,18.63,9],.39,.27,.03,6);
    strut(hair,[s*5.14,18.63,9],[s*6.74,18.61,6.91],.27,.09,.03,6);
    lump(0x2a191c,s*1.15,10.97,11.45,.51,.22,.53,.12,0,7);
  }
  if(ally) {
    const maskStart=positions.length;
    loft(black,[[.98,5.11,5.76,3],[1.59,6.31,7.39,3],[3.87,7.17,8.61,3],[6,7.6,9.7,3],
      [8.47,8.17,10.06,3],[10.6,8.4,10.3,2.8],[11.44,8.49,10.47,2.7],
      [11.94,8.56,10.41,2.69],[12.4,8.2,9.9,2.6]],22,-.2);
    // The lower half follows the mandible while the bridge stays on the nose.
    for(let i=maskStart;i<positions.length;i+=3){
      const weight=clamp((12.4-(positions[i+1]*100-head.home[1]))/7.8);
      const j=i/3*4;
      joints[j+1]=jaw.id;weights[j]=1-weight;weights[j+1]=weight;
    }
    loft(0x202328,[[13.3,9.94,11.4],[17.8,9.92,11.36]],16);
    strut(black,[0,13.4,11.8],[0,16.96,12.3],1.11,1.32,-.36,8);
    for(const s of [-1,1]){
      const start=positions.length/3,n=22;
      for(const [w,h,d,c,m] of [
        [4.71,3.14,8.46,black,.52],[5.08,3.52,11.24,black,.94],
        [4.85,3.31,12.37,0x34393a,1],[4.17,2.71,12.74,black,.96],
        [3.95,2.48,12.53,ece?0x465858:0x1b3c46,1],
        [3.52,2.17,12.83,ece?0x4c6360:0x254655,1],
        [2.36,1.51,13.12,ece?0x536462:0x284955,1],
        [.06,.05,13.33,ece?0x526361:0x254656,1]
      ]){
        tint.set(c);surface=0;
        const ring=positions.length/3;
        for(let i=0;i<n;i++){
          const a=i/n*PI*2, rounded=v=>Math.sign(v)*abs(v)**.72;
          const x=rounded(cos(a))*w,y=rounded(sin(a))*h;
          vertex(s*4.53+x,15.58+y-.027*x*s,d-.34*x*s-.027*x*x,
            m*(1+.54*sin(a)*min(1,w)),-.32,w<4?.045:0);
          if(ring!==start){
            const j=ring+i,l=ring+(i+1)%n;
            indices.push(j-n,l-n,l,j-n,l,j);
          }
        }
      }
      strut(0x9aafb5,[s*2.16,17.09,13.78],[s*4.67,17.16,13.16],.091,.075,-.24,4,.09);
      strut(0x9aafb5,[s*4.66,17.16,13.16],[s*6.93,17.02,12.24],.078,.023,-.24,4,.09);
      block(0x4c5352,s*9.45,15.5,4.9,1.3,3.3,2.12);
      for(let y of [14.36,16.72]) strut(black,[s*9.52,y,4.94],[s*10.21,y,4.94],.29,.29,-.25,8);
    }
    if(ece){
      loft(hair,[[17,9.9,10,-2],[20,10.1,11.23,-1.25],[22,10.34,11.87,-1.21],
        [26,9.9,11.67,-1.69],[28.54,8.86,10.77,-2.42],[30,7.8,9.9,-3],
        [31.2,5.8,7.89,-3.6],[32,3,4,-4]],18,-.3);
      loft(hair,[[19.18,2.18,2.49,-13.04],[20.2,4.36,4.77,-13.68],
        [22.46,6.69,6.19,-14.02],[25,7.43,6.73,-14.16],
        [27.21,7.31,6.68,-14.11],[29.54,6.56,5.89,-13.92],
        [31.1,5.34,5.11,-13.75],[32.28,3.61,3.47,-13.51],
        [32.84,1.3,1.76,-13.12]],16,-.29);
      for(let s of [-1,1]){
        loft(hair,[[7.34,.13,.25,4,s*9.33],[10.31,.69,1.03,4.11,s*9.49],
          [14,1.04,1.61,3.19,s*9.11],[18,1.41,2.02,3.37,s*8.98],
          [22,1.71,2.34,2.77,s*8.4],[24.2,1.64,1.72,2.45,s*7.41]],10,-.3);
        loft(hair,[[5.4,.23,.47,-7.58,s*8.97],[9.74,1.51,1.67,-6.18,s*8.83],
          [12,1.98,2.14,-5.79,s*8.16],[16.11,2.38,3.03,-4.67,s*7.96],
          [19.49,2.89,4.91,-4.34,s*7.51],[23.71,1.44,2.75,-3.26,s*7]],11,-.25);
        for(let i=0;i<9;i++){
          const x=s*(8.74+rand()*1.24),z=rand()*8-5;
          strut(i%3===0?0x4a2e25:hair,[x-.31*s,22.81,z],[x+s*.89,7+rand()*7,z-2.8],.27,.039,-.3,5);
        }
      }
      for(let i=0;i<15;i++){
        const x=i*.58-4.3,z=10.33-.055*x*x,y=19.91+rand()*1.35+.64*abs(sin(.91*x));
        loft(i%4===1?0x3c201e:hair,[[y,.047,.056,z+.06,x+.66],
          [22.11,.42,.38,z,x],[24.45,.62,.63,z-.95,x-.91],
          [25.53,.41,.51,z-2.43,x-1.45]],6,-.29);
      }
      joint=jaw;
      for(let i=0;i<3;i++) {
        const y=1.41-i*2.25,z=12.24-i*.38;
        for(const s of [-1,1]){
          strut(shade,[s*7,y+.4,6.79],[s*4.16,y,z-1.19],.54,.56,-.3,7);
          strut(shade,[s*4.16,y,z-1.19],[0,y-.36,z],.56,.53,-.3,7);
        }
      }
    }else {
      loft(shade,[[17.23,9.9,11.6,-.5],[17.62,10.13,11.77,-.46],
         [19.2,10.53,12.11,-.52],[21.63,10.64,12.22,-.5],[24.58,10.06,11.5,-.62],
         [26.78,9.23,10.43,-.96],[28.69,7.98,9.06,-1],
         [29.73,6.49,7.27,-1],[30.54,4.44,5.11,-1],[30.84,2.21,2.57,-1]],22);
      lump(shade,0,19.5,10.6,10.9,.79,8,-.13,0,20);
      lump(black,0,30.87,-1,1.13,.41,1.13,-.3,0,10);
      block(black,0,24,10.8,7,4,1);
      block(aqua,0,24,11.5,4,1,.6,0,-.1,.21);
      joint=jaw;
      for(let s of [-1,1]){
        strut(gun,[s*4.4,-2,7.8],[s*7.27,-3,12.8],3.9,3.3,-.27,11);
        strut(black,[s*7.27,-3,12.8],[s*7.55,-3.1,13.32],2.66,2.66,-.25,11);
        strut(0x2b3939,[s*7.55,-3.1,13.32],[s*7.64,-3.11,13.48],1.94,1.94,-.32,11);
        for(let k=-1;k<=1;k++){
          const y=-3.12+k*.94;
          strut(0x111415,[s*6.49,y,14.36],[s*8.84,y,12.97],.24,.24,-.26,5);
        }
      }
    }
  }else{
    if(vest){
      loft(0xca8228,[[17.7,11.3,14,.5],[19.2,11.7,14,.5],[20,10.8,11.8,-1],
                   [24,10.7,11.8,-1],[29,8.8,9,-1],[31,5.2,6,-1]],14,.17);
      block(0xb9792a,0,26,-.7,4.3,12,16);
    }else if(!big && variant!==2){
      // Grow a crown from the skull profile. Its lower border curves down by
      // the temples, behind the ears and around the nape.
      const cropped=variant===0||variant===5, tilt=variant%2?1:-1;
      const hairLine=(a)=>13.8+8.75*cos(a)+1.54*sin(a*2.5)**2-
        4.19*bell((abs(a)-1.29)/.18)+1.01*sin(a)*tilt;
      function scalp(a,y,lift){
        a=Math.atan2(sin(a),cos(a));
        y=clamp((y-1.95)/27.9)*27.9+1.95;
        const j=shapes.findIndex(row=>row[0]>=y), l=shapes[max(0,j-1)],h=shapes[j];
        const f=(y-l[0])/max(.001,h[0]-l[0]), push=clamp((y-25)/5);
        return [(mix(l[1],h[1],f)+lift*(1-push))*sin(a)+push*tilt*.45,
          y+lift*push,(mix(l[2],h[2],f)+lift*(1-push))*cos(a)+mix(l[3],h[3],f)];
      }
      const count=30;
      surface=-1;
      tint.set(hair);
      let root=positions.length/3;
      for(let row=0;row<7;row++){
        for(let i=0;i<count;i++){
          const a=(i/count-.5)*PI*2, y=mix(hairLine(a),29.85,1-(1-row/6)**1.65);
          const lift=(row===0?.16:cropped?.59:1.37)+rand()*.31;
          vertex(...scalp(a,y,lift),row===0?.56:.87+rand()*.41,.06,0);
          if(row){
            const j=root+count*row+i,l=root+count*row+(i+1)%count;
            indices.push(j-count,l-count,l,j-count,l,j);
          }
        }
      }
      root+=6*count;
      for(let i=1;i<count-1;i++)indices.push(root,root+i,root+i+1);
      for(let i=0;i<57;i++){
        const a=(rand()-.5)*3.64, y=hairLine(a), w=.02+rand()*.074;
        const j=positions.length/3, len=(cropped?.9:3.91)*rand();
        const d=tilt*(.09+len*.047);
        vertex(...scalp(a-d,y-len,.23),.44,.03,0);
        vertex(...scalp(a+w,y+1.19,cropped?.75:1.41),1,.03,0);
        vertex(...scalp(a-w,y+1.19,cropped?.75:1.41),.63,.03,0);
        indices.push(j,j+1,j+2);
      }
    }
    if(big || (!vest && variant%2===1)){
      strut(tar,[1.98,25.2,8.42],[5.12,19.31,8.52],.51,.19,.46,6);
      strut(flesh,[2.48,24.92,8.31],[5.72,19.61,7.86],.32,.08,.35,5);
    }
    // The lower teeth follow the same hinge that deforms the chin.
    for(const lower of [false,true]){
      joint=lower?jaw:head;
      for(let i=-3;i<=3;i++){
        if(!lower && abs(i)>1 && rand()<.18)continue;
        const x=i*.91*bite+rand()*.036, depth=11.26-x*x*.117-(lower?1.33:0);
        const y=(lower?5.68-9:8.12)+(lower?.035:-.052)*x*x+sneer*x*.28;
        const w=(abs(i)<2?.45:.4)*bite, h=.64+rand()*.34;
        const shade=rand()>.28?0x9a8668:0x69523d;
        loft(shade,lower?[
          [y-.19,w,.35,depth-.2,x,.44],[y+.17,w,.34,depth,x,.84],
          [y+h,w*.81,.19,depth+.13,x,.87]
        ]:[
          [y-h,w*.86,.23,depth+.07,x,.97],[y-.32,w,.33,depth,x,.86],
          [y+.16,.8*w,.28,depth-.15,x,.54]
        ],6,.03);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('wear',new THREE.Float32BufferAttribute(extras,3));
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(joints,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geometry.computeVertexNormals();
  return {geometry,rig};
}

// Facing local +Z. The group's origin remains under its feet even when posed.
const posing = new WeakMap();
export function createActor(kind='infected', seed=0) {
  const ally=kind==='ally',big=kind==='brute'||kind==='titan',fast=kind==='runner';
  const variant=abs(seed|0) % (ally||fast?2:big?1:designs.length);
  const key=kind+variant;
  if(!looks.has(key)) looks.set(key,build(kind,variant));
  const {geometry,rig}=looks.get(key);
  const group=new THREE.Group();
  const material=new THREE.MeshPhongMaterial({
    map:textile(),vertexColors:true,specular:0x393c40,shininess:22
  });
  material.onBeforeCompile=dye;
  const mesh=new THREE.SkinnedMesh(geometry,material);
  const bones=[], byName={};
  for(const part of rig){
    const bone=new THREE.Bone();
    (part.parent<0?mesh:bones[part.parent]).add(bone);
    bone.position.set(...part.local).multiplyScalar(.01);
    bone.name=part.name;
    byName[bone.name]=bone;
    bones.push(bone);
  }
  mesh.bind(new THREE.Skeleton(bones));
  byName.head.scale.set(big?.95:ally?.94:.911,ally?.92:.89,ally?.948:.922);
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.75,0),1.75);
  mesh.castShadow=mesh.receiveShadow=true;
  const rand=randomizer(Math.imul(seed|0,1234567));
  const height=big?1.225:ally?(variant===1?.968:1.015):fast?.965:.99+rand()*.041;
  const width=big?1.45:ally?(variant===1?.932:1.046):fast?.865:.94+rand()*.18;
  mesh.scale.set(width,height,width);if(kind==='titan'){mesh.scale.multiplyScalar(1.26);mesh.scale.x*=1.06}
  group.add(mesh);
  const offset=rand()*PI*2;
  posing.set(group,{bones:byName,material,ally,big,fast,offset,hand:seed%2===0?1:-1,
    phase:offset,last:-1,tempo:.94+rand()*.12});
  group.name=kind;
  updateActor(group,0,0,0,0,0);
  return group;
}

export function updateActor(group,time,speed=0,attack=0,hurt=0,dead=0,speech=0,side=0,height=.55) {
  const p=posing.get(group);
  if(!p)return;
  const {bones:b,ally,big,fast,material,offset,hand,tempo}=p;
  const t=time*tempo+offset, dt=p.last<0 ? 0 : max(0,min(.12,time-p.last));
  p.last=time;
  const down=dead*dead*(3-2*dead), live=1-down;
  // Torso twist follows the point of contact. The knees buckle just before a fall.
  const buckling=ally?0:sin(PI*dead)**2;
  const impact=side*hurt*live*(big?.57:1);
  const m=speed*live, claw=live*attack, flinch=live*hurt*(big?.72:1);
  p.phase+=dt*tempo*(2.6+(big?4.9:fast?10:ally?8:6.7)*m);
  const step=sin(p.phase), swing=step*m, beat=cos(p.phase);
  const voice=ally ? live*min(1,max(0,speech)):0;
  const idle=sin(t*2.9), jolt=ally?0:(.65*sin(4.7*t)+.35*cos(8*t));
  const drag=ally?0:hand*live*(.39+.61*cos(t*1.21));
  const breath=sin(t*2.68+.45)*live;
  b.chest.scale.set(1+.006*breath,1+.003*breath,1+.016*breath+.009*voice);
  const wobble=hand*(ally?.005:.05)+jolt*.033;
  // Crouch under the stride, then shift weight toward the planted boot.
  const crouch=ally?.15:fast?.29:big?.18:.12;
  const lean=live*((ally?.025:fast?.29:big?.214:.14)+.054*m+.023*idle+.118*claw)-.29*flinch;
  b.hip.position.set(.029*m*beat+.008*drag*swing,
    mix(.88-.406*crouch*crouch-.084*swing*swing-.017*m+.004*idle,ally?.193:.128,down)-buckling*(.08+.075*(1-height)),
    -.12*down);
  b.hip.rotation.set(-1.556*down,.115*swing-.18*hand*down,.21*side*down+.07*impact);
  b.chest.rotation.set(lean-.05*down,
    -(ally?.135:.284)*swing + live*wobble*.5-.36*claw*hand+.31*impact,
    live*wobble+.053*swing+hand*.12*flinch-.135*impact+.09*down*hand,'YXZ');
  b.head.rotation.set(-.78*lean+.055*idle*live+.11*claw-(.07+.26*height)*flinch-.04*down+.025*voice,
    .15*swing+live*(ally?.08:.21)*cos(t*1.83)+hand*.85*down+.21*height*impact,
    -live*(ally?.02:.105)*(sin(2*t)+hand)+hand*.24*flinch+.056*drag*m);
  b.jaw.rotation.x=ally?.114*voice:.064+.063*sin(t*3.1)*live+claw*.275+flinch*.14+.14*down;
  if(b.gun){
    b.gun.position.z=-.06*claw;
    b.gun.rotation.x=-lean+.045*idle*live+.032*m*beat-.073*claw+.52*down;
    b.gun.rotation.y=.1+.032*swing+.59*hand*down;
  }
  for(let s=-1;s<=1;s+=2){
    const lift=max(0,s*beat)*m*(1-.093*s*drag), fwd=s*swing;
    const thigh=-crouch*live-.47*fwd-.51*lift-.12*claw-.13*down-.31*buckling;
    const knee=2*crouch*live+lift*1.21+.22*claw+.216*down+.68*buckling;
    b['thigh'+s].rotation.set(thigh,0,s*(.05+down*.13));
    b['shin'+s].rotation.x=knee;
    b['foot'+s].rotation.set(-thigh-knee+lift*.71+s*.117*down,s*.135,0);
    if(!ally){
      const leading=s===hand;
      const idleArm=fast?-.37:big?-.34:leading?-.43:-.14;
      const wind=idleArm+.064*idle+.095*jolt+(fast?.89:.63)*fwd-(leading?.35:.17)*m+.11*s*drag;
      const reach=leading?-1.9:-1.51;
      b['arm'+s].rotation.set(
        mix(mix(wind,reach,claw)+flinch*.52, .03+.12*s,down),
        -s*(.024+.27*claw),s*(.136+.084*m+.1*flinch+.52*down+.032*idle),
        'YXZ');
      b['elbow'+s].rotation.set(
        -live*(.29+(fast?.7:.4)*m+.11*jolt)*(1-.82*claw)-.216*down,
        -s*.14,-s*(.1+.27*claw));
      b['wrist'+s].rotation.set(-.16+.14*sin(4*t+s)+.33*claw-.22*fwd,
        -s*(.21+.51*claw+.19*drag),s*(.22*jolt+.11*idle+.34*claw));
    }
  }
  // Green carries the brightness of eye shine and reflective tape in dye().
  material.emissive.setRGB(.052*flinch,live,.004*flinch);
}
