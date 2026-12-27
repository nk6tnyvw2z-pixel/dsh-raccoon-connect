import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { createRaccoonAdapter, RACCOON_PROVIDER_ID } from '../lib/adapter.js'
import * as hostPlugin from '../lib/index.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))

function makeReactStub() {
  return {
    createElement: (type, props, ...children) => ({ type, props: { ...(props || {}), children } }),
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useCallback: (fn) => fn,
    useMemo: (fn) => fn(),
  }
}

test('client.js registers its own settings.section entry without plugin-settings.item', () => {
  const code = fs.readFileSync(path.join(root, 'client.js'), 'utf8')
  let registered = null
  const errors = []
  const React = makeReactStub()
  const windowObj = { __ModuleLoader__: { load: (mod) => { registered = mod } } }
  const sandbox = { window: windowObj, console: { error: (...a) => errors.push(a.join(' ')), warn() {}, log() {} }, fetch: async () => { throw new Error('network not expected in unit test') }, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {}, document: { createElement: () => ({ style: {} }), head: { appendChild() {} } } }
  vm.createContext(sandbox)
  vm.runInContext(code, sandbox, { filename: 'client.js' })
  assert(registered, 'client.js did not call __ModuleLoader__.load')
  assert.equal(registered.id, pkg.name)
  const plugin = registered.factory((id) => { if (id === 'react') return React; throw new Error('unexpected require: ' + id) })
  assert.deepEqual(Array.from(plugin.inject), ['slots'])
  const regs = []
  const ctx = { slots: { inject(name, fn) { assert.equal(name, 'settings.section'); return fn() }, register(opts, comp) { regs.push({ opts, comp }); return () => {} } } }
  plugin.apply(ctx)
  assert.equal(regs.length, 1)
  assert.equal(regs[0].opts.name, 'settings.section')
  assert.equal(regs[0].opts.id, 'dsh-raccoon-connect')
  assert(typeof regs[0].opts.label() === 'string' && regs[0].opts.label().length > 0)
  const tree = regs[0].comp({})
  assert(tree && typeof tree === 'object', 'section component should render element tree')
  assert.equal((windowObj.__RC_ERR__ || []).length, 0)
  assert.deepEqual(errors, [])
})

test('host plugin exports Cordis function plugin shape and adapter builds with live models', () => {
  assert.equal(hostPlugin.name, 'llm-raccoon')
  assert(Array.isArray(hostPlugin.inject) && hostPlugin.inject.includes('llm'))
  assert(typeof hostPlugin.apply === 'function')
  const shim = { baseUrl: () => 'http://127.0.0.1:9', token: () => 'unit-test-token' }
  let models = [{ id: 'raccoon-m1', name: 'M1', contextWindow: 128000, maxTokens: 4096, reasoning: false, input: ['text'], rate: 1 }]
  const catalog = { current: () => models }
  const built = createRaccoonAdapter({ shim, catalog })
  assert(built && built.adapter, 'adapter instance must be created')
  assert.equal(typeof built.invalidate, 'function')
  models = [...models, { id: 'raccoon-m2', name: 'M2', contextWindow: 128000, maxTokens: 4096, reasoning: true, input: ['text', 'image'], rate: 2 }]
  built.invalidate()
  assert(RACCOON_PROVIDER_ID.length > 0)
})
