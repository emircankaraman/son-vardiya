import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {can,tex,rng} from './textures.js';

// A single sheet for painted steel, sawn boards, stencils and equipment labels.
function supplyMaterial(){
  const options={vertexColors:true,shininess:16,specular:0x292724};
  if(typeof document==='undefined')return new T.MeshPhongMaterial(options);
  const c=can(1024,768),r=rng(1869);
  for(let tile=0;tile<6;tile++){
    c.save();c.translate(tile%2*512,Math.floor(tile/2)*256);
    c.beginPath();c.rect(0,0,512,256);c.clip();
    c.fillStyle=['#dbd6cc','#ad875f','#4a543a','#a53225','#997555','#d4c7a4'][tile];
    c.fillRect(0,0,512,256);
    if(tile===1||tile===4){
      for(let i=0;i<570;i++){
        let x=r()*710-240,y=r()*256;
        c.strokeStyle=r()>.45?'#371a0b44':'#e8d2ac44';c.lineWidth=.4+r()*3;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+100,y+r()*13-6,x+260*r(),y+4*r());c.stroke();
      }
    }
    if(tile===2||tile===3){
      c.fillStyle=tile===2?'#e1c57d':'#efe8d8';
      if(tile===3){
        c.fillRect(225,26,62,151);c.fillRect(181,71,150,61);
      }else for(let x of [198,256,314]){
        c.fillRect(x-18,86,36,77);c.fillRect(x-19,167,38,8);
        c.beginPath();c.moveTo(x-18,82);c.lineTo(x-12,64);c.quadraticCurveTo(x-11,39,x,25);
        c.quadraticCurveTo(x+11,39,x+12,64);c.lineTo(x+18,82);c.fill();
      }
      c.font='bold 26px Arial';c.textAlign='center';c.fillText(tile===3?'İLK YARDIM':'MÜHİMMAT',256,219);
      c.font='bold 16px monospace';c.fillText(tile===3?'TR 112':'LT 096',55,226);c.fillText('04-B',459,226);
    }else if(tile===4){
      c.fillStyle='#261f18';c.font='bold 99px monospace';c.fillText('↑↑',33,152);
      c.font='bold 48px monospace';c.fillText('SV – 046',200,107);c.fillText('BRÜT 32 KG',199,163);
    }else if(tile===5){
      c.fillStyle='#2c2920';c.font='bold 53px monospace';c.fillText('KONTROL  04',39,70);
      for(let i=41;i<470;i+=6+r()*9)c.fillRect(i,99,2+r()*7,117);
    }
    const dirt=c.createLinearGradient(0,0,0,256);
    dirt.addColorStop(0,'#231a1438');dirt.addColorStop(.22,'#37251800');dirt.addColorStop(.7,'#37251803');dirt.addColorStop(1,'#24171473');
    c.fillStyle=dirt;c.fillRect(0,0,512,256);
    for(let i=0;i<1600;i++){
      c.fillStyle=r()>.55?'#1a130f60':'#f1ddba66';
      c.fillRect(r()*512,r()>.48?r()*256:(r()>.5?256:0)+(r()-.5)*20,1+11*r()**5,.4+3*r()**3);
    }
    c.restore();
  }
  const pixels=c.getImageData(0,0,1024,768),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
    const v=(r()-.53)*44;d[i]+=v;d[i+1]+=v;d[i+2]+=v;
  }
  c.putImageData(pixels,0,0);
  options.map=tex(c);options.bumpMap=options.map;options.bumpScale=.003;
  return new T.MeshPhongMaterial(options);
}

export function createSupplies(scene){
  const parts=[],material=supplyMaterial(),iron=0x615e52,edge=0xb3aea0,dark=0x272725;
  function add(g,x,y,z,color,tile=0){
    if(g.index)g=g.toNonIndexed();
    const uv=g.attributes.uv,colors=new Float32Array(uv.count*3),tint=new T.Color(color);
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(tile%2+.012+uv.getX(i)*.976)/2,(2-Math.floor(tile/2)+.024+uv.getY(i)*.952)/3);
      tint.toArray(colors,i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g.translate(x,y,z));
  }
  function box(x,y,z,w,h,d,color,tile=0,radius=0){
    add(radius?new RoundedBoxGeometry(w,h,d,1,radius):new T.BoxGeometry(w,h,d),x,y,z,color,tile);
  }
  function label(x,y,z,w,h,tile,turn=0,top=false){
    const g=new T.PlaneGeometry(w,h);
    if(top)g.rotateX(-Math.PI/2);
    add(g.rotateY(turn),x,y,z,0xffffff,tile);
  }
  function finish(){const geo=mergeGeometries(parts);parts.length=0;return geo;}

  // The timber pedestal stays in the scene when the player collects the kit.
  box(0,.332,0,.926,.603,.65,dark);
  for(let i=0;i<4;i++){
    box(0,.103+i*.152,0,.95,.148,.687,[0xdfc9ab,0xffeee1,0xe3d4bb,0xf8e4cf][i],1);
    box(0,.653,(i-1.5)*.17,.948,.041,.167,0xfff8f3,1);
  }
  for(let k of [-1,1]){
    label(0,.408,k*.344,.423,.143,4,k<0?Math.PI:0);
    label(.193*k,.25,k*.344,.141,.067,5,k<0?Math.PI:0);
    box(.374*k,.342,0,.083,.684,.704,iron);
    box(.374*k,.695,0,.087,.028,.709,0x8c8170);
    for(let s of [-1,1]){
      box(.374*k,.342,.354*s,.064,.666,.006,0x8a7c69);
      for(let y of [.062,.255,.604])
        add(new T.CylinderGeometry(.013,.013,.009,6).rotateX(Math.PI/2),.374*k,y,.3605*s,edge);
      box(.442*k,.067,.349*s,.066,.092,.015,iron);
    }
  }
  const crate=finish();
  function kit(med){
    const body=med?0xc13c2b:0x646f4a,lid=med?0xe04e34:0x828858,tile=med?3:2;
    box(0,.14,0,.694,.28,.425,body,0,.022);
    box(0,.263,0,.702,.016,.437,dark);
    box(0,.296,0,.721,.058,.452,lid,0,.014);
    label(0,.326,0,.386,.245,tile,0,true);
    for(let k of [-1,1]){
      label(0,.137,.213*k,.389,.225,tile,k<0?Math.PI:0);
      box(.237*k,.168,0,.041,.336,.458,0x393832);
      box(.237*k,.335,0,.033,.008,.445,iron);
      box(.352*k,.149,0,.012,.129,.293,dark);
      label(.359*k,.133,0,.146,.067,5,k*Math.PI/2);
      for(let s of [-1,1]){
        box(.237*k,.252,s*.228,.067,.089,.013,iron);
        box(.237*k,.252,s*.235,.046,.065,.005,edge);
        box(.237*k,.267,s*.2375,.053,.014,.006,0x777267);
        box(.324*k,.077,s*.214,.025,.128,.011,iron);
        box(.112*k,.331,s*.151,.036,.02,.045,edge);
      }
      // Folded carrying bail and reinforced corners.
      box(0,.335,k*.153,.213,.016,.025,dark);
      for(let j of [-1,1])box(.319*j,.295,k*.225,.036,.049,.012,iron);
    }
    return finish();
  }
  const kits=[kit(false),kit(true)];
  function place(geo,x,y,z){
    const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  return (x,z,med)=>{
    place(crate,x,0,z);
    return place(kits[med?1:0],x,.712,z);
  };
}
