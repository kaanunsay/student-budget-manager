"use strict";

/* ============================================================
   reports.js - Annual Report page (selected year)
   ============================================================ */

const reportYear = document.getElementById("reportYear");
const reportSummary = document.getElementById("reportSummary");
const reportChart = document.getElementById("reportChart");
const reportBody = document.getElementById("reportBody");
const reportFoot = document.getElementById("reportFoot");
const reportCategories = document.getElementById("reportCategories");

function initReports() {
  reportYear.addEventListener("change", () => store.setYear(reportYear.value));
}

function renderReports() {
  const year = store.ui.year;
  const yearList = store.data.transactions.filter(t => t.date.startsWith(year + "-"));
  const report = buildYearReport(store.data.transactions, year);

  // year select box
  reportYear.replaceChildren(...getYearList().map(y => option(String(y), String(y))));
  reportYear.value = String(year);

  // 1) summary cards
  const highest = report.highest;
  reportSummary.replaceChildren(
    buildStatCard("Total income", formatMoney(report.total.income), "income", year),
    buildStatCard("Total expenses", formatMoney(report.total.expense), "expense", year),
    buildStatCard("Net balance", formatSigned(report.total.balance), report.total.balance >= 0 ? "income" : "expense", "Income - Expenses"),
    buildStatCard("Average monthly expenses", formatMoney(report.average), "neutral",
      "over " + plural(report.activeMonths, "month") + " with data"),
    buildStatCard("Highest expense month", highest ? highest.fullLabel : "-", "neutral",
      highest ? formatMoney(highest.expense) : "No expenses yet")
  );

  // 2) chart: income and expenses of every month
  reportChart.replaceChildren(buildBarChart(report.months));

  // 3) table: income, expenses and net balance per month + yearly totals
  reportBody.replaceChildren(...report.months.map(m => {
    const isHighest = highest !== null && m.key === highest.key;
    return el("tr", { class: isHighest ? "highlight-row" : "" },
      el("td", {}, m.fullLabel, isHighest ? el("span", { class: "tag-highest", text: "highest expenses" }) : null),
      el("td", { class: "num amount income", text: formatMoney(m.income) }),
      el("td", { class: "num amount expense", text: formatMoney(m.expense) }),
      el("td", { class: "num amount " + (m.balance >= 0 ? "income" : "expense"), text: formatSigned(m.balance) })
    );
  }));

  reportFoot.replaceChildren(
    el("tr", {},
      el("th", { text: "Total " + year }),
      el("th", { class: "num amount income", text: formatMoney(report.total.income) }),
      el("th", { class: "num amount expense", text: formatMoney(report.total.expense) }),
      el("th", { class: "num amount " + (report.total.balance >= 0 ? "income" : "expense"), text: formatSigned(report.total.balance) })
    ),
    el("tr", { class: "avg-row" },
      el("td", { text: "Monthly average" }),
      el("td", { class: "num", text: formatMoney(report.activeMonths ? round2(report.total.income / report.activeMonths) : 0) }),
      el("td", { class: "num", text: formatMoney(report.average) }),
      el("td", { class: "num", text: formatSigned(report.activeMonths ? round2(report.total.balance / report.activeMonths) : 0) })
    )
  );

  // 4) annual expense distribution by category
  const categories = groupExpensesByCategory(yearList);
  reportCategories.replaceChildren(buildCategorySection(categories, report.total.expense));
}
