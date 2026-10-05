// UI wiring: reads the form, calls Rate.calculateRate, renders results,
// and remembers inputs in localStorage.
(function () {
  'use strict';

  const STORAGE_KEY = 'freelance-rate-calculator:v1';
  const DEFAULTS = {
    currency: 'USD', period: 'year', takeHome: '60000', expenses: '3000', taxRate: '20', feeRate: '10',
    hoursPerWeek: '25', weeksPerYear: '46', hoursPerDay: '8', quoteHours: '', quoteBuffer: '15',
  };
  const FIELDS = Object.keys(DEFAULTS).filter((k) => k !== 'period');

  const $ = (id) => document.getElementById(id);
  let lastSummary = '';

  function load() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
  }

  function save(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  }

  function readForm() {
    const state = {};
    FIELDS.forEach((k) => { state[k] = $(k).value; });
    state.period = document.querySelector('input[name="period"]:checked').value;
    return state;
  }

  function writeForm(state) {
    FIELDS.forEach((k) => { $(k).value = state[k]; });
    const radio = document.querySelector(`input[name="period"][value="${state.period}"]`);
    if (radio) radio.checked = true;
  }

  function money(n, currency) {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: n < 1000 ? 2 : 0 }).format(n);
  }

  function render() {
    const state = readForm();
    save(state);
    const fmt = (n) => money(n, state.currency);
    try {
      const r = Rate.calculateRate(state);
      $('error').hidden = true;
      $('output').hidden = false;
      $('hourly').textContent = fmt(r.hourly);
      $('daily').textContent = fmt(r.daily);
      $('weekly').textContent = fmt(r.weekly);
      $('monthly').textContent = fmt(r.monthlyInvoiced);
      $('hours').textContent = r.billableHours.toLocaleString();
      Object.entries(r.breakdown).forEach(([k, v]) => { $(`b-${k}`).textContent = fmt(v); });

      const lines = [
        `Hourly rate: ${fmt(r.hourly)}`, `Day rate: ${fmt(r.daily)}`, `Invoice per month: ${fmt(r.monthlyInvoiced)}`,
        `Billable hours a year: ${r.billableHours.toLocaleString()}`,
      ];

      const hasQuote = Number(state.quoteHours) > 0;
      $('quote-result').hidden = !hasQuote;
      if (hasQuote) {
        const q = Rate.quoteProject({ hours: state.quoteHours, hourly: r.hourly, bufferPercent: state.quoteBuffer });
        $('q-base').textContent = fmt(q.base);
        $('q-buffer').textContent = fmt(q.buffer);
        $('q-total').textContent = fmt(q.total);
        lines.push(`Project quote (${state.quoteHours} h + ${state.quoteBuffer || 0}% buffer): ${fmt(q.total)}`);
      }
      lastSummary = lines.join('\n');
    } catch (err) {
      $('error').textContent = err.message;
      $('error').hidden = false;
      $('output').hidden = true;
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(lastSummary);
      $('copy-status').textContent = 'Copied.';
    } catch {
      $('copy-status').textContent = 'Could not copy. Select the numbers and copy them manually.';
    }
  }

  writeForm(load());
  $('calc-form').addEventListener('input', render);
  $('calc-form').addEventListener('submit', (e) => e.preventDefault());
  $('reset').addEventListener('click', () => { writeForm(DEFAULTS); render(); });
  $('copy').addEventListener('click', copySummary);
  render();
})();
