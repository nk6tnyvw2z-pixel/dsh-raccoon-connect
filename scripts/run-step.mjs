import { execFileSync } from 'node:child_process'
const cmds = {
  typecheck: [process.execPath, ['scripts/typecheck.mjs']],
  lint: [process.execPath, ['scripts/lint.mjs']],
  test: [process.execPath, ['--test', 'tests/raccoon.test.mjs']],
  build: [process.execPath, ['scripts/pack-release.mjs']],
  pack: [process.execPath, ['scripts/check-pack.mjs']],
}
const step = process.argv[2]
const spec = cmds[step]
if (!spec) { console.error('unknown gate: ' + step); process.exit(2) }
execFileSync(spec[0], spec[1], { cwd: process.cwd(), stdio: 'inherit' })
