import * as T from 'three'
import { createJKUMap } from './src/jkuMap.js'
import { people } from './src/shared/venues.js'
import { initPaths, inside, nextStep, constrain } from './src/shared/directions.js'
import assert from 'node:assert/strict'
globalThis.document = { createElement: () => ({ getContext: () => ({ clearRect() {}, fillText() {} }) }) }
const warn = console.warn
console.warn = (...args) => {
  if (!String(args[0]).includes("parameter 'side'")) warn(...args)
}
const { group, spawnPoints } = createJKUMap(T)
console.warn = warn
initPaths(group)
let runs = 0,
  stuck = 0
for (const speed of [0.15, 0.36, 0.5])
  for (const start of [
    new T.Vector3(0, 2, 20),
    ...spawnPoints,
    ...people.map((n) => new T.Vector3(n.x, 2, n.z + 3)),
  ]) {
    for (const n of people) {
      if (inside(start, n)) continue
      const p = start.clone()
      let steps = 0
      while (!(inside(p, n) && Math.hypot(p.x - n.x, p.z - n.z) < 4.5) && steps++ < 1600) {
        const old = p.clone()
        const q = nextStep(p, n)
        const delta = new T.Vector3(q.x - p.x, 0, q.z - p.z)
        p.add(delta.normalize().multiplyScalar(speed))
        constrain(p, old)
      }
      if (steps >= 1600) {
        console.log('Blocked', start.x, start.z, '->', n.code, p.x, p.z)
        stuck++
      }
      runs++
    }
  }
console.log(runs, 'routes checked')
assert.equal(stuck, 0)
globalThis.document.body = { append() {} }
globalThis.document.createElement = () => ({ setAttribute() {} })
globalThis.localStorage = {}
const { perform, toolsFor } = await import('./src/shared/campusActions.js')
const [prof, sepp, heli, dj] = people
const game = { hp: 51, elapsed: 0, grant: (item) => ({ ok: true, message: item }), pin: (place) => place }
const supply = (who, item, visit = {}) => perform(who, visit, 'grant_player_supply', { item }, game)
const visit = {}
assert.equal(supply(dj, 'espresso_heal').ok, false)
assert.equal(supply(prof, 'ram_module').ok, false)
assert.equal(supply(sepp, 'shield_cell').ok, false)
assert.equal(supply(heli, 'ammo_pack').ok, false)
assert.equal(supply(sepp, 'espresso_heal', visit).ok, true)
assert.equal(supply(sepp, 'ammo_pack').ok, false)
assert.equal(supply(heli, 'shield_cell').ok, true)
game.elapsed = 89.9
assert.equal(supply(heli, 'ram_module').ok, false)
game.elapsed = 90
assert.equal(supply(sepp, 'ammo_pack', visit).ok, false)
assert.equal(supply(sepp, 'ammo_pack').ok, true)
assert.equal(supply(heli, 'ram_module').ok, true)
game.elapsed = 210
assert.equal(supply(sepp, 'espresso_heal').ok, false)
assert.equal(perform(prof, {}, 'request_tip', {}, game).ok, true)
assert.equal(perform(prof, {}, 'request_tip', {}, game).ok, false)
assert.equal(perform(heli, {}, 'ping_campus_landmark', { destination: 'terminal' }, game).ok, true)
assert.equal(perform(heli, {}, 'trigger_campus_flavor', { effect: 'tram_bell' }, game).ok, false)
assert.equal(perform(dj, {}, 'trigger_campus_flavor', { effect: 'tram_bell' }, game).ok, true)
assert.equal(perform(dj, {}, 'trigger_campus_flavor', { effect: 'tram_bell' }, game).ok, false)
assert.equal(
  toolsFor(dj).some((t) => t.name === 'grant_player_supply'),
  false,
)
console.log('NPC tools, teaching gate, supply cooldown, per-visit and per-match limits passed')
