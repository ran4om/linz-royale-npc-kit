import { people } from './venues.js'
import { Vector3 } from 'three'

const rectangles = [],
  corners = []
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const contains = (r, p) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1
function obstacle(x, z, w, d) {
  rectangles.push({ x0: x - w / 2 - 0.48, x1: x + w / 2 + 0.48, z0: z - d / 2 - 0.48, z1: z + d / 2 + 0.48 })
}
function visible(p, q) {
  for (const r of rectangles) {
    if (contains(r, p) || contains(r, q)) continue
    let start = 0,
      end = 1
    for (const axis of ['x', 'z']) {
      const v = q[axis] - p[axis]
      if (Math.abs(v) < 0.00001) {
        if (p[axis] <= r[axis + '0'] || p[axis] >= r[axis + '1']) {
          end = -1
          break
        }
        continue
      }
      const a = (r[axis + '0'] - p[axis]) / v,
        b = (r[axis + '1'] - p[axis]) / v
      start = Math.max(start, Math.min(a, b))
      end = Math.min(end, Math.max(a, b))
    }
    if (start < end) return false
  }
  return true
}
export function initPaths(world) {
  world.updateMatrixWorld(true)
  world.traverse((o) => {
    if (!o.name.endsWith('-mass')) return
    const p = o.getWorldPosition(new Vector3())
    const { width, depth } = o.geometry.parameters
    obstacle(p.x, p.z, width, depth)
  })
  for (const n of people) obstacle(n.x, n.z + 2, 7.8, 8.35)
  for (const r of rectangles)
    for (const x of [r.x0 - 0.55, r.x1 + 0.55])
      for (const z of [r.z0 - 0.55, r.z1 + 0.55]) {
        if (!rectangles.some((b) => contains(b, { x, z }))) corners.push({ x, z })
      }
  for (const p of corners) p.links = corners.filter((q) => p !== q && visible(p, q))
}
function route(p, dest) {
  if (visible(p, dest)) return dest
  const remaining = new Set(corners)
  const cost = new Map(corners.map((c) => [c, visible(c, dest) ? distance(c, dest) : Infinity]))
  let best = Infinity,
    step = dest
  while (remaining.size) {
    let current
    for (const c of remaining) if (!current || cost.get(c) < cost.get(current)) current = c
    remaining.delete(current)
    const d = cost.get(current)
    if (d >= best) break
    if (d + distance(p, current) < best && visible(p, current)) {
      best = d + distance(p, current)
      step = current
    }
    for (const q of current.links) cost.set(q, Math.min(cost.get(q), d + distance(q, current)))
  }
  return step
}
export function inside(p, n) {
  return Math.abs(p.x - n.x) < 3.6 && p.z - n.z > -2 && p.z - n.z < 6
}
let previous, waypoint
export function nextStep(p, target) {
  const room = people.find(
    (n) => inside(p, n) || (p.z >= n.z + 6 && p.z < n.z + 7.1 && Math.abs(p.x - n.x) < 1.4),
  )
  if (room && room !== target) {
    waypoint = null
    return { x: room.x, z: room.z + 7.6 }
  }
  if (
    target.code &&
    (room === target || (Math.abs(p.x - target.x) < 1.16 && p.z >= target.z + 6 && p.z < target.z + 9))
  )
    return target
  if (previous !== target || !waypoint || distance(p, waypoint) < 0.75 || !visible(p, waypoint)) {
    previous = target
    waypoint = route(p, target.code ? { x: target.x, z: target.z + 7.6 } : target)
  }
  return waypoint
}
export function constrain(p, old) {
  for (const n of people) {
    const x = p.x - n.x,
      z = p.z - n.z
    if (Math.abs(x) > 4 || z < -2.35 || z > 6.36) continue
    if (inside(old, n)) {
      p.x = n.x + Math.max(-3.3, Math.min(3.3, x))
      p.z = n.z + Math.max(1.95, z)
      if (z > 5.6 && Math.abs(x) > 1.28) p.z = n.z + 5.6
    } else if (old.z - n.z < 6 || Math.abs(x) > 1.28) {
      // Slide along the outside rather than sticking at an oblique angle.
      if (Math.abs(old.x - n.x) >= 4) p.x = old.x
      else p.z = old.z
    }
  }
}
