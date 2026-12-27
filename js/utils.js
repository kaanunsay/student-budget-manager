"use strict";

/* ============================================================
   utils.js - small helper functions (DOM, money, dates)
   ============================================================ */

// ---------- DOM helper ----------
// Creates an element, sets its attributes and appends its children.
//   el("p", { class: "note", text: "Hello" })
//   el("div", { class: "card" }, el("h3", { text: "Title" }), "plain text")
// Text is always added with textContent / append(), never innerHTML,
// so what the user types can never be interpreted as HTML.
function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  const attributes = attrs || {};

  for (const name in attributes) {
    const value = attributes[name];
    if (value === null || value === undefined || value === false) continue;

    if (name === "text") {
      node.textContent = value;
    } else if (name === "class") {
      node.className = value;
    } else {
      node.setAttribute(name, value === true ? "" : value);
    }
  }

  children.flat().forEach(child => {
    if (child === null || child === undefined || child === false) return;
    node.append(child);          // append() accepts both nodes and strings
  });

  return node;
}

// <option value="..">text</option>
function option(value, text) {
  return el("option", { value: value, text: text });
}

// ---------- Numbers and money ----------
function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// 1234.5  ->  "₺1,234.50"      -50  ->  "-₺50.00"
function formatMoney(amount) {
  const sign = amount < 0 ? "-" : "";
  const text = Math.abs(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return sign + CURRENCY + text;
}

// Short form for chart axes: 2500 -> "2.5k", 1200000 -> "1.2M"
function formatMoneyShort(n) {
  const oneDecimal = x => String(Math.round(x * 10) / 10);
  if (Math.abs(n) >= 1000000) return oneDecimal(n / 1000000) + "M";
  if (Math.abs(n) >= 1000) return oneDecimal(n / 1000) + "k";
  return String(n);
}

function formatPercent(p) {
  return p.toFixed(1) + "%";
}

// plural(1, "transaction") -> "1 transaction",  plural(5, "transaction") -> "5 transactions"
function plural(count, word) {
  return count + " " + word + (count === 1 ? "" : "s");
}

// Random unique id for new transactions
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- Dates ----------
// Dates are stored as text "YYYY-MM-DD", months as "YYYY-MM".
// Working with the text directly avoids time-zone problems.
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function pad2(n) {
  return String(n).padStart(2, "0");
}

// "2026-03" -> "March 2026"
function monthLabel(monthKey) {
  const parts = monthKey.split("-");
  return MONTH_NAMES[Number(parts[1]) - 1] + " " + parts[0];
}

// "2026-03-07" -> "7 Mar 2026"
function formatDate(dateText) {
  const parts = dateText.split("-");
  return Number(parts[2]) + " " + MONTH_SHORT[Number(parts[1]) - 1] + " " + parts[0];
}

function todayString() {
  const now = new Date();
  return now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
}

function currentMonthKey() {
  return todayString().slice(0, 7);
}

// addMonths("2026-12", 1) -> "2027-01"
function addMonths(monthKey, delta) {
  const parts = monthKey.split("-");
  const index = Number(parts[0]) * 12 + (Number(parts[1]) - 1) + delta;
  return Math.floor(index / 12) + "-" + pad2((index % 12) + 1);
}

// monthRange("2025-11", "2026-02") -> ["2025-11","2025-12","2026-01","2026-02"]
function monthRange(fromKey, toKey) {
  const list = [];
  let key = fromKey;
  while (key <= toKey) {
    list.push(key);
    key = addMonths(key, 1);
  }
  return list;
}

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

// Is the text a real calendar date? ("2026-02-30" is not)
function isValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parts = text.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.getFullYear() === parts[0] &&
    date.getMonth() === parts[1] - 1 &&
    date.getDate() === parts[2];
}
