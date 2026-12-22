// Simulation time drives the trigger, cycling, recoil and reload audio, including on pause.
export const fireModes=['OTOMATİK','TEKLİ','3’LÜ SERİ']
// Angular radius shared by the projectile cone and the hip-fire reticle.
export function dispersion(p){
  const moving=p.moving*(1-.5*p.crouch)
  const air=p.airborne+.42*p.land
  if(p.slot)return (.078-.027*p.aim+.012*moving+.035*air)*(1-.085*p.crouch)
  const base=.0045+.022*p.bloom+.013*moving+.019*p.sprint
  return base*(1-.28*p.crouch)*(1-.86*p.aim)+.034*air
}
export function createHandling(p,input,audio,shoot){
  function reset(){
    Object.assign(p,{
      kickPitch:0,kickYaw:0,kickUp:0,kickSide:0,swayX:0,swayY:0,
      switchRemaining:0,burstLeft:0,shotBuffer:0,shotsInRow:0,
      sinceShot:1,pumpDelay:0,triggerDown:false,selectorTime:0,bloom:0
    })
    if(!fireModes[p.guns[0].mode])p.guns[0].mode=0
  }
  function release(){
    p.burstLeft=0;p.shotBuffer=0;p.triggerDown=false
    input.tap=false
  }
  function changeMode(){
    if(p.slot||p.reload||p.switchRemaining||p.heal||p.revive||p.vault||p.burstLeft)return
    const gun=p.guns[0]
    gun.mode=(gun.mode+1)%fireModes.length
    p.selectorTime=1.25
    audio.play('selector')
  }
  function switchTo(index){
    if(p.slot===index||p.vault)return
    release()
    p.slot=index
    p.reload=p.heal=p.aim=p.recoil=p.bloom=p.pumpDelay=p.selectorTime=p.flash=0
    p.switchRemaining=1;p.wait=.38
    audio.play('switch')
  }
  function reload(){
    const gun=p.guns[p.slot]
    if(p.heal||p.revive||p.reload||p.switchRemaining||p.vault||p.shove>.41||
       gun.size===gun.ammo||!gun.reserve||p.slot&&p.wait>.24)return
    p.reload=.001
    p.burstLeft=0
    p.shotBuffer=0
    audio.play('gear',0,.55)
  }
  function load(dt,gun){
    const before=p.reload
    p.reload+=dt/(p.slot?.54:1.54)
    const at=f=>before<f&&p.reload>=f
    if(p.slot){
      if(at(.66)){
        gun.ammo++;gun.reserve--;audio.play('shell')
      }
      if(p.reload>=1){
        p.reload=gun.ammo<gun.size&&gun.reserve>0?Math.max(.001,p.reload-1):0
      }
    }else{
      if(at(.17))audio.play('magout')
      if(at(.64))audio.play('magin')
      if(at(.83))audio.play('bolt')
      if(p.reload>=1){
        const n=Math.min(gun.size-gun.ammo,gun.reserve)
        gun.ammo+=n;gun.reserve-=n;p.reload=0
      }
    }
  }
  function recover(dt){
    const decay=k=>Math.exp(-dt*k)
    p.flash=Math.max(0,p.flash-dt*15)
    p.hurt=Math.max(0,p.hurt-1.52*dt)
    p.shove-=dt;p.wait-=dt;p.sinceShot+=dt
    p.selectorTime=Math.max(0,p.selectorTime-dt)
    p.switchRemaining=Math.max(0,p.switchRemaining-dt/.38)
    p.swayX*=decay(9);p.swayY*=decay(10)
    if(p.pumpDelay>0){
      p.pumpDelay-=dt
      if(p.pumpDelay<=0)audio.play('pump')
    }
    // A sharp rise followed by slower return. Pitch and yaw affect the next shot.
    const lag=decay(47)
    p.kickPitch=p.kickUp+(p.kickPitch-p.kickUp)*lag
    p.kickYaw=p.kickSide+(p.kickYaw-p.kickSide)*lag
    const recovery=(p.sinceShot>.134?14:p.slot?8:5)+p.crouch*2
    p.kickUp*=decay(recovery);p.kickSide*=decay(recovery+1.4)
    p.recoil*=decay(p.slot?10:20)
    p.bloom*=decay(p.sinceShot>.15?9:3.8)
    if(p.sinceShot>.28)p.shotsInRow=0
  }
  function recoil(){
    const stock=(1-.28*p.crouch)*(1-.19*p.aim)*(1+.36*p.airborne)
    const index=p.shotsInRow++
    const yaw=[-.24,.14,.27,.32,-.21,-.3,.08,.34][index%8]
    const rise=p.slot?.073:.0125+.0018*Math.min(5,index)
    p.kickUp=Math.min(.105,p.kickUp+rise*stock)
    p.kickSide+=rise*(yaw+(Math.random()-.5)*.23)*stock
    p.bloom=Math.min(1,p.bloom+(p.slot?.85:.31)*stock)
    p.sinceShot=0
    if(p.slot)p.pumpDelay=.126
  }
  function trigger(dt){
    const gun=p.guns[p.slot]
    const held=!!input.fire,tap=input.tap||held&&!p.triggerDown
    p.triggerDown=held;input.tap=false
    if(p.heal||p.revive||p.vault||p.shove>.41){
      p.shotBuffer=p.burstLeft=0
      return
    }
    if(tap&&!p.burstLeft)p.shotBuffer=.19
    else p.shotBuffer=Math.max(0,p.shotBuffer-dt)
    if(p.reload){
      if(p.slot&&gun.ammo&&(p.shotBuffer>0||held)){
        p.reload=0
        p.wait=Math.max(p.wait,.085)
      }else{
        load(dt,gun)
        return
      }
    }
    if(p.switchRemaining)return
    if(!gun.ammo){
      p.burstLeft=0
      if(gun.reserve&&p.wait<=0)reload()
      else if(!gun.reserve&&p.shotBuffer>0&&p.wait<=0){
        audio.play('empty');p.wait=.32;p.shotBuffer=0
      }
      return
    }
    const auto=p.slot||!gun.mode
    if(p.wait>0||p.sprint>.42||!(p.shotBuffer>0||held&&auto||p.burstLeft>0))return
    if(!p.slot&&gun.mode===2&&!p.burstLeft)p.burstLeft=Math.min(gun.ammo,3)
    p.shotBuffer=0
    shoot()
    recoil()
    if(p.burstLeft>0&&--p.burstLeft===0)p.wait=.19
  }
  return {reset,release,changeMode,switchTo,reload,recover,trigger}
}
