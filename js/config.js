"use strict";

/* ============================================================
   config.js - constants used by the whole application
   ============================================================ */

const APP_NAME = "Student Budget Manager";
const STORAGE_KEY = "studentBudgetManager.v1";   // localStorage key
const CURRENCY = "₺";

// Predefined categories (the user cannot type a new one)
const CATEGORIES = {
  income: ["Scholarship", "Family Support", "Part-time Job", "Gift", "Other Income"],
  expense: ["Food", "Housing", "Transportation", "Education", "Entertainment", "Health", "Shopping", "Other"]
};

// One fixed color per expense category (used in charts and lists)
const CATEGORY_COLORS = {
  "Food": "#257de0",
  "Housing": "#f47230",
  "Transportation": "#00b894",
  "Education": "#f2a600",
  "Entertainment": "#ee7fac",
  "Health": "#008a17",
  "Shopping": "#6a4ce2",
  "Other": "#8a8f98"
};

// Validation limits
const LIMITS = {
  maxAmount: 10000000,
  minYear: 2000,
  maxYear: 2100,
  minDescription: 2,
  maxDescription: 60
};

// Budget usage (%) at which the "almost over" warning starts
const WARNING_PERCENT = 80;

// How many rows the transaction table shows at once
const PAGE_SIZE = 25;
