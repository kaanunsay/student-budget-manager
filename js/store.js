"use strict";

/* ============================================================
   store.js - the single place that owns the application data

   store.data = { transactions: [...], budgets: { "2026-03": 12000 } }
   store.ui   = { month: "2026-12", year: 2026 }   (selected month / year)

   Rule: the screen never changes data directly. It calls a store
   method (addTransaction, setBudget ...). The method changes the
   data, saves it to localStorage and then calls every "listener"
   (renderAll in app.js), so ALL components are redrawn with the
   new data automatically.
   ============================================================ */

const store = {
  data: { transactions: [], budgets: {} },
  ui: { month: "", year: 0 },
  listeners: [],

  // ---------- start-up ----------
  init() {
    const saved = this.load();
    if (saved) {
      this.data = saved;
    } else {
      this.data = generateSampleData();     // first run: demo data
      this.save();
    }
    this.chooseDefaultSelection();
  },

  // Reads and validates what is stored in localStorage (null if nothing valid)
  load() {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return null;
    try {
      const result = validateImportedData(JSON.parse(text));
      return result.ok ? result.data : null;
    } catch (error) {
      return null;
    }
  },

  // Writes the data to localStorage as JSON text
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (error) {
      showToast("Could not save to this browser (storage is full or blocked).", "error");
    }
  },

  // Selected month = current month; if it has no data, the newest month with data
  chooseDefaultSelection() {
    const thisMonth = currentMonthKey();
    let month = thisMonth;
    const list = this.data.transactions;
    if (list.length > 0 && getMonthTransactions(list, thisMonth).length === 0) {
      month = list.map(t => t.date.slice(0, 7)).sort().pop();
    }
    this.ui.month = month;
    this.ui.year = Number(month.slice(0, 4));
  },

  // ---------- listeners ----------
  subscribe(listener) {
    this.listeners.push(listener);
  },

  notify() {
    this.listeners.forEach(listener => listener());
  },

  // data changed: save, then redraw everything
  commit() {
    this.save();
    this.notify();
  },

  // ---------- transactions ----------
  addTransaction(fields) {
    this.data.transactions.push({ id: uid(), ...fields });
    this.commit();
  },

  updateTransaction(id, fields) {
    const index = this.data.transactions.findIndex(t => t.id === id);
    if (index === -1) return;
    this.data.transactions[index] = { id: id, ...fields };
    this.commit();
  },

  deleteTransaction(id) {
    this.data.transactions = this.data.transactions.filter(t => t.id !== id);
    this.commit();
  },

  getTransaction(id) {
    return this.data.transactions.find(t => t.id === id);
  },

  // ---------- budgets ----------
  setBudget(monthKey, amount) {
    this.data.budgets[monthKey] = round2(amount);
    this.commit();
  },

  removeBudget(monthKey) {
    delete this.data.budgets[monthKey];
    this.commit();
  },

  // ---------- whole data set ----------
  replaceAll(newData) {
    this.data = { transactions: newData.transactions, budgets: newData.budgets };
    this.chooseDefaultSelection();
    this.commit();
  },

  loadSampleData() {
    this.replaceAll(generateSampleData());
  },

  clearAll() {
    this.replaceAll({ transactions: [], budgets: {} });
  },

  // ---------- selected month / year (not saved, only redraws) ----------
  setMonth(monthKey) {
    this.ui.month = monthKey;
    this.notify();
  },

  setYear(year) {
    this.ui.year = Number(year);
    this.notify();
  }
};
