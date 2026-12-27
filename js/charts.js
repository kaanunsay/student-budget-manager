"use strict";

/* ============================================================
   charts.js - charts built only with <div> elements and CSS
   (no canvas, no SVG, no library).

   - progress bar        : a div whose width is a percentage
   - bar chart           : divs whose HEIGHT is a percentage
   - donut chart         : CSS conic-gradient
   - category breakdown  : list rows with a coloured percentage bar
   ============================================================ */

// ---------- Progress bar ----------
// level: "ok" | "warn" | "over"  (changes the colour in CSS)
function buildProgressBar(percent, level) {
  const shown = Math.min(percent, 100);
  const fill = el("div", { class: "progress-fill" });
  fill.style.width = shown + "%";

  return el("div", {
    class: "progress " + level,
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(shown)
  }, fill);
}

// ---------- Bar chart: income and expenses per month ----------
// months = [ { label: "Jan", fullLabel: "January 2026", income, expense, balance } ]

// Chooses a "nice" top value and step for the y axis (e.g. 0, 5k, 10k, 15k)
function niceScale(maxValue) {
  const rough = maxValue / 4;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  const n = rough / power;
  let step;
  if (n <= 1) step = 1;
  else if (n <= 2) step = 2;
  else if (n <= 2.5) step = 2.5;
  else if (n <= 5) step = 5;
  else step = 10;
  step = step * power;

  const steps = Math.ceil(maxValue / step);
  return { step: step, steps: steps, max: step * steps };
}

// height of a bar in percent of the plot area (tiny values stay visible)
function barHeight(value, maxScale) {
  if (value <= 0) return 0;
  return Math.max((value / maxScale) * 100, 0.8);
}

function buildBarChart(months) {
  const highest = Math.max(1, ...months.map(m => Math.max(m.income, m.expense)));
  const scale = niceScale(highest);

  const yAxis = el("div", { class: "chart-y" });
  const plot = el("div", { class: "chart-plot" });

  // horizontal grid lines + y axis labels
  for (let i = 0; i <= scale.steps; i++) {
    const percent = (i / scale.steps) * 100;
    yAxis.append(el("span", { class: "chart-y-label", style: "bottom:" + percent + "%", text: formatMoneyShort(i * scale.step) }));
    plot.append(el("div", { class: "chart-grid-line", style: "bottom:" + percent + "%" }));
  }

  // one group (two bars) per month
  const groups = el("div", { class: "chart-groups" });
  months.forEach(m => {
    const tooltip = m.fullLabel +
      "\nIncome: " + formatMoney(m.income) +
      "\nExpenses: " + formatMoney(m.expense) +
      "\nNet: " + formatMoney(m.balance);

    groups.append(el("div", { class: "chart-group", title: tooltip },
      el("div", { class: "bar income", style: "height:" + barHeight(m.income, scale.max) + "%" }),
      el("div", { class: "bar expense", style: "height:" + barHeight(m.expense, scale.max) + "%" })
    ));
  });
  plot.append(groups);

  // data-short holds the first letter; on phones CSS shows it instead of "Jan", "Feb" ...
  const xLabels = el("div", { class: "chart-x" },
    ...months.map(m => el("span", { text: m.label, "data-short": m.label.charAt(0) })));

  const legend = el("div", { class: "legend" },
    el("span", { class: "legend-item" }, el("span", { class: "swatch income" }), "Income"),
    el("span", { class: "legend-item" }, el("span", { class: "swatch expense" }), "Expenses")
  );

  return el("div", { class: "chart-wrap" },
    legend,
    el("div", { class: "bar-chart" }, yAxis, plot, el("div"), xLabels)
  );
}

// ---------- Donut chart ----------
// items = [ { category, amount, percent, color } ]
function buildDonutChart(items, total) {
  // Build the gradient: "#257de0 0% 31%, #f47230 31% 50%, ..."
  let start = 0;
  const stops = items.map((item, index) => {
    const end = index === items.length - 1 ? 100 : start + item.percent;
    const stop = item.color + " " + start + "% " + end + "%";
    start = end;
    return stop;
  });

  const donut = el("div", { class: "donut", role: "img", "aria-label": "Donut chart of expenses by category" },
    el("div", { class: "donut-hole" },
      el("span", { class: "donut-caption", text: "Total expenses" }),
      el("strong", { text: formatMoney(total) })
    )
  );
  donut.style.background = "conic-gradient(" + stops.join(", ") + ")";
  return donut;
}

// ---------- Category list (amount, percentage and a coloured bar) ----------
function buildCategoryList(items) {
  const list = el("ul", { class: "category-list" });

  items.forEach(item => {
    const fill = el("div", { class: "category-bar-fill" });
    fill.style.width = item.percent + "%";
    fill.style.background = item.color;

    const dot = el("span", { class: "dot" });
    dot.style.background = item.color;

    list.append(el("li", {},
      el("div", { class: "category-row" },
        el("span", { class: "category-name" }, dot, item.category),
        el("span", { class: "category-amount", text: formatMoney(item.amount) }),
        el("span", { class: "category-percent", text: formatPercent(item.percent) })
      ),
      el("div", { class: "category-bar" }, fill)
    ));
  });

  return list;
}

// Donut + list together (used by the Dashboard and the Annual Report)
function buildCategorySection(items, total) {
  if (items.length === 0) {
    return buildEmpty("No expenses recorded for this period.");
  }
  return el("div", { class: "category-layout" },
    buildDonutChart(items, total),
    buildCategoryList(items)
  );
}
