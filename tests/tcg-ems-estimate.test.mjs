import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const exportsFor = (name, require) => {
  const exports = {}
  const source = readFileSync(new URL('../lib/tcg/' + name + '.ts', import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}})
  vm.runInNewContext(outputText, { exports, require })
  return exports
}
const { calculateEmsEstimate: calculate } = exportsFor('ems-estimate', () => exportsFor('fees'))
const france = (quantity, date = '2027-01-31', packing = 500, extra = false) => calculate([{quantity, unitPrice: 7000}], 'France', '30500', date, packing, extra)

test('local dispatch adds exactly JPY 1,500 for each parcel, not each BOX', () => {
  for (const [quantity, boxes, postage] of [[1,[1],4150],[14,[14],15100],[15,[14,1],19250],[50,[14,14,14,8],55150]]) {
    const result = france(quantity)
    assert.equal(Array.from(result.detail, p => p.boxes).join(','), boxes.join(','))
    assert.equal(result.dispatch, 1500 * boxes.length)
    assert.equal(result.postage, postage)
    assert.equal(result.total, result.productValue + result.handling + postage + result.dispatch)
  }
})
test('postal rates and additional indemnity change on the effective date', () => {
  assert.equal(france(14, '2027-01-31', 500, true).coverageFee, 200)
  const after = france(14, '2027-02-01', 500, true)
  assert.equal(after.postage, 17600)
  assert.equal(after.coverageFee, 240)
  assert.equal(after.detail[0].grams, 5680)
  assert.equal(france(50).handling, 29000)
})
test('mixed values follow their parcels; foreign or missing postal areas cannot yield a total', () => {
  const lines = [{quantity: 12, unitPrice: 6900},{quantity: 3, unitPrice: 7200}]
  const run = (country, postal) => calculate(lines, country, postal, '2027-01-31', 500, true)
  assert.equal(run('France','30500').detail[0].value, 97200)
  assert.equal(run('France','97100').total, null)
  assert.equal(run('France','').total, null)
  assert.equal(run('Switzerland','1201').total, null)
  assert.equal(france(1, '2027-02-30'), null)
  assert.equal(france(0), null)
})
