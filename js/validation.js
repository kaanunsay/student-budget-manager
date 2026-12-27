"use strict";

/* ============================================================
   validation.js - input checks
   1) validateTransactionInput : used by the add/edit form AND by import
   2) validateImportedData     : checks a whole JSON file before import
   ============================================================ */

// Checks the five fields of a transaction.
// Returns { ok, errors, clean }
//   errors : { fieldName: "message" }   (empty when everything is valid)
//   clean  : the same transaction with a number amount and a trimmed description
function validateTransactionInput(input) {
  const errors = {};

  // --- type ---
  const type = input.type;
  const typeIsValid = (type === "income" || type === "expense");
  if (!typeIsValid) {
    errors.type = "Choose income or expense.";
  }

  // --- amount ---
  // Number("") is 0, so an empty box must be tested separately.
  const rawAmount = String(input.amount === undefined || input.amount === null ? "" : input.amount).trim();
  const amount = rawAmount === "" ? NaN : Number(rawAmount);
  if (!isFinite(amount)) {
    errors.amount = "Enter a valid amount.";
  } else if (amount <= 0) {
    errors.amount = "Amount must be greater than 0.";
  } else if (amount > LIMITS.maxAmount) {
    errors.amount = "Amount cannot be more than " + formatMoney(LIMITS.maxAmount) + ".";
  } else if (Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001) {
    errors.amount = "Use at most 2 decimal places.";
  }

  // --- category (must belong to the chosen type) ---
  const allowedCategories = typeIsValid ? CATEGORIES[type] : [];
  if (!input.category) {
    errors.category = "Select a category.";
  } else if (!allowedCategories.includes(input.category)) {
    errors.category = "This category does not match the selected type.";
  }

  // --- date ---
  const date = String(input.date || "");
  if (date === "") {
    errors.date = "Select a date.";
  } else if (!isValidDate(date)) {
    errors.date = "Enter a valid date.";
  } else {
    const year = Number(date.slice(0, 4));
    if (year < LIMITS.minYear || year > LIMITS.maxYear) {
      errors.date = "Year must be between " + LIMITS.minYear + " and " + LIMITS.maxYear + ".";
    }
  }

  // --- description ---
  const description = String(input.description || "").trim();
  if (description.length < LIMITS.minDescription) {
    errors.description = "Description must have at least " + LIMITS.minDescription + " characters.";
  } else if (description.length > LIMITS.maxDescription) {
    errors.description = "Description can have at most " + LIMITS.maxDescription + " characters.";
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors: errors,
    clean: {
      type: type,
      amount: round2(amount),
      category: input.category,
      date: date,
      description: description
    }
  };
}

// Checks the validity of a monthly budget limit typed by the user.
// Returns an error message, or "" when the value is fine.
function validateBudgetLimit(rawValue) {
  const text = String(rawValue).trim();
  const value = text === "" ? NaN : Number(text);
  if (!isFinite(value)) return "Enter a valid amount.";
  if (value <= 0) return "The limit must be greater than 0.";
  if (value > LIMITS.maxAmount) return "The limit cannot be more than " + formatMoney(LIMITS.maxAmount) + ".";
  if (Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) return "Use at most 2 decimal places.";
  return "";
}

// Checks the content of an imported JSON file.
// Expected shape:  { transactions: [ {...}, ... ], budgets: { "2026-03": 12000, ... } }
// Returns { ok, errors: [text, ...], data: { transactions, budgets } }
function validateImportedData(obj) {
  const errors = [];

  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return { ok: false, errors: ["The file must contain a JSON object."], data: null };
  }
  if (!Array.isArray(obj.transactions)) {
    errors.push('The "transactions" list is missing.');
  }
  if (obj.budgets === null || typeof obj.budgets !== "object" || Array.isArray(obj.budgets)) {
    errors.push('The "budgets" object is missing.');
  }
  if (errors.length > 0) {
    return { ok: false, errors: errors, data: null };
  }

  // --- transactions ---
  const transactions = [];
  const usedIds = [];

  obj.transactions.forEach((item, index) => {
    const label = "Transaction " + (index + 1);

    if (item === null || typeof item !== "object") {
      errors.push(label + ": it is not an object.");
      return;
    }
    if (typeof item.id !== "string" || item.id === "") {
      errors.push(label + ": id is missing.");
    } else if (usedIds.includes(item.id)) {
      errors.push(label + ': duplicate id "' + item.id + '".');
    } else {
      usedIds.push(item.id);
    }
    if (typeof item.amount !== "number") {
      errors.push(label + ": amount must be a number.");
    }

    const result = validateTransactionInput(item);
    Object.values(result.errors).forEach(message => {
      errors.push(label + ": " + message);
    });
    if (result.ok) {
      transactions.push({ id: item.id, ...result.clean });
    }
  });

  // --- budgets ---
  const budgets = {};
  Object.keys(obj.budgets).forEach(monthKey => {
    const value = obj.budgets[monthKey];
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) {
      errors.push('Budget "' + monthKey + '": the month must look like 2026-03.');
    } else if (typeof value !== "number" || validateBudgetLimit(value) !== "") {
      errors.push('Budget "' + monthKey + '": the limit must be a positive number.');
    } else {
      budgets[monthKey] = round2(value);
    }
  });

  return {
    ok: errors.length === 0,
    errors: errors,
    data: { transactions: transactions, budgets: budgets }
  };
}
