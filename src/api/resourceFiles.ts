import { constants } from 'node:fs'
import { open } from 'node:fs/promises'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
async function read(path: string, limit: number) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = await file.stat()
    if (!stat.isFile() || stat.size > limit || stat.nlink !== 1) throw Error('Invalid resource')
    const bytes = Buffer.alloc(stat.size)
    if ((await file.read(bytes)).bytesRead !== stat.size) throw Error('Incomplete resource')
    return bytes
  } finally {
    await file.close()
  }
}

export async function readCatalog<T>(
  root: string,
  name: string,
  limit: number,
  parse: (bytes: Uint8Array) => T,
) {
  const bytes = await read(join(root, name), limit)
  const record = parse(bytes)
  const tag = '"' + createHash('sha256').update(bytes).digest('hex') + '"'
  return { bytes, record, tag }
}

export async function readContent(
  root: string,
  item: { sha256: string; length: number },
  validate: (bytes: Uint8Array) => unknown,
) {
  const body = await read(join(root, item.sha256), item.length)
  if (
    body.length !== item.length ||
    createHash('sha256').update(body).digest('hex') !== item.sha256
  )
    throw Error('Content mismatch')
  validate(body)
  return body
}
