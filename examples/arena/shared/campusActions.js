import { SupplyRateLimiter } from './supplyLimits.js'
import { people } from './venues.js'

const supplyLimits = new SupplyRateLimiter()
let count = 0,
  sound,
  effectAt = -Infinity,
  bulletinAt = -Infinity,
  bulletinTimer
let airwaves
export function startBroadcasts() {
  if (typeof BroadcastChannel === 'undefined') return
  airwaves = new BroadcastChannel('jku:linz-01:campus-pa')
  airwaves.onmessage = ({ data }) => {
    if (typeof data !== 'string' || data.length > 120 || performance.now() - bulletinAt < 5000) return
    bulletin(data, false, true)
    chime()
  }
}
const messages = document.createElement('aside')
messages.id = 'campusPA'
messages.setAttribute('aria-live', 'polite')
document.body.append(messages)
export function unlockSound() {
  if (!window.AudioContext) return
  sound ??= new AudioContext()
  if (sound.state === 'suspended') sound.resume().catch(() => {})
}
function chime() {
  if (!sound) return
  for (const [i, hz] of [880, 1175].entries()) {
    const t = sound.currentTime + i * 0.17
    const osc = sound.createOscillator(),
      gain = sound.createGain()
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.055, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65)
    osc.connect(gain)
    gain.connect(sound.destination)
    osc.start(t)
    osc.stop(t + 0.7)
  }
}
export function bulletin(text, automatic = false, received = false) {
  if (automatic && performance.now() - bulletinAt < 9000) return
  bulletinAt = performance.now()
  messages.textContent = 'DJ DONAUWELLE  /  ' + text
  if (!received) airwaves?.postMessage(text)
  clearTimeout(bulletinTimer)
  bulletinTimer = setTimeout(() => (messages.textContent = ''), 4400)
}
export function clearPA() {
  messages.textContent = ''
  airwaves?.close()
  airwaves = null
}
function celebrate() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (let i = 0; i < 60; i++) {
    const bit = document.createElement('i')
    bit.className = 'partyBit'
    bit.style.background = people[i % 4].color
    document.body.append(bit)
    const dx = Math.random() * 120 - 60
    bit
      .animate(
        [
          { transform: 'translate(0,0)' },
          {
            transform: 'translate(' + dx * 0.65 + 'vw,-' + (45 + Math.random() * 40) + 'vh) rotate(350deg)',
            offset: 0.37,
          },
          { transform: 'translate(' + dx + 'vw,30vh) rotate(830deg)' },
        ],
        { duration: 1400 + Math.random() * 750, easing: 'ease-out' },
      )
      .finished.then(() => bit.remove())
  }
}
export const effects = {
  confetti_burst: 'Confetti',
  pa_announcement: 'Campus announcement',
  tram_bell: 'Tram bell',
  streetlight_flicker: 'Light show',
}
export const items = {
  espresso_heal: 'Espresso · +30 HP',
  ammo_pack: 'Ammo · +12 rounds',
  ram_module: 'RAM · −20% cooldown',
  shield_cell: 'Shield · 25 HP',
}
export function supplyStatus(npc, now) {
  const check = supplyLimits.check(npc.id, 'player', now)
  if (!check.ok)
    return check.retryInSec ? 'Next supply in ' + check.retryInSec + 's' : 'Match supply limit reached'
  return 4 - count + (count === 3 ? ' supply' : ' supplies') + ' left this match'
}
const tool = (name, description, key, values) => ({
  type: 'function',
  name,
  description,
  parameters: {
    type: 'object',
    properties: key ? { [key]: { type: 'string', enum: values } } : {},
    required: key ? [key] : [],
    additionalProperties: false,
  },
})
const destinations = ['K01', 'M01', 'SP04', 'T01', 'terminal', 'library', 'main']
export function toolsFor(npc) {
  const tools = [
    tool(
      'ping_campus_landmark',
      'Route to the professor K01, Sepp M01, Heli SP04, DJ T01, nearest hack terminal, library or main building.',
      'destination',
      destinations,
    ),
  ]
  if (npc === people[0])
    tools.push(tool('request_tip', 'Check the five-minute lesson gate before giving advice.'))
  if (npc.supplies.length)
    tools.push(
      tool(
        'grant_player_supply',
        'On request, grant one supply. Only confirm on success.',
        'item',
        npc.supplies,
      ),
    )
  if (npc === people[3])
    tools.push(
      tool(
        'trigger_campus_flavor',
        'On request, celebrate, broadcast match status, ring tram bell or pulse lights.',
        'effect',
        Object.keys(effects),
      ),
    )
  return tools
}
export function perform(npc, visit, name, args, game) {
  const deny = (message) => ({ ok: false, message })
  const done = (message) => ({ ok: true, message })
  const now = game.elapsed
  if (!npc || game.hp <= 0 || game.ended) return deny('Unavailable')
  if (name === 'request_tip' && npc === people[0]) {
    const wait = Math.ceil((Number(localStorage.segTip || 0) - Date.now()) / 1000)
    if (wait > 0) return deny('Next lesson in ' + wait + ' seconds')
    localStorage.segTip = Date.now() + 300000
    return done('Give one short programming tip')
  }
  if (name === 'grant_player_supply' && npc.supplies.includes(args.item)) {
    if (visit.used) return deny('One supply per visit')
    if (!supplyLimits.check(npc.id, 'player', now).ok) return deny(supplyStatus(npc, now))
    const result = game.grant(args.item)
    if (result.ok) {
      visit.used = true
      count++
      supplyLimits.consume(npc.id, 'player', now)
    }
    return result
  }
  if (name === 'ping_campus_landmark' && destinations.includes(args.destination)) {
    return done(game.pin(args.destination))
  }
  if (name === 'trigger_campus_flavor' && npc === people[3] && Object.hasOwn(effects, args.effect)) {
    if (now - effectAt < 5) return deny('Wait ' + Math.ceil(5 - now + effectAt) + 's before the next effect')
    effectAt = now
    switch (args.effect) {
      case 'confetti_burst':
        celebrate()
        break
      case 'tram_bell':
        chime()
        break
      case 'streetlight_flicker':
        game.lights()
        break
      case 'pa_announcement':
        bulletin(
          game.secondsLeft +
            's left · ' +
            game.botsLeft +
            ' bots · ' +
            (now < 80 ? 'Ring closes in ' + Math.ceil(80 - now) + 's' : 'Ring shrinking'),
        )
        chime()
        break
    }
    return done(effects[args.effect] + ' activated')
  }
  return deny('Unavailable for this character')
}
