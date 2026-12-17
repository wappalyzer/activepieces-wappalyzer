const test = require('node:test')
const assert = require('node:assert/strict')
const { wappalyzer } = require('./dist')
const actions = wappalyzer.actions()

for (const [name, path, input, body] of [
  ['lookup', 'lookups', 'store.example', { targets: ['store.example'] }],
  ['resolve', 'companies/resolve', 'Example Store', { name: 'Example Store' }],
  ['verify', 'verify', 'sales@store.example', { emails: ['sales@store.example'] }],
]) {
  test(name, async t => {
    const request = t.mock.method(global, 'fetch', async (url, options) => {
      assert.equal(url, 'https://api.wappalyzer.com/v3/' + path)
      assert.equal(options.method, 'POST')
      assert.equal(options.headers.Authorization, 'Bearer test')
      assert.equal(options.headers['Idempotency-Key'], 'sample-123')
      assert.equal(options.redirect, 'error')
      assert.deepEqual(JSON.parse(options.body), body)
      return Response.json({ ok: true })
    })
    const result = await actions[name].run({
      auth: { secret_text: 'test' }, propsValue: { input, requestKey: 'sample-123' },
    })
    assert.deepEqual(result, { ok: true })
    assert.equal(request.mock.callCount(), 1)
  })
}

test('blank inputs fail locally and rate limits are surfaced without replay', async t => {
  const request = t.mock.method(global, 'fetch', async () =>
    new Response('private', { status: 429, headers: { 'Retry-After': '2' } }))
  const run = input => actions.lookup.run({ auth: 'test', propsValue: { input } })
  await assert.rejects(run(' '), /required/)
  await assert.rejects(run('store.example'), /^Error: Wappalyzer returned HTTP 429. Retry after 2 seconds\.$/)
  assert.equal(request.mock.callCount(), 1)
})
