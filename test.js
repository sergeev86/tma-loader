'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {parsePlan, calculate, exportMonth} = require('./rules.js');

const initialPlan = fs.readFileSync(__dirname + '/plan.csv', 'utf8').trim();
assert.ok(fs.readFileSync(__dirname + '/app.js', 'utf8').includes(initialPlan));
const plan = parsePlan(initialPlan);
const jan = plan.get('2027-01');
const feb = plan.get('2027-02');
assert.equal(plan.size, 2);
assert.equal(jan.length, 4);
for (const [month, rows, expected] of [['2027-01', jan, 20], ['2027-02', feb, 15]]) {
  const quantities = new Map([['NG-PECH-250', 3], ['BL-GS-700', 1]]);
  assert.equal(calculate(rows, quantities)[0].discount, 0);
  quantities.set('NG-IND-250', 1);
  assert.deepEqual(calculate(rows, quantities).map(r => r.discount), [expected, expected, 0, 0]);
  const restored = parsePlan(exportMonth(rows));
  assert.equal(restored.size, 1);
  assert.deepEqual(restored.get(month), rows);
}
assert.throws(() => exportMonth([...jan, ...feb]));
assert.throws(() => calculate(jan, new Map([['NG-PECH-250', 1.5]])));
assert.throws(() => parsePlan(fs.readFileSync(__dirname + '/error.csv', 'utf8')), /3[\s\S]*4[\s\S]*5/);
for (const change of [';4;101', ';0;20', ';4;19']) {
  assert.throws(() => parsePlan(initialPlan.replace(';4;20', change)));
}
console.log('OK: calendar, threshold, grouping, CSV validation and monthly export');
