const fs = require('node:fs')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')

// Freeze the animation loop for deterministic input and timing tests.
const source = fs.readFileSync('game.js','utf8').replace(/requestAnimationFrame\(frame\)/g,'void 0')
fs.writeFileSync('check.js',source + `
window.testGame={
  get player(){return run.p},
  get run(){return run},
  get camera(){return cam},
  get mode(){return mode},
  reset(){run.reset(1);run.enemies.forEach(a=>a.hp=0);run.s.spawn=100},
  advance(n){for(let j=0;j<n;j++)run.tick(.01,1)},
  render(){render(.02)}
}`)
process.argv[2]='check'
require('./build.cjs')
;(async()=>{
  const browser=await chromium.launch({...require('./browser.cjs'),headless:true,args:['--enable-unsafe-swiftshader']})
  const errors=[]
  try {
    const tab=await browser.newPage({viewport:{width:1280,height:720}})
    tab.on('pageerror',e=>errors.push(e.message))
    tab.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
    await tab.goto(pathToFileURL(path.resolve('check.html')).href)
    await tab.waitForSelector('#load[hidden]',{state:'attached'})
    await tab.click('#start')
    await tab.keyboard.press('Space')
    const advance=n=>tab.evaluate(n=>testGame.advance(n),n)
    const snapshot=async name=>{
      await tab.evaluate(()=>testGame.render())
      await tab.screenshot({path:'dist/'+name+'.jpg',quality:94})
    }
    const state=()=>tab.evaluate(()=>{
      const {player:p,run,camera}=testGame
      return {ammo:p.guns[p.slot].ammo,reserve:p.guns[p.slot].reserve,shots:run.s.shots,
        slot:p.slot,mode:p.guns[0].mode,reload:p.reload,crouch:p.crouch,kick:p.kickPitch,
        x:camera.position.x,y:camera.position.y,z:p.pos.z,lean:p.lean,aim:p.aim,
        vault:p.vault,heal:p.heal,free:run.nav.free(p.pos.x,p.pos.z,.344)}
    })
    const key=code=>tab.keyboard.press(code)
    await key('c')
    await tab.mouse.down({button:'right'})
    await tab.keyboard.down('q')
    await advance(38)
    let s=await state()
    assert(s.y<1.14&&s.x<-.36&&s.lean<-.94&&s.aim>.99&&!s.heal)
    await snapshot('tactical-lean')
    await tab.keyboard.up('q')
    await tab.keyboard.down('e')
    await advance(37)
    s=await state()
    assert(s.lean>.95&&s.x>.36)
    await tab.keyboard.up('e')
    await tab.mouse.up({button:'right'})
    await key('c')
    await advance(45)
    s=await state()
    assert(s.crouch===0&&s.y>1.59&&s.aim===0)
    await tab.evaluate(()=>{testGame.reset();testGame.player.pitch=-.35})
    const hold=async n=>{
      await tab.mouse.down();await advance(n);await tab.mouse.up();await advance(1)
    }
    await key('b');await hold(42)
    s=await state()
    assert.equal(s.shots,1)
    await key('b');await hold(55)
    assert.equal((await state()).shots,4)
    await key('b');await hold(43)
    s=await state()
    assert(s.shots>=8&&s.kick>.005)
    await key('r');await advance(59)
    assert((await state()).reload>0)
    await snapshot('tactical-reload')
    await advance(105)
    s=await state()
    assert.equal(s.ammo,30)
    assert.equal(s.ammo+s.reserve,270-s.shots)
    assert(s.kick<.001)
    await key('2');await advance(42)
    await tab.evaluate(()=>{testGame.player.guns[1].ammo=3})
    await key('r');await advance(45)
    s=await state()
    assert(s.ammo===4&&s.reserve===55&&s.reload>0)
    await hold(13)
    s=await state()
    assert(s.ammo===3&&s.reserve===55&&!s.reload)
    await tab.evaluate(()=>{testGame.reset();testGame.player.pos.set(6,0,2.30)})
    await tab.keyboard.down('w');await key('Space');await advance(24)
    s=await state()
    assert(s.vault>.2&&s.y>2.15)
    await snapshot('tactical-vault')
    await hold(5)
    assert.equal((await state()).shots,0)
    await advance(35)
    await tab.keyboard.up('w')
    s=await state()
    assert(s.free&&s.vault===0&&s.z<.75)
    await tab.evaluate(()=>{testGame.reset();testGame.player.pos.set(0,0,-38.9)})
    await tab.keyboard.down('w');await key('Space');await advance(89)
    s=await state()
    assert(s.z>-40&&s.vault===0)
    await tab.keyboard.up('w')
    await tab.evaluate(()=>testGame.reset())
    await tab.keyboard.down('Shift');await tab.keyboard.down('w')
    await advance(34)
    await tab.mouse.click(620,350)
    await advance(15)
    assert.equal((await state()).shots,1)
    await tab.keyboard.up('w');await tab.keyboard.up('Shift')
    assert.deepEqual(errors,[])
    console.log('PASS crouch, ADS, left/right lean, 3 fire modes, recoil, reload, interrupt, vault, locked gate')
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
