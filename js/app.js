"use strict";

/* ============================================================
   app.js - starts the application
   1) loads the data       2) prepares every page (listeners)
   3) draws every page     4) switches pages with the URL hash
   ============================================================ */

const VIEW_NAMES = ["dashboard", "transactions", "budget", "reports", "data"];

// Draws every page again. The store calls this after EVERY data change,
// so all components always show the current data.
function renderAll() {
  refreshMonthPickers();
  renderDashboard();
  renderTransactions();
  renderBudget();
  renderReports();
  renderData();
}

// Shows one page (section) and highlights its menu link
function showView(name) {
  document.querySelectorAll(".view").forEach(section => {
    section.classList.toggle("active", section.dataset.view === name);
  });
  document.querySelectorAll(".main-nav a").forEach(link => {
    const isCurrent = link.dataset.view === name;
    link.classList.toggle("active", isCurrent);
    if (isCurrent) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  window.scrollTo(0, 0);
}

// "#budget" -> "budget"   (anything unknown -> dashboard)
function getViewFromHash() {
  const name = location.hash.slice(1);
  return VIEW_NAMES.includes(name) ? name : "dashboard";
}

function startApp() {
  store.init();                              // load from localStorage (or sample data)

  initMonthPickers();
  initTransactions();
  initBudget();
  initReports();
  initData();

  store.subscribe(renderAll);                // redraw after every change
  renderAll();

  window.addEventListener("hashchange", () => showView(getViewFromHash()));
  showView(getViewFromHash());
}

startApp();
