"use strict";

/* ============================================================
   budget.js - Monthly Budget page
   - set / remove the spending limit of the selected month
   - show spent, remaining and a progress bar (with a warning)
   - table with the budget of all 12 months of the selected year
   ============================================================ */

const budgetTitle = document.getElementById("budgetTitle");
const budgetForm = document.getElementById("budgetForm");
const budgetLimit = document.getElementById("budgetLimit");
const budgetError = document.getElementById("budgetError");
const removeBudgetBtn = document.getElementById("removeBudgetBtn");
const budgetStatusBox = document.getElementById("budgetStatus");
const budgetYearTitle = document.getElementById("budgetYearTitle");
const budgetYearBody = document.getElementById("budgetYearBody");

function initBudget() {
  // Save limit
  budgetForm.addEventListener("submit", event => {
    event.preventDefault();

    const message = validateBudgetLimit(budgetLimit.value);
    budgetError.textContent = message;
    budgetLimit.classList.toggle("invalid", message !== "");
    if (message !== "") return;

    store.setBudget(store.ui.month, Number(budgetLimit.value));
    showToast("Budget saved for " + monthLabel(store.ui.month) + ".");
  });

  // Remove limit (asks first)
  removeBudgetBtn.addEventListener("click", () => {
    const month = store.ui.month;
    confirmAction({
      title: "Remove spending limit?",
      message: "The limit of " + monthLabel(month) + " will be removed.",
      confirmText: "Remove",
      onConfirm: () => {
        store.removeBudget(month);
        showToast("Limit removed.");
      }
    });
  });

  // Click on a month name in the table selects that month
  budgetYearBody.addEventListener("click", event => {
    const button = event.target.closest("button[data-month]");
    if (button) store.setMonth(button.dataset.month);
  });
}

function renderBudget() {
  const month = store.ui.month;
  const limit = store.data.budgets[month];            // undefined when there is no limit
  const monthList = getMonthTransactions(store.data.transactions, month);
  const status = getBudgetStatus(summarize(monthList).expense, limit);

  // form
  budgetTitle.textContent = "Spending limit for " + monthLabel(month);
  budgetLimit.value = limit ? limit : "";
  budgetLimit.classList.remove("invalid");
  budgetError.textContent = "";
  removeBudgetBtn.disabled = !limit;

  // spent / remaining / progress bar / warning
  budgetStatusBox.replaceChildren(buildBudgetStatus(status, false));

  // 12-month overview of the selected month's year
  const year = month.slice(0, 4);
  budgetYearTitle.textContent = "Budget overview " + year;
  const rows = [];
  for (let m = 1; m <= 12; m++) {
    rows.push(buildBudgetRow(year + "-" + pad2(m), month));
  }
  budgetYearBody.replaceChildren(...rows);
}

function buildBudgetRow(key, selectedMonth) {
  const monthLimit = store.data.budgets[key];
  const spent = summarize(getMonthTransactions(store.data.transactions, key)).expense;
  const status = getBudgetStatus(spent, monthLimit);

  const monthButton = el("button", { type: "button", class: "link-button", "data-month": key, text: monthLabel(key) });

  let usageCell;
  if (status.level === "none") {
    usageCell = el("td", { "data-label": "Usage", class: "muted", text: "-" });
  } else {
    usageCell = el("td", { "data-label": "Usage", class: "usage-cell" },
      buildProgressBar(status.percent, status.level),
      el("span", { text: Math.round(status.percent) + "%" })
    );
  }

  return el("tr", { class: key === selectedMonth ? "selected-row" : "" },
    el("td", {}, monthButton),
    el("td", { class: "num", text: monthLimit ? formatMoney(monthLimit) : "-" }),
    el("td", { class: "num", text: formatMoney(spent) }),
    el("td", { class: "num " + (status.level === "over" ? "negative" : ""),
      text: monthLimit ? formatMoney(status.remaining) : "-" }),
    usageCell,
    el("td", {}, buildStatusBadge(status.level))
  );
}
