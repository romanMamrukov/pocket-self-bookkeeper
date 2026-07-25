import { categories, getDemoTransactions } from "./data.js";
import {
  DEFAULT_TAX_PROFILE,
  calculateQuarterlyEstimate,
  calculateTaxEstimate,
} from "./tax-engine.js";

const STORAGE_KEY = "psb-lv-demo-v1";

const initialState = {
  activeView: "dashboard",
  transactions: [],
  profile: { ...DEFAULT_TAX_PROFILE },
  filters: { type: "all", query: "" },
};

let state = loadState();

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      ...initialState,
      ...stored,
      profile: { ...DEFAULT_TAX_PROFILE, ...(stored?.profile || {}) },
      filters: { ...initialState.filters },
      activeView: "dashboard",
    };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ transactions: state.transactions, profile: state.profile }),
  );
}

const app = document.querySelector("#app");
const money = new Intl.NumberFormat("lv-LV", { style: "currency", currency: "EUR" });
const number = new Intl.NumberFormat("lv-LV", { maximumFractionDigits: 2 });
const dateFormatter = new Intl.DateTimeFormat("lv-LV", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function currentYearTransactions() {
  const year = new Date().getFullYear();
  return state.transactions.filter(item => new Date(item.date + "T00:00:00").getFullYear() === year);
}

function render() {
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <a href="#" class="brand" data-view="dashboard" aria-label="Pocket Self-Bookkeeper sākums">
          <span class="brand-mark">P</span>
          <span>
            <strong>Pocket</strong>
            <small>Self-Bookkeeper</small>
          </span>
        </a>
        ${navigation()}
        <div class="sidebar-foot">
          <span class="status-dot"></span>
          <span>Dati glabājas tikai šajā pārlūkā</span>
        </div>
      </aside>

      <div class="main-column">
        <header class="topbar">
          <div>
            <p class="eyebrow">Latvija · ${new Date().getFullYear()}</p>
            <h1>${viewTitle()}</h1>
          </div>
          <button class="button primary" data-action="open-transaction">+ Pievienot</button>
        </header>

        <main class="content">
          ${viewContent()}
        </main>

        <nav class="mobile-nav" aria-label="Mobilā navigācija">
          ${mobileNavigation()}
        </nav>
      </div>
    </div>

    <dialog id="transaction-dialog">
      ${transactionForm()}
    </dialog>
  `;
  bindEvents();
}

function navigation() {
  const links = [
    ["dashboard", "Pārskats", "▦"],
    ["transactions", "Darījumi", "↕"],
    ["taxes", "Nodokļi", "%"],
    ["settings", "Iestatījumi", "⚙"],
  ];
  return `<nav class="nav-list">${links.map(([view, label, icon]) => `
    <button class="nav-link ${state.activeView === view ? "active" : ""}" data-view="${view}">
      <span>${icon}</span>${label}
    </button>`).join("")}</nav>`;
}

function mobileNavigation() {
  const links = [
    ["dashboard", "Pārskats", "▦"],
    ["transactions", "Darījumi", "↕"],
    ["taxes", "Nodokļi", "%"],
    ["settings", "Iestat.", "⚙"],
  ];
  return links.map(([view, label, icon]) => `
    <button class="${state.activeView === view ? "active" : ""}" data-view="${view}">
      <span>${icon}</span><small>${label}</small>
    </button>`).join("");
}

function viewTitle() {
  return {
    dashboard: "Finanšu pārskats",
    transactions: "Ieņēmumi un izdevumi",
    taxes: "Nodokļu rezerve",
    settings: "Demo iestatījumi",
  }[state.activeView];
}

function viewContent() {
  if (state.activeView === "transactions") return transactionsView();
  if (state.activeView === "taxes") return taxesView();
  if (state.activeView === "settings") return settingsView();
  return dashboardView();
}

function dashboardView() {
  const transactions = currentYearTransactions();
  const estimate = calculateTaxEstimate(transactions, state.profile);
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const reservePercent = estimate.income ? Math.min(100, estimate.totalReserve / estimate.income * 100) : 0;

  return `
    ${disclaimer()}
    <section class="hero-grid">
      <article class="spendable-card">
        <p>Droši pieejams izlietošanai</p>
        <strong>${money.format(estimate.spendable)}</strong>
        <span>Pēc reģistrētiem izdevumiem un aprēķinātās rezerves</span>
      </article>
      <article class="reserve-card">
        <div>
          <p>Rezervēt nodokļiem</p>
          <strong>${money.format(estimate.totalReserve)}</strong>
        </div>
        <div class="progress" aria-label="Nodokļu rezerves daļa">
          <span style="width:${reservePercent}%"></span>
        </div>
        <small>${number.format(reservePercent)}% no reģistrētajiem ieņēmumiem</small>
      </article>
    </section>

    <section class="metric-grid">
      ${metric("Ieņēmumi", estimate.income, "Šajā gadā", "positive")}
      ${metric("Izdevumi", estimate.expenses, `${money.format(estimate.deductibleExpenses)} atskaitāmi`, "negative")}
      ${metric("Peļņa", estimate.profit, "Ieņēmumi mīnus atskaitāmie izdevumi", "")}
      ${metric("IIN rezerve", estimate.incomeTaxReserve, `${state.profile.incomeTaxRate}% demo likme`, "")}
    </section>

    <section class="two-column">
      <article class="panel">
        <div class="panel-head">
          <div><p class="eyebrow">Pēdējā aktivitāte</p><h2>Darījumi</h2></div>
          <button class="text-button" data-view="transactions">Skatīt visus</button>
        </div>
        ${recent.length ? transactionList(recent) : emptyState()}
      </article>
      <article class="panel">
        <div class="panel-head">
          <div><p class="eyebrow">Tuvākais darbs</p><h2>Termiņi</h2></div>
        </div>
        ${deadlineList()}
      </article>
    </section>
  `;
}

function metric(label, value, detail, className) {
  return `<article class="metric">
    <p>${label}</p>
    <strong class="${className}">${money.format(value)}</strong>
    <small>${detail}</small>
  </article>`;
}

function transactionsView() {
  const filtered = state.transactions
    .filter(item => state.filters.type === "all" || item.type === state.filters.type)
    .filter(item => {
      const q = state.filters.query.toLowerCase();
      return !q || [item.category, item.counterparty, item.note].join(" ").toLowerCase().includes(q);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return `
    <section class="toolbar">
      <div class="segmented" role="group" aria-label="Darījuma tips">
        ${[["all", "Visi"], ["income", "Ieņēmumi"], ["expense", "Izdevumi"]].map(([key, label]) =>
          `<button class="${state.filters.type === key ? "active" : ""}" data-filter-type="${key}">${label}</button>`
        ).join("")}
      </div>
      <label class="search">
        <span class="sr-only">Meklēt</span>
        <input id="transaction-search" type="search" value="${escapeHtml(state.filters.query)}" placeholder="Meklēt darījumos" />
      </label>
      <button class="button secondary" data-action="export-csv">Eksportēt CSV</button>
    </section>
    <article class="panel">
      ${filtered.length ? transactionTable(filtered) : emptyState()}
    </article>
  `;
}

function transactionTable(items) {
  return `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Datums</th><th>Veids</th><th>Kategorija</th><th>Partneris</th><th>Summa</th><th></th></tr></thead>
        <tbody>${items.map(item => `
          <tr>
            <td>${dateFormatter.format(new Date(item.date + "T00:00:00"))}</td>
            <td><span class="badge ${item.type}">${item.type === "income" ? "Ieņēmums" : "Izdevums"}</span></td>
            <td>${escapeHtml(item.category)}${item.deductible ? '<small class="deductible">Atskaitāms</small>' : ""}</td>
            <td>${escapeHtml(item.counterparty || "—")}<small>${escapeHtml(item.note || "")}</small></td>
            <td class="amount ${item.type}">${item.type === "income" ? "+" : "−"}${money.format(item.amount)}</td>
            <td><button class="icon-button" data-delete="${item.id}" aria-label="Dzēst darījumu">×</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function transactionList(items) {
  return `<div class="transaction-list">${items.map(item => `
    <div class="transaction-item">
      <span class="transaction-icon ${item.type}">${item.type === "income" ? "↓" : "↑"}</span>
      <span class="transaction-copy">
        <strong>${escapeHtml(item.counterparty || item.category)}</strong>
        <small>${dateFormatter.format(new Date(item.date + "T00:00:00"))} · ${escapeHtml(item.category)}</small>
      </span>
      <strong class="amount ${item.type}">${item.type === "income" ? "+" : "−"}${money.format(item.amount)}</strong>
    </div>`).join("")}</div>`;
}

function taxesView() {
  const transactions = currentYearTransactions();
  const estimate = calculateTaxEstimate(transactions, state.profile);
  const quarterly = calculateQuarterlyEstimate(transactions, state.profile);

  return `
    ${disclaimer()}
    <section class="metric-grid">
      ${metric("Kopējā rezerve", estimate.totalReserve, "IIN + VSAOI + drošības rezerve", "")}
      ${metric("VSAOI rezerve", estimate.socialReserve, `${state.profile.socialRate}% no konfigurētās bāzes`, "")}
      ${metric("IIN rezerve", estimate.incomeTaxReserve, `${state.profile.incomeTaxRate}% pēc demo korekcijām`, "")}
      ${metric("Drošības rezerve", estimate.safetyBuffer, `${state.profile.safetyBufferRate}% no peļņas`, "")}
    </section>

    <section class="two-column">
      <article class="panel">
        <div class="panel-head"><div><p class="eyebrow">Gada sadalījums</p><h2>Ceturkšņu aplēse</h2></div></div>
        <div class="quarter-list">
          ${quarterly.map(q => `
            <div>
              <span><strong>${q.quarter}. ceturksnis</strong><small>Ieņēmumi ${money.format(q.income)} · peļņa ${money.format(q.profit)}</small></span>
              <strong>${money.format(q.totalReserve)}</strong>
            </div>`).join("")}
        </div>
      </article>
      <article class="panel">
        <div class="panel-head"><div><p class="eyebrow">Aprēķina struktūra</p><h2>No kurienes rodas summa</h2></div></div>
        <dl class="calculation-list">
          <div><dt>Reģistrētie ieņēmumi</dt><dd>${money.format(estimate.income)}</dd></div>
          <div><dt>Atskaitāmie izdevumi</dt><dd>−${money.format(estimate.deductibleExpenses)}</dd></div>
          <div><dt>Aprēķinātā peļņa</dt><dd>${money.format(estimate.profit)}</dd></div>
          <div><dt>VSAOI rezerve</dt><dd>−${money.format(estimate.socialReserve)}</dd></div>
          <div><dt>IIN rezerve</dt><dd>−${money.format(estimate.incomeTaxReserve)}</dd></div>
          <div><dt>Drošības rezerve</dt><dd>−${money.format(estimate.safetyBuffer)}</dd></div>
        </dl>
      </article>
    </section>

    <article class="panel">
      <div class="panel-head"><div><p class="eyebrow">Kalendārs</p><h2>Orientējošie pienākumi</h2></div></div>
      ${deadlineList(true)}
    </article>
  `;
}

function deadlineList(expanded = false) {
  const year = new Date().getFullYear();
  const deadlines = [
    ["17. apr.", "Pašnodarbinātā ziņojums", "Par 1. ceturksni"],
    ["17. jūl.", "Pašnodarbinātā ziņojums", "Par 2. ceturksni"],
    ["17. okt.", "Pašnodarbinātā ziņojums", "Par 3. ceturksni"],
    [`17. jan. ${year + 1}`, "Pašnodarbinātā ziņojums", "Par 4. ceturksni"],
    [`1. mar.–1. jūn. ${year + 1}`, "Gada ienākumu deklarācija", "Par saimnieciskās darbības ienākumu"],
  ];
  return `<div class="deadline-list">${deadlines.slice(0, expanded ? deadlines.length : 3).map(([date, title, detail]) => `
    <div>
      <span class="calendar-box">${date}</span>
      <span><strong>${title}</strong><small>${detail}</small></span>
    </div>`).join("")}</div>`;
}

function settingsView() {
  const p = state.profile;
  return `
    ${disclaimer()}
    <section class="two-column settings-layout">
      <article class="panel">
        <div class="panel-head"><div><p class="eyebrow">Aprēķina konfigurācija</p><h2>Latvijas demo profils</h2></div></div>
        <div class="form-grid">
          ${numberField("incomeTaxRate", "IIN likme (%)", p.incomeTaxRate, 0, 50, 0.1)}
          ${numberField("socialRate", "VSAOI likme (%)", p.socialRate, 0, 50, 0.01)}
          ${numberField("socialContributionShare", "Peļņas daļa VSAOI bāzei (%)", p.socialContributionShare, 0, 100, 1)}
          ${numberField("safetyBufferRate", "Drošības rezerve (%)", p.safetyBufferRate, 0, 30, 0.5)}
          ${numberField("annualNonTaxableMinimum", "Gada neapliekamais minimums (€)", p.annualNonTaxableMinimum, 0, 50000, 1)}
          ${numberField("monthlySocialThreshold", "Mēneša VSAOI slieksnis (€)", p.monthlySocialThreshold, 0, 10000, 1)}
        </div>
        <button class="button primary" data-action="save-settings">Saglabāt iestatījumus</button>
      </article>

      <article class="panel">
        <div class="panel-head"><div><p class="eyebrow">Demo pārvaldība</p><h2>Dati un testēšana</h2></div></div>
        <div class="action-stack">
          <button class="button secondary" data-action="load-demo">Ielādēt demo datus</button>
          <button class="button secondary" data-action="export-json">Eksportēt JSON rezerves kopiju</button>
          <label class="button secondary file-button">Importēt JSON
            <input id="import-json" type="file" accept="application/json" />
          </label>
          <button class="button danger" data-action="reset-data">Dzēst visus lokālos datus</button>
        </div>
        <div class="technical-note">
          <strong>Phase 1 ierobežojumi</strong>
          <p>Nav kontu, servera datubāzes, OCR, banku savienojumu, VID EDS integrācijas vai juridiski validēta nodokļu aprēķina.</p>
        </div>
      </article>
    </section>
  `;
}

function numberField(name, label, value, min, max, step) {
  return `<label>${label}
    <input type="number" name="${name}" value="${value}" min="${min}" max="${max}" step="${step}" />
  </label>`;
}

function transactionForm() {
  return `
    <form id="transaction-form" method="dialog">
      <div class="dialog-head">
        <div><p class="eyebrow">Jauns ieraksts</p><h2>Pievienot darījumu</h2></div>
        <button type="button" class="icon-button" data-action="close-dialog" aria-label="Aizvērt">×</button>
      </div>
      <div class="segmented full">
        <label><input type="radio" name="type" value="income" checked /><span>Ieņēmums</span></label>
        <label><input type="radio" name="type" value="expense" /><span>Izdevums</span></label>
      </div>
      <div class="form-grid">
        <label>Datums<input required type="date" name="date" value="${new Date().toISOString().slice(0, 10)}" /></label>
        <label>Summa (€)<input required type="number" name="amount" min="0.01" step="0.01" placeholder="0,00" /></label>
        <label class="span-2">Kategorija<select required name="category">${categoryOptions("income")}</select></label>
        <label class="span-2">Klients / piegādātājs<input name="counterparty" maxlength="100" placeholder="Nosaukums vai persona" /></label>
        <label class="span-2">Piezīme<textarea name="note" maxlength="250" rows="3" placeholder="Ko šis darījums ietver?"></textarea></label>
        <label id="deductible-row" class="checkbox-row hidden span-2">
          <input type="checkbox" name="deductible" checked />
          <span>Izdevums saistīts ar saimniecisko darbību un potenciāli atskaitāms</span>
        </label>
      </div>
      <div class="dialog-actions">
        <button type="button" class="button secondary" data-action="close-dialog">Atcelt</button>
        <button type="submit" class="button primary">Saglabāt</button>
      </div>
    </form>`;
}

function categoryOptions(type) {
  return categories[type].map(item => `<option>${item}</option>`).join("");
}

function emptyState() {
  return `<div class="empty-state">
    <strong>Vēl nav darījumu</strong>
    <p>Pievieno pirmo ieņēmumu vai izdevumu, lai redzētu aprēķinus.</p>
    <button class="button primary" data-action="open-transaction">Pievienot darījumu</button>
  </div>`;
}

function disclaimer() {
  return `<div class="disclaimer">
    <strong>Demo aplēse, nevis nodokļu konsultācija.</strong>
    <span>Aprēķins ir vienkāršots un paredzēts produkta testēšanai. Pirms reālas izmantošanas tas jāvalidē ar Latvijas nodokļu speciālistu un aktuālajiem VID noteikumiem.</span>
  </div>`;
}

function bindEvents() {
  document.querySelectorAll("[data-view]").forEach(button => {
    button.addEventListener("click", event => {
      event.preventDefault();
      state.activeView = button.dataset.view;
      render();
    });
  });

  document.querySelectorAll('[data-action="open-transaction"]').forEach(button => {
    button.addEventListener("click", () => document.querySelector("#transaction-dialog").showModal());
  });

  document.querySelectorAll('[data-action="close-dialog"]').forEach(button => {
    button.addEventListener("click", () => document.querySelector("#transaction-dialog").close());
  });

  const form = document.querySelector("#transaction-form");
  form?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    state.transactions.push({
      id: crypto.randomUUID(),
      type: data.get("type"),
      date: data.get("date"),
      amount: Number(data.get("amount")),
      category: data.get("category"),
      counterparty: String(data.get("counterparty") || "").trim(),
      note: String(data.get("note") || "").trim(),
      deductible: data.get("type") === "expense" && data.get("deductible") === "on",
    });
    saveState();
    document.querySelector("#transaction-dialog").close();
    state.activeView = "transactions";
    render();
  });

  document.querySelectorAll('input[name="type"]').forEach(radio => {
    radio.addEventListener("change", () => {
      const type = document.querySelector('input[name="type"]:checked').value;
      document.querySelector('select[name="category"]').innerHTML = categoryOptions(type);
      document.querySelector("#deductible-row").classList.toggle("hidden", type !== "expense");
    });
  });

  document.querySelectorAll("[data-filter-type]").forEach(button => {
    button.addEventListener("click", () => {
      state.filters.type = button.dataset.filterType;
      render();
    });
  });

  document.querySelector("#transaction-search")?.addEventListener("input", event => {
    state.filters.query = event.target.value;
    const value = event.target.value;
    render();
    const input = document.querySelector("#transaction-search");
    input.focus();
    input.setSelectionRange(value.length, value.length);
  });

  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      if (!confirm("Dzēst šo darījumu?")) return;
      state.transactions = state.transactions.filter(item => item.id !== button.dataset.delete);
      saveState();
      render();
    });
  });

  document.querySelector('[data-action="load-demo"]')?.addEventListener("click", () => {
    if (state.transactions.length && !confirm("Aizstāt pašreizējos darījumus ar demo datiem?")) return;
    state.transactions = getDemoTransactions();
    saveState();
    state.activeView = "dashboard";
    render();
  });

  document.querySelector('[data-action="reset-data"]')?.addEventListener("click", () => {
    if (!confirm("Neatgriezeniski dzēst visus šajā pārlūkā saglabātos demo datus?")) return;
    localStorage.removeItem(STORAGE_KEY);
    state = structuredClone(initialState);
    render();
  });

  document.querySelector('[data-action="save-settings"]')?.addEventListener("click", () => {
    document.querySelectorAll(".settings-layout input[type=number]").forEach(input => {
      state.profile[input.name] = Number(input.value);
    });
    saveState();
    alert("Iestatījumi saglabāti.");
    render();
  });

  document.querySelector('[data-action="export-json"]')?.addEventListener("click", exportJson);
  document.querySelector('[data-action="export-csv"]')?.addEventListener("click", exportCsv);
  document.querySelector("#import-json")?.addEventListener("change", importJson);
}

function exportJson() {
  downloadFile(
    `pocket-bookkeeper-backup-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), transactions: state.transactions, profile: state.profile }, null, 2),
    "application/json",
  );
}

function exportCsv() {
  const rows = [["date", "type", "amount_eur", "category", "counterparty", "note", "deductible"]];
  state.transactions.forEach(item => rows.push([
    item.date, item.type, item.amount, item.category, item.counterparty, item.note, item.deductible,
  ]));
  const csv = rows.map(row => row.map(csvCell).join(",")).join("\n");
  downloadFile(`pocket-bookkeeper-transactions-${new Date().toISOString().slice(0, 10)}.csv`, "\uFEFF" + csv, "text/csv;charset=utf-8");
}

function csvCell(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

async function importJson(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed.transactions)) throw new Error("Invalid transactions");
    state.transactions = parsed.transactions;
    state.profile = { ...DEFAULT_TAX_PROFILE, ...(parsed.profile || {}) };
    saveState();
    state.activeView = "dashboard";
    render();
  } catch {
    alert("Failu nevar importēt. Pārbaudi JSON rezerves kopijas formātu.");
  }
}

function downloadFile(filename, contents, type) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[char]);
}

render();
