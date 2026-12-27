"use strict";

/* ============================================================
   sampleData.js - demo data: every month of 2025 and 2026

   The numbers come from a "seeded" random generator, so the same
   data is produced on every computer (it is not truly random).
   It is used the first time the app opens, and by the
   "Load sample data" button on the Data page.
   ============================================================ */

function generateSampleData() {
  // --- seeded random number generator (mulberry32) ---
  let seed = 20261228;
  function random() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const randInt = (min, max) => min + Math.floor(random() * (max - min + 1));
  const between = (min, max) => min + random() * (max - min);
  const pick = list => list[Math.floor(random() * list.length)];
  const money = x => Math.round(x * 2) / 2;      // 0.50 steps, looks like real prices

  const transactions = [];

  function add(type, year, month, day, amount, category, description) {
    const safeDay = Math.min(day, daysInMonth(year, month));
    transactions.push({
      id: "sample-" + String(transactions.length + 1).padStart(4, "0"),
      type: type,
      amount: round2(amount),
      category: category,
      date: year + "-" + pad2(month) + "-" + pad2(safeDay),
      description: description
    });
  }

  // description pools
  const GROCERY = ["Grocery shopping (Migros)", "Groceries - BIM", "Weekly market", "Grocery run - A101", "Supermarket shopping"];
  const CAFETERIA = ["Campus cafeteria lunch", "Lunch at the dining hall", "Cafeteria dinner", "Sandwich and ayran"];
  const SNACK = ["Coffee and cookie", "Coffee with friends", "Tea and simit", "Late-night snack"];
  const RESTAURANT = ["Dinner with friends", "Pizza night", "Burger and fries", "Food delivery order", "Kebab restaurant"];
  const TUTORING = ["Private tutoring", "Library assistant shift", "Weekend cafe shift", "Lab assistant payment"];
  const SHOPPING = ["New jeans", "Sneakers", "Winter jacket", "T-shirts", "Backpack", "Phone case and charger"];
  const FUN = ["Concert ticket", "Game night with friends", "Bowling and snacks", "Escape room", "Video game purchase"];
  const HEALTH = ["Pharmacy - cold medicine", "Vitamins", "Doctor visit co-payment", "Contact lens solution"];

  // gifts: [year, month, day, amount, description]
  const GIFTS = [
    [2025, 3, 31, 1000, "Bayram money from grandparents"],
    [2025, 6, 7, 1000, "Bayram money from grandparents"],
    [2025, 10, 18, 1500, "Birthday gift from family"],
    [2025, 12, 31, 750, "New Year gift from aunt"],
    [2026, 3, 21, 1500, "Bayram money from grandparents"],
    [2026, 5, 28, 1500, "Bayram money from grandparents"],
    [2026, 10, 18, 2000, "Birthday gift from family"],
    [2026, 12, 25, 1000, "New Year gift from aunt"]
  ];
  GIFTS.forEach(g => add("income", g[0], g[1], g[2], g[3], "Gift", g[4]));

  const months = [];          // ["2025-01", ..., "2026-12"]

  [2025, 2026].forEach(year => {
    const f = year === 2025 ? 1 : 1.22;       // price level: 2026 is 22 % more expensive

    for (let month = 1; month <= 12; month++) {
      months.push(year + "-" + pad2(month));
      const summer = (month === 7 || month === 8);
      const winter = (month === 12 || month === 1 || month === 2);

      // ---------- INCOME ----------
      add("income", year, month, 1, 6500 * f, "Family Support", "Monthly allowance from family");
      if (!summer) {
        add("income", year, month, 5, 3500 * f, "Scholarship", "Merit scholarship payment");
      }
      if (summer) {
        add("income", year, month, 12, money(between(4200, 4800) * f), "Part-time Job", "Summer internship salary");
        add("income", year, month, 27, money(between(4200, 4800) * f), "Part-time Job", "Summer internship salary");
      } else {
        const jobs = randInt(1, 3);
        for (let i = 0; i < jobs; i++) {
          add("income", year, month, randInt(8, 28), money(between(600, 1400) * f), "Part-time Job", pick(TUTORING));
        }
      }

      // ---------- HOUSING ----------
      add("expense", year, month, 3, 4500 * f, "Housing", "Dorm / rent payment");
      add("expense", year, month, 12, money(between(420, 700) * f * (winter ? 1.3 : 1)), "Housing", "Electricity, water and internet bill");

      // ---------- FOOD ----------
      for (let i = randInt(3, 5); i > 0; i--) {
        add("expense", year, month, randInt(1, 28), money(between(180, 520) * f), "Food", pick(GROCERY));
      }
      for (let i = randInt(5, 8); i > 0; i--) {
        add("expense", year, month, randInt(1, 28), money(between(60, 130) * f), "Food", pick(CAFETERIA));
      }
      for (let i = randInt(2, 4); i > 0; i--) {
        add("expense", year, month, randInt(1, 28), money(between(40, 110) * f), "Food", pick(SNACK));
      }
      for (let i = randInt(1, 3); i > 0; i--) {
        add("expense", year, month, randInt(1, 28), money(between(220, 520) * f), "Food", pick(RESTAURANT));
      }

      // ---------- TRANSPORTATION ----------
      for (let i = randInt(2, 3); i > 0; i--) {
        add("expense", year, month, randInt(1, 28), money(between(180, 300) * f), "Transportation", "Transit card top-up");
      }
      if (random() < 0.45) {
        add("expense", year, month, randInt(1, 28), money(between(120, 320) * f), "Transportation", "Taxi ride home late at night");
      }
      if ([1, 4, 6, 9, 12].includes(month) && random() < 0.8) {
        add("expense", year, month, randInt(1, 28), money(between(450, 800) * f), "Transportation", "Intercity bus ticket to hometown");
      }

      // ---------- EDUCATION ----------
      if (month === 9 || month === 2) {
        add("expense", year, month, randInt(8, 20), money(between(900, 1500) * f), "Education", "Textbooks for the new semester");
      }
      if (random() < 0.5) {
        add("expense", year, month, randInt(1, 28), money(between(30, 120) * f), "Education", "Printing and photocopies");
      }
      if (random() < 0.25) {
        add("expense", year, month, randInt(1, 28), money(between(200, 400) * f), "Education", "Online course subscription");
      }

      // ---------- ENTERTAINMENT ----------
      add("expense", year, month, 2, money(230 * f), "Entertainment", "Music and video streaming");
      for (let i = randInt(0, 2); i > 0; i--) {
        add("expense", year, month, randInt(1, 28), money(between(180, 260) * f), "Entertainment", "Cinema tickets");
      }
      if (random() < 0.5) {
        add("expense", year, month, randInt(1, 28), money(between(250, 700) * f), "Entertainment", pick(FUN));
      }
      if (summer) {
        add("expense", year, month, 20, money(between(3200, 4200) * f), "Entertainment", "Summer holiday - hotel");
      }

      // ---------- HEALTH ----------
      if (random() < 0.4) {
        add("expense", year, month, randInt(1, 28), money(between(70, 320) * f), "Health", pick(HEALTH));
      }
      if (month === 5) {
        add("expense", year, month, 14, money(1200 * f), "Health", "Dentist check-up");
      }

      // ---------- SHOPPING ----------
      if (random() < 0.65) {
        add("expense", year, month, randInt(1, 28), money(between(500, 1500) * f), "Shopping", pick(SHOPPING));
      }
      if (month === 11) {
        add("expense", year, month, 28, money(2800 * f), "Shopping", "Black Friday - headphones");
      }
      if (month === 12) {
        add("expense", year, month, 22, money(between(600, 900) * f), "Shopping", "Gifts for friends");
      }

      // ---------- OTHER ----------
      add("expense", year, month, 20, money(between(300, 380) * f), "Other", "Mobile phone bill");
      if (random() < 0.7) {
        add("expense", year, month, randInt(1, 28), money(between(200, 300) * f), "Other", "Haircut");
      }
    }
  });

  // ---------- BUDGETS ----------
  // spent / limit for each month, so the demo shows every budget state
  // (under 80 %, near the limit, and a few months over the limit)
  const USAGE = [0.74, 0.93, 1.08, 0.68, 0.86, 1.14, 0.77, 0.71, 1.03, 0.9, 1.21, 0.64];
  const budgets = {};

  months.forEach((monthKey, index) => {
    const spent = summarize(getMonthTransactions(transactions, monthKey)).expense;
    let usage = USAGE[(index * 5) % 12];
    if (monthKey === "2026-10") usage = 0.78;
    if (monthKey === "2026-11") usage = 0.9;
    if (monthKey === "2026-12") usage = 1.12;          // the current month shows the warning
    budgets[monthKey] = Math.round(spent / usage / 500) * 500;     // round to nearest 500
  });

  return { transactions: transactions, budgets: budgets };
}
