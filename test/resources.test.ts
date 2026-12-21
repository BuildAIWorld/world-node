import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, symlinkSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from '../src/api/server.js'

test('official directory changes without restarting and exposes only current verified bytes', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'official-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const pack = (n: number) =>
    execFileSync(
      process.execPath,
      [
        'schemas/pack.mjs',
        'system/buildings/cottage-' + n + '.json',
        String(n),
        root,
      ],
      { cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))), stdio: 'pipe' },
    )
  const url = '/api/resources/cottage.json'
  const get = (name: string) => app.inject('/api/resources/' + name)
  assert.equal((await app.inject(url)).statusCode, 404)
  pack(1)
  const first = await app.inject(url)
  assert.equal(first.statusCode, 200)
  const headers = { 'if-none-match': String(first.headers.etag) }
  assert.equal((await app.inject({ url, headers })).statusCode, 304)
  const body = await get(first.json().sha256)
  assert.match(String(body.headers['cache-control']), /immutable/)
  assert.equal(body.rawPayload.length, first.json().length)
  pack(2)
  assert.throws(() => pack(1))
  assert.throws(() => pack(2))
  const second = await app.inject({ url, headers })
  assert.equal(second.statusCode, 200)
  assert.equal(second.json().revision, 2)
  const hash = second.json().sha256
  assert.notEqual(hash, first.json().sha256)
  assert.equal((await get(hash)).statusCode, 200)
  writeFileSync(join(root, 'private'), 'secret')
  for (const name of [
    first.json().sha256,
    'private',
    '..%2fprivate',
    '%2Fetc%2Fpasswd',
    '0'.repeat(64),
  ])
    assert.equal((await get(name)).statusCode, 404)
  assert.equal((await app.inject({ url, method: 'POST' })).statusCode, 404)
  const path = join(root, hash)
  writeFileSync(path, Buffer.alloc(second.json().length))
  assert.equal((await get(hash)).statusCode, 404)
  unlinkSync(path)
  assert.equal((await get(hash)).statusCode, 404)
  symlinkSync('private', path)
  assert.equal((await get(hash)).statusCode, 404)
  unlinkSync(join(root, 'cottage.json'))
  symlinkSync('private', join(root, 'cottage.json'))
  assert.equal((await app.inject(url)).statusCode, 404)
})

test('named variants publish atomically and coexist with the last legacy catalog', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'collection-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const run = (...args: string[]) =>
    execFileSync(process.execPath, args, {
      cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))),
      stdio: 'pipe',
    })
  const red = 'system/buildings/cottage-1.json'
  const blue = 'system/buildings/cottage-2.json'
  const publish = (revision: number, ...items: string[]) =>
    run('schemas/pack-group.mjs', String(revision), root, ...items)
  const url = '/api/resources/index.json'
  const get = (name: string) => app.inject('/api/resources/' + name)
  assert.equal((await app.inject(url)).statusCode, 404)
  publish(1, 'red=' + red, 'blue=' + blue, 'other=' + red)
  const first = await app.inject(url)
  assert.equal(first.statusCode, 200)
  const [a, b, c] = first.json().entries
  assert.equal(a.sha256, c.sha256)
  assert.notEqual(a.sha256, b.sha256)
  assert.equal((await get(b.sha256)).statusCode, 200)
  assert.throws(() => publish(1, 'red=' + red))
  assert.throws(() => publish(2, 'red=' + red, 'red=' + blue))
  assert.throws(() => publish(2, '../red=' + red))
  assert.throws(() => publish(2, 'red=' + red, 'bad=' + join(root, 'index.json')))
  const headers = { 'if-none-match': String(first.headers.etag) }
  assert.equal((await app.inject({ url, headers })).statusCode, 304)
  publish(2, 'blue=' + blue)
  assert.equal((await app.inject({ url, headers })).statusCode, 200)
  assert.equal((await get(a.sha256)).statusCode, 404)
  run('schemas/pack.mjs', red, '1', root)
  assert.equal((await get(a.sha256)).statusCode, 200)
  writeFileSync(join(root, 'index.json'), '{}')
  assert.equal((await app.inject(url)).statusCode, 503)
  assert.equal((await get(b.sha256)).statusCode, 404)
  assert.equal((await get(a.sha256)).statusCode, 200)
  assert.equal((await get('cottage.json')).statusCode, 200)
})

test('tree packs update independently and invalid references cannot serve another format', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'official-trees-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const run = (...args: string[]) =>
    execFileSync(process.execPath, args, {
      cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))),
      stdio: 'pipe',
    })
  const publish = (color: string, n: number) =>
    run(
      'schemas/pack-trees.mjs',
      'system/resources/tree-' + color + '.json',
      String(n),
      root,
    )
  const url = '/api/resources/trees.json'
  const get = (name: string) => app.inject('/api/resources/' + name)
  assert.equal((await app.inject(url)).statusCode, 404)
  publish('green', 1)
  const first = await app.inject(url)
  const original = first.json()
  const digest = original.entries[0].sha256
  assert.equal((await get(digest)).json().format, 'tree-palette/1')
  assert.throws(() => publish('gold', 1))
  assert.throws(() =>
    run('schemas/pack-trees.mjs', 'system/buildings/cottage-1.json', '2', root),
  )
  const headers = { 'if-none-match': String(first.headers.etag) }
  assert.equal((await app.inject({ url, headers })).statusCode, 304)
  publish('gold', 2)
  const second = await app.inject({ url, headers })
  assert.equal(second.statusCode, 200)
  assert.equal((await get(digest)).statusCode, 404)
  const gold = second.json().entries[0]
  run('schemas/pack-group.mjs', '1', root, 'red=system/buildings/cottage-1.json')
  const group = (await get('index.json')).json()
  const cottage = group.entries[0]
  writeFileSync(join(root, 'index.json'), JSON.stringify({ ...group, entries: [gold] }))
  assert.equal((await get(gold.sha256)).statusCode, 200)
  writeFileSync(
    join(root, 'trees.json'),
    JSON.stringify({ ...original, entries: [{ ...cottage, id: 'wood-tree' }] }),
  )
  assert.equal((await get(cottage.sha256)).statusCode, 404)
  assert.equal((await get(gold.sha256)).statusCode, 404)
  writeFileSync(join(root, 'index.json'), JSON.stringify(group))
  writeFileSync(join(root, 'trees.json'), '{}')
  assert.equal((await app.inject(url)).statusCode, 503)
  assert.equal((await get(cottage.sha256)).statusCode, 200)
  assert.equal((await app.inject({ url, method: 'POST' })).statusCode, 404)
})

test('model directory serves only current verified shapes and cannot authorize a palette', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'tree-models-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const run = (...args: string[]) =>
    execFileSync(process.execPath, args, {
      cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))),
      stdio: 'pipe',
    })
  const publish = (version: number, ...names: string[]) =>
    run(
      'schemas/pack-models.mjs',
      String(version),
      root,
      ...names.map((id) => id + '=system/resources/' + id + '.json'),
    )
  const url = '/api/resources/tree-models.json'
  const get = (id: string) => app.inject('/api/resources/' + id)
  assert.equal((await app.inject(url)).statusCode, 404)
  publish(1, 'pine', 'maple')
  const first = await app.inject(url)
  const [pine, maple] = first.json().entries
  assert.equal((await get(pine.sha256)).json().format, 'tree-model/1')
  assert.throws(() => publish(2, 'pine', 'pine'))
  assert.throws(() => publish(2, 'pine', 'tree-green'))
  assert.throws(() => publish(1, 'maple'))
  assert.equal(
    (await app.inject({ url, headers: { 'if-none-match': String(first.headers.etag) } }))
      .statusCode,
    304,
  )
  publish(2, 'maple')
  assert.equal((await get(pine.sha256)).statusCode, 404)
  writeFileSync(join(root, maple.sha256), Buffer.alloc(maple.length, 32))
  assert.equal((await get(maple.sha256)).statusCode, 404)
  run('schemas/pack-trees.mjs', 'system/resources/tree-green.json', '1', root)
  const palette = (await get('trees.json')).json().entries[0]
  unlinkSync(join(root, 'trees.json'))
  writeFileSync(
    join(root, 'tree-models.json'),
    JSON.stringify({ ...first.json(), entries: [palette] }),
  )
  assert.equal((await get(palette.sha256)).statusCode, 404)
  writeFileSync(join(root, 'tree-models.json'), '{}')
  assert.equal((await app.inject(url)).statusCode, 503)
})

test('seasonal models are read-only and validate independently from the first edition', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'tree-seasons-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const pack = (...args: string[]) =>
    execFileSync(process.execPath, ['schemas/pack-models.mjs', ...args], {
      cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))),
      stdio: 'pipe',
    })
  const get = (id: string) => app.inject('/api/resources/' + id)
  const name = 'tree-models-v2.json'
  const file = (id: string) => id + '=system/resources/' + id + '-seasonal.json'
  const old = 'pine=system/resources/pine.json'
  assert.equal((await get(name)).statusCode, 404)
  pack('1', root, old)
  const legacy = (await get('tree-models.json')).json()
  assert.throws(() => pack('--seasonal', '1', root, old))
  assert.throws(() => pack('2', root, file('pine')))
  pack('--seasonal', '1', root, file('pine'), file('maple'))
  const first = await get(name)
  assert.equal(first.statusCode, 200)
  assert.equal(first.json().capability, 'tree-model/2')
  const [pine, maple] = first.json().entries
  assert.equal((await get(maple.sha256)).json().seasons.winter.bare, true)
  assert.deepEqual((await get('tree-models.json')).json(), legacy)
  assert.equal(
    (
      await app.inject({
        url: '/api/resources/' + name,
        headers: { 'if-none-match': String(first.headers.etag) },
      })
    ).statusCode,
    304,
  )
  assert.equal(
    (await app.inject({ url: '/api/resources/' + name, method: 'POST' })).statusCode,
    404,
  )
  assert.throws(() => pack('--seasonal', '1', root, file('maple')))
  pack('--seasonal', '2', root, file('maple'))
  assert.equal((await get(pine.sha256)).statusCode, 404)
  writeFileSync(join(root, maple.sha256), Buffer.alloc(maple.length, 32))
  assert.equal((await get(maple.sha256)).statusCode, 404)
  unlinkSync(join(root, 'tree-models.json'))
  writeFileSync(join(root, name), JSON.stringify({ ...first.json(), entries: legacy.entries }))
  assert.equal((await get(legacy.entries[0].sha256)).statusCode, 404)
  writeFileSync(join(root, name), '{}')
  assert.equal((await get(name)).statusCode, 503)
})

test('landscape validates ground and ore roles on disk independently from tree catalogs', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'landscape-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const run = (...args: string[]) =>
    execFileSync(process.execPath, args, {
      cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))),
      stdio: 'pipe',
    })
  const pack = (v: number, ...files: string[]) =>
    run('schemas/pack-landscape.mjs', String(v), root, ...files)
  const url = '/api/resources/landscape.json'
  const get = (name: string) => app.inject('/api/resources/' + name)
  assert.equal((await app.inject(url)).statusCode, 404)
  const ground = 'ground=system/terrain/ground.json',
    slate = 'slate=system/resources/slate.json'
  assert.throws(() => pack(1, ground))
  assert.throws(() => pack(1, ground, 'slate=system/terrain/ground.json'))
  pack(1, ground, slate)
  run('schemas/pack-trees.mjs', 'system/resources/tree-green.json', '1', root)
  const response = await app.inject(url)
  assert.equal(response.statusCode, 200)
  assert.equal(
    (await app.inject({ url, headers: { 'if-none-match': String(response.headers.etag) } }))
      .statusCode,
    304,
  )
  const index = response.json()
  const [surface, ore] = index.entries
  assert.equal((await get(surface.sha256)).json().kind, 'ground')
  assert.equal((await get(ore.sha256)).json().kind, 'ore')
  assert.equal((await get('ground.json')).statusCode, 404)
  assert.throws(() => pack(1, ground, slate))
  pack(2, ground, 'ochre=system/resources/ochre.json')
  assert.equal((await get(ore.sha256)).statusCode, 404)
  const path = join(root, 'landscape.json')
  surface.id = 'slate'
  ore.id = 'ground'
  writeFileSync(path, JSON.stringify(index))
  assert.equal((await get(surface.sha256)).statusCode, 404)
  assert.equal((await get(ore.sha256)).statusCode, 404)
  writeFileSync(path, '{}')
  assert.equal((await app.inject(url)).statusCode, 503)
  const tree = await get('trees.json')
  assert.equal((await get(tree.json().entries[0].sha256)).statusCode, 200)
})

test('mountains update independently, reject cross-purpose content and preserve the landscape endpoint', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'mountains-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const run = (...args: string[]) =>
    execFileSync(process.execPath, args, {
      cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))),
      stdio: 'pipe',
    })
  const pack = (revision: number, ...files: string[]) =>
    run('schemas/pack-mountains.mjs', String(revision), root, ...files)
  const url = '/api/resources/mountains.json'
  const get = (name: string) => app.inject('/api/resources/' + name)
  assert.equal((await app.inject(url)).statusCode, 404)
  run(
    'schemas/pack-landscape.mjs',
    '6',
    root,
    'ground=system/terrain/ground.json',
    'slate=system/resources/slate.json',
  )
  const spire = 'spire=system/terrain/spire.json',
    mesa = 'mesa=system/terrain/mesa.json'
  assert.throws(() => pack(1, 'rock=system/resources/slate.json'))
  pack(1, spire)
  const response = await app.inject(url)
  const index = response.json(),
    hash = index.entries[0].sha256
  assert.equal(response.statusCode, 200)
  assert.equal(
    (await app.inject({ url, headers: { 'if-none-match': String(response.headers.etag) } }))
      .statusCode,
    304,
  )
  assert.equal((await get(hash)).json().format, 'mountain/1')
  assert.equal((await get('spire.json')).statusCode, 404)
  assert.notEqual((await app.inject({ method: 'POST', url })).statusCode, 200)
  assert.throws(() => pack(1, mesa))
  pack(2, mesa)
  assert.equal((await get(hash)).statusCode, 404)
  assert.equal((await app.inject(url)).json().revision, 2)
  const plain = (await get('landscape.json')).json()
  const path = join(root, 'mountains.json')
  writeFileSync(path, JSON.stringify({ ...index, entries: [plain.entries[1]] }))
  assert.equal((await get(plain.entries[1].sha256)).json().kind, 'ore')
  unlinkSync(join(root, 'landscape.json'))
  assert.equal((await get(plain.entries[1].sha256)).statusCode, 404)
  writeFileSync(path, '{}')
  assert.equal((await app.inject(url)).statusCode, 503)
})

test('water catalog requires a default and serves only compatible current styles', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'water-'))
  const app = await createServer({ resourceRoot: root })
  t.after(async () => {
    await app.close()
    rmSync(root, { recursive: true, force: true })
  })
  const pack = (revision: number, ...files: string[]) =>
    execFileSync(
      process.execPath,
      ['schemas/pack-water.mjs', String(revision), root, ...files],
      { cwd: fileURLToPath(new URL('./', import.meta.resolve('@myaiworld/assets/package.json'))), stdio: 'pipe' },
    )
  const url = '/api/resources/water.json'
  const get = (name: string) => app.inject('/api/resources/' + name)
  const base = 'default=system/terrain/default.json',
    river = 'river=system/terrain/river.json'
  assert.equal((await app.inject(url)).statusCode, 404)
  assert.throws(() => pack(1, river))
  assert.throws(() => pack(1, base, 'sea=system/terrain/spire.json'))
  pack(1, base, river)
  const response = await app.inject(url)
  assert.equal(response.statusCode, 200)
  const index = response.json(),
    digest = index.entries[1].sha256
  assert.equal(
    (await app.inject({ url, headers: { 'if-none-match': String(response.headers.etag) } }))
      .statusCode,
    304,
  )
  assert.equal((await get(digest)).json().format, 'water/1')
  assert.equal((await get('river.json')).statusCode, 404)
  assert.notEqual((await app.inject({ url, method: 'POST' })).statusCode, 200)
  assert.throws(() => pack(1, base))
  pack(2, base)
  assert.equal((await get(digest)).statusCode, 404)
  assert.equal((await app.inject(url)).json().revision, 2)
  writeFileSync(join(root, 'water.json'), JSON.stringify({ ...index, entries: [index.entries[1]] }))
  assert.equal((await app.inject(url)).statusCode, 503)
})
