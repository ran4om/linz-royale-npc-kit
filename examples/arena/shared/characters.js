import { MathUtils } from 'three'
import { createNpcAvatarModel } from '../reference/WorldProps'
import { people } from './venues.js'

const roles = { prof_compiler: 'teacher', mensa_sepp: 'barista', sysadmin_heli: 'sysadmin', pond_dj: 'local' }

export function installCast(world) {
  for (const npc of people) {
    const rig = createNpcAvatarModel(roles[npc.id])
    const head = rig.getObjectByName('head')
    const indicator = rig.getObjectByName('talkIndicator')
    const face = rig.getObjectByName('face')
    const mouth = face.children.find(
      (o) => o.isMesh && Math.abs(o.position.y + 0.06) < 0.0001 && Math.abs(o.position.z + 0.09) < 0.0001,
    )
    const teacher = npc.id === 'prof_compiler'
    // HumanFigure faces -Z. Counters open south (+Z), with the player camera at 2.2.
    rig.position.set(npc.x, teacher ? 0.12 : 0.16, npc.z)
    rig.rotation.y = Math.PI
    rig.scale.setScalar(1.27)
    world.add(rig)
    let last = 0,
      attention = 0
    npc.pose = (time, p, near, speaking) => {
      const x = p.x - npc.x,
        z = p.z - npc.z
      const range = Math.hypot(x, z)
      rig.visible = range < 48
      if (!rig.visible) return
      if (range > 12 && time - last < 0.12) return
      const dt = Math.min(0.14, time - last)
      last = time
      rig.userData.update(dt, time)
      attention = MathUtils.damp(attention, near ? 1 : 0, 6, dt)
      const turn = MathUtils.clamp(Math.atan2(x, Math.max(1, z)), -0.84, 0.84)
      rig.rotation.y = Math.PI + attention * turn * 0.62
      head.rotation.y = MathUtils.lerp(head.rotation.y, turn * 0.38, attention)
      const nod = speaking ? 0.04 * Math.sin(time * 8) : 0.012 * Math.sin(time * 2.7)
      head.rotation.x = MathUtils.lerp(head.rotation.x, nod, attention)
      indicator.visible = !near && range < 15
      if (mouth) mouth.scale.y = speaking ? 1 + 1.5 * Math.abs(Math.sin(time * 13) * Math.cos(time * 5)) : 1
    }
  }
}
