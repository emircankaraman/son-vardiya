import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {rng,can,tex} from './textures.js';

// Paint wear, rubber and fractured glass share one sheet across the entire level.
// Keep the atlas deterministic so switching chapters never changes a wreck.
function bodywork(){
  if(typeof document==='undefined')return {paint:'plain',glass:'glass',decal:'plain',tire:'flat'};
  const random=rng(4726),pi=Math.PI;
  function line(c,color,width,points){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.stroke();
  }
  function grain(c,strength){
    const {width:w,height:h}=c.canvas,im=c.getImageData(0,0,w,h),d=im.data;
    for(let i=0;i<d.length;i+=4){
      const f=1+(random()-.56)*strength;
      d[i]*=f;d[i+1]*=f;d[i+2]*=f;
    }c.putImageData(im,0,0);
  }
  function spatter(c,w,h,density,scale,col,floor=false){
    c.fillStyle=col;
    for(let i=0;i<density;i++){
      const x=random()*w,y=h*(floor?1-random()**3:random()),r=scale*(.07+random()**5);
      c.beginPath();c.ellipse(x,y,r*.8,r*(.45+random()),random()*3,0,pi*2);c.fill();
    }
  }
  const p=can(768,384),g=p.createLinearGradient(0,0,0,384);
  g.addColorStop(0,'#c1b7a9');g.addColorStop(.094,'#e7e9e6');g.addColorStop(.45,'#dbe0df');
  g.addColorStop(.82,'#a7a299');g.addColorStop(1,'#69584c');
  p.fillStyle=g;p.fillRect(0,0,768,384);
  for(let j=0;j<220;j++){
    const x=random()*768, y=random()**4*375, w=1+random()**2*34,h=5+random()**2*245;
    const grad=p.createLinearGradient(x,y,x,y+h);
    grad.addColorStop(0,'rgba(58,38,19,'+(.04+random()*.24)+')');
    grad.addColorStop(1,'rgba(58,38,19,0)');p.fillStyle=grad;p.fillRect(x,y,w,h);
  }
  for(let i=0;i<70;i++){
    const x=random()*768,y=random()*384,l=random()*118;
    line(p,'#fff1d84d',.66,[[x,y+1],[x+l,y-2]]);
    line(p,'#351e197a',random()*1.4+.1,[[x,y],[x+l*.2,y-1.7],[x+l,y-3]]);
  }
  spatter(p,768,384,7120,3,'#41251583',true);
  spatter(p,768,384,2440,1.2,'#342e2266');
  grain(p,.29);
  const pm=tex(p),paint=new T.MeshPhongMaterial({map:pm,bumpMap:pm,bumpScale:.007,vertexColors:true,shininess:53,specular:0x373939});
  const glassMap=can(1024,512);
  for(let i=0;i<4;i++){
    const c=can(512,256),g=c.createLinearGradient(0,0,0,256);
    g.addColorStop(0,'#091113');g.addColorStop(.06,'#1a3037');
    g.addColorStop(.32,'#617e85');g.addColorStop(.67,'#20383d');
    g.addColorStop(.94,'#10191a');g.addColorStop(1,'#05090b');
    c.fillStyle=g;c.fillRect(0,0,512,256);
    // Reflected dock windows, passing overhead cable, shadowed seat headrests.
    for(let k=0;k<12;k++){
      const x=k*52-40,y=37+random()*62;
      c.fillStyle='#090f13a9';c.fillRect(x,y,55,255);
      for(let j=0;j<3;j++)for(let n=0;n<4;n++){
        c.fillStyle=random()<.09?'#d89a5359':'#98b2bd19';
        c.fillRect(x+5+j*14,y+5+n*25,10,14)
      }
    }
    c.fillStyle='#0d1016bd';
    for(let x of [78,327]){
      c.beginPath();c.roundRect(x,123,103,84,17);c.fill();
      c.fillRect(x-14,213,133,44);
    }
    for(let y of [2,9,27]){
      c.strokeStyle='#0714179a';c.lineWidth=1.35;
      c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(145,y+143,512,y+59);c.stroke()
    }
    for(let k=0;k<170;k++){
      const x=random()*512,y=random()*256;
      line(c,'#b0e3f01f',.44+random(),[[x,y],[x-2,y+random()*46]]);
    }
    for(let j=0;j<1100;j++){
      let x=random()*512,y=random()*256,a=.2+random()*1.1;
      c.fillStyle='#0a151a5d';c.fillRect(x,y,a+1,a*1.52);
      c.fillStyle='#d3f6ff61';c.fillRect(x,y,a,.8);
    }
    if(i===0||i===2){
      const x=i===0?338:151,y=i===0?122:94;
      let rings=[];
      for(let j=0;j<16;j++){
        let a=j*pi/8+random()*.3,d=35+random()*164;
        let pts=[[x,y]];
        for(let k=1;k<10;k++){
          let l=d*k/9;
          a+=(random()-.5)*.24;
          pts.push([x+Math.cos(a)*l,y+Math.sin(a)*l]);
        }
        rings.push(pts);
        line(c,'#0a141eab',1.7+random(),pts);
        line(c,'#d3edf6b5',random()*.91+.32,pts);
        if(j===0)continue;
        for(let h=1;h<6;h++)if(random()<.7){
          const v=rings[j-1][h],u=pts[h];
          line(c,'#bdd3da82',.84,[v,[(v[0]+u[0])/2+random()*4,(v[1]+u[1])/2+random()*7],u]);
        }
      }
      c.beginPath();for(const pts of rings)c.lineTo(...pts[1]);c.closePath();
      c.fillStyle='#04080b';c.fill();c.strokeStyle='#adc9d4';c.lineWidth=1.25;c.stroke();
      for(let k=0;k<106;k++){
        let a=random()*pi*2,d=9+random()**3*67;
        c.fillStyle='#ecf8fa8c';c.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d,1.1,1.2+random()*4);
      }
    }
    c.strokeStyle='#0a0d11';c.lineWidth=14;c.strokeRect(0,0,512,256);
    c.strokeStyle='#222a2f';c.lineWidth=2;c.strokeRect(7,7,498,242);
    grain(c,.23);glassMap.drawImage(c.canvas,(i%2)*512,Math.floor(i/2)*256);
  }
  const gm=tex(glassMap),glass=new T.MeshPhongMaterial({map:gm,bumpMap:gm,bumpScale:.008,emissive:0x66696f,emissiveMap:gm,vertexColors:true,specular:0x474d50,shininess:72});
  const d=can(1024,512);d.fillStyle='#dedfd5';d.fillRect(0,0,1024,512);
  d.fillStyle='#c42716';d.fillRect(0,10,1024,10);d.fillRect(0,360,1024,128);
  d.fillStyle='#f8f6e8';d.fillRect(0,375,1024,5);
  d.save();d.translate(235,186);d.fillStyle='#144065';
  for(let k=0;k<3;k++){d.fillRect(-45,-158,90,316);d.rotate(pi/3)}
  d.fillStyle='#eeeada';d.fillRect(-6,-122,12,244);
  d.strokeStyle='#eeeada';d.lineWidth=11;d.beginPath();d.moveTo(34,-79);d.bezierCurveTo(-83,-86,-36,-31,6,-15);d.bezierCurveTo(105,32,-75,23,-6,94);d.stroke();d.restore();
  d.fillStyle='#9c2117';d.font='900 251px Cond,Arial';d.fillText('112',516,232,410);
  d.fillStyle='#1f3545';d.font='900 99px Cond,Arial';d.fillText('ACİL SAĞLIK',467,333,487);
  d.fillStyle='#fff3d6';d.font='900 110px Cond,Arial';d.fillText('AMBULANS',226,473,634);
  spatter(d,1024,512,4000,2.1,'#32281c8b');spatter(d,1024,512,3241,3.3,'#211d195c',true);grain(d,.28);
  const decal=new T.MeshPhongMaterial({map:tex(d),vertexColors:true,specular:0x171818,shininess:31});
  const tireCanvas=can(256);
  tireCanvas.fillStyle='#1b1c1e';tireCanvas.fillRect(0,0,256,256);
  tireCanvas.translate(128,128);
  for(let j of [86,94,115,125]){
    tireCanvas.strokeStyle='#383b3e';tireCanvas.lineWidth=2;tireCanvas.beginPath();tireCanvas.arc(0,0,j,0,pi*2);tireCanvas.stroke()
  }
  for(let k=0;k<56;k++){
    tireCanvas.rotate(pi/28);tireCanvas.fillStyle='#393c3b';tireCanvas.fillRect(-1,111,2,17);
    if(k%14===0){tireCanvas.fillStyle='#53534d';tireCanvas.fillRect(-4,95,8,9)}
  }
  tireCanvas.resetTransform();grain(tireCanvas,.35);
  const tire=new T.MeshPhongMaterial({vertexColors:true,map:tex(tireCanvas),specular:0x16181a});
  return {paint,glass,decal,tire};
}

export function vehicles({box,cyl,stamp,solid,glow,lamp,shadow,flames,beam,sign,pi,black,iron,rust,yellow}){
  const rubber=0x171a1c,chrome=0x899193,red=0xa22a18,pale=0xe0d8bf;
  const mat=bodywork(),rand=rng(735430);
  const tire=new T.CylinderGeometry(.5,.5,1,24).toNonIndexed();
  const wheel=new T.CylinderGeometry(.5,.5,1,16).toNonIndexed();
  const arc=new T.TorusGeometry(.405,.024,5,16,pi).toNonIndexed();
  const full=new T.TorusGeometry(.214,.018,4,16).toNonIndexed();
  const pane=new T.PlaneGeometry().toNonIndexed();
  const rounded=new RoundedBoxGeometry(1,1,1,1,.107);
  const hull=new RoundedBoxGeometry(1,1,1,1,.056);
  function van(x,z,paint,kind=0,dir=1){
    const med=kind===1,lit=kind===2,L=med?2.58:2.21,W=med?1.02:.952;
    const wreck=z===-9.7||z===-66.2||z===-18.6,yaw=dir>0?0:pi;
    const b=(u,y,v,w,h,d,c,m='plain',rx=0,rz=0)=>box(x+u*dir,y,z+v*dir,w,h,d,c,m,yaw,rx,rz);
    const form=(g,u,y,v,w,h,d,c,m='flat',rx=0,ry=0,rz=0)=>stamp(g,x+u*dir,y,z+v*dir,w,h,d,c,m,rx,yaw+ry,rz);
    const panel=(u,y,v,w,h,d,c,m=mat.paint,rx=0,rz=0)=>form(rounded,u,y,v,w,h,d,c,m,rx,0,rz);
    const strip=(a,b,c,d,e,f,w,col)=>beam(x+a*dir,b,z+c*dir,x+d*dir,e,z+f*dir,w,col,'flat',true);
    function window(a,b,c,d,id){
      const geo=pane.clone();
      const q=[d,a,c,a,b,c];
      let p=geo.attributes.position,uv=geo.attributes.uv;
      for(let j=0;j<6;j++){
        p.setXYZ(j,...q[j]);
        uv.setXY(j,(id%2)*.5+.005+uv.getX(j)*.49,(1-Math.floor(id/2))*.5+.005+uv.getY(j)*.49);
      }
      geo.computeVertexNormals();
      form(geo,0,0,0,1,1,1,0xffffff,mat.glass);
    }
    solid(x,z,W*2,L*2,med?2.4:1.39);
    shadow(x,z,3.35,L*2.95);
    b(0,.315,0,1.71,.155,L*2-.26,rubber);
    panel(0,.66,0,W*2,.613,L*2-.077,paint);
    // The cowl and roof arc out of the weather seals.
    const low=med?1.571:1.304,high=med?.963:.612,H=med?1.783:1.472;
    const w0=W-.054,w1=W-(med?.116:.193),base=.947;
    panel(0,.921,0,2*W-.098,.094,L*2-.27,paint);
    panel(0,.963,(low+L)*.5-.075,W*2-.12,.085,L-low+.07,wreck?0x4c403b:paint,mat.paint,.055);
    for(let side of [-1,1]){
      const p=side*(W-.222);
      strip(p,.989,L-.197,p*.939,1.017,low-.135,.024,paint);
      strip(side*(W-.121),.959,L-.31,side*(W-.094),.989,low-.13,.009,iron);
    }
    const lower=[-w0,base,low],upper=[-w1,H,high];
    window(lower,[w0,base,low],[w1,H,high],upper,wreck?2:med?0:1);
    strip(-w1,H,high,w1,H,high,.07,paint);
    strip(-w0,base,low,w0,base,low,.038,rubber);
    b(0,H-.097,high+.077,.31,.081,.041,rubber);
    if(med){
      form(hull,0,1.594,-1.103,2*W,1.61,2.894,paint,mat.paint);
      panel(0,2.364,-1.096,2*W+.035,.143,2.94,paint);
      panel(0,1.781,.471,w1*2+.129,.106,1.061,paint);
      b(0,1.882,.583,1.641,.102,.307,rubber);
      for(const s of [-1,1]){
        const color=s===1?0xff3620:0x228aff;
        panel(s*.549,1.985,.578,.547,.132,.246,0x2b3641,'glass');
        for(let k=0;k<6;k++)b(s*(.328+.086*k),1.995,.71,.072,.082,.021,color,'on');
        glow(x+dir*s*.602,1.988,z+.745*dir,1.56,color,.65);
        b(s*.883,2.213,.36,.181,.107,.085,color,'on');
        b(s*.474,1.356,-2.554,.913,1.784,.058,paint,mat.paint);
        form(pane,s*.474,1.732,-2.591,.727,.509,1,0xb8c2c5,mat.glass,0,pi);
        b(s*.474,1.144,-2.606,.899,.193,.028,red);
        b(s*.096,1.118,-2.64,.044,.256,.04,iron);
        b(s*1.025,1.101,-1.103,.021,.221,2.843,red);
        b(s*1.025,1.323,-1.103,.021,.039,2.843,red);
        form(pane,s*1.039,1.734,-1.103,2.468,1.245,1,0xdedfd7,mat.decal,0,s*pi/2);
        b(s*1.022,.82,.855,.023,.123,1.777,red);
        b(s*1.026,1.708,-2.458,.069,1.22,.053,iron);
        b(s*1.045,1.792,-2.447,.066,.185,.067,chrome);
      }
      panel(0,2.472,-1.244,1.183,.162,.939,iron);
      for(let k=0;k<5;k++)b(0,2.561,-1.623+k*.17,1.068,.036,.06,rubber);
      b(0,1.014,1.929,.151,.016,.555,red,'plain',.055);
      b(0,1.014,1.929,.516,.017,.135,red,'plain',.055);
      for(let k=0;k<8;k++)b((k-3.5)*.146,2.343,.324,.103,.054,.074,0xf1871e,'glass');
    }else{
      panel(0,1.487,-.295,2*w1+.063,.095,1.927,paint);
      window([w0,base,-1.831],[-w0,base,-1.831],[-w1,H,-1.196],[w1,H,-1.196],1);
      panel(0,.921,-1.923,1.816,.108,.488,paint);
      b(0,.977,-2.113,1.726,.027,.046,iron);
    }
    for(const s of [-1,1]){
      const end=med?.281:-1.831,top=med?.281:-1.196,post=med?.42:-.205;
      const bottom=(v)=>[s*w0,base,v],ceil=(v)=>[s*w1,H,v];
      const edge=bottom(low),up=ceil(high);
      function surround(a,b,c,d,id){
        if(s>0)window(a,b,c,d,id);else window(b,a,d,c,id)
      }
      surround(edge,bottom(post),ceil(post),up,wreck?2:1);
      if(!med)surround(bottom(post),bottom(end),ceil(top),ceil(post),3);
      strip(...edge,...up,.078,paint);
      strip(...up,...ceil(top),.072,paint);
      strip(...bottom(end),...ceil(top),.118,paint);
      strip(...bottom(post),...ceil(post),.113,rubber);
      strip(...bottom(end),...edge,.055,iron);
      // Wipers lie along the lower glass edge, with one jammed on wrecks.
      const u=s*.398;
      const wipe=(x,h)=>[x,h,low-(h-base)*(low-high)/(H-base)+.032];
      strip(...wipe(u-.224,.966),...wipe(u-.047,1.041),.022,rubber);
      strip(...wipe(u-.326,.996),...wipe(u+.337,wreck&&s<0?1.243:1.065),.028,rubber);
      for(const v of med?[post,1.381]:[post,-1.062,1.033]){
        b(s*(W+.003),.658,v,.013,.481,.018,0x383533);
        b(s*(W+.012),.814,v+.143,.035,.049,.184,iron);
      }
      b(s*(W+.014),.491,0,.031,.063,2.383,rubber);
      b(s*(W+.022),.542,0,.022,.023,2.284,chrome);
      panel(s*(W+.064),1.077,low-.301,.267,.144,.173,rubber,'flat');
      b(s*(W+.092),1.077,low-.399,.166,.088,.024,chrome,'glass');
      for(const v of [L-.71,-L+.69]){
        form(wheel,s*(W+.006),.392,v,.836,.069,.836,0x121313,'flat',0,0,pi/2);
        form(arc,s*(W+.029),.393,v,1,1,1,paint,'flat',0,pi/2);
        form(tire,s*(W-.014),.393,v,.775,.211,.775,0xffffff,mat.tire,0,0,pi/2);
        form(wheel,s*(W+.095),.393,v,.462,.03,.462,iron,'flat',0,0,pi/2);
        form(full,s*(W+.115),.393,v,1,1,1,chrome,'flat',0,pi/2);
        form(wheel,s*(W+.108),.393,v,.371,.021,.371,rubber,'flat',0,0,pi/2);
        for(let k=0;k<6;k++){
          const a=k*pi/3;
          b(s*(W+.127),.393+.121*Math.cos(a),v+.121*Math.sin(a),.028,.156,.044,0x8a8b83,'flat',a);
        }
        form(wheel,s*(W+.132),.393,v,.16,.032,.16,chrome,'flat',0,0,pi/2);
        form(wheel,s*(W+.153),.393,v,.085,.017,.085,iron,'flat',0,0,pi/2);
        shadow(x+dir*s*W,z+dir*v,.862,1.039);
      }
      panel(s*(W-.241),.778,L-.021,.436,.201,.093,black,'flat');
      const bright=lit&&(z!==-9.7||s===-1);
      b(s*(W-.249),.78,L+.025,.363,.159,.028,bright?0xffe5ad:0x818689,bright?'on':'glass');
      for(let j=0;j<8;j++)b(s*(W-.387+.039*j),.78,L+.042,.013,.147,.009,bright?0xfff2cd:0x9e9b8f,bright?'on':'glass');
      b(s*(W-.069),.78,L+.034,.058,.17,.028,0xd76e22);
      b(s*(W-.153),.769,-L-.014,.268,.219,.079,0x86191a,'glass');
      b(s*(W-.153),.758,-L-.063,.244,.046,.018,0xcf743a);
      panel(0,.476,L*s,W*2+.048,.224,.155,rubber,'flat');
      b(0,.53,(L+.079)*s,1.49,.018,.021,iron);
      b(0,.489,(L+.093)*s,.518,.144,.026,pale);
      for(let i=-4;i<=4;i++)b(i*.05,.492,(L+.108)*s,.018+rand()*.016,.084,.006,black);
      if(bright)glow(x+dir*s*(W-.238),.797,z+dir*(L+.098),2.72,0xffe4a9,.78);
    }
    b(0,.765,L-.042,.938,.304,.143,rubber,'flat');
    for(let i=0;i<6;i++)b(0,.646+i*.046,L+.038,.905,.012,.017,i%2?iron:chrome);
    for(let i=-1;i<=1;i++)b(i*.276,.763,L+.049,.019,.261,.022,black);
    b(0,.774,L+.067,.148,.078,.022,chrome);
    if(lit)lamp(x,.742,z+dir*(L+1.034),0xffcf87,17,6.5);
    if(wreck){
      // A buckled bonnet propped above the exposed engine compartment.
      panel(0,1.082,low+.353,1.513,.071,.782,0x332828,mat.paint,-.213,.047);
      for(let j=0;j<6;j++)b(-.35+.122*j,1.064,L-.206,.074,.115,.213,iron);
      for(let k=0;k<28;k++){
        const s=rand()<.5?1:-1;
        b(s*(W+.15+rand()*.824),.027,rand()*2-.013,.04+rand()*.098,.022,.041+rand()*.12,k%3?0x4f666d:0x7f3622,'glass',rand()*.256,.021)
      }
    }
  }
  van(-4.5,-3.4,0xcdccc2,1);van(4.5,-9.7,0x50626b,2);flames(4.3,1.13,-8.8);
  van(-2.92,-18.6,0x8c372a,0,-1);van(6.18,-27.8,0x637975,1,-1);
  van(-6.4,-48,0xdccfaf,0);van(3.33,-66.2,0x868975,1);flames(3.8,1.05,-64.4);
  van(-3.2,-81.5,0x4e6365,2);van(-6.6,-97,0x4c4140,0,-1);

  const cargos=[[-7.31,-24.61],[6.38,-49.32],[-6.32,-57],[-7.32,-74],[7.25,-94],[-7.32,-90],[8.85,-17.2],[-8.7,-62],[8.34,-73]];
  const paints=[0x91452c,0x3c666d,0x354f64,0x97845a,0x566c56];
  cargos.forEach(([x,z],i)=>{
    const along=i>=6,w=along?2.54:6.2,d=along?6.2:2.54;
    shadow(x,z,w*1.4,d*1.4);solid(x,z,w,d,i<3?5.4:2.7);
    for(let j=0;j<(i<3?2:1);j++){
      const color=paints[(i+2*j)%paints.length];
      const b=(u,y,v,a,h,c,col,mt)=>box(x+(along?v:u),y+2.7*j,z+(along?-u:v),a,h,c,col,mt,along?pi/2:0);
      b(0,1.35,0,6.08,2.602,2.423,color,'steel');
      for(const s of [-1,1]){
        for(const e of [-1,1]){
          b(s*3.033,1.35,e*1.202,.146,2.7,.139,color);
          b(0,1.35+s*1.27,e*1.203,6.2,.15,.134,color);
          b(s*3.058,1.35,e*.601,.074,2.48,1.166,color,'steel');
          b(s*3.117,1.35,e*.392,.049,2.38,.057,iron);
          b(s*3.117,1.35,e*.856,.049,2.38,.057,iron);
          b(s*3.136,.924,e*.627,.045,.052,.574,chrome);
          b(s*2.675,2.407,e*1.217,.449,.216,.035,pale);
          b(s*2.682,2.412,e*1.238,.326,.054,.018,black);
        }
      }
    }
  });

  const jersey=new T.BoxGeometry(1,1,1);
  const pos=jersey.attributes.position;
  for(let i=0;i<pos.count;i++) if(pos.getY(i)>0)pos.setZ(i,pos.getZ(i)*.53);
  const taper=jersey.toNonIndexed();taper.computeVertexNormals();
  const walls=[[6,1.2],[-8,-11],[2.26,-19.32],[8.36,-33],[-7.36,-37],[3.46,-43.8],[-1.41,-51.61],[6.35,-57],[-2.32,-69],[5.72,-78.2],[-7.7,-84],[.56,-91]];
  for(const [x,z] of walls){
    solid(x,z,3,.71,.97);shadow(x,z,4.36,1.555);
    box(x,.113,z,3,.226,.71,0x8c8a80,'plaster');
    stamp(taper,x,.39,z,3,.36,.71,0xa29c8e,'plaster');
    box(x,.761,z,3,.401,.38,0xa49e94,'plaster');
    for(const s of [-1,1]){
      box(x,.751,z+s*.198,2.81,.309,.037,0x191d1e);
      for(let i=-3;i<=3;i++)box(x+i*.386,.751,z+s*.223,.194,.277,.022,0xe5ad39,'plain',0,0,-.526);
      box(x+s*1.217,.977,z,.145,.04,.157,iron);
    }
  }
  const cone=new T.CylinderGeometry(.046,.187,.593,8).toNonIndexed();
  for(const [x,z] of [[-2.63,-1.6],[-2.9,-2.65],[4.09,-18.86],[.42,-19.58],[6.3,-33],[-5.53,-36.32],[1.604,-43.2],[1.05,-51.67],[-4.55,-68.5],[4,-77.8],[-1.32,-90.56]]){
    shadow(x,z,.84,.84);box(x,.036,z,.452,.072,.452,rubber);
    stamp(cone,x,.356,z,1,1,1,0xd45317,'plain');
    cyl(x,.312,z,.273,.071,pale);cyl(x,.469,z,.196,.056,pale);
  }
  for(const [x,z] of [[6.17,-13.75],[6.8,-13.89],[-8.2,-22.3],[-7.55,-22.47],[7.76,-40.5],[-6.42,-55.12],[-7.13,-55.21],[6.69,-69.24],[-6.56,-87.25],[5.24,-92.57]]){
    solid(x,z,.625,.625,.93);shadow(x,z,1.16,1.16);
    cyl(x,.466,z,.605,.919,0x8d3d28,0,0,'plain');
    for(const y of [.048,.29,.626,.913])cyl(x,y,z,.633,.033,iron);
    cyl(x,.485,z,.617,.124,0xbca16a);cyl(x+.123,.946,z,.081,.036,iron);
  }
}
