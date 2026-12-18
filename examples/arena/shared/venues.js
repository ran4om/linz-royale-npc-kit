import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import cast from './cast.json' with { type: 'json' }
import teacher from './teacher.json' with { type: 'json' }
import { X, Z, buildOffice } from './office.js'

export const people = [
  {
    id: teacher.id,
    voice: teacher.altVoice,
    voiceDirection: teacher.voiceDirection,
    displayName: 'Professor Segfault',
    supplies: [],
    code: 'K01',
    place: 'Kepler Plaza',
    x: X,
    z: Z,
    color: '#ffd367',
    service: 'Programming tips',
    prompt:
      'Teach one ability tip every five minutes. Call request_tip before any advice. If refused, give only the wait time. Your real name is ' +
      teacher.displayName +
      '.',
  },
  {
    ...cast[0],
    code: 'M01',
    place: 'Mensa',
    x: -9,
    z: 32,
    color: '#ff994d',
    service: 'Espresso +30 HP or 12 rounds',
    prompt:
      'You judge coffee orders and aim. Serve espresso for health or ammo found in the dishwasher. Tease decaf drinkers.',
  },
  {
    ...cast[1],
    code: 'SP04',
    place: 'Science Park',
    x: -25,
    z: -26,
    color: '#59ceff',
    service: '25 shield or 20% faster cooldowns',
    prompt:
      'Speak in short technical incident reports. RAM reduces future ability cooldowns by 20 percent. A shield absorbs 25 damage. Offer to locate hack terminals.',
  },
  {
    ...cast[2],
    code: 'T01',
    place: 'Teichwerk',
    x: 11,
    z: 1,
    color: '#eb91ff',
    service: 'Sightings, directions and live effects',
    prompt:
      'You are the pond DJ. Call the storm the bass drop. Share recent combat reports and trigger requested effects. Never grant items.',
  },
]

export function buildVenues(world) {
  // Keep the decorative kiosk out of the pond booth's dance floor.
  const boothKiosk = world.getObjectByName('terminal-4')
  if (boothKiosk) boothKiosk.position.set(17, 1.2, 3)
  people[0].animate = buildOffice(world)
  for (const npc of people.slice(1)) npc.animate = makeVenue(world, npc)
}

function makeVenue(world, npc) {
  const cafe = npc.code === 'M01',
    tech = npc.code === 'SP04',
    dj = npc.code === 'T01'
  const accent = npc.color,
    ink = 0x13182c,
    white = 0xffeed9,
    trim = cafe ? 0x9d482b : tech ? 0x15426a : 0x452567
  const room = new T.Group()
  room.name = npc.id
  room.position.set(npc.x, 0, npc.z)
  world.add(room)

  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 18)
  const batches = new Map()
  function shape(parent, geo, x, y, z, w, h, d, color, lit = false) {
    const key = parent.id + '-' + lit
    if (!batches.has(key)) batches.set(key, { parent, lit, parts: [] })
    const g = geo.clone().scale(w, h, d).translate(x, y, z)
    const colors = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    batches.get(key).parts.push(g)
  }
  const box = (...a) => shape(room, cube, ...a)
  const cyl = (...a) => shape(room, round, ...a)
  function dynamic(parent, x, y, z, w, h, d, color) {
    const mesh = new T.Mesh(cube, new T.MeshBasicMaterial({ color }))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  function label(text, y, z, width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 144
    const c = canvas.getContext('2d')
    c.fillStyle = '#101529'
    c.fillRect(0, 0, 1024, 144)
    c.fillStyle = accent
    c.font = 'bold 83px monospace'
    c.textAlign = 'center'
    c.fillText(text, 512, 100, 970)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }))
    mesh.position.set(0, y, z)
    room.add(mesh)
  }
  box(0, 0.08, 2, 7.6, 0.16, 8, ink)
  box(0, 2.25, -2, 7.6, 4.5, 0.15, trim)
  box(0, 4.5, 2, 7.9, 0.2, 8.35, ink)
  box(0, 4, 6, 7.6, 1, 0.25, ink)
  label(npc.code + ' / ' + npc.displayName.toUpperCase(), 4, 6.17, 7.3, 0.86)
  label(
    cafe ? 'MENSA   /   KAFFEE' : tech ? 'NETWORK OPS' : 'TEICHWERK   /   LIVE',
    3.69,
    -1.88,
    tech ? 4.05 : 6.7,
    0.78,
  )
  box(0, 4.66, 6, 7.9, 0.12, 0.32, accent, true)
  box(0, 0.72, 1.05, 4.75, 1.14, 0.83, trim)
  box(0, 1.31, 1.05, 5, 0.12, 1.12, cafe ? 0xe9b579 : ink)
  box(0, 1.2, 1.49, 4.75, 0.045, 0.04, accent, true)
  label(cafe ? 'ESPRESSO  +30 HP' : tech ? 'RAM  /  SHIELD' : 'ON AIR', 0.73, 1.49, 3.8, 0.53)
  const meters = [],
    leds = [],
    steam = []
  for (const s of [-1, 1]) {
    box(3.72 * s, 2.2, 2, 0.18, 4.4, 8, trim)
    box(2.65 * s, 2.2, 6, 2.1, 4.4, 0.2, ink)
    box(1.6 * s, 1.78, 6.14, 0.1, 3.5, 0.14, accent, true)
    box(1.5 * s, 0.17, 4, 0.065, 0.03, 4, accent, true)
    box(2.6 * s, 4.3, 1, 0.14, 0.08, 4, white, true)
    if (cafe) {
      for (let j = 0; j < 3; j++) {
        box(2.36 * s, 0.78 + j * 0.92, -1.44, 2.1, 0.11, 0.84, 0x522c26)
        for (let i = 0; i < 4; i++) {
          const x = (1.68 + 0.46 * i) * s
          cyl(x, 1.09 + j * 0.92, -1.4, 0.36, 0.51, 0.36, [white, 0x7d3523, 0x146f6c, 0xdc8733][i])
          cyl(x, 1.37 + j * 0.92, -1.4, 0.36, 0.07, 0.36, ink)
        }
      }
      cyl(2.82 * s, 0.69, 3.52, 0.12, 1, 0.12, ink)
      cyl(2.82 * s, 1.21, 3.52, 1.08, 0.12, 1.08, 0xe29b61)
      for (const dz of [-0.85, 0.85]) {
        cyl(2.82 * s, 0.47, 3.52 + dz, 0.16, 0.66, 0.16, ink)
        cyl(2.82 * s, 0.83, 3.52 + dz, 0.59, 0.14, 0.59, 0xe14b21)
      }
    } else if (tech) {
      for (const row of [1, 4, 7])
        leds.push(dynamic(room, s * 2.88, 0.46 + row * 0.32, -0.32, 0.1, 0.07, 0.028, 0xffac58))
      const cable = new T.CatmullRomCurve3([
        new T.Vector3(s * 2.5, 2.4, -0.23),
        new T.Vector3(s * 2, 1.1, -0.38),
        new T.Vector3(s * 1.6, 0.6, 0.05),
        new T.Vector3(s * 1.61, 1.7, 0.7),
      ])
      room.add(
        new T.Mesh(
          new T.TubeGeometry(cable, 16, 0.037, 6, false),
          new T.MeshStandardMaterial({ color: 0x15181e }),
        ),
      )
      cyl(s * 2.19, 1.62, 1.35, 0.2, 0.48, 0.2, 0x0b2534)
      cyl(s * 2.19, 1.62, 1.35, 0.214, 0.14, 0.214, 0x71ffb4, true)
      cyl(s * 2.19, 1.87, 1.35, 0.2, 0.026, 0.2, white)
      for (const z of [-1, 1.3, 3.6]) {
        box(3 * s, 1.94, z, 1.14, 3.5, 1.24, ink)
        for (let j = 0; j < 10; j++) {
          box(3 * s, 0.46 + j * 0.32, z + 0.64, 1, 0.23, 0.04, 0x345068)
          box(2.71 * s, 0.46 + j * 0.32, z + 0.67, 0.14, 0.06, 0.02, j % 4 ? 0x5effc3 : accent, true)
          box(2.41 * s, 0.46 + j * 0.32, z, 0.05, 0.05, 1, accent, true)
        }
      }
      box(1.61 * s, 1.96, 0.79, 1.13, 0.77, 0.13, ink)
      for (let j = 0; j < 5; j++)
        box(1.61 * s, 1.7 + j * 0.12, 0.87, 0.45 + (j % 3) * 0.2, 0.036, 0.03, j % 2 ? accent : white, true)
      box(1.61 * s, 1.49, 0.79, 0.19, 0.28, 0.1, ink)
    } else {
      box(2.96 * s, 1.82, -0.7, 1.16, 3.28, 1.16, ink)
      for (const y of [1.06, 2.46]) {
        const cone = new T.Mesh(
          new T.TorusGeometry(0.44, 0.042, 6, 28),
          new T.MeshBasicMaterial({ color: accent }),
        )
        cone.position.set(2.96 * s, y, -0.09)
        room.add(cone)
      }
      cyl(1.21 * s, 1.43, 1.08, 0.93, 0.1, 0.93, 0x17131f)
      cyl(1.21 * s, 1.49, 1.08, 0.41, 0.035, 0.41, accent, true)
      for (let i = 0; i < 8; i++)
        meters.push(
          dynamic(room, s * (0.63 + i * 0.22), 2, -1.78, 0.13, 0.8, 0.06, i % 3 ? accent : 0x45fada),
        )
      for (let i = 0; i < 5; i++) box(3.58 * s, 2, 0.15 + i * 1.14, 0.1, 3.4, 0.055, accent, true)
    }
  }
  if (dj) {
    box(0, 1.43, .83, 1.38, .12, .94, 0x101524)
    for (let i=0; i<6; i++) {
      const x=(i-2.5)*.2
      box(x,1.496,.73,.027,.014,.39,0x65707a)
      box(x,1.526,.63+(i%3)*.09,.13,.048,.06,0xd5d9de)
      cyl(x,1.53,.465,.067,.08,.067,0x46eddd,true)
      for (let j=0;j<2;j++) box(x,1.512,1.025+j*.14,.16,.04,.11,[0xec55bb,0x51e9ec,0xffb450][(i+j)%3],true)
    }
    box(0,1.414,1.472,1.26,.045,.02,accent,true)
  }
  if (cafe) {
    box(-1.64, 1.87, 0.92, 1.16, 1, 0.67, 0xd94724)
    box(-1.64, 1.8, 1.28, 0.94, 0.66, 0.06, ink)
    for (const x of [-1.89, -1.39]) {
      cyl(x, 2.1, 1.37, 0.11, 0.23, 0.11, white)
      cyl(x, 1.6, 1.37, 0.31, 0.26, 0.31, white)
    }
    for (let j = 0; j < 3; j++) cyl(1.67, 1.54 + j * 0.26, 1, 0.42, 0.3, 0.42, white)
    cyl(0.98, 1.53, 1.37, 0.38, 0.32, 0.38, white)
    cyl(0.98, 1.7, 1.37, 0.32, 0.015, 0.32, 0x511f15)
    for (let j = 0; j < 5; j++) {
      const puff = dynamic(room, 1, 1.7, 1.36, 0.06, 0.065, 0.06, white)
      puff.material.transparent = true
      steam.push(puff)
    }
    for (let i = 0; i < 13; i++) box((i - 6) * 0.58, 3.42, 6.39, 0.58, 0.22, 0.71, i % 2 ? white : 0xdd4323)
  }
  for (const { parent, lit, parts } of batches.values()) {
    const Material = lit ? T.MeshBasicMaterial : T.MeshStandardMaterial
    parent.add(new T.Mesh(mergeGeometries(parts), new Material({ vertexColors: true })))
  }
  const light = new T.PointLight(cafe ? 0xffead9 : tech ? 0xcdeeff : 0xffeafa, 13, 9)
  light.position.set(0, 3.6, 2.5)
  room.add(light)
  return (time) => {
    leds.forEach((lamp, i) => (lamp.visible = Math.sin(5 * time + i * 3) > 0))
    steam.forEach((puff, i) => {
      const t = (time * 0.7 + i * 0.2) % 1
      puff.position.set(0.98 + Math.sin(7 * t + i) * 0.066, 1.77 + t * 0.51, 1.36)
      puff.material.opacity = 0.6 * (1 - t)
    })
    meters.forEach((bar, i) => {
      bar.scale.y = 0.25 + 1.6 * Math.abs(Math.sin(time * 4 + i))
      bar.position.y = 1.1 + bar.scale.y / 2
    })
  }
}
