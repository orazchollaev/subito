import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Graph } from '../src/hmr/graph.ts'

test('reruns the nearest accepting importers', () => {
  const graph = new Graph()
  graph.update('/a', ['/shared'], true)
  graph.update('/b', ['/shared'], true)
  assert.deepEqual(graph.change('/shared', 1), ['/a?t=1', '/b?t=1'])
  assert.equal(graph.versioned('/shared'), '/shared?t=1')
  assert.equal(graph.versioned('/other'), '/other')
})

test('reloads when some importer does not accept, or nothing does', () => {
  const graph = new Graph()
  graph.update('/a', ['/shared'], true)
  graph.update('/b', ['/shared'], false)
  assert.equal(graph.change('/shared', 1), undefined)
  assert.equal(graph.change('/unknown', 1), undefined)

  graph.update('/x', ['/y'], false)
  graph.update('/y', ['/x'], false)
  assert.equal(graph.change('/x', 1), undefined)
})

test('forgets imports that were removed', () => {
  const graph = new Graph()
  graph.update('/a', ['/shared'], false)
  graph.update('/b', ['/shared'], true)
  graph.update('/a', [], false)
  assert.deepEqual(graph.change('/shared', 1), ['/b?t=1'])
})
