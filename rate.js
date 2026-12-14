// Pure rate maths, shared by the browser and the tests.
// Written as a plain script that attaches to globalThis (no import/export) so it
// loads via a classic <script> tag on file:// and can still be imported by Node.
(function (root) {
  'use strict';

  // Round at the edges so floating-point noise never reaches the UI.
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  function isBlank(value) {
    return value === null || value === undefined || String(value).trim() === '';
  }

  function toNumber(value, label, { max } = {}) {
    const n = isBlank(value) ? 0 : Number(value);
    if (!Number.isFinite(n)) throw new RangeError(`${label} must be a number`);
    if (n < 0) throw new RangeError(`${label} cannot be negative`);
    if (max !== undefined && n > max) throw new RangeError(`${label} cannot be more than ${max}`);
    return n;
  }

  // Works backwards from the income you want to keep to the rate you need to bill.
  //   take-home → (÷ (1 − tax)) pre-tax profit → (+ expenses) revenue you must receive
  //   → (÷ (1 − platform fee)) amount you must invoice → (÷ billable hours) hourly rate
  function calculateRate(input) {
    const takeHome = toNumber(input.takeHome, 'Take-home income');
    const expenses = toNumber(input.expenses, 'Business expenses');
    const taxRate = toNumber(input.taxRate, 'Tax rate', { max: 99 });
    const feeRate = toNumber(input.feeRate, 'Platform fee', { max: 99 });
    const hoursPerWeek = toNumber(input.hoursPerWeek, 'Billable hours per week', { max: 168 });
    const weeksPerYear = toNumber(input.weeksPerYear, 'Working weeks per year', { max: 52 });
    const hoursPerDay = isBlank(input.hoursPerDay) ? 8 : toNumber(input.hoursPerDay, 'Hours per day', { max: 24 });
    const period = input.period === 'month' ? 'month' : 'year';
    const perYear = period === 'month' ? 12 : 1;

    const annualTakeHome = takeHome * perYear;
    const annualExpenses = expenses * perYear;
    const billableHours = hoursPerWeek * weeksPerYear;
    if (billableHours <= 0) throw new RangeError('Billable hours must be more than zero');
    // A blank day length falls back to 8, but an explicit 0 would quietly show a day rate of 0.
    if (hoursPerDay <= 0) throw new RangeError('Hours in a working day must be more than zero');

    const preTaxProfit = annualTakeHome / (1 - taxRate / 100);
    const tax = preTaxProfit - annualTakeHome;
    const received = preTaxProfit + annualExpenses;
    const invoiced = received / (1 - feeRate / 100);
    const fees = invoiced - received;
    const hourly = invoiced / billableHours;

    return {
      hourly: round2(hourly),
      daily: round2(hourly * hoursPerDay),
      weekly: round2(hourly * hoursPerWeek),
      monthlyInvoiced: round2(invoiced / 12),
      billableHours: round2(billableHours),
      breakdown: {
        takeHome: round2(annualTakeHome),
        tax: round2(tax),
        expenses: round2(annualExpenses),
        fees: round2(fees),
        invoiced: round2(invoiced),
      },
    };
  }

  // Quote for a fixed-price project at a given hourly rate, with an optional buffer
  // for scope creep, revisions and calls that never show up on a timesheet.
  function quoteProject({ hours, hourly, bufferPercent }) {
    const h = toNumber(hours, 'Estimated hours');
    const r = toNumber(hourly, 'Hourly rate');
    const b = toNumber(bufferPercent, 'Buffer', { max: 500 });
    const base = h * r;
    return { base: round2(base), buffer: round2(base * b / 100), total: round2(base * (1 + b / 100)) };
  }

  root.Rate = { calculateRate, quoteProject };
})(typeof globalThis !== 'undefined' ? globalThis : this);
