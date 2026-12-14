# Freelance Rate Calculator

A small, dependency-free web app that works out what you need to charge as a freelancer. Enter the income you want to take home, your expenses, tax rate, any platform fee and how many hours you can actually bill, and it works backwards to an hourly rate, a day rate and a monthly invoicing target. It can also turn the rate into a fixed-price quote with a buffer. It is aimed at freelancers and small agencies setting or checking their prices, especially anyone who has picked a number by looking at what others charge. Everything runs in the browser; nothing is sent anywhere.

## Screenshot

![Screenshot](docs/screenshot.jpg)

## Features

- Enter amounts per year or per month
- Accounts for tax, business expenses and marketplace or payment fees
- Results: hourly rate, day rate, week rate, monthly invoicing target and billable hours a year
- Breakdown of where a year of invoices goes (take-home, tax, expenses, fees)
- Optional project quote: estimated hours × your rate, plus a buffer for revisions and scope creep
- Currency selector (USD, GBP, EUR, PKR, INR, AUD, CAD) using `Intl.NumberFormat`
- Settings saved in your browser (localStorage), a Reset button, and Copy summary to clipboard
- Responsive down to 375px, keyboard accessible, no frameworks, no build step

## How to use

Open `index.html` directly in a browser. That's it.

If you prefer serving it locally (for example so the clipboard API is available in every browser), run:

```bash
npx serve .
```

and open the URL it prints.

## How the rate is worked out: a worked example

Using the defaults: 60,000 take-home a year, 3,000 in expenses, 20% tax, a 10% platform fee, 25 billable hours a week and 46 working weeks.

1. **Gross up for tax.** 60,000 ÷ (1 − 0.20) = 75,000 profit before tax (15,000 of it is tax)
2. **Add expenses.** 75,000 + 3,000 = 78,000 you need to actually receive
3. **Gross up for the platform fee.** 78,000 ÷ (1 − 0.10) = 86,667 you need to invoice (8,667 goes in fees)
4. **Divide by billable hours.** 25 × 46 = 1,150 hours, so 86,667 ÷ 1,150 = **75.36 an hour**

A 40-hour project at that rate is 3,014. With a 15% buffer the quote is **3,467**.

Fees and tax are taken off what you earn, not added on top, which is why the calculator divides rather than multiplies. A 10% fee on 78,000 would leave you short; you need to invoice 86,667 to keep 78,000.

**Billable hours are the number that matters most.** Sales calls, proposals, admin and invoicing are real work but nobody pays for them by the hour. Most freelancers bill far fewer than 40 hours a week, so be honest here.

## Run tests

Requires Node.js 20 or newer. There are no dependencies to install.

```bash
npm test
```

Tests use Node's built-in `node:test` runner and cover tax, expenses and fees on their own and combined, monthly vs yearly input, the project quote, the default and zero-hour cases for the day rate, and rejection of negative, out-of-range or invalid input.

## Project structure

```
.
├── index.html          Page markup
├── styles.css          Styles
├── app.js              UI wiring, localStorage, clipboard
├── rate.js             Pure calculation logic (no DOM)
├── tests/
│   └── rate.test.mjs   Unit tests
├── docs/
│   └── screenshot.jpg  Screenshot used in this README
├── package.json
├── LICENSE
└── README.md
```

`rate.js` is a plain script that registers `globalThis.Rate`. That lets the page load it with a normal `<script>` tag (so it works from `file://`, where ES modules are blocked) while the tests load the same file with `import`.

## License

MIT © 2026 Socialist Fox. See [LICENSE](LICENSE).
