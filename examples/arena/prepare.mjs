// Assemble the demo in an ignored directory. Never modify the teammate's checkout.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve, dirname, join } from 'node:path'
import { PERSONAS } from '../../dist/personas.js'

const here = dirname(fileURLToPath(import.meta.url))
const sdk = resolve(here, '../..')
const source = resolve(process.argv[2] || process.env.JKU_GAME_DIR || join(sdk, '../jku-code-clash'))
const revision = 'a6ba3dc87eeb1d23967e23d983efe32fad9ac6c7'
const out = join(here, '.game')
const shared = join(out, 'src/shared')
mkdirSync(shared, { recursive: true })
for (const file of [
  'package.json',
  'package-lock.json',
  'index.html',
  'src/main.js',
  'src/style.css',
  'src/jkuMap.js',
  'src/shared/network.js',
  'src/shared/contracts.js',
]) {
  const data = execFileSync('git', ['show', revision + ':' + file], { cwd: source })
  writeFileSync(join(out, file), data)
}
execFileSync(
  'git',
  ['apply', '--no-index', '--directory=examples/arena/.game', 'examples/arena/arena.patch'],
  { cwd: sdk },
)
cpSync(join(here, 'shared'), shared, { recursive: true })
cpSync(join(here, 'check.mjs'), join(out, 'check.mjs'))
const { prof_compiler: prof, mensa_sepp, sysadmin_heli, pond_dj } = PERSONAS
const { id, displayName, spawn, voiceDirection, altVoice } = prof
const teacher = {
  id,
  displayName,
  spawn,
  voiceDirection: voiceDirection.replace(
    'Measured, theatrical pauses',
    'Brisk, crisp delivery with minimal pauses',
  ),
  altVoice,
}
const cast = [mensa_sepp, sysadmin_heli, pond_dj].map(
  ({ id, displayName, voice, voiceDirection, supplies }) => ({
    id,
    displayName,
    voice,
    voiceDirection,
    supplies,
  }),
)
writeFileSync(join(shared, 'teacher.json'), JSON.stringify(teacher, null, 2))
writeFileSync(join(shared, 'cast.json'), JSON.stringify(cast, null, 2))
writeFileSync(
  join(shared, 'supplyLimits.js'),
  "export {SupplyRateLimiter} from '../../../../../dist/realtimeTools.js'\n",
)
console.log('Prepared arena in ' + out)

// The SDK reference sources expect the parent game's palette and type alias.
// Vite erases the type-only import. Provide the six runtime colour tokens locally.
const models = join(out, 'src/reference')
mkdirSync(models, { recursive: true })
for (const file of ['HumanFigure.ts', 'WorldProps.ts', 'PbrMaterials.ts']) {
  cpSync(join(sdk, 'reference-3d/src', file), join(models, file))
}
writeFileSync(
  join(shared, 'constants.ts'),
  "export const PALETTE={intel:'#4FB7B0',signal:'#F3BC69',cpu:'#C8B560',kernelShield:'#5AA9E6',harm:'#E5484D',swarm:'#4FB7B0'}",
)
