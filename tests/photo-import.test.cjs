// From the repository root, run node --test tests/photo-import.test.cjs
// Start at the importer's confirmation boundary, after image recognition.
// Exercise the shipped converter and canvas writer without starting PrairieLearn.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const StarFit = require('../elements/pl-sketch-extension/star-fit.js')
const StarCalibration = require('../elements/pl-sketch-extension/star-calibration.js')

const source = readFileSync(require.resolve('../elements/pl-sketch-extension/star-photo.js'), 'utf8')
const window = { StarFit, StarCalibration }
vm.runInNewContext(source, { window, document: { createElement: () => ({ style: {} }) } })

function canvas (tool = 'freeform') {
  const config = {
    width: 500, height: 500, xrange: [-5, 5], yrange: [-5, 5],
    plugins: [{ name: tool, id: 'draw' }]
  }
  let state = JSON.stringify({ data: { draw: [], other: [{ x: 12, y: 34 }] } })
  const si = { getState: () => state, setState: next => { state = next } }
  const ui = window.StarPhoto.create({
    root: { style: {}, appendChild () {} },
    config,
    onConfirm (models) {
      StarFit.placeCurves(si, config, 'draw', models.map(m => m.points), { nativeControls: true })
      return { ok: true }
    }
  })
  return {
    confirm: ui._frame.__starBridge.confirm,
    data: () => JSON.parse(state).data
  }
}

// Samples from y = 1/(x - 1) + 2. The asymptote x = 1 is at pixel 300.
const left = [[-1, 1.5], [0, 1], [0.75, -2]]
const right = [[1.5, 4], [2, 3], [3, 2.5]]

test('free draw keeps both branches and their steep ends on opposite sides of the gap', () => {
  const { confirm, data } = canvas()
  assert.equal(confirm({ curves: [left, right] }).ok, true)
  const { draw } = data()
  assert.equal(draw.length, 2)
  // Each cubic segment has two control points between successive anchors.
  assert.deepEqual(draw.map(path => path.length), [7, 7])
  assert.ok(draw[0].every(p => p.x < 300))
  assert.ok(draw[1].every(p => p.x > 300))
  assert.deepEqual(draw[0].at(-1), { x: 287.5, y: 350 })
  assert.deepEqual(draw[1][0], { x: 325, y: 50 })
})

test('replacing a two-branch import clears the old strokes and preserves other tools', () => {
  const { confirm, data } = canvas('spline')
  confirm({ curves: [left, right] })
  assert.equal(data().draw.length, 2)
  confirm({ curves: [[[-1, 1], [0, 0], [1, 1]]] })
  assert.deepEqual(data().draw, [[{ x: 200, y: 200 }, { x: 250, y: 250 }, { x: 300, y: 200 }]])
  assert.deepEqual(data().other, [{ x: 12, y: 34 }])
})

test('an empty trace or an invalid second branch leaves the previous answer intact', () => {
  const { confirm, data } = canvas()
  confirm({ curves: [right] })
  const before = data()
  assert.equal(before.draw.length, 1)
  assert.equal(confirm({ curves: [] }).ok, false)
  assert.deepEqual(data(), before)
  assert.throws(() => confirm({ curves: [left, [[2, 3], [3, NaN]]] }), /finite points/)
  assert.deepEqual(data(), before)
})

test('a calibration marker survives simplification on its own branch only', () => {
  const { confirm, data } = canvas()
  const curves = [left, [[1.5, 4], [3, 2.5]]]
  confirm({ curves })
  const before = data()
  const pin = { photo: [2, 3.5], known: [2, 3], onCurve: true }
  confirm({ curves, calibrationPoints: [pin] }, point => point)
  const { draw } = data()
  assert.deepEqual(draw[0], before.draw[0])
  assert.equal(draw[1].length, 7)
  assert.deepEqual(draw[1][3], { x: 350, y: 100 })
})
