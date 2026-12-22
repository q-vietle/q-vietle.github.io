// Checks the Dallas calculator against the Python model in dallas-apartment-investment.
// Run from the root of the site: node tools/check_calculator.cjs
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const html = fs.readFileSync('projects/dallas-underwriting/index.html', 'utf8');
const base = Object.fromEntries([...html.matchAll(/name="(\w+)" type="number"[^>]*value="([\d.]+)"/g)].map(m => [m[1], +m[2]]));
const value = vm.runInNewContext(html.split('<script>')[1].split('</script>')[0] + ';valueDeal');
const v = value(base);
console.log(base, 'price ceiling', Math.round(v.max), 'loan payments', Math.round(v.ds), 'first-year income', v.rows[0].noi);
assert.equal(v.rows[0].noi, 2165760);
assert.ok(Math.abs(v.ds - 1774564.39) < 0.01);
assert.ok(Math.abs(value({ ...base, price: v.ceiling }).net) < 0.01);          // the ceiling price earns exactly the target
for (const [key, delta] of Object.entries({ rent: -100, occ: -5, cap: .5, expenses: 5, hurdle: 2 }))
  assert.ok(value({ ...base, [key]: base[key] + delta }).max < v.max, key);    // worse terms lower the price
console.log('ok');
