import test from 'node:test';
import assert from 'node:assert/strict';

// rate.js is a classic script that registers itself on globalThis.
await import('../rate.js');
const { calculateRate, quoteProject } = globalThis.Rate;

const base = { takeHome: 48000, expenses: 0, taxRate: 0, feeRate: 0, hoursPerWeek: 25, weeksPerYear: 48 };

test('no tax, fees or expenses: take-home divided by billable hours', () => {
  const r = calculateRate(base);
  assert.equal(r.billableHours, 1200);
  assert.equal(r.hourly, 40);
  assert.equal(r.daily, 320);
  assert.equal(r.monthlyInvoiced, 4000);
});

test('expenses are added before the rate is worked out', () => {
  const r = calculateRate({ ...base, expenses: 12000 });
  assert.equal(r.hourly, 50);
});

test('tax grosses up the take-home amount', () => {
  const r = calculateRate({ ...base, taxRate: 20 });
  // 48,000 / 0.8 = 60,000
  assert.equal(r.breakdown.tax, 12000);
  assert.equal(r.hourly, 50);
});

test('platform fee grosses up what you invoice', () => {
  const r = calculateRate({ ...base, feeRate: 20 });
  // 48,000 / 0.8 = 60,000 invoiced, 12,000 in fees
  assert.equal(r.breakdown.fees, 12000);
  assert.equal(r.breakdown.invoiced, 60000);
  assert.equal(r.hourly, 50);
});

test('monthly figures are annualised', () => {
  const r = calculateRate({ ...base, takeHome: 4000, expenses: 1000, period: 'month' });
  assert.equal(r.breakdown.takeHome, 48000);
  assert.equal(r.breakdown.expenses, 12000);
  assert.equal(r.hourly, 50);
});

test('everything combined', () => {
  const r = calculateRate({ takeHome: 60000, expenses: 6000, taxRate: 25, feeRate: 10, hoursPerWeek: 30, weeksPerYear: 46, hoursPerDay: 6 });
  // 60,000 / 0.75 = 80,000; + 6,000 = 86,000; / 0.9 = 95,555.56; / 1,380 h
  assert.equal(r.breakdown.invoiced, 95555.56);
  assert.equal(r.hourly, 69.24);
  assert.equal(r.daily, 415.46);
});

test('rejects zero billable hours', () => {
  assert.throws(() => calculateRate({ ...base, hoursPerWeek: 0 }), /more than zero/);
});

test('hours in a working day: blank falls back to 8, zero is rejected', () => {
  assert.equal(calculateRate({ ...base, hoursPerDay: '' }).daily, 320);
  assert.equal(calculateRate({ ...base, hoursPerDay: 6 }).daily, 240);
  assert.throws(() => calculateRate({ ...base, hoursPerDay: 0 }), /Hours in a working day must be more than zero/);
  assert.throws(() => calculateRate({ ...base, hoursPerDay: '0' }), /Hours in a working day must be more than zero/);
});

test('rejects negative and out-of-range input', () => {
  assert.throws(() => calculateRate({ ...base, takeHome: -1 }), /cannot be negative/);
  assert.throws(() => calculateRate({ ...base, taxRate: 100 }), /cannot be more than/);
  assert.throws(() => calculateRate({ ...base, weeksPerYear: 53 }), /cannot be more than/);
  assert.throws(() => calculateRate({ ...base, feeRate: 'abc' }), /must be a number/);
});

test('project quote with buffer', () => {
  assert.deepEqual(quoteProject({ hours: 40, hourly: 50, bufferPercent: 15 }), { base: 2000, buffer: 300, total: 2300 });
  assert.deepEqual(quoteProject({ hours: 10, hourly: 50, bufferPercent: '' }), { base: 500, buffer: 0, total: 500 });
});
