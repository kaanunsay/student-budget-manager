# Student Budget Manager

CTIS 255 Term Project – a small budget manager for students, written with HTML, CSS and vanilla JavaScript only (no framework, no library, no backend).

## How to run

Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari 16+). Nothing has to be installed.
The first time the app opens it loads demo data (every month of 2025 and 2026). Everything you change is saved in `localStorage` automatically.

## Features

| Requirement | Where to look |
|---|---|
| A. Add / edit / delete, validation | Transactions page – `js/transactions.js`, `js/validation.js` |
| B. History: filter, sort, search | Transactions page – `filterTransactions()` / `sortTransactions()` in `js/calc.js` |
| C. Dashboard | `js/dashboard.js`, `js/charts.js` |
| D. Monthly budget | Budget page – `js/budget.js`, `getBudgetStatus()` in `js/calc.js` |
| E. Annual report | `js/reports.js`, `buildYearReport()` in `js/calc.js` |
| F. localStorage, import / export | `js/store.js`, `js/data.js`, `validateImportedData()` in `js/validation.js` |

## Project structure

```
index.html          page skeleton: forms, filters, tables, dialogs (static HTML)
css/style.css       all styles + media queries
js/config.js        constants (categories, colours, limits)
js/utils.js         helpers: el() for DOM, money and date formatting
js/validation.js    form validation and import validation
js/calc.js          calculations (no DOM code)
js/sampleData.js    demo data generator (2025-2026)
js/store.js         the data + localStorage + "listeners"
js/charts.js        charts made of div elements and CSS
js/ui.js            shared pieces: toast, confirm dialog, month picker, cards
js/dashboard.js  js/transactions.js  js/budget.js  js/reports.js  js/data.js   one file per page
js/app.js           start-up, page switching, renderAll()
```

The scripts are loaded in the order shown in `index.html`; each file uses the ones above it.

## How the data flows

```
user action (click, submit ...)
   -> store method (addTransaction, setBudget, replaceAll ...)
      -> data changes -> saved to localStorage
      -> store.notify() -> renderAll()
         -> every page is rebuilt from the new data with the DOM API
```

Because every change goes through the store, all components (cards, charts, tables, budget bars) always show the same, current data.

## Assumptions

- Currency is Turkish Lira (₺). Dates are stored as `YYYY-MM-DD` text.
- Amount: greater than 0, at most 10,000,000, at most 2 decimals. Description: 2–60 characters. Year: 2000–2100.
- Categories are predefined; a category must match the type (income / expense).
- Budget warning: "near limit" from 80 % of the limit, "over budget" above 100 %.
- Average monthly expenses = total expenses / number of months that have at least one transaction.
- Importing a file replaces all current data, after validation and an explicit confirmation.
