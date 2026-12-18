import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prepareChatBody } from '../lib/upstream.js'

const MODEL = 'sn-deepseek-v4-1-flash-1214'

test('prepareChatBody sends the thinking level in the gateway wire field', () => {
  const raw = {
    model: MODEL,
    messages: [{ role: 'user', content: 'hello' }],
    stream: true,
    thinking: 'level_5',
  }

  const body = prepareChatBody(raw)

  assert.equal(body.raccoon_thinking_level, 'level_5')
  assert.equal('raccoon_thinking' in body, false)
  assert.equal('thinking' in body, false)
  assert.equal(body.model, MODEL)
  assert.equal(body.stream, true)
  assert.deepEqual(body.messages, raw.messages)
  // The caller's request object is left untouched.
  assert.equal(raw.thinking, 'level_5')
  assert.equal('raccoon_thinking_level' in raw, false)
})

test('prepareChatBody forwards an explicit off level without inventing one when omitted', () => {
  assert.equal(prepareChatBody({ model: MODEL, thinking: 'off' }).raccoon_thinking_level, 'off')
  for (const body of [prepareChatBody({ model: MODEL }), prepareChatBody({ model: MODEL, thinking: '' })]) {
    assert.equal('raccoon_thinking_level' in body, false)
    assert.equal('raccoon_thinking' in body, false)
    assert.equal('thinking' in body, false)
  }
})

test('the shim sends the level upstream and relays reasoning_content back', async () => {
  const previousPort = process.env.DSH_RACCOON_PORT
  process.env.DSH_RACCOON_PORT = '0'
  let shim
  try {
    const { createRaccoonShim } = await import('../lib/shim.js')
    let sentBody
    const upstreamSse = [
      `data: ${JSON.stringify({ id: 'mock-1', choices: [{ index: 0, delta: { role: 'assistant', reasoning_content: 'checking the request' } }] })}`,
      `data: ${JSON.stringify({ id: 'mock-1', choices: [{ index: 0, delta: { content: 'answer' } }] })}`,
      `data: ${JSON.stringify({ id: 'mock-1', choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })}`,
      'data: [DONE]',
      '',
    ].join('\n\n')

    shim = createRaccoonShim({
      store: { fresh: async () => ({ accessToken: 'test-token' }) },
      client: {
        chat: async (_credential, body) => {
          sentBody = body
          return {
            ok: true,
            response: new Response(upstreamSse, {
              status: 200,
              headers: { 'content-type': 'text/event-stream; charset=utf-8' },
            }),
          }
        },
      },
      catalog: { current: () => [{ id: MODEL, name: 'DeepSeek V4.1 Flash' }] },
    })
    assert.equal(await shim.ready, true)

    const response = await fetch(`${shim.baseUrl()}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${shim.token()}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: 'hello' }],
        stream: true,
        thinking: 'level_5',
      }),
    })
    const reply = await response.text()

    assert.equal(response.status, 200)
    assert.equal(sentBody.raccoon_thinking_level, 'level_5')
    assert.equal('raccoon_thinking' in sentBody, false)
    assert.equal('thinking' in sentBody, false)
    assert.match(reply, /"reasoning_content":"checking the request"/)
    assert.match(reply, /"content":"answer"/)
  } finally {
    await shim?.close()
    if (previousPort === undefined) delete process.env.DSH_RACCOON_PORT
    else process.env.DSH_RACCOON_PORT = previousPort
  }
})
