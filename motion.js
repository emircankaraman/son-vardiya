// World distances are metres. Body, eye and sight line share one player origin.
const { abs, min, max, sin, cos, hypot, exp, PI } = Math
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x))
const smooth = t => t * t * (3 - 2 * t)
const approach = (x, target, amount) => x + clamp(target - x, -amount, amount)
const damp = (x, target, rate, dt) => target + (x - target) * exp(-rate * dt)
const axis = (plus, minus) => Number(!!plus) - Number(!!minus)
const radius = .344, reach = .425, gravity = 13.2

// Signed entry/exit distances of a horizontal ray through a padded footprint.
function interval(x, z, dx, dz, box, pad = 0) {
  const ix = 1 / (dx || 1e-24), iz = 1 / (dz || 1e-24)
  const a = (box.x0 - pad - x) * ix, b = (box.x1 + pad - x) * ix
  const c = (box.z0 - pad - z) * iz, d = (box.z1 + pad - z) * iz
  const enter = max(min(a,b), min(c,d)), exit = min(max(a,b), max(c,d))
  return exit >= max(enter, 0) ? {enter, exit} : null
}

export function createMotion(p, input, cam, nav, audio, chapter, obstacles = [], loot = []) {
  let vx, vz, time, ads, stance, touchdown, nextStep, foot, curb, arc

  function reset() {
    vx = vz = time = ads = stance = curb = 0
    arc = null
    touchdown = 1
    nextStep = .42
    foot = 1
    Object.assign(p, {
      lean: 0, crouch: 0, crouched: false, strafe: 0, land: 0,
      vault: 0, airborne: 0, yVel: 0, moving: 0, sprint: 0, aim: 0, stride: 0
    })
  }

  function toggleCrouch() {
    if (arc) return
    p.crouched = !p.crouched
    audio.play('gear', 0, .43)
  }

  function jump() {
    if (arc || p.pos.y > 0 || p.yVel > 0 || touchdown < .11 || p.heal || p.revive) return
    p.crouched = false
    if (input.KeyW && !input.KeyS && !input.aim && !p.reload && p.shove <= .41 &&
        !p.isChoice && !input.fire && !(p.switchRemaining > 0)) arc = vaultPath()
    if (arc) {
      p.vault = .0001
      audio.play('gear', 0, .82)
      return
    }
    p.yVel = 4.89
    audio.play('gear', 0, .54)
  }

  function vaultPath() {
    const {x, z} = p.pos, dx = -sin(p.yaw), dz = -cos(p.yaw)
    let target, entry = 1.03, exit
    for (const box of obstacles) {
      if (box.disabled || box.gate || box.h < .69 || box.h > 1.14) continue
      const hit = interval(x, z, dx, dz, box)
      if (!hit || hit.enter < .30 || hit.enter > entry || hit.exit - hit.enter < .23) continue
      target = box
      entry = hit.enter
      exit = hit.exit
    }
    if (!target || exit - entry > 1.32) return null
    // Concrete plinths and their barriers can share a centre. Their combined
    // footprint must be cleared before testing the landing and full corridor.
    const same = b => b === target || (b.x != null && b.z != null && b.x === target.x &&
      b.z === target.z && !b.gate && b.h <= target.h)
    for (const box of obstacles) {
      if (same(box) && !box.disabled) {
        const hit = interval(x, z, dx, dz, box, radius + .11)
        if (hit) exit = max(exit, hit.exit)
      }
    }
    if (exit > 2.84 || !nav.free(x + exit * dx, z + exit * dz, radius + .07)) return null
    for (const box of obstacles) {
      if (same(box) || (box.disabled && !box.gate)) continue
      const hit = interval(x, z, dx, dz, box, radius)
      if (hit && hit.enter <= exit) return null
    }
    for (const kit of loot) {
      const t = clamp((kit.x - x) * dx + (kit.z - z) * dz, 0, exit)
      if (hypot(kit.x - x - t * dx, kit.z - z - t * dz) < .84) return null
    }
    return {x, z, dx, dz, length:exit, height:target.h + .11, duration:.49 + .04 * exit}
  }

  function climb(dt) {
    const t = p.vault = min(1, p.vault + dt / arc.duration)
    const travel = arc.length * (.72 * smooth(t) + .28 * t)
    p.pos.x = arc.x + travel * arc.dx
    p.pos.z = arc.z + travel * arc.dz
    p.pos.y = arc.height * smooth(clamp(t / .31)) * smooth(clamp((1 - t) / .31))
    p.airborne = sin(PI * t)
    p.aim = p.moving = p.sprint = p.land = p.strafe = p.lean = ads = 0
    stance = approach(stance, 0, dt / .2)
    p.crouch = smooth(stance)
    if (t >= 1) {
      vx = arc.dx * 2.3
      vz = arc.dz * 2.3
      arc = null
      p.vault = p.airborne = touchdown = 0
      nextStep = 1.42
      audio.play('land', 0, .87)
    }
  }

  // Sweep a padded eye from the body out to the shoulder on the local right
  // axis. Constraining the actual blend also avoids a pop when leaving cover.
  function safeOffset(offset, rightX, rightZ) {
    if (abs(offset) <= .19) return offset
    const dir = Math.sign(offset)
    const free = d => nav.free(p.pos.x + rightX * dir * d, p.pos.z + rightZ * dir * d, .148)
    let lo = .19
    while (lo < abs(offset)) {
      let hi = min(abs(offset), lo + .077)
      if (!free(hi)) {
        for (let i = 0; i < 7; i++) {
          const mid = (lo + hi) / 2
          if (free(mid)) lo = mid
          else hi = mid
        }
        return dir * lo
      }
      lo = hi
    }
    return offset
  }

  function position(dt = 0, shake = 1) {
    const rightX = cos(p.yaw), rightZ = -sin(p.yaw)
    const ground = chapter ? 0 : smooth(clamp((abs(p.pos.x) - 7.03) * 5)) * .1
    curb = dt ? damp(curb, ground, 25, dt) : ground
    const gait = shake * p.moving * (1 - .88 * p.aim) * (1 - .4 * p.crouch)
    const side = sin(p.stride) * gait * (.013 + .009 * p.sprint)
    const bob = -cos(2 * p.stride) * gait * (.016 + .014 * p.sprint)
    const offset = safeOffset(reach * p.lean + side, rightX, rightZ)
    p.lean = clamp((offset - side) / reach, -1, 1)
    const jolt = p.land * shake
    const tuck = p.vault ? p.airborne : 0
    cam.position.copy(p.pos)
    cam.position.x += rightX * offset
    cam.position.z += rightZ * offset
    cam.position.y += 1.626 + curb - .525 * p.crouch - .086 * p.lean ** 2 + bob - .072 * jolt - .34 * tuck

    const shock = (p.hurt || 0) * .015 * shake
    const roll = .009 * sin(p.stride) * gait - .017 * p.strafe * shake * (1 - p.aim)
    cam.rotation.set(
      clamp(p.pitch + (p.kickPitch || 0) + sin(51 * time) * shock - jolt * .018 - .068 * tuck * shake, -1.47, 1.47),
      p.yaw + (p.kickYaw || 0) + cos(32 * time) * shock,
      roll - p.lean * PI / 15 + shock + .067 * tuck * shake,
      'YXZ'
    )
    cam.updateMatrixWorld()
  }

  function step(dt, shake = 1) {
    if (dt <= 0) return position(0, shake)
    time += dt
    if (arc) {
      climb(dt)
      return position(dt, shake)
    }
    const x = axis(input.KeyD, input.KeyA), z = axis(input.KeyW, input.KeyS)
    const airborne = p.yVel > 0 || p.pos.y > 0
    const busy = p.heal || p.revive || p.reload || p.shove > .41 || p.switchRemaining > .01
    const aim = !!input.aim && !busy
    const run = !!(input.ShiftLeft || input.ShiftRight) && z > 0 && !busy &&
      !p.crouched && !aim && !input.fire && !input.tap && !p.shotBuffer && !p.burstLeft

    ads = approach(ads, aim ? 1 : 0, dt / (aim ? (p.slot ? .235 : .19) : .155))
    p.aim = smooth(ads)
    stance = approach(stance, p.crouched && !airborne ? 1 : 0, dt / .244)
    p.crouch = smooth(stance)
    p.sprint = damp(p.sprint, run ? 1 : 0, run ? 12 : 19, dt)
    const peek = aim && !airborne && !p.isChoice ? axis(input.KeyE, input.KeyQ) : 0
    p.lean = damp(p.lean, peek, peek ? 17 : 21, dt)
    if (abs(p.lean) < .001) p.lean = 0

    const walking = 4.26 - 1.72 * p.aim + 2.3 * p.sprint
    const speed = p.heal || p.revive ? 1.34 :
      walking * (1 - .46 * p.crouch) * (1 - .26 * abs(p.lean))
    const scale = speed / max(1, hypot(x, z))
    const c = cos(p.yaw), s = sin(p.yaw)
    const tx = (x * c - z * s) * scale, tz = (-x * s - z * c) * scale
    // Exponential acceleration in world space keeps momentum through a turn.
    // Integrate its exact displacement so a short key tap works across FPS.
    const rate = airborne ? 3.5 : x || z ? (run ? 15 : 22) : 32
    const travel = (1 - exp(-rate * dt)) / rate
    const dx = tx * dt + (vx - tx) * travel, dz = tz * dt + (vz - tz) * travel
    vx = damp(vx, tx, rate, dt)
    vz = damp(vz, tz, rate, dt)
    const oldX = p.pos.x, oldZ = p.pos.z
    if (abs(dx) + abs(dz) > 1e-7) nav.step(p.pos, dx, dz, radius)
    const actualX = p.pos.x - oldX, actualZ = p.pos.z - oldZ
    if (abs(actualX - dx) > .00001) vx = actualX / dt
    if (abs(actualZ - dz) > .00001) vz = actualZ / dt
    const distance = hypot(actualX, actualZ)
    const pace = clamp(distance / (max(2.8, speed) * dt))
    p.moving = damp(p.moving, airborne ? 0 : pace, 18, dt)
    p.strafe = damp(p.strafe, clamp((actualX * c - actualZ * s) / (speed * dt), -1, 1), 18, dt)

    touchdown += dt
    if (airborne) {
      p.pos.y += p.yVel * dt - .5 * gravity * dt * dt
      p.yVel -= gravity * dt
      if (p.pos.y <= 0) {
        p.pos.y = p.yVel = 0
        touchdown = 0
        nextStep = 1.42
        audio.play('land', 0, .81)
      }
    } else {
      // Tie the hands, shoulder bob and footfalls to actual ground contact.
      // A blocked player cannot play a running cycle against a wall.
      const stride = distance * PI / (1.53 + .22 * p.sprint - .51 * p.crouch - .29 * p.aim)
      p.stride += stride
      nextStep -= stride
      if (nextStep <= 0 && touchdown > .09) {
        foot *= -1
        nextStep += PI
        audio.play('step', foot * .11, (.54 + .3 * p.sprint) * (1 - .52 * p.crouch))
      }
    }
    p.airborne = damp(p.airborne, p.pos.y > 0 ? 1 : 0, 19, dt)
    p.land = touchdown >= .28 ? 0 : smooth(clamp(touchdown / .063)) * smooth(clamp((.28 - touchdown) / .217))
    position(dt, shake)
  }

  return {reset, step, position, jump, toggleCrouch}
}
