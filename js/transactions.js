"use strict";

/* ============================================================
   transactions.js - Transactions page
   - filter / search / sort the table
   - add, edit and delete with a form dialog and validation
   ============================================================ */

// ----- elements of the page -----
const addTxBtn = document.getElementById("addTxBtn");
const filterSearch = document.getElementById("filterSearch");
const filterType = document.getElementById("filterType");
const filterCategory = document.getElementById("filterCategory");
const filterMonth = document.getElementById("filterMonth");
const sortSelect = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const txSummary = document.getElementById("txSummary");
const txBody = document.getElementById("txBody");
const txEmpty = document.getElementById("txEmpty");
const txMoreBtn = document.getElementById("txMoreBtn");

// ----- elements of the add/edit dialog -----
const txDialog = document.getElementById("txDialog");
const txForm = document.getElementById("txForm");
const txDialogTitle = document.getElementById("txDialogTitle");

// ----- current state of the page -----
const filters = { search: "", type: "all", category: "all", month: "all" };
const sortState = { field: "date", dir: "desc" };
let visibleCount = PAGE_SIZE;       // how many rows are shown ("Show more" adds more)
let editingId = null;               // id of the transaction being edited (null = adding)

// ============================================================
//  Setup (runs once)
// ============================================================
function initTransactions() {
  fillCategoryFilter();

  // --- filters: every change updates the filters object and redraws the table ---
  filterSearch.addEventListener("input", () => {
    filters.search = filterSearch.value;
    showFirstPage();
  });
  filterType.addEventListener("change", () => {
    filters.type = filterType.value;
    fillCategoryFilter();
    showFirstPage();
  });
  filterCategory.addEventListener("change", () => {
    filters.category = filterCategory.value;
    showFirstPage();
  });
  filterMonth.addEventListener("change", () => {
    filters.month = filterMonth.value;
    showFirstPage();
  });
  sortSelect.addEventListener("change", () => {
    const parts = sortSelect.value.split("-");          // "amount-desc" -> ["amount","desc"]
    sortState.field = parts[0];
    sortState.dir = parts[1];
    showFirstPage();
  });
  resetFiltersBtn.addEventListener("click", resetFilters);

  // --- click on the "Date" / "Amount" column headers ---
  document.querySelector(".tx-table thead").addEventListener("click", event => {
    const button = event.target.closest("button[data-sort]");
    if (!button) return;
    const field = button.dataset.sort;
    if (sortState.field === field) {
      sortState.dir = sortState.dir === "asc" ? "desc" : "asc";    // same column: reverse
    } else {
      sortState.field = field;
      sortState.dir = "desc";
    }
    showFirstPage();
  });

  // --- Edit / Delete buttons (event delegation on the table body) ---
  txBody.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const transaction = store.getTransaction(button.dataset.id);
    if (!transaction) return;

    if (button.dataset.action === "edit") {
      openTxDialog(transaction);
    } else {
      askToDelete(transaction);
    }
  });

  txMoreBtn.addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    renderTransactionList();
  });

  // --- add / edit dialog ---
  addTxBtn.addEventListener("click", () => openTxDialog(null));
  document.getElementById("txCancelBtn").addEventListener("click", () => txDialog.close());
  txForm.addEventListener("submit", handleTxSubmit);
  txForm.addEventListener("change", event => {
    if (event.target.name === "type") fillFormCategories();   // categories depend on the type
  });
}

// ============================================================
//  Filters
// ============================================================

// The category filter shows only the categories that fit the type filter.
function fillCategoryFilter() {
  const makeGroup = (label, list) => el("optgroup", { label: label }, ...list.map(c => option(c, c)));

  filterCategory.replaceChildren(option("all", "All categories"));
  if (filters.type !== "expense") filterCategory.append(makeGroup("Income", CATEGORIES.income));
  if (filters.type !== "income") filterCategory.append(makeGroup("Expense", CATEGORIES.expense));

  // keep the old choice only if it is still in the list
  const stillAvailable = filters.category === "all" ||
    (filters.type !== "expense" && CATEGORIES.income.includes(filters.category)) ||
    (filters.type !== "income" && CATEGORIES.expense.includes(filters.category));
  if (!stillAvailable) filters.category = "all";
  filterCategory.value = filters.category;
}

function fillMonthFilter() {
  const months = getMonthList().toReversed();
  filterMonth.replaceChildren(option("all", "All months"), ...months.map(key => option(key, monthLabel(key))));
  if (filters.month !== "all" && !months.includes(filters.month)) filters.month = "all";
  filterMonth.value = filters.month;
}

function resetFilters() {
  filters.search = "";
  filters.type = "all";
  filters.category = "all";
  filters.month = "all";
  sortState.field = "date";
  sortState.dir = "desc";
  filterSearch.value = "";
  filterType.value = "all";
  fillCategoryFilter();
  filterMonth.value = "all";
  showFirstPage();
}

function showFirstPage() {
  visibleCount = PAGE_SIZE;
  renderTransactionList();
}

// ============================================================
//  Drawing the table
// ============================================================
function renderTransactions() {
  fillMonthFilter();
  renderTransactionList();
}

function renderTransactionList() {
  const all = store.data.transactions;
  const filtered = sortTransactions(filterTransactions(all, filters), sortState);
  const totals = summarize(filtered);
  const shown = filtered.slice(0, visibleCount);

  txSummary.textContent = filtered.length + " of " + all.length + " transactions · " +
    "Income " + formatMoney(totals.income) + " · Expenses " + formatMoney(totals.expense);

  txBody.replaceChildren(...shown.map(buildTransactionRow));

  txEmpty.classList.toggle("hidden", filtered.length > 0);
  txMoreBtn.classList.toggle("hidden", filtered.length <= visibleCount);
  txMoreBtn.textContent = "Show more (" + (filtered.length - visibleCount) + " left)";

  // keep the sort select and the column header arrows in sync
  sortSelect.value = sortState.field + "-" + sortState.dir;
  document.querySelectorAll(".th-sort").forEach(button => {
    const field = button.dataset.sort;
    const name = field === "date" ? "Date" : "Amount";
    const arrow = sortState.dir === "asc" ? " ↑" : " ↓";
    button.textContent = name + (sortState.field === field ? arrow : "");
  });
}

function buildTransactionRow(t) {
  const sign = t.type === "income" ? "+" : "-";

  const editButton = el("button", { type: "button", class: "btn btn-small", "data-action": "edit", "data-id": t.id,
    "aria-label": "Edit " + t.description, text: "Edit" });
  const deleteButton = el("button", { type: "button", class: "btn btn-small btn-danger-outline", "data-action": "delete", "data-id": t.id,
    "aria-label": "Delete " + t.description, text: "Delete" });

  // data-label is used by the mobile layout (each cell shows its own title)
  return el("tr", { class: "tx-row " + t.type },
    el("td", { "data-label": "Date", text: formatDate(t.date) }),
    el("td", { "data-label": "Description", class: "cell-description", text: t.description }),
    el("td", { "data-label": "Category" }, buildCategoryTag(t)),
    el("td", { "data-label": "Type" }, buildTypeBadge(t.type)),
    el("td", { "data-label": "Amount", class: "num amount " + t.type, text: sign + formatMoney(t.amount) }),
    el("td", { class: "actions-col" }, editButton, deleteButton)
  );
}

// ============================================================
//  Delete
// ============================================================
function askToDelete(t) {
  confirmAction({
    title: "Delete transaction?",
    message: '"' + t.description + '" (' + formatMoney(t.amount) + ', ' + formatDate(t.date) + ') will be deleted. This cannot be undone.',
    confirmText: "Delete",
    onConfirm: () => {
      store.deleteTransaction(t.id);
      showToast("Transaction deleted.");
    }
  });
}

// ============================================================
//  Add / edit dialog
// ============================================================

// transaction = an existing transaction to edit, or null to add a new one
function openTxDialog(transaction) {
  editingId = transaction ? transaction.id : null;
  txDialogTitle.textContent = transaction ? "Edit transaction" : "Add transaction";
  clearFormErrors();

  txForm.elements.type.value = transaction ? transaction.type : "expense";
  fillFormCategories();
  txForm.elements.category.value = transaction ? transaction.category : "";
  txForm.elements.amount.value = transaction ? transaction.amount : "";
  txForm.elements.date.value = transaction ? transaction.date : todayString();
  txForm.elements.description.value = transaction ? transaction.description : "";

  txDialog.showModal();
  txForm.elements.amount.focus();
}

// Fills the category <select> with the categories of the chosen type
function fillFormCategories() {
  const type = txForm.elements.type.value;
  const previous = txForm.elements.category.value;
  const categories = CATEGORIES[type];

  txForm.elements.category.replaceChildren(
    option("", "Select a category"),
    ...categories.map(c => option(c, c))
  );
  if (categories.includes(previous)) txForm.elements.category.value = previous;
}

function clearFormErrors() {
  txForm.querySelectorAll(".field-error").forEach(p => { p.textContent = ""; });
  txForm.querySelectorAll(".invalid").forEach(input => input.classList.remove("invalid"));
}

function showFormErrors(errors) {
  clearFormErrors();
  const fields = Object.keys(errors);

  fields.forEach(field => {
    txForm.querySelector('[data-error-for="' + field + '"]').textContent = errors[field];
    const input = txForm.elements[field];
    if (input && input.classList) input.classList.add("invalid");
  });

  // put the cursor in the first wrong field
  const first = txForm.elements[fields[0]];
  if (first && first.focus) first.focus();
}

function handleTxSubmit(event) {
  event.preventDefault();                       // do not reload the page

  const result = validateTransactionInput({
    type: txForm.elements.type.value,
    amount: txForm.elements.amount.value,
    category: txForm.elements.category.value,
    date: txForm.elements.date.value,
    description: txForm.elements.description.value
  });

  if (!result.ok) {
    showFormErrors(result.errors);              // show the messages, keep the dialog open
    return;
  }

  if (editingId === null) {
    store.addTransaction(result.clean);
    showToast("Transaction added.");
  } else {
    store.updateTransaction(editingId, result.clean);
    showToast("Transaction updated.");
  }
  txDialog.close();
}
