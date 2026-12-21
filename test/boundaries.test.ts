import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import ts from 'typescript'

const root = fileURLToPath(new URL('../', import.meta.url))
test('world-node modules keep independent dependency boundaries', () => {
  const rules: [string, RegExp][] = [
    ['world-node/src/api', /^(web\/|world-node\/src\/(accounts|public)|react|@babylonjs)/],
    ['world-node/src/accounts', /^(web|world-node\/src\/(public|api)|react|@babylonjs)/],
    ['world-node/src/public', /^(web|world-node\/src\/(accounts|api)|react|@babylonjs)/],
  ]
  for (const [folder, forbidden] of rules) {
    const directory = resolve(root, folder.slice(folder.indexOf('/') + 1))
    for (const name of readdirSync(directory, { recursive: true, encoding: 'utf8' })) {
      if (!/\.tsx?$/.test(name)) continue
      const path = resolve(directory, name)
      const { importedFiles } = ts.preProcessFile(readFileSync(path, 'utf8'), true, true)
      for (const { fileName } of importedFiles) {
        const target = fileName.startsWith('.')
          ? 'world-node/' + relative(root, resolve(dirname(path), fileName))
              .split(sep)
              .join('/')
          : fileName
        assert.doesNotMatch(target, forbidden, folder + '/' + name + ' imports ' + target)
      }
    }
  }
})
