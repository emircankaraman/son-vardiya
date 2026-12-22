import * as T from 'three'

// Rıhtım station, relay gallery, abandoned hospital spur.
export function metro(api){
  const {box,cyl,beam,stamp,wire,glow,lamp,shadow,solid,sign,pi,black,iron,rust,yellow,
    rand,rr,pick,flames,scene,gate,lootBox}=api;
  const ink=0x16252b, tar=0x13171b, trim=0x485658, zinc=0x99a59d, ivory=0xdeceb8,
    teal=0x04767a,brick=0x992f23,amber=0xffac40,red=0xff2d15,blue=0xb0faff,mint=0x49f6ac;
  const panel='#0c2528', paper='#fff2cf', dark='#2c2017', orange='#ffb14a';
  const mark=(x,y,z,w,h,text,bg=panel,fg=paper,angle=0)=>sign(x,y,z,w,h,text,bg,fg,angle,true);
  function block(x,z,w,d,h,col,mat='plain'){
    box(x,h*.5,z,w,h,d,col,mat);solid(x,z,w,d,h);shadow(x,z,w+1.09,d+1.09);
  }
  const plane = new T.PlaneGeometry(1,1).toNonIndexed();

  // Glazed ceramic, worn grout, occasional chips, streaks at the tile edges.
  const N=512, data=new Uint8Array(N*N*4), vals=Array.from({length:64},()=>rr(.76,1));
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    let a=j%64,b=i%64,n=4*(i+j*N);
    let v=vals[(j>>6)*8+(i>>6)]*(.923+.077*rand())*(.94+.06*Math.cos(i*.107+j*.23));
    if(a<2||b<2)v*=.25;
    if(a===2||b===2)v*=1.13;
    if(a>61||b>61)v*=.73;
    if(a*b<60 && rand()<.17)v*=.25;
    data[n]=Math.min(255,v*241); data[n+1]=Math.min(255,v*246);data[n+2]=Math.min(255,v*239);data[n+3]=255;
  }
  const ceramic=new T.DataTexture(data,N,N);
  ceramic.wrapS=ceramic.wrapT=T.RepeatWrapping;
  ceramic.magFilter=T.LinearFilter; ceramic.minFilter=T.LinearMipmapLinearFilter;
  ceramic.generateMipmaps=true;ceramic.colorSpace=T.SRGBColorSpace;ceramic.needsUpdate=true;
  const tiles=new T.MeshPhongMaterial({map:ceramic,bumpMap:ceramic,bumpScale:.036,shininess:41,
    specular:0x6b8585,vertexColors:true});
  function tiling(x,y,z,w,h,col,rx=0,ry=0,pitch=.34){
    const geom=plane.clone(),uv=geom.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/(8*pitch),uv.getY(i)*h/(8*pitch));
    stamp(geom,x,y,z,w,h,1,col,tiles,rx,ry);
  }

  // Floor and continuous tunnel envelope. The lift above the two shutters
  // sits inside the barrel vault.
  box(0,-.151,-49.5,22,.3,123,0x646960,'asphalt');
  tiling(1.68,0,-14.48,17.44,51.04,0x9baba5,-pi/2,0,.55);
  tiling(0,0,-104.25,20.8,12.5,0x99aba5,-pi/2,0,.55);
  box(0,4.46,11.28,21.4,9,.55,0x686c65,'plaster');
  tiling(0,2,10.99,20.8,4,0xb6b9ad,0,pi);
  box(0,1.74,10.92,4.5,3.48,.12,0x6c777a,'shutter');
  mark(0,3.99,10.83,5,.66,'RIHTIM   /   İSKELE','#164449',paper,pi);
  const ribs=[9.6,2,-5.6,-13.2,-20.8,-28.4,-36,-44,-51.5,-59,-66.5,-74,-81.5,-89,-96.5,-104];
  for(let i=0;i<14;i++){
    const a=pi*i/14,b=pi*(i+1)/14;
    const x=10.54*Math.cos(a),y=4.35+4.25*Math.sin(a),u=10.54*Math.cos(b),v=4.35+4.25*Math.sin(b);
    const len=Math.hypot(u-x,v-y), angle=Math.atan2(v-y,u-x);
    for(const [z,d] of [[-14.5,51.1],[-69,58.1],[-104.7,13.4]]){
      box((x+u)/2,(y+v)/2,z,len+.05,.26,d,z===-14.5?0x979a8c:0x6a716d,'plaster',0,0,angle);
    }
    for(const z of ribs)box((x+u)/2,(y+v)/2-.135,z,len+.084,.44,.36,z>-40?trim:0x4b4841,'plain',0,0,angle);
  }
  for(const s of [-1,1]){
    const X=10.58*s;
    box(X,2.26,-49.5,.38,4.52,123,0x8c8c80,'plaster');
    tiling(10.38*s,2.17,-14.5,51,4.34,0xdedaca,0,-s*pi/2);
    tiling(10.38*s,2.17,-104,12,4.34,0xd5d5c5,0,-s*pi/2);
    for(const [h,t,col] of [[.57,1.14,teal],[1.31,.083,teal],[3.38,.52,teal],[3.77,.077,teal]]){
      box(10.345*s,h,-14.5,.083,t,51,col);
    }
    for(const z of ribs){
      box(10.299*s,2.28,z,.375,4.56,.42,trim);
      box(10.201*s,.51,z,.47,1.02,.55,black);
    }
    for(let p=0;p<3;p++){
      const y=2.28+p*.325;
      beam(9.96*s,y,-40.75,9.96*s,y,-97.35,.123+p*.054,[0x655741,0x8c3e28,trim][p]);
      for(const z of [-46,-54,-62,-70,-78,-86,-94]){
        beam(9.96*s,y,z,9.96*s,y,z-.104,.179+p*.055,iron);
      }
    }
    for(let i=7;i<=13;i++){
      wire(9.84*s,3.81,ribs[i-1],9.84*s,3.81,ribs[i],.37+.31*rand(),.066,tar);
    }
    for(const x of [3.46,3.78,4.03])beam(x*s,6.66,10.71,x*s,6.66,-109,x===3.46?.225:.108,x===3.46?rust:iron);
    for(const z of ribs)box(3.76*s,6.503,z,.99,.086,.099,trim);
    for(const z of [-50,-65,-80,-94]){
      box(s*9.96,1.04,z,.717,2.08,2.65,0x4b5150,'steel');
      box(s*9.56,1.2,z,.08,1.15,2.44,tar,'shutter');
      solid(s*9.96,z,.82,2.65,2.14);
      box(s*9.49,1.93,z,.1,.126,.635,red,'on');glow(s*9.44,1.96,z,2.74,red,.5);
    }
  }

  function fluorescent(x,z,y=4.75,hue=blue,power=94,angle=0){
    for(const s of [-1,1]){
      beam(x,7.55,z+1.36*s,x,y+.091,z+1.36*s,.036,iron);
      box(x+.118*s,y-.102,z,.089,.076,3.12,hue,'on',0,angle);
    }
    box(x,y,z,.51,.151,3.38,trim,'plain',0,angle);
    box(x,y-.081,z,.455,.035,3.275,0x949e98,'flat',0,angle);
    glow(x,y-.186,z,2.64,hue,.253);
    lamp(x,y-.31,z,hue,power,14);
  }
  for(const [x,z] of [[.2,3.6],[-3.2,-4.2],[5.5,-8.7],[-2.6,-15.5],[4.3,-22.8],[-2,-31.9],
                       [1.7,-44.4],[-2.7,-52.4],[1.85,-66.2],[-3.84,-75.84],[1.6,-87.6],[.08,-103]]){
    fluorescent(x,z,z< -40?5.2:4.9,rand()<.3?0xd2e8c1:blue,124);
  }
  for(const [x,z] of [[-6.2,-22.2],[5.1,-47],[-5.52,-61],[4.41,-81],[-4.5,-95]]){
    box(x,4.36,z,.31,.45,.31,black);
    box(x,4.13,z,.211,.24,.211,red,'on');glow(x,4.01,z,3.6,red,.74);lamp(x,3.74,z,red,46,10);
    beam(x,4.56,z,x,6.75,z,.091,iron);
  }
  // Catenary and suspended station boards.
  function board(x,z,w,title,fg=paper,bg=panel,y=3.57){
    for(const k of [-1,1])beam(x+k*w*.397,y+.3,z,x+k*w*.397,6.71,z,.065,trim);
    box(x,y,z,w+.147,1.014,.214,ink);
    mark(x,y,z+.114,w,.889,title,bg,fg);
  }
  board(.87,-4.4,5.7,'M2    RIHTIM     ↑    ÇIKIŞ');
  board(4.15,-25.3,5.58,'HAT KAPALI    /    GİRİLMEZ',orange,dark,3.79);
  board(-1.06,-58.1,4.68,'BAKIM TÜNELİ    02',orange,dark,4.79);
  board(1.85,-83.4,4.31,'↑    HASTANE    /    2',paper,'#17574a',4.22);
  for(const z of [-1.5,-17.1,-31.8]){
    mark(10.1,2.23,z,4.51,.88,'M2    RIHTIM','#074446',paper,-pi/2);
  }
  for(const [x,z] of [[2.8,.66],[2.8,-11.38],[2.8,-22.9],[2.8,-30.74],[-2.83,-8.18],[-2.83,-24.92]]){
    solid(x,z,.868,.87,7.93);shadow(x,z,2.33,2.33);
    box(x,3.975,z,.744,7.95,.744,0xc2c5ba,'plaster');
    for(const [h,t] of [[.57,1.14],[3.33,.37],[5.03,.13]])box(x,h,z,.779,t,.779,teal);
    box(x,.148,z,.887,.296,.887,ink);
    box(x,6.93,z,1.19,.86,1.19,iron);
    mark(x,2.49,z+.38,.599,.54,'M2','#106b6e');
  }
  // Yellow tactile edge interrupted where the platform has collapsed.
  for(const x of [-4.69,-4.21])box(x,.013,-14.3,.049,.021,50.55,0xddd29d);
  for(let i=0;i<41;i++)if(i!==29)box(-4.45,.016,10.32-i*1.21,.333,.028,1.199,0xe5ad49,'shutter');
  for(const [x,z,d] of [[-7.13,-14.45,50.8],[-3.13,-69.3,56.84],[3.21,-70,57],[7.817,-77,38]]){
    for(let i=0;i<d;i+=.79)box(x,.018,z-d*.5+i,2.43,.038,.203,0x645c55);
    for(const s of [-1,1]){
      box(x+s*.798,.048,z,.166,.081,d,0x5c4d41);
      box(x+s*.798,.098,z,.083,.058,d,0xb7baba,'flat');
    }
  }
  for(const z of [-50,-68])for(const k of [-1,1]){
    const s=z===-50?1:-1;
    beam(s*3.21+.798*k,.093,z+4.35,-s*3.12+.798*k,.093,z-6.97,.102,zinc,'flat',true);
  }

  function carriage(x,z,paint,id,lit){
    const length=15.3,center=z-length*.5;
    solid(x,center,3.35,length+.28,3.72);
    shadow(x,center,5.62,length+2.51);
    box(x,.565,center,2.86,.637,length-.34,ink,'steel');
    box(x,1.079,center,3.24,.767,length,ivory);
    box(x,2.181,center,3.186,1.487,length-.035,0x172b31,'glass');
    box(x,3.146,center,3.256,.579,length,ivory);
    box(x,3.526,center,2.894,.253,length-.138,iron,'steel');
    box(x,3.722,center,1.744,.191,length-2.616,trim,'shutter');
    for(const s of [-1,1]){
      box(x+s*1.569,3.405,center,.281,.194,length,iron,'plain',0,0,-s*.547);
      box(x+s*1.625,1.187,center,.048,.298,length,paint);
      box(x+s*1.622,.788,center,.043,.156,length,paint);
      for(let i=0;i<4;i++){
        const zz=z-1.996-i*3.763, u=x+s*1.628;
        box(u,2.122,zz,.066,1.519,3.771,ivory);
        box(u+s*.052,2.174,zz-.656,.091,1.052,1.997,tar);
        const light=lit && (i===0||i===2)&&s>0;
        box(u+s*.104,2.174,zz-.656,.029,.889,1.879,light?0x80633b:0x254245,light?'on':'glass');
        box(u+s*.124,2.174,zz-.471,.037,.93,.051,ink);
        box(u+s*.124,2.415,zz-.656,.037,.041,1.893,ink);
        box(u+s*.054,1.862,zz+1.099,.081,2.247,1.303,ink);
        for(const d of [-1,1]){
          box(u+s*.105,1.849,zz+1.099+d*.321,.064,2.18,.608,paint);
          box(u+s*.153,2.174,zz+1.099+d*.319,.045,.996,.404,0x1b2b30,'glass');
        }
        box(u+s*.129,.743,zz+1.099,.232,.096,1.452,zinc);
        if(i===1||i===2)mark(u+s*.089,1.329,zz-.613,1.249,.249,id,panel,paper,s*pi/2);
      }
      for(const v of [1.741,2.665,12.49,13.422]){
        cyl(x+.976*s,.47,z-v,.839,.402,tar,0,pi/2);
        cyl(x+1.201*s,.47,z-v,.578,.114,trim,0,pi/2);
      }
      const side=z+(s===1?0:-length);
      box(x,2.354,side+s*.027,3.128,1.87,.143,ink);
      box(x,1.065,side+s*.039,3.274,.664,.188,paint);
      box(x,.692,side+s*.127,3.223,.181,.224,black);
      box(x,.614,side+s*.223,.589,.342,.378,tar);
      for(const d of [-1,1]){
        box(x+.726*d,2.219,side+s*.116,1.337,1.089,.048,0x284043,'glass',0,.045*s);
        box(x+.756*d,2.932,side+s*.086,1.437,.363,.073,tar);
        box(x+1.234*d,1.121,side+s*.147,.548,.348,.113,tar);
        const color=lit&&s===1?0xffe1a5:red;
        cyl(x+1.246*d,1.132,side+s*.228,.246,.065,color,pi/2,0,'on');
        glow(x+1.246*d,1.123,side+s*.301,lit&&s===1?3.8:1.75,color,lit?.68:.45);
        beam(x+d*.094,1.713,side+s*.201,x+d*1.174,2.364,side+s*.201,.042,tar);
        box(x+d*1.537,2.199,side+s*.112,.13,1.715,.156,ivory);
      }
      mark(x,2.95,side+s*.139,2.5,.352,lit?'M2    KIYI HASTANESİ':'SERVİS DIŞI',dark,orange,s===1?0:pi);
    }
    if(lit)lamp(x,1.22,z+1.18,0xffb467,39,10);
    // Shattered cab glass.
    for(let i=0;i<7;i++){
      const theta=2*pi*i/7,a=x-.58,b=2.22;
      beam(a,b,z+.17,a+Math.cos(theta)*rr(.16,.48),b+Math.sin(theta)*rr(.11,.49),z+.17,.014,0x829491);
    }
  }
  carriage(-7.13,-3.78,teal,'R  0231',true);
  carriage(-7.13,-20.39,teal,'R  0232',false);
  carriage(7.817,-68.95,brick,'D  1054',false);

  function signal(x,z,go){
    const col=go?mint:red;
    solid(x,z,.436,.452,3.42);shadow(x,z,.975,.988);
    box(x,.326,z,.447,.652,.451,trim);
    cyl(x,1.654,z,.124,2.714,iron);
    box(x,2.725,z,.519,1.352,.417,ink);
    for(let i=0;i<3;i++){
      const y=3.118-i*.396,active=i===(go?2:0);
      cyl(x,y,z+.217,.362,.128,tar,pi/2);
      cyl(x,y,z+.285,.241,.039,active?col:0x271f1b,pi/2,0,active?'on':'flat');
      box(x,y+.169,z+.333,.363,.041,.246,ink);
      if(active)glow(x,y,z+.364,2.62,col,.73);
    }
    box(x,1.824,z,.385,.329,.118,yellow);
  }
  for(const [x,z,on] of [[-5.1,-6,0],[-5.29,-33.98,0],[5.97,-54,1],[-5.43,-72,0],[5.65,-80.12,0],[-3.12,-94.52,1]])signal(x,z,on);

  // Ticket inspection and abandoned waiting area.
  for(const x of [5.07,6.34,7.61,8.88]){
    block(x,-3.815,.446,1.814,1.034,zinc);
    box(x,1.072,-3.815,.535,.115,1.893,trim);
    box(x,1.14,-3.157,.342,.069,.413,tar);
    box(x,1.177,-3.157,.164,.029,.205,x===5.07?mint:red,'on');
    box(x,.827,-2.896,.262,.116,.057,black);
    for(let i=0;i<3;i++){
      const t=pi*i*2/3;
      beam(x+.264,.64,-3.773,x+.762,.635+.463*Math.sin(t),-3.773+.463*Math.cos(t),.041,zinc);
    }
  }
  for(const [x,z] of [[-3.28,-17.432],[7.42,-21.63],[-6.637,-46.49],[7.099,-91.2]]){
    solid(x,z,.852,3.357,1.052);shadow(x,z,1.88,4.58);
    for(const d of [-1,1])box(x,.235,z+d*1.284,.729,.47,.113,iron);
    for(let i=-2;i<=2;i++){
      box(x,.502,z+.663*i,.619,.094,.626,teal);
      box(x-.299,.786,z+.663*i,.083,.606,.626,teal,'plain',0,0,.174);
    }
  }
  function caseBag(x,z,flat,col){
    const h=flat?.29:.694,d=flat?.773:.285;
    shadow(x,z,1.033,d+.429);
    box(x,h*.5,z,.535,h,d,col);
    for(const k of [-1,1]){
      box(x+k*.163,h*.5,z,.038,h+.025,d+.028,0x2c231f);
      box(x+k*.237,.041,z,.066,.082,.098,black);
      if(!flat)beam(x+k*.091,h,z,x+k*.091,h+.221,z,.016,zinc);
    }
    if(!flat)box(x,h+.232,z,.233,.038,.054,tar);
    if(!flat)solid(x,z,.523,d,h);
  }
  let n=0;
  for(const [x,z] of [[-1.8,1.256],[-2.29,.243],[4.64,-5.295],[4.056,-5.47],[-2.69,-17.06],[-2.37,-17.611],
    [7.66,-20.406],[7.4,-19.2],[4.49,-29.99],[-3.7,-44.9],[3.23,-65.61],[2.74,-65.89],[-5.54,-82.91],[6.32,-92.21]]){
    caseBag(x,z,n++%3!==0,pick([0x833b2f,0x34485e,0x675738,0x826343]));
  }
  for(const [x,z] of [[8.88,-6.8],[-7.542,-58.23],[-6.034,-85.937]]){
    block(x,z,1.389,1.079,2.138,0x406267,'steel');
    box(x,1.387,z+.584,1.219,1.284,.071,black,'shutter');
    box(x,1.816,z+.632,.801,.167,.071,amber,'on');
    for(let j=0;j<4;j++)box(x-.378+j*.245,1.302,z+.646,.204,.538,.08,[brick,teal,iron,yellow][j]);
    box(x,.616,z+.555,.722,.235,.074,tar);
  }
  for(const [x,z] of [[5.8,-45.9],[-6.45,-61.85],[-4.42,-81.65],[5.1,-94.32]]){
    block(x,z,2.044,1.414,1.302,0x6d6353,'steel');
    box(x,1.329,z,2.123,.088,1.516,iron);
    for(const k of [-1,1])box(x+k*.714,.682,z,.108,1.373,1.512,black);
  }
  for(let i=0;i<165;i++){
    const x=rr(-6.12,7.73),z=rr(-96,7.39);
    if(i%9===0)stamp(plane,x,.014,z,rr(.45,1.3),rr(.69,1.85),1,0x4c0709,'blood',-pi/2,rand()*pi);
    else box(x,.026,z,rr(.07,.294),i%3?.016:rr(.02,.125),rr(.099,.278),pick([ivory,0xa18a68,black,ink]),'plain',rand()*pi);
  }

  // The signalman's service cart. The fuse rests between insulated brass clips.
  {
    const x=5.3,z=-13.5;
    block(x,z,1.814,.988,1.035,0xb77030,'steel');
    box(x,1.055,z,1.948,.093,1.107,ink);
    box(x,1.395,z-.469,1.891,.701,.103,trim);
    mark(x,1.449,z-.409,1.586,.331,'SİNYAL SİGORTASI',dark,orange);
    for(const k of [-1,1]){
      box(x+k*.348,1.211,z,.192,.238,.372,0x976730);
      cyl(x+k*.341,1.311,z,.245,.171,0xeda94b,0,pi/2,'plain');
    }
    cyl(x,1.311,z,.18,.536,0xffcf7b,0,pi/2,'on');
    glow(x,1.321,z+.114,1.778,amber,.48);lamp(x,1.743,z+.512,amber,9,4.82);
    for(let i=0;i<3;i++)box(x,.33+i*.211,z+.502,1.383,.158,.043,iron);
  }
  {
    const x=-3.35,z=-34.5;
    block(x,z,1.464,.937,2.185,trim,'steel');
    box(x,1.342,z+.479,1.315,1.539,.075,ink);
    mark(x,1.922,z+.524,1.212,.229,'SİNYAL PANOSU',dark,orange);
    box(x,1.456,z+.534,1.07,.444,.102,black,'shutter');
    for(const s of [-1,1]){
      box(x+s*.361,1.456,z+.587,.158,.297,.107,0xce9350);
      cyl(x+s*.364,1.038,z+.602,.142,.124,s<0?red:amber,pi/2,0,'on');
    }
    for(let i=0;i<3;i++)beam(x-.424+i*.263,2.153,z,x-.424+i*.263,2.843,z-.958,.066,iron);
    wire(x-.35,2.624,z-.634,-4.633,3.558,-38.922,1.05,.085,black);
    glow(x,1.379,z+.704,1.913,amber,.38);lamp(x,1.936,z+1.052,amber,10,4.24);
  }
  function turnout(x,z,id,s){
    block(x,z,1.33,1.016,.571,0xc08931,'steel');
    box(x,.595,z,1.441,.126,1.101,ink);
    cyl(x,.741,z,.435,.547,iron,pi/2,0,'plain');
    beam(x,.744,z,x+s*.44,1.704,z,.097,ivory);
    beam(x+s*.385,1.593,z,x+s*.537,1.924,z,.188,0xea4517);
    box(x,.883,z+.068,.124,.433,.211,ink);
    cyl(x,.739,z+.346,.124,.113,amber,pi/2,0,'on');
    mark(x,.317,z+.518,1.175,.248,'MAKAS    '+id,dark,orange);
    beam(x,.12,z-.423,x-s*1.509,.094,z-.423,.111,trim,'flat',true);
    glow(x+s*.456,1.743,z,1.356,amber,.49);lamp(x,2.134,z+.809,amber,13,5.7);
  }
  turnout(4.45,-54,'A',1);turnout(-3.8,-72,'B',-1);
  {
    const x=2.9,z=-90.5;
    block(x,z,1.049,.884,2.173,0x164e54);
    box(x,1.511,z+.467,.938,1.177,.096,iron);
    mark(x,1.965,z+.523,.814,.198,'ANONS','#103b39',paper);
    box(x-.163,1.605,z+.521,.432,.369,.055,tar,'shutter');
    box(x+.276,1.511,z+.568,.138,.556,.137,black);
    for(const s of [-1,1])box(x+.276,1.511+s*.233,z+.62,.228,.174,.201,tar);
    wire(x+.267,1.278,z+.589,x+.073,1.047,z+.523,.493,.032,black);
    cyl(x-.212,1.174,z+.553,.102,.105,mint,pi/2,0,'on');
    box(x,2.232,z,.499,.102,.274,mint,'on');
    lamp(x,2.429,z+.317,mint,14,5);glow(x,2.318,z+.102,1.745,mint,.53);
    beam(x,2.169,z-.171,x,3.187,z-.171,.078,zinc);
    const horn=new T.CylinderGeometry(.294,.066,.454,12).toNonIndexed();
    stamp(horn,x,3.067,z+.097,1,1,1,zinc,'plain',pi/2);
    cyl(x,3.067,z+.336,.511,.021,ink,pi/2);
  }
  gate(-40,7.4,4.12,'01     /     HAT BAKIM');
  gate(-98,6.6,3.94,'02     /     HASTANE');
  for(const [x,z,med] of [[-2.8,1,0],[3.1,-17.8,1],[-5.2,-29,0],[1.9,-33,1],[-4.9,-49,0],[5.9,-62,1],
    [-2.8,-77,0],[5.45,-85.8,1],[-1.6,-91,0]])lootBox(x,z,!!med);

  // Service staircase extends past the level transition into emergency lighting.
  for(const s of [-1,1]){
    box(s*6.813,4.02,-110.26,8.686,8.04,.531,0x829290,'plaster');
    tiling(s*6.813,2.016,-109.978,8.601,4.032,0xb4beb4);
    box(s*2.426,3.119,-113.864,.151,6.245,8.472,0x8c8e86,'plaster');
    beam(s*2.049,.849,-109.738,s*2.049,4.071,-115.34,.081,zinc);
    for(let j=0;j<4;j++)cyl(s*2.049,.489+j*.793,-109.809-j*1.402,.067,.958,zinc);
    box(s*3.169,1.628,-109.933,.197,1.096,.115,mint,'on');
    box(s*3.169,1.628,-109.932,.863,.232,.114,mint,'on');
    glow(s*3.169,1.628,-109.754,2.26,mint,.5);
  }
  box(0,5.967,-110.26,4.93,4.33,.53,0x526469,'plaster');
  for(let i=0;i<17;i++){
    box(0,.092+i*.189,-109.987-i*.332,4.692,.192,.341,0x9e9f8f,'plaster');
    box(0,.182+i*.189,-109.829-i*.332,4.695,.029,.063,0xe1cc75);
  }
  box(0,5.39,-115.664,5.13,5.328,.274,0xb7ded2,'on');
  mark(0,4.32,-109.94,5.64,.985,'↑    KIYI HASTANESİ','#074738');
  lamp(0,2.74,-110.69,0x93ffd7,108,12);
  glow(0,3.19,-113.97,8.73,0xace2ca,.68);
  // Secondary fires away from the golden mission beacons.
  for(const [x,z] of [[-5.331,-25.711],[6.703,-45.12],[-6.33,-61.077],[-4.722,-80.814]])flames(x,.122,z);

  // Two particle batches, including ceiling leaks above the sleepers.
  const leaks=[[-1.46,-7.88],[4.03,-20.213],[-3.33,-42.65],[1.68,-51.78],
    [-1.96,-60.3],[1.374,-75.568],[-3.45,-88.42]];
  const shorts=[[5.99,-8.669],[-5.119,-24.989],[6.977,-45.23],[-6.558,-61.04],[-4.718,-80.62]];
  for(const [x,z] of shorts){
    beam(x+1.12,5.618,z,x+.326,3.981,z+.421,.059,tar);
    beam(x+.326,3.981,z+.421,x,3.951,z,.04,rust);
    glow(x,3.951,z,1.166,amber,.563);
  }
  for(const sparks of [false,true]){
    const sources=sparks?shorts:leaks, positions=[], velocities=[], phase=[];
    for(const [x,z] of sources)for(let i=0;i<(sparks?17:12);i++){
      positions.push(x+(sparks?0:rr(-.371,.38)),sparks?3.947:5.834,z+(sparks?0:rr(-.314,.34)));
      velocities.push(rr(-1.68,1.63),rr(-1.26,1.22),rr(-1.68,1.68));phase.push(rand());
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('velocity',new T.Float32BufferAttribute(velocities,3));
    geo.setAttribute('phase',new T.Float32BufferAttribute(phase,1));
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{clock:{value:0},spark:{value:sparks?1:0}},
      vertexShader:`attribute vec3 velocity; attribute float phase;
        uniform float spark,clock;varying float fade;
        void main(){
          vec3 v=position;
          float t=fract(phase+clock*(.69+phase*.41));
          if(spark>.5){
            float burst=smoothstep(.42,.87,sin(position.x*3.7+clock*2.45));
            v+=velocity*t;v.y-=4.8*t*t;fade=burst*(1.-t);
          }else{v.y-=5.88*t*t;fade=.31;}
          vec4 p=modelViewMatrix*vec4(v,1.);
          fade*=smoothstep(-28.,-5.,p.z);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(24./max(.1,-p.z),1.,6.);
        }`,
      fragmentShader:`uniform float spark;varying float fade;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float a=smoothstep(0.,.38,.5-length(p*vec2(2.-spark,1.)));
          gl_FragColor=vec4(mix(vec3(.57,.81,.94),vec3(1.,.58,.16),spark),fade*a);
        }`
    });
    const particles=new T.Points(geo,m);
    particles.onBeforeRender=()=>{m.uniforms.clock.value=performance.now()*.001;};
    scene.add(particles);
  }
}
