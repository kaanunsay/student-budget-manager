"use strict";

/* ============================================================
   data.js - Data page: export, import (with validation and
   confirmation), load sample data and delete everything
   ============================================================ */

const storageInfo = document.getElementById("storageInfo");
const exportBtn = document.getElementById("exportBtn");
const importFile = document.getElementById("importFile");
const importMessage = document.getElementById("importMessage");
const sampleBtn = document.getElementById("sampleBtn");
const clearBtn = document.getElementById("clearBtn");

function initData() {
  exportBtn.addEventListener("click", exportData);

  // The user chooses a file -> read it as text -> validate -> ask -> replace
  importFile.addEventListener("change", () => {
    const file = importFile.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.addEventListener("load", () => handleImportText(reader.result));
    reader.addEventListener("error", () => showImportErrors(["The file could not be read."]));
    reader.readAsText(file);
  });

  sampleBtn.addEventListener("click", () => {
    confirmAction({
      title: "Load sample data?",
      message: "All your current data will be replaced by the demo data (every month of 2025 and 2026).",
      confirmText: "Replace data",
      onConfirm: () => {
        store.loadSampleData();
        showToast("Sample data loaded.");
      }
    });
  });

  clearBtn.addEventListener("click", () => {
    confirmAction({
      title: "Delete all data?",
      message: "All transactions and budgets will be permanently deleted. Export your data first if you want a backup.",
      confirmText: "Delete everything",
      onConfirm: () => {
        store.clearAll();
        showToast("All data deleted.");
      }
    });
  });
}

function renderData() {
  const budgetCount = Object.keys(store.data.budgets).length;
  storageInfo.textContent = "Currently stored: " + plural(store.data.transactions.length, "transaction") +
    " and " + plural(budgetCount, "monthly budget") + ".";
}

// ---------- Export ----------
function exportData() {
  const payload = {
    app: APP_NAME,
    version: 1,
    exportedAt: new Date().toISOString(),
    transactions: store.data.transactions,
    budgets: store.data.budgets
  };

  // JSON text -> Blob (a file in memory) -> temporary link -> click it to download
  const text = JSON.stringify(payload, null, 2);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = el("a", { href: url, download: "student-budget-data-" + todayString() + ".json" });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showToast("Data exported (" + plural(store.data.transactions.length, "transaction") + ").");
}

// ---------- Import ----------
function handleImportText(text) {
  importFile.value = "";                 // so the same file can be chosen again

  let json;
  try {
    json = JSON.parse(text);
  } catch (error) {
    showImportErrors(["The file is not valid JSON."]);
    return;
  }

  const result = validateImportedData(json);
  if (!result.ok) {
    showImportErrors(result.errors);
    return;
  }

  importMessage.classList.add("hidden");
  const incoming = result.data;

  // the data is valid, but nothing is replaced until the user confirms
  confirmAction({
    title: "Replace existing data?",
    message: "The file contains " + plural(incoming.transactions.length, "transaction") + " and " +
      plural(Object.keys(incoming.budgets).length, "budget") + ".\n\n" +
      "Your current data (" + plural(store.data.transactions.length, "transaction") + ") will be replaced. This cannot be undone.",
    confirmText: "Import and replace",
    onConfirm: () => {
      store.replaceAll(incoming);
      showToast("Data imported successfully.");
    }
  });
}

function showImportErrors(errors) {
  const maxShown = 6;
  const items = errors.slice(0, maxShown).map(message => el("li", { text: message }));
  if (errors.length > maxShown) {
    items.push(el("li", { text: "... and " + (errors.length - maxShown) + " more problems." }));
  }

  importMessage.replaceChildren(
    el("strong", { text: "Import failed. Your current data was not changed." }),
    el("ul", {}, ...items)
  );
  importMessage.classList.remove("hidden");
}
