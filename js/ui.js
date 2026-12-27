"use strict";

/* ============================================================
   ui.js - small interface pieces shared by several pages
   (toast messages, confirmation dialog, month picker, cards)
   ============================================================ */

// ---------- Toast message (disappears after 3 seconds) ----------
function showToast(message, kind) {
  const toast = el("div", {
    class: "toast " + (kind || "success"),
    role: kind === "error" ? "alert" : "status",
    text: message
  });
  document.getElementById("toastArea").append(toast);
  setTimeout(() => toast.remove(), 3200);
}

// ---------- Confirmation dialog ----------
// confirmAction({ title, message, confirmText, onConfirm })
// onConfirm is a function that runs only if the user clicks the confirm button.
const confirmDialog = document.getElementById("confirmDialog");
const confirmOkButton = document.getElementById("confirmOk");
let confirmCallback = null;

function confirmAction(options) {
  document.getElementById("confirmTitle").textContent = options.title;
  document.getElementById("confirmMessage").textContent = options.message;
  confirmOkButton.textContent = options.confirmText || "Confirm";
  confirmCallback = options.onConfirm;
  confirmDialog.showModal();
}

confirmOkButton.addEventListener("click", () => {
  const callback = confirmCallback;
  confirmCallback = null;
  confirmDialog.close();
  if (callback) callback();
});

document.getElementById("confirmCancel").addEventListener("click", () => {
  confirmCallback = null;
  confirmDialog.close();
});

// ---------- Month picker: [<] [select] [>] ----------
// There are two pickers in the HTML (Dashboard and Budget page).
// Both change the same store.ui.month, so they always stay in sync.
function initMonthPickers() {
  document.querySelectorAll(".month-picker").forEach(picker => {
    picker.querySelector("select").addEventListener("change", event => {
      store.setMonth(event.target.value);
    });

    // event delegation: one listener handles both arrow buttons
    picker.addEventListener("click", event => {
      const button = event.target.closest("button[data-step]");
      if (!button) return;
      store.setMonth(addMonths(store.ui.month, Number(button.dataset.step)));
    });
  });
}

function refreshMonthPickers() {
  const months = getMonthList();                 // oldest first
  const newestFirst = months.toReversed();

  document.querySelectorAll(".month-picker").forEach(picker => {
    const select = picker.querySelector("select");
    select.replaceChildren(...newestFirst.map(key => option(key, monthLabel(key))));
    select.value = store.ui.month;

    picker.querySelector('button[data-step="-1"]').disabled = store.ui.month <= months[0];
    picker.querySelector('button[data-step="1"]').disabled = store.ui.month >= months[months.length - 1];
  });
}

// ---------- Reusable builders ----------

// Summary card: label, big value and a small note
function buildStatCard(label, value, tone, note) {
  return el("article", { class: "stat-card " + tone },
    el("span", { class: "stat-label", text: label }),
    el("strong", { class: "stat-value", text: value }),
    note ? el("span", { class: "stat-note", text: note }) : null
  );
}

function buildEmpty(message) {
  return el("p", { class: "empty", text: message });
}

// "+₺120.00" / "-₺80.00"
function formatSigned(amount) {
  return (amount > 0 ? "+" : "") + formatMoney(amount);
}

// ▲ Income / ▼ Expense badge (the symbol means it is not only colour)
function buildTypeBadge(type) {
  return el("span", {
    class: "badge " + type,
    text: type === "income" ? "▲ Income" : "▼ Expense"
  });
}

// Category label with a coloured dot
function buildCategoryTag(transaction) {
  const dot = el("span", { class: "dot" });
  dot.style.background = transaction.type === "expense" ? CATEGORY_COLORS[transaction.category] : "var(--income)";
  return el("span", { class: "category-tag" }, dot, transaction.category);
}

// Budget state badge
function buildStatusBadge(level) {
  const texts = {
    ok: "✔ On track",
    warn: "⚠ Near limit",
    over: "✖ Over budget",
    none: "– No limit"
  };
  return el("span", { class: "status-badge " + level, text: texts[level] });
}

// Budget block: limit / spent / remaining numbers, progress bar and warning.
// Used on the Dashboard and on the Budget page.
function buildBudgetStatus(status, showSetLink) {
  if (status.level === "none") {
    return el("div", { class: "empty" },
      el("p", { text: "No spending limit is set for this month." }),
      showSetLink ? el("a", { class: "btn btn-primary", href: "#budget", text: "Set a limit" }) : null
    );
  }

  const numberBox = (label, value, tone) => el("div", { class: "budget-number " + (tone || "") },
    el("span", { text: label }),
    el("strong", { text: value })
  );

  const numbers = el("div", { class: "budget-numbers" },
    numberBox("Limit", formatMoney(status.limit)),
    numberBox("Spent", formatMoney(status.spent)),
    status.level === "over"
      ? numberBox("Over by", formatMoney(-status.remaining), "over")
      : numberBox("Remaining", formatMoney(status.remaining))
  );

  let message;
  if (status.level === "over") {
    message = el("p", { class: "alert alert-over", role: "alert",
      text: "✖ Budget exceeded! You are " + formatMoney(-status.remaining) + " over your limit." });
  } else if (status.level === "warn") {
    message = el("p", { class: "alert alert-warn",
      text: "⚠ Careful! You have already used " + formatPercent(status.percent) + " of your budget." });
  } else {
    message = el("p", { class: "alert alert-ok", text: "✔ You are within your budget." });
  }

  return el("div", {},
    numbers,
    buildProgressBar(status.percent, status.level),
    el("p", { class: "budget-percent", text: formatPercent(status.percent) + " of the limit used" }),
    message
  );
}
