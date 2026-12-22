// Dockside façades and the silhouettes beyond the seawall. Geometry is sent
// through the same static batches as the street furniture.
export function city({box,cyl,glow,lamp,beam,sign,pi,black,iron,rust,yellow,wire,rand,rr,pick}){
 const names=[
  ['KIYI LOJİSTİK','PALAMUT  •  BALIK HALİ','RIHTIM 03','GÜMRÜK','SOĞUK HAVA DEPOSU','KARANTİNA','DENİZ NAKLİYAT','TAMİR ATÖLYESİ','LİMAN İDARESİ'],
  ['YÜKLEME  A','TERSANE','AKSU  DEPO','KURU HAVUZ','GİRİŞ YASAK']
 ]
 const cement=0x777873, trim=0x444c50, tar=0x20272a, orange=0xbd642b;
 const frames=[0x485d60,0x574740,0x47504a,0x636057];
 const windowLight=[0xffb162,0xffd39d,0xb3e0e4,0x77aabd];
 for(const s of [-1,1]){
  const east=s===1;
  for(let i=0;i<(east?5:9);i++){
   const z=6-13*i, x=11.1*s, f=a=>x-a*s;
   const floors=pick([2,2,2,3,3]), pitch=rr(2.82,3.49), h=5.5+floors*pitch;
   const brick=(i+(east?1:0))%3!==0;
   const frame=pick(frames), wall=brick?pick([0xb1a498,0x8e837b,0x928781,0xaca59e]):pick([0x868784,0x91948d,0x778685]);
   box(s*15.1,h*.5,z,8,h,12.997,wall,brick?'brick':'plaster');
   box(f(.02),.38,z,.17,.76,12.97,trim,'plaster');
   box(f(.05),4.87,z,.27,.24,13,cement,'plaster');
   box(f(.09),h-.34,z,.36,.45,13,frame,'plaster');
   box(s*15.1,h+.09,z,8.8,.23,13.1,tar,'flat');
   for(const k of [-1,1]){
    box(f(.08),h*.5,z+6.24*k,.34,h,.41,cement,'plaster');
    box(f(.25),1.23,z+6.24*k,.08,2.45,.45,frame,'flat');
   }
   if(!brick) {
    for(const j of [-2.95,0,2.95])box(f(.04),(h+5)*.5,z+j,.15,h-5,.17,frame,'flat');
   }
   // Factory glazing. Random dark bays and boarded panes break the grid.
   for(let row=0;row<floors;row++){
    const y=5.1+pitch*(row+.5);
    const bright=rand()<.19;
    if(row) box(f(.04),y-pitch*.5,z,.2,.11,12.5,frame,'flat');
    for(let col=-1.5;col<=1.5;col++){
     const u=z+col*2.91, wide=brick?1.69:2.42, tall=pitch-.96;
     const lit=rand()<(bright?.51:.095), light=pick(windowLight);
     box(f(.042),y,u,.1,tall+.24,wide+.22,tar,'flat');
     box(f(.102),y,u,.036,tall,wide,lit?light:pick([0x12232b,0x203237,0x334841]),lit?'on':'glass');
     box(f(.148),y,u,.07,tall,.084,black,'flat');
     box(f(.154),y+.29,u,.07,.082,wide,black,'flat');
     box(f(.14),y-tall*.5-.09,u,.34,.125,wide+.37,frame,'plaster');
     if(!lit && row===0 && rand()<.26){
      for(const k of [-1,1])box(f(.22),y+k*.25,u,.083,.23,wide+.31,rust,'plain',0,rr(-.48,.48));
     }else if(lit && row===0 && rand()<.4)glow(f(.33),y,u,3.1,light,.17);
    }
   }
   // Roller shutter and a recessed personnel entrance.
   const flip=i%2===0?1:-1, bay=z-1.88*flip, door=z+4.36*flip;
   box(f(.068),1.98,bay,.2,4.03,6.47,tar,'flat');
   box(f(.182),1.875,bay,.07,3.73,6.08,pick([frame,0x6a7771,0x605049,0x6d604c]),'shutter');
   box(f(.209),.12,bay,.13,.17,6.05,tar,'flat');
   box(f(.166),4.02,bay,.53,.36,6.71,iron,'flat');
   for(const k of [-1,1]){
    const edge=bay+k*3.22;
    box(f(.19),1.87,edge,.29,3.78,.15,iron,'flat');
    box(f(.26),.81,edge,.27,1.56,.28,yellow,'flat');
    for(let j=0;j<3;j++)box(f(.27),.31+j*.5,edge,.294,.2,.29,tar,'flat');
   }
   box(f(.074),1.37,door,.13,2.78,1.46,black,'flat');
   box(f(.146),1.3,door,.07,2.57,1.24,frame,'plain');
   box(f(.198),1.88,door,.06,.81,.89,tar,'glass');
   box(f(.225),1.88,door,.034,.81,.07,iron,'flat');
   box(f(.239),1.11,door+.43,.1,.08,.23,cement,'flat');
   box(f(.18),1.2,door-flip*1.07,.28,.6,.44,trim,'plain');
   box(f(.329),1.28,door-flip*1.07,.04,.11,.11,0xff4322,'on');
   box(f(.12),1.82,z+flip*2.14,.22,.99,.91,tar,'glass');
   for(let j=-1;j<=1;j++)box(f(.27),1.82,z+flip*2.14+.25*j,.05,1.13,.048,iron,'flat');
   // Steel awnings, underlights and painted quay ID boards.
   const awning=rand()<.72;
   const emergency=(!east&&i===5)||(east&&i===4);
   if(awning){
    box(f(.94),4.31,bay,1.95,.155,7.13,frame,'steel',0,0,s*.095);
    box(f(1.91),4.13,bay,.12,.23,7.14,frame,'flat');
    for(const k of [-1,1])beam(f(.2),3.15,bay+k*3.28,f(1.79),4.16,bay+k*3.28,.106,iron,'flat',true);
   }
   const perpendicular=i===1 && east || i===3 && !east;
   const bg=emergency?'#881f14':pick(['#243b42','#4c5044','#232b30','#762d1e']);
   if(perpendicular){
    box(f(1.92),6.53,z+3,3.9,1.27,.22,iron,'flat');
    sign(f(1.92),6.53,z+3.12,3.78,1.16,names[+east][i],bg,'#f9dbad',0,true);
    beam(f(.15),8.12,z+3,f(3.51),7.1,z+3,.081,iron);
   }else{
    const d=awning?1.94:.3;
    box(f(d),4.44,bay,.14,.92,6.36,tar,'flat');
    sign(f(d+.084),4.44,bay,6.2,.82,names[+east][i],bg,'#dfd6ba',-s*pi*.5,emergency||i===1);
   }
   const color=emergency?0xff3b1c:pick([0xe8d9ae,0xffae5f,0x97dfe4]);
   const on=emergency||i===1||rand()<.46;
   const d=awning?1.24:.49;
   box(f(d),3.88,bay,.32,.14,1.87,tar,'flat');
   box(f(d),3.79,bay,.214,.068,1.66,on?color:cement,on?'on':'flat');
   if(on) {
    glow(f(d+.12),3.73,bay,2.6,color,.29);
    lamp(f(d+.54),3.4,bay,color,emergency?23:13,7.1);
   }
   // Downspouts, conduit and ventilation fans.
   const drain=z-5.66*flip;
   cyl(f(.22),h*.5,drain,.17,h-.3,iron);
   for(let y=1;y<h;y+=3.1)cyl(f(.22),y,drain,.219,.12,rust);
   if(i%2===1 || rand()<.52){
    box(f(.43),3.64,door,.77,1.12,1.64,cement,'plain');
    for(let j=-2;j<=2;j++)box(f(.837),3.64+j*.157,door,.08,.079,1.29,tar,'flat');
    beam(f(.22),3.84,door+.74,f(.22),5,door+.74,.08,iron);
   }
   if(rand()<.57){
    box(s*14,h+.83,z-1.38,3.12,1.68,4.45,trim,'plaster');
    box(s*14,h+1.73,z-1.38,3.31,.14,4.73,iron,'flat');
    cyl(s*14,h+2.56,z-.36,.53,1.75,iron);
    cyl(s*14,h+3.46,z-.36,.73,.16,black);
   }else{
    cyl(s*14,h+1.71,z-2,2.42,2.88,frame);
    for(let y of [.32,1.7,3.12])cyl(s*14,h+y,z-2,2.55,.14,iron);
   }
   if(rand()<.62) {
    cyl(s*12.6,h+2.4,z+4,.084,4.8,black);
    for(let y of [3.1,3.52,4.08])box(s*12.6,h+y,z+4,rr(1.5,3.3),.06,.063,iron,'flat');
   }
  }
  // Distant industrial blocks, stacks and isolated lit offices.
  for(let i=0;i<20;i++){
   const x=rr(24,45)*s,z=rr(-129,15), h=rr(14,35), w=rr(6,13), d=rr(6,14);
   box(x,h*.5,z,w,h,d,pick([0x424d50,0x303639,0x545352]),'flat');
   if(i%3===0)cyl(x,h+4,z,1.5,8,tar);
   else box(x,h+.92,z,3.62,1.89,4.32,tar,'flat');
   for(let j=0;j<4;j++)box(x-s*(w*.5+.03),h-rr(1.2,8),z+rr(-2.4,2.4),.055,.61,rr(.79,1.55),pick([0x604229,0x36505a]),'on');
  }
 }
 // Lattice ship-to-shore cranes. Hangers and winches sit above the traffic.
 function crane(x,z,h){
  const dir=-Math.sign(x), X=n=>x+dir*n, color=pick([0xad5e2f,orange,0x985039]), steel=0x342f2c;
  for(const k of [-1,1]){
   for(const j of [-1,1]){
    beam(x+2.63*j,0,z+2.7*k,x+1.4*j,h,z+1.4*k,.49,color,'flat',true);
   }
   for(let i=0;i<6;i++){
    const y=i*h/6, y2=(i+1)*h/6,a=2.67-1.27*i/6,b=a-1.27/6,j=i%2===0?-1:1;
    beam(x+a*j,y,z+a*k,x-b*j,y2,z+b*k,.209,color);
    beam(x+a*k,y,z+a*j,x+b*k,y2,z-b*j,.209,color);
    box(x,y2,z+b*k,b*2,.192,.19,color,'flat');
   }
  }
  box(x,h+.21,z,5.1,.66,4.88,steel,'flat');
  cyl(x,h+.82,z,3.91,1.12,iron);
  const y=h+1.45;
  box(X(.2),y,z,6.12,.61,4.92,color,'flat');
  box(X(2.4),y+1.38,z+1.73,2.5,2.54,2.12,steel,'steel');
  box(X(2.4),y+1.89,z+2.82,2.12,1.19,.09,0x94532a,'on');
  box(X(3.66),y+1.89,z+1.73,.09,1.1,1.56,0x94532a,'on');
  box(X(2.4),y+2.79,z+1.73,2.82,.26,2.46,color,'flat');
  for(const k of [-1,1]){
   beam(X(-3),y,z+k,X(-1),y+7.2,z+.48*k,.29,color);
   beam(X(1),y,z+k,X(-1),y+7.2,z+.48*k,.29,color);
   beam(X(-8),y+.19,z+k,X(-1),y+7.2,z+.48*k,.114,steel);
   beam(X(-1),y+7.2,z+.48*k,X(11),y+3.2,z+k,.102,steel);
   beam(X(-1),y+7.2,z+.48*k,X(21),y+2.52,z+k,.094,steel);
   for(const j of [0,1]) beam(X(-8),y+.11+1.64*j,z+k,X(21),y+2.52+1.64*j,z+k,.23,color,'flat',true);
   for(let j=0;j<16;j++){
    const a=-8+29*j/16, b=a+29/16, rise=j%2;
    beam(X(a),y+.11+2.41*j/16+1.64*rise,z+k,X(b),y+.11+2.41*(j+1)/16+1.64*(1-rise),z+k,.144,color);
    if(k===1)box(X(a),y+.11+2.41*j/16,z,.138,.143,2.19,color,'flat');
   }
  }
  box(X(-6.52),y-.68,z,3.36,2.98,3.18,steel,'plaster');
  box(X(16),y+1.89,z,2.3,.72,2.55,steel,'flat');
  const hook=rr(8.8,12.5);
  for(let k of [-1,1])beam(X(16+.69*k),y+1.68,z+.16,X(16+.32*k),hook,z+.16,.079,black);
  box(X(16),hook,z+.16,1.03,1.36,.86,yellow,'flat');
  box(X(16),hook+.18,z+.16,1.05,.38,.89,black,'flat');
  beam(X(16),hook-.4,z+.16,X(16),hook-1.37,z+.16,.22,black);
  beam(X(16),hook-1.37,z+.16,X(16.48),hook-1.1,z+.16,.21,black);
  for(const [dx,dy] of [[-1,7.41],[21,4.28],[-8,1.96]]){
   cyl(X(dx),y+dy,z,.36,.49,0xff2810,0,0,'on');
   glow(X(dx),y+dy+.13,z,2.6,0xff2e11,.71);
  }
 }
 crane(14,-42,24);
 crane(-14,-72,19);
 crane(16,-96,25);
}
