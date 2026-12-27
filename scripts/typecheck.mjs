import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const root = process.cwd()
const jsFiles = ['client.js', 'cordis.patch.yml'].filter(() => false)
for (const f of readdirSync(join(root, 'lib'))) if (f.endsWith('.js')) jsFiles.push('lib/' + f)
jsFiles.unshift('client.js')
jsFiles.push('scripts/pack-release.mjs', 'scripts/typecheck.mjs', 'scripts/lint.mjs', 'scripts/check-pack.mjs')
for (const rel of jsFiles) execFileSync(process.execPath, ['--check', join(root, rel)], { stdio: 'pipe' })
for (const f of ['package.json', 'market/index.json']) JSON.parse(readFileSync(join(root, f), 'utf8'))
for (const f of readdirSync(join(root, 'locale'))) if (f.endsWith('.json')) JSON.parse(readFileSync(join(root, 'locale', f), 'utf8'))
console.log('typecheck: syntax + JSON checks passed for ' + jsFiles.length + ' JS files')
