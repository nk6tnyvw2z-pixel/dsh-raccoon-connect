import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
const root = process.cwd()
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const client = readFileSync(join(root, 'client.js'), 'utf8')
const adapter = readFileSync(join(root, 'lib/adapter.js'), 'utf8')
const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
assert(client.includes('id: "' + pkg.name + '"'), 'client.js module loader id must equal package.json name')
assert(patch.includes('name: \'' + pkg.name + '\''), 'cordis.patch.yml plugin name must equal package.json name')
assert(!client.includes('plugin-settings.item'), 'plugin-settings.item was removed in DSH 0.4')
assert(client.includes('settings.section'), 'client must register settings.section')
assert(!adapter.includes('openai-completions.lazy'), 'pi-ai 1.12 lazy import path was replaced by /compat')
assert(adapter.includes("@earendil-works/pi-ai/compat"), 'adapter must import openAICompletionsApi from pi-ai/compat')
assert(pkg.engines?.dsh && pkg.engines.dsh.includes('0.4.0-rc.1'), 'engines.dsh must cover 0.4.0-rc.1')
assert(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'dsh.bundle.patch must be declared for market admission')
const textFiles = ['client.js', 'package.json', 'cordis.patch.yml', 'market/index.json', 'lib/index.js', 'lib/adapter.js']
for (const f of textFiles) {
  const raw = readFileSync(join(root, f))
  assert(!(raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF), f + ': unexpected UTF-8 BOM')
  const s = raw.toString('utf8')
  assert(s.endsWith('\n') && !s.endsWith('\n\n'), f + ': must end with exactly one newline')
}
console.log('lint: package, slot, pi-ai and formatting checks passed')
