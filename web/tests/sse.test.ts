import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseSse } from '../src/sse.ts'

test('separa eventos completos e guarda o pedaço incompleto', () => {
  const { data, rest } = parseSse('data: {"a":1}\n\ndata: {"b":2}\r\n\r\ndata: {"c"')
  assert.deepEqual(data, ['{"a":1}', '{"b":2}'])
  assert.equal(rest, 'data: {"c"')
})

test('ignora comentários e linhas sem data', () => {
  const { data, rest } = parseSse(': ping\n\nevent: x\ndata: ok\n\n')
  assert.deepEqual(data, ['ok'])
  assert.equal(rest, '')
})
