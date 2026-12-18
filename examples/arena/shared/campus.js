import { installCast } from './characters.js'
import './campus.css'
import { Vector3, MeshBasicMaterial } from 'three'
import { people, buildVenues } from './venues.js'
import { inside, initPaths, nextStep } from './directions.js'
import {
  perform,
  toolsFor,
  items,
  effects,
  supplyStatus,
  unlockSound,
  clearPA,
  startBroadcasts,
} from './campusActions.js'
import { voice } from './voice.js'

let shots = 0,
  hits = 0,
  near,
  game,
  position,
  current = people[0],
  pinUntil = 0,
  visit,
  actions,
  session,
  controls,
  move
const events = [],
  direction = new Vector3()
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const $ = (s) => document.querySelector(s)
export function recordShot() {
  shots++
}
export function recordHit() {
  hits++
}
const sites = [
  ...people,
  { place: 'Library', x: 18, z: -17 },
  { place: 'JKU Main', x: -17, z: 20 },
  { place: 'Courtyard', x: 0, z: 0 },
]
export function recordEvent(text, p) {
  const closest = sites.reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b))
  events.unshift({ text: text + ' near ' + closest.place, at: game?.elapsed || 0 })
  events.length = Math.min(5, events.length)
}
const hud = document.createElement('div')
hud.id = 'profHud'
hud.hidden = true
hud.innerHTML =
  '<div id="guide"></div><div id="campusHint">N · Campus directory</div><div id="speech"></div><div id="voiceState"></div><div id="gear"></div>'
document.body.append(hud)
const guide = $('#guide'),
  reply = $('#speech'),
  state = $('#voiceState')
const dialog = document.createElement('dialog')
dialog.id = 'profDialog'
dialog.innerHTML = `<div id="directory">
 <header><strong>Campus directory</strong><button class="dismiss">Close</button></header>
 <p>Choose a destination. Follow the arrow to its entrance.</p>
 <div id="places"></div><small>1–4 · Select a route　 N · Close　 V · Talk nearby</small>
 </div>
 <div id="visitor">
 <header><strong></strong><button class="dismiss">Close</button></header>
 <p id="offer"></p><div id="choices"></div>
 <div id="result" role="status"></div>
 <form novalidate>
 <label for="credential">Live voice · OpenAI</label>
 <input id="credential" type="password" aria-label="OpenAI API key" placeholder="Paste project API key" autocomplete="off">
 <p id="note">Uses API credits. This browser remembers a Windows-encrypted credential after your first successful call.</p>
 <p role="alert"></p>
 <button id="speak">Start voice</button><button type="button" id="forgetKey">Forget key</button>
 </form></div>`
document.body.append(dialog)
const field = $('#credential'),
  forget = $('#forgetKey'),
  directory = $('#directory')
const storageKey = 'k01.voice.v1'
function end(message = '') {
  session?.close()
  session = null
  state.textContent = message
  reply.textContent = ''
  field.value = ''
  if (dialog.open && directory.hidden) dialog.close()
}
function closeMenu() {
  dialog.close()
  if (!game.ended) controls.lock()
}
function choose(npc) {
  current = npc
  pinUntil = 0
  closeMenu()
}
function pin(destination) {
  let marker = people.find((n) => n.code === destination)
  if (!marker) {
    if (destination === 'terminal') {
      const t = actions.terminals.reduce((a, b) =>
        distance(position, a.position) < distance(position, b.position) ? a : b,
      )
      marker = { x: t.position.x, z: t.position.z, displayName: 'Hack terminal' }
    } else
      marker =
        destination === 'main'
          ? { x: -17, z: 26, displayName: 'JKU Main' }
          : { x: 18, z: -10, displayName: 'Library' }
  }
  current = marker
  pinUntil = game.elapsed + 45
  return 'Marked ' + marker.displayName + ' for 45 seconds'
}
function execute(name, args) {
  if (!near || game.ended) return { ok: false, message: 'Out of range' }
  const outcome = perform(near, visit, name, args, {
    ...game,
    pin,
    grant: actions.grant,
    lights: actions.lights,
  })
  if (outcome.ok) actions.toast(outcome.message)
  return outcome
}
function facts() {
  const { elapsed, ...snapshot } = game
  const recent = events
    .filter((e) => elapsed - e.at < 60)
    .slice(0, 3)
    .map((e) => e.text)
  if (near?.sighting && elapsed - near.sighting.at < 60)
    recent.push(near.sighting.name + ' spotted near ' + near.place)
  return JSON.stringify({
    ...snapshot,
    recent,
    remainingSupply: near?.supplies.length ? supplyStatus(near, elapsed) : undefined,
  })
}
function addChoice(label, action) {
  const button = document.createElement('button')
  button.textContent = label
  button.onclick = () => {
    unlockSound()
    const result = action()
    $('#result').textContent = result.message
    if (result.ok) closeMenu()
  }
  $('#choices').append(button)
}
function showVisitor() {
  const npc = near
  visit = { used: false }
  $('#visitor strong').textContent = npc.code + ' · ' + npc.displayName
  $('#choices').replaceChildren()
  $('#result').textContent = ''
  $('#offer').textContent =
    npc === people[3] ? 'Choose an effect every 5 seconds or ask for directions.' : npc.service
  for (const item of npc.supplies) addChoice(items[item], () => execute('grant_player_supply', { item }))
  if (npc === people[2])
    addChoice('Find nearest hack terminal', () =>
      execute('ping_campus_landmark', { destination: 'terminal' }),
    )
  if (npc === people[3]) {
    for (const [effect, label] of Object.entries(effects))
      addChoice(label, () => execute('trigger_campus_flavor', { effect }))
    addChoice('Recent sightings', () => ({
      ok: false,
      message: JSON.parse(facts()).recent.join(' · ') || 'No reports in the last minute.',
    }))
  }
  if (npc === people[0]) $('#offer').textContent = 'Ask for a programming tip, a roast or a match update.'
  $('[role=alert]').textContent = ''
  field.hidden = !!localStorage.getItem(storageKey)
  forget.hidden = !field.hidden
  $('#note').textContent = field.hidden
    ? 'Saved credential ready. Calls use OpenAI credits.'
    : 'Uses OpenAI credits. The Windows relay remembers an encrypted credential in this browser after your first successful call.'
}
function openMenu(isDirectory) {
  controls.unlock()
  for (const k in move) move[k] = false
  directory.hidden = !isDirectory
  $('#visitor').hidden = isDirectory
  if (!isDirectory) showVisitor()
  dialog.style.setProperty('--npc', isDirectory ? '#b4ff53' : near.color)
  dialog.showModal()
  if (!isDirectory && !field.hidden) field.focus()
}
export function setupCampus(world, playerControls, movement, hooks) {
  controls = playerControls
  move = movement
  actions = hooks
  buildVenues(world)
  installCast(world)
  initPaths(world)
  startBroadcasts()
  actions.lights = () => {
    const bulbs = world.children.filter((o) => o.name === 'lampglow')
    const original = bulbs.map((o) => o.material)
    const glow = new MeshBasicMaterial({ color: 0xe791ff })
    bulbs.forEach((o) => (o.material = glow))
    const start = performance.now()
    function pulse() {
      const progress = (performance.now() - start) / 2700
      if (progress < 1) {
        glow.color.setHSL(0.72 + 0.13 * Math.cos(progress * 10), 1, 0.59 + 0.14 * Math.sin(progress * 12))
        $('#guide').style.boxShadow = '0 0 25px ' + glow.color.getStyle()
        requestAnimationFrame(pulse)
      } else {
        bulbs.forEach((o, i) => (o.material = original[i]))
        glow.dispose()
        $('#guide').style.boxShadow = ''
      }
    }
    pulse()
  }
  people.forEach((n, i) => {
    const b = document.createElement('button')
    b.style.setProperty('--tone', n.color)
    b.innerHTML =
      '<b>' +
      (i + 1) +
      '</b><span>' +
      n.displayName +
      '<small>' +
      n.code +
      ' · ' +
      n.place +
      '<br>' +
      n.service +
      '</small></span><em></em>'
    b.onclick = () => choose(n)
    $('#places').append(b)
    n.badge = b.querySelector('em')
  })
  dialog.onmousedown = (e) => e.stopPropagation()
  dialog.querySelectorAll('.dismiss').forEach((b) => (b.onclick = closeMenu))
  dialog.onclose = () => {
    field.value = ''
  }
  forget.onclick = () => {
    localStorage.removeItem(storageKey)
    $('#note').textContent = 'Saved credential removed. Enter a project key to start a new call.'
    forget.hidden = true
    field.hidden = false
    field.focus()
  }
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    if (!near || game.ended) return end()
    const token = localStorage.getItem(storageKey)
    const key = field.value
      .trim()
      .replace(/^(?:OPENAI_API_KEY\s*=\s*|Bearer\s+)/i, '')
      .replace(/^["'`]|["'`]$/g, '')
      .trim()
    if (!token && !/^sk-[A-Za-z0-9_-]+$/.test(key)) {
      $('[role=alert]').textContent = 'Paste the complete project key beginning with sk-.'
      field.focus()
      return
    }
    field.value = ''
    unlockSound()
    closeMenu()
    session = voice({
      npc: near,
      token,
      key,
      storageKey,
      state,
      reply,
      execute,
      facts,
      tools: toolsFor(near),
      end,
    })
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (dialog.open) {
        e.stopImmediatePropagation()
        if (!directory.hidden && !e.repeat) {
          if (e.code === 'KeyN') closeMenu()
          if (/^[1-4]$/.test(e.key)) choose(people[Number(e.key) - 1])
        }
        return
      }
      if (!game || e.repeat || hooks.blocked()) return
      if (e.code === 'KeyN' && !session) openMenu(true)
      if (e.code === 'KeyV' && near) {
        if (session) end()
        else openMenu(false)
      }
    },
    true,
  )
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) end()
  })
  window.addEventListener('pagehide', () => end())
}
function drawGuide(camera) {
  const destination = near || current
  const color = destination.color || '#a6ffec'
  guide.style.color = guide.style.borderColor = color
  if (near && (current === near || session)) {
    guide.textContent = session ? 'V · End conversation' : 'V · Talk to ' + near.displayName
    $('#campusHint').textContent = session ? near.displayName + ' · ' + near.place : 'N · Campus directory'
    return
  }
  $('#campusHint').textContent = near
    ? 'V · Talk to ' + near.displayName + '   /   N · Directory'
    : 'N · Campus directory'
  guide.style.color = guide.style.borderColor = current.color || '#a6ffec'
  const step = nextStep(position, current)
  const dx = step.x - position.x,
    dz = step.z - position.z
  camera.getWorldDirection(direction)
  const angle = Math.atan2(direction.x * dz - direction.z * dx, direction.x * dx + direction.z * dz)
  if (!guide.firstElementChild)
    guide.innerHTML = '<span style="display:inline-block;font-size:22px">↑</span>  '
  guide.firstElementChild.style.transform = 'rotate(' + angle + 'rad)'
  guide.lastChild.textContent =
    '  ' +
    current.displayName +
    ' · ' +
    (current.code ? current.code + ' · ' : '') +
    Math.ceil(distance(position, current)) +
    ' m'
}
let lastFrame = 0
const gaze = new Vector3()
const crosshair = $('.crosshair')
function frameSpeaker(camera, elapsed) {
  const dt = Math.min(0.1, elapsed - lastFrame)
  lastFrame = elapsed
  let focus = false
  if (near) {
    camera.getWorldDirection(direction)
    gaze.set(near.x - camera.position.x, 0, near.z - camera.position.z).normalize()
    focus = direction.dot(gaze) > 0.95
  }
  crosshair.style.visibility = focus ? 'hidden' : ''
  const fov = focus && session ? 48 : 73
  if (camera.fov !== fov) {
    camera.fov += (fov - camera.fov) * (1 - Math.exp(-7 * dt))
    if (Math.abs(fov - camera.fov) < 0.05) camera.fov = fov
    camera.updateProjectionMatrix()
  }
}
export function report({
  elapsed,
  health,
  ammo,
  kills,
  enemies,
  camera,
  selectedAbility,
  ended,
  shield,
  ram,
}) {
  hud.hidden = ended
  if (ended) {
    game = { ended }
    near = null
    end()
    dialog.close()
    clearPA()
    return
  }
  position = camera.position
  const bots = enemies.filter((e) => e.alive)
  game = {
    elapsed,
    ended,
    hp: Math.ceil(health),
    ammo,
    kills,
    shots,
    hits,
    shield: Math.ceil(shield),
    ram,
    botsLeft: bots.length,
    ability: selectedAbility,
    secondsLeft: Math.ceil(480 - elapsed),
    outsideRing: Math.hypot(position.x, position.z) > 80 - Math.min(58, Math.max(0, elapsed - 80) * 0.035),
  }
  const closest = people.find((n) => inside(position, n) && position.z > n.z && distance(position, n) <= 4.5)
  if (near && near !== closest) end()
  near = closest
  frameSpeaker(camera, elapsed)
  if (dialog.open && directory.hidden && near?.supplies.length) {
    $('#offer').textContent = supplyStatus(near, elapsed) + ' · One per visit'
  }
  if (pinUntil && (elapsed > pinUntil || (!current.code && distance(position, current) < 2))) {
    if (elapsed <= pinUntil) actions.toast('Arrived · ' + current.displayName)
    current = people[0]
    pinUntil = 0
  }
  for (const n of people) {
    n.animate(elapsed)
    n.pose(elapsed, position, n === near, !!(n === near && session?.playing))
    const bot = bots.find((b) => distance(b.group.position, n) < 16)
    if (bot) n.sighting = { name: bot.name, at: elapsed }
    if (dialog.open && !directory.hidden) n.badge.textContent = Math.ceil(distance(position, n)) + ' m'
  }
  $('#gear').textContent = [shield > 0 ? 'Shield ' + Math.ceil(shield) : '', ram ? 'RAM · −20% cooldown' : '']
    .filter(Boolean)
    .join('   /   ')
  drawGuide(camera)
}
