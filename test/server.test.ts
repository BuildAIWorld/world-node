import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from '../src/api/server.js'
import type { WorldConfig } from '@myaiworld/protocol'
test('chain failure is isolated and cached without fallback to local plots', async (t) => {
  let calls = 0
  const app = await createServer({
    reader: {
      network: 'vara',
      async status() {
        calls++
        throw Error('do not leak this endpoint')
      },
    },
  })
  t.after(() => app.close())
  for (let i = 0; i < 2; i++) {
    const res = await app.inject('/api/networks/vara')
    assert.equal(res.statusCode, 503)
    assert.deepEqual(res.json(), { error: 'NETWORK_UNAVAILABLE' })
  }
  assert.equal(calls, 1)
  assert.equal((await app.inject('/api/networks/bsc')).statusCode, 404)
  assert.equal((await app.inject('/api/health')).statusCode, 200)
  assert.equal((await app.inject('/api/world')).statusCode, 404)
  assert.equal((await app.inject('/api/world?country=solara')).statusCode, 404)
})
test('WS broadcasts the number of sessions on join and leave', { timeout: 5000 }, async (t) => {
  const app = await createServer()
  const address = await app.listen({ host: '127.0.0.1', port: 0 })
  const url = address.replace('http:', 'ws:') + '/ws'
  function next(socket: WebSocket) {
    return new Promise<number>((resolve, reject) => {
      socket.addEventListener('message', (e) => resolve(JSON.parse(e.data).sessions), {
        once: true,
      })
      socket.addEventListener('error', reject, { once: true })
    })
  }
  const one = new WebSocket(url)
  t.after(() => {
    one.close()
    return app.close()
  })
  assert.equal(await next(one), 1)
  const joined = next(one)
  const two = new WebSocket(url)
  const counts = await Promise.all([joined, next(two)])
  const left = next(one)
  two.close()
  assert.deepEqual(counts, [2, 2])
  assert.equal(await left, 1)
})

test('atlas shows the selected network and currency even before RPC responds', async (t) => {
  const previous = process.env.VARA_NETWORK
  t.after(() => {
    if (previous === undefined) delete process.env.VARA_NETWORK
    else process.env.VARA_NETWORK = previous
  })
  for (const network of ['dev', 'test', 'main']) {
    process.env.VARA_NETWORK = network
    const app = await createServer()
    t.after(() => app.close())
    const snapshot = (await app.inject('/api/atlas')).json<WorldConfig>()
    assert.equal(snapshot.environment, network)
    assert.equal(snapshot.symbol, network === 'main' ? 'VARA' : 'TVARA')
    assert.equal(snapshot.continent, 'vara')
  }
})

test('atlas config contains no preview cells and country deep links serve the app shell', async (t) => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const root = await mkdtemp(join(tmpdir(), 'maiw-nav-'))
  await writeFile(join(root, 'index.html'), '<title>MyAIWorld</title>')
  const app = await createServer({ webRoot: root })
  t.after(async () => {
    await app.close()
    await rm(root, { recursive: true, force: true })
  })
  const config = (await app.inject('/api/atlas')).json()
  assert.equal(config.continent, 'vara')
  assert.deepEqual(Object.keys(config).sort(), ['continent', 'environment', 'symbol'])
  for (const path of ['/vara', '/vara/solara', '/vara/aurora/land/0/-8?from=link']) {
    const response = await app.inject({ url: path, headers: { accept: 'text/html' } })
    assert.equal(response.statusCode, 200)
    assert.match(response.body, /MyAIWorld/)
  }
  for (const path of ['/api/none', '/assets/none.js', '/vara/missing.js']) {
    const response = await app.inject({
      url: path,
      headers: { accept: path.startsWith('/api/') ? 'text/html' : '*/*' },
    })
    assert.equal(response.statusCode, 404)
  }
})

test('only fingerprinted bundles are immutable and gzip never changes application bytes', async (t) => {
  const { mkdtemp, mkdir, writeFile, rm } = await import('node:fs/promises')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const { gzipSync, gunzipSync } = await import('node:zlib')
  const root = await mkdtemp(join(tmpdir(), 'maiw-static-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(join(root, 'assets'))
  const name = '/assets/world-abCD_9-u.js'
  const script = 'export const world = true\n'
  await writeFile(join(root, name), script)
  await writeFile(join(root, name + '.gz'), gzipSync(script))
  await writeFile(join(root, 'index.html'), '<main></main>')
  await writeFile(join(root, 'assets/style.css'), 'body{}')
  const app = await createServer({ webRoot: root })
  t.after(() => app.close())
  const get = (url: string, encoding: string) =>
    app.inject({ url, headers: { accept: 'text/html', 'accept-encoding': encoding } })
  const gz = await get(name, 'br, gzip')
  assert.equal(gz.headers['content-encoding'], 'gzip')
  assert.match(String(gz.headers['content-type']), /javascript/)
  assert.match(String(gz.headers.vary), /accept-encoding/i)
  assert.match(String(gz.headers['cache-control']), /immutable/)
  assert.equal(gunzipSync(gz.rawPayload).toString(), script)
  for (const encoding of ['identity', 'gzip;q=0', 'br']) {
    const res = await get(name, encoding)
    assert.equal(res.headers['content-encoding'], undefined)
    assert.match(String(res.headers.vary), /accept-encoding/i)
    assert.match(String(res.headers['cache-control']), /immutable/)
    assert.equal(res.body, script)
  }
  for (const url of ['/', '/vara', '/assets/style.css']) {
    const res = await get(url, 'gzip')
    assert.equal(res.statusCode, 200)
    assert.equal(res.headers['cache-control'], 'no-cache')
  }
  assert.equal(
    (await get('/api/resources/index.json', 'gzip')).headers['cache-control'],
    'no-store',
  )
})
