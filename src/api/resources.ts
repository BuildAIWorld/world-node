import { waterModel, mountainModel, landscapePart } from '@myaiworld/assets/schemas/landscape.mjs'
import { lstat } from 'node:fs/promises'
import { readCatalog, readContent } from './resourceFiles.js'
import type { FastifyInstance } from 'fastify'
import { catalog, catalogLimit, preview } from '@myaiworld/assets/schemas/cottage.mjs'
import { treeStyle, treeModel, seasonalTree } from '@myaiworld/assets/schemas/trees.mjs'
import {
  collection,
  indexLimit,
  treeCollection,
  modelCollection,
  seasonalCollection,
  waterCollection,
  mountainCollection,
  landscapeCollection,
} from '@myaiworld/assets/schemas/collection.mjs'

const catalogs = {
  'water.json': {
    read: (root: string) => readCatalog(root, 'water.json', indexLimit, waterCollection),
    validate: waterModel,
  },
  'mountains.json': {
    read: (root: string) => readCatalog(root, 'mountains.json', indexLimit, mountainCollection),
    validate: mountainModel,
  },
  'landscape.json': {
    read: (root: string) => readCatalog(root, 'landscape.json', indexLimit, landscapeCollection),
    validate: landscapePart,
  },
  'index.json': {
    read: (root: string) => readCatalog(root, 'index.json', indexLimit, collection),
    validate: preview,
  },
  'cottage.json': {
    read: (root: string) => readCatalog(root, 'cottage.json', catalogLimit, catalog),
    validate: preview,
  },
  'tree-models-v2.json': {
    read: (root: string) =>
      readCatalog(root, 'tree-models-v2.json', indexLimit, seasonalCollection),
    validate: seasonalTree,
  },
  'tree-models.json': {
    read: (root: string) => readCatalog(root, 'tree-models.json', indexLimit, modelCollection),
    validate: treeModel,
  },
  'trees.json': {
    read: (root: string) => readCatalog(root, 'trees.json', indexLimit, treeCollection),
    validate: treeStyle,
  },
}

async function lookup(root: string, digest: string) {
  // A malformed catalog or a wrong-purpose reference cannot disable another catalog.
  for (const { read, validate } of Object.values(catalogs)) {
    const current = await read(root).catch(() => undefined)
    if (!current) continue
    const { record } = current
    const entries = 'entries' in record ? record.entries : [record]
    const entry = entries.find((item) => item.sha256 === digest)
    if (!entry) continue
    const body = await readContent(root, entry, (bytes) =>
      validate(bytes, 'id' in entry ? entry.id : ''),
    ).catch(() => undefined)
    if (body) return body
  }
}

export function registerResources(app: FastifyInstance, root?: string) {
  let active = 0
  app.get<{ Params: { name: string } }>('/api/resources/:name', async (request, reply) => {
    reply.header('Cache-Control', 'no-store').header('X-Content-Type-Options', 'nosniff')
    const name = request.params.name
    const source = Object.hasOwn(catalogs, name)
      ? catalogs[name as keyof typeof catalogs]
      : undefined
    if (!root || (!source && !/^[a-f0-9]{64}$/.test(name))) return reply.code(404).send()
    if (active >= 16) return reply.code(503).send()
    active++
    try {
      if (!(await lstat(root)).isDirectory()) throw Error('Invalid directory')
      if (source) {
        const { bytes, tag } = await source.read(root)
        reply.header('Cache-Control', 'no-cache').header('ETag', tag)
        if (request.headers['if-none-match'] === tag) return reply.code(304).send()
        return reply.type('application/json').send(bytes)
      }
      const body = await lookup(root, name)
      if (!body) return reply.code(404).send()
      return reply
        .header('Cache-Control', 'public, max-age=31536000, immutable')
        .type('application/json')
        .send(body)
    } catch (error) {
      if (source && name !== 'cottage.json' && (error as NodeJS.ErrnoException).code !== 'ENOENT')
        return reply.code(503).send()
      return reply.code(404).send()
    } finally {
      active--
    }
  })
}
