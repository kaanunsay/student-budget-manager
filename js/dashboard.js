"use strict";

/* ============================================================
   dashboard.js - the Dashboard page (selected month)
   renderDashboard() rebuilds all components from the store data.
   ============================================================ */

const dashSummary = document.getElementById("dashSummary");
const dashBudget = document.getElementById("dashBudget");
const dashCategories = document.getElementById("dashCategories");
const dashTrend = document.getElementById("dashTrend");
const dashRecent = document.getElementById("dashRecent");

function renderDashboard() {
  const month = store.ui.month;
  const allTransactions = store.data.transactions;
  const monthList = getMonthTransactions(allTransactions, month);
  const totals = summarize(monthList);

  // 1) total income, total expenses and net balance
  const incomeCount = monthList.filter(t => t.type === "income").length;
  const expenseCount = monthList.length - incomeCount;
  dashSummary.replaceChildren(
    buildStatCard("Total income", formatMoney(totals.income), "income", plural(incomeCount, "transaction")),
    buildStatCard("Total expenses", formatMoney(totals.expense), "expense", plural(expenseCount, "transaction")),
    buildStatCard("Net balance", formatSigned(totals.balance), totals.balance >= 0 ? "income" : "expense", "Income - Expenses")
  );

  // 2) monthly budget
  const status = getBudgetStatus(totals.expense, store.data.budgets[month]);
  dashBudget.replaceChildren(buildBudgetStatus(status, true));

  // 3) expenses by category (amount and percentage)
  const categories = groupExpensesByCategory(monthList);
  dashCategories.replaceChildren(buildCategorySection(categories, totals.expense));

  // 4) last 6 months (this month and the 5 months before it)
  const trend = monthRange(addMonths(month, -5), month).map(key => ({
    key: key,
    label: MONTH_SHORT[Number(key.slice(5)) - 1],
    fullLabel: monthLabel(key),
    ...summarize(getMonthTransactions(allTransactions, key))
  }));
  dashTrend.replaceChildren(buildBarChart(trend));

  // 5) the 5 newest transactions of the month
  const recent = sortTransactions(monthList, { field: "date", dir: "desc" }).slice(0, 5);
  dashRecent.replaceChildren(buildRecentList(recent));
}

function buildRecentList(list) {
  if (list.length === 0) {
    return buildEmpty("No transactions in this month yet.");
  }

  const ul = el("ul", { class: "recent-list" });
  list.forEach(t => {
    const sign = t.type === "income" ? "+" : "-";
    ul.append(el("li", {},
      el("div", { class: "recent-info" },
        el("strong", { text: t.description }),
        el("span", { class: "muted", text: formatDate(t.date) + " · " + t.category })
      ),
      el("span", { class: "amount " + t.type, text: sign + formatMoney(t.amount) })
    ));
  });
  return ul;
}
