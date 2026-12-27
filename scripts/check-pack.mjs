import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
const root = process.cwd()
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const out = join(root, '.pack-check')
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const pnpmMjs = join(process.env.USERPROFILE || '', '.dsh', 'dsh-runtimes', 'dsh-primary-runtime', 'dependencies', 'pnpm', 'bin', 'pnpm.mjs')
try {
  execFileSync(process.execPath, [pnpmMjs, 'pack', '--pack-destination', out], { cwd: root, stdio: 'inherit' })
  const expected = join(out, pkg.name.replace(/^@/, '').replace('/', '-') + '-' + pkg.version + '.tgz')
  assert(existsSync(expected), 'expected tarball missing: ' + expected)
  const st = statSync(expected)
  assert(st.size > 10000, 'tarball suspiciously small: ' + st.size)
  const tar = spawnSync('C:\\Windows\\System32\\tar.exe', ['-tzf', expected], { encoding: 'utf8' })
  if (tar.status === 0) {
    const names = tar.stdout.split(/\r?\n/).filter(Boolean)
    for (const req of ['package/package.json', 'package/client.js', 'package/lib/index.js', 'package/cordis.patch.yml']) assert(names.includes(req), 'tarball missing ' + req)
    console.log('pack: tarball verified (' + names.length + ' entries, ' + st.size + ' bytes): ' + expected)
  } else {
    const fd = readFileSync(expected)
    assert(fd[0] === 0x1f && fd[1] === 0x8b, 'tarball is not gzip')
    console.log('pack: tarball gzip verified (' + st.size + ' bytes)')
  }
} finally {
  rmSync(out, { recursive: true, force: true })
}
