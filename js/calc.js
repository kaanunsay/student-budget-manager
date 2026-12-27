"use strict";

/* ============================================================
   calc.js - all calculations (no DOM code here)
   Every function receives data and returns a result,
   so they are easy to test and to explain.
   ============================================================ */

// ---------- Basic helpers ----------

// transactions whose date starts with "2026-03"
function getMonthTransactions(list, monthKey) {
  return list.filter(t => t.date.startsWith(monthKey));
}

// total income, total expense and net balance of a list
function summarize(list) {
  let income = 0;
  let expense = 0;
  list.forEach(t => {
    if (t.type === "income") {
      income += t.amount;
    } else {
      expense += t.amount;
    }
  });
  income = round2(income);
  expense = round2(expense);
  return { income: income, expense: expense, balance: round2(income - expense) };
}

// Expenses grouped by category, biggest first:
//   [ { category: "Food", amount: 4200, percent: 31.2, color: "#257de0" }, ... ]
function groupExpensesByCategory(list) {
  const totals = {};
  list.filter(t => t.type === "expense").forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });

  const grandTotal = Object.values(totals).reduce((sum, value) => sum + value, 0);

  return Object.keys(totals)
    .map(category => ({
      category: category,
      amount: round2(totals[category]),
      percent: grandTotal > 0 ? (totals[category] / grandTotal) * 100 : 0,
      color: CATEGORY_COLORS[category]
    }))
    .sort((a, b) => b.amount - a.amount);
}

// ---------- Budget ----------

// level: "none" (no limit set) | "ok" | "warn" (>= 80 %) | "over" (> 100 %)
function getBudgetStatus(spent, limit) {
  if (!limit) {
    return { level: "none", limit: 0, spent: spent, remaining: 0, percent: 0 };
  }
  const percent = (spent / limit) * 100;
  let level = "ok";
  if (spent > limit) {
    level = "over";
  } else if (percent >= WARNING_PERCENT) {
    level = "warn";
  }
  return { level: level, limit: limit, spent: spent, remaining: round2(limit - spent), percent: percent };
}

// ---------- Annual report ----------
function buildYearReport(list, year) {
  const months = [];

  for (let m = 1; m <= 12; m++) {
    const key = year + "-" + pad2(m);
    const monthList = getMonthTransactions(list, key);
    months.push({
      key: key,
      label: MONTH_SHORT[m - 1],
      fullLabel: monthLabel(key),
      count: monthList.length,
      ...summarize(monthList)          // income, expense, balance
    });
  }

  const total = summarize(list.filter(t => t.date.startsWith(year + "-")));

  // average = total expenses / number of months that have transactions
  const activeMonths = months.filter(m => m.count > 0).length;
  const average = activeMonths > 0 ? round2(total.expense / activeMonths) : 0;

  // month with the highest expenses
  let highest = null;
  months.forEach(m => {
    if (m.expense > 0 && (highest === null || m.expense > highest.expense)) {
      highest = m;
    }
  });

  return { months: months, total: total, average: average, activeMonths: activeMonths, highest: highest };
}

// ---------- Filtering and sorting (Transactions page) ----------
function filterTransactions(list, filters) {
  const query = filters.search.trim().toLowerCase();

  return list.filter(t => {
    if (filters.type !== "all" && t.type !== filters.type) return false;
    if (filters.category !== "all" && t.category !== filters.category) return false;
    if (filters.month !== "all" && !t.date.startsWith(filters.month)) return false;
    if (query !== "" && !t.description.toLowerCase().includes(query)) return false;
    return true;
  });
}

// sort = { field: "date" | "amount", dir: "asc" | "desc" }
function sortTransactions(list, sort) {
  const direction = sort.dir === "asc" ? 1 : -1;

  // toSorted() returns a new array, the original list is not changed
  return list.toSorted((a, b) => {
    let difference;
    if (sort.field === "amount") {
      difference = a.amount - b.amount;
    } else {
      difference = a.date.localeCompare(b.date);
    }
    if (difference === 0) {
      difference = a.id.localeCompare(b.id);     // stable order for equal values
    }
    return difference * direction;
  });
}

// ---------- Month / year lists for the select boxes ----------

// Every month from the first to the last month that has data
// (plus the current month and the selected month), oldest first.
function getMonthList() {
  const keys = store.data.transactions.map(t => t.date.slice(0, 7))
    .concat(Object.keys(store.data.budgets))
    .concat([currentMonthKey(), store.ui.month])
    .filter(key => key !== "")
    .sort();
  return monthRange(keys[0], keys[keys.length - 1]);
}

// Years that have data (plus the current and the selected year), newest first.
function getYearList() {
  const years = store.data.transactions.map(t => Number(t.date.slice(0, 4)));
  years.push(Number(currentMonthKey().slice(0, 4)), store.ui.year);
  return years
    .filter((year, index) => years.indexOf(year) === index)    // remove duplicates
    .sort((a, b) => b - a);
}
