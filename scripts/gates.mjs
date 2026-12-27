import { spawnSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const steps = ['typecheck', 'lint', 'test', 'build', 'pack']
const results = []
for (const name of steps) {
  console.log('\n=== pnpm gate: ' + name + ' ===')
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'run-step.mjs'), name], { cwd: root, stdio: 'inherit' })
  const code = r.status ?? 1
  results.push({ name, code })
  console.log('gate exit code [' + name + '] = ' + code)
  if (code !== 0) { console.error('gates failed at ' + name); process.exit(code) }
}
console.log('\nAll gates passed: ' + results.map(r => r.name + '=' + r.code).join(', '))
