import * as T from 'three'
import teacher from './teacher.json' with { type: 'json' }

export const [X, , Z] = teacher.spawn.position
export function buildOffice(world) {
  const office = new T.Group()
  office.position.set(X, 0, Z)
  world.add(office)
  const dark = 0x172437,
    gold = 0xffc448,
    teal = 0x08767a,
    cream = 0xffeed0
  function block(parent, x, y, z, w, h, d, color, lit = false) {
    const mat = lit ? new T.MeshBasicMaterial({ color }) : new T.MeshStandardMaterial({ color })
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const box = (...args) => block(office, ...args)
  function sign(text, y, z, width, height, ink = '#ffe194') {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 144
    const c = canvas.getContext('2d')
    c.fillStyle = '#102832'
    c.fillRect(0, 0, 1024, 144)
    c.fillStyle = ink
    c.font = 'bold 86px monospace'
    c.textAlign = 'center'
    c.fillText(text, 512, 102, 980)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const plane = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }))
    plane.position.set(0, y, z)
    office.add(plane)
  }
  box(0, 0.06, 2, 7.6, 0.12, 8, dark)
  box(0, 0.14, 4, 3, 0.04, 4, teal)
  box(0, 2.25, -2, 7.6, 4.5, 0.18, 0x354759)
  box(0, 4.5, 2, 7.8, 0.22, 8.3, dark)
  for (const s of [-1, 1]) {
    box(3.7 * s, 2.25, 2, 0.18, 4.5, 8, 0x314453)
    box(2.7 * s, 2.2, 6, 2.2, 4.4, 0.2, dark)
    box(1.6 * s, 1.9, 6.14, 0.11, 3.8, 0.12, gold, true)
    box(1.49 * s, 0.17, 4, 0.065, 0.03, 4, gold, true)
    box(2.6 * s, 1.4, -1.45, 1.5, 2.8, 0.5, 0x6a483e)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7; i++)
        box(
          2.6 * s + (i - 3) * 0.19,
          0.4 + j * 0.65,
          -1.15,
          0.16,
          0.35 + 0.06 * (i % 4),
          0.26,
          [teal, cream, gold, 0xb35434][(i + j) % 4],
        )
  }
  box(0, 4, 6, 3.5, 0.9, 0.22, dark)
  sign('K01 / PROF. SEGFAULT', 4, 6.16, 6.9, 0.85)
  box(0, 4.65, 6, 7.7, 0.1, 0.3, gold, true)
  box(0, 3.6, -1.87, 6.6, 1.3, 0.12, 0x102832)
  sign('IF hp < 40 → blink()', 3.62, -1.78, 6, 0.86, '#abffe1')
  box(0, 0.69, 1.04, 3.5, 1.1, 0.65, 0x825239)
  box(0, 1.28, 1.04, 3.9, 0.14, 1.08, 0xe6a66f)
  sign('OFFICE HOURS', 0.79, 1.38, 2.7, 0.45)
  box(1.45, 1.54, 1, 0.28, 0.39, 0.28, cream)
  for (let i = 0; i < 3; i++) box(-1.35, 1.41 + i * 0.115, 1, 0.69, 0.1, 0.46, [dark, gold, teal][i])
  const light = new T.PointLight(0xffeed1, 13, 9)
  light.position.set(0, 3.7, 2.3)
  office.add(light)
  return () => {}
}
