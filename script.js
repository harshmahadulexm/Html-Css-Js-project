const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "paisatrack_transactions_v1";
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let editingId = null;

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2
}).format(value);

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function render() {
  const income = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);
  $("balance").textContent = money(income - expenses);
  $("income").textContent = money(income);
  $("expenses").textContent = money(expenses);
  $("legendIncome").textContent = money(income);
  $("legendExpense").textContent = money(expenses);
  $("chartTotal").textContent = money(income + expenses);
  const incomeDegrees = income + expenses ? income / (income + expenses) * 360 : 0;
  $("donut").style.background = `conic-gradient(var(--green) 0deg ${incomeDegrees}deg, #e9efeb ${incomeDegrees}deg 360deg)`;

  const query = $("searchInput").value.trim().toLowerCase();
  const filter = $("typeFilter").value;
  const filtered = transactions.filter(t =>
    (filter === "all" || t.type === filter) &&
    (t.description.toLowerCase().includes(query) || t.category.toLowerCase().includes(query))
  ).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  $("transactionList").innerHTML = "";
  $("emptyState").style.display = filtered.length ? "none" : "block";
  $("transactionList").closest("table").style.display = filtered.length ? "table" : "none";

  filtered.forEach(t => {
    const tr = document.createElement("tr");
    const description = document.createElement("td");
    description.textContent = t.description;
    const category = document.createElement("td");
    category.textContent = t.category;
    const date = document.createElement("td");
    date.textContent = new Date(t.date + "T00:00:00").toLocaleDateString("en-IN", {day:"2-digit", month:"short", year:"numeric"});
    const type = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = `type-pill ${t.type}`;
    pill.textContent = t.type === "income" ? "Income" : "Expense";
    type.appendChild(pill);
    const amount = document.createElement("td");
    amount.className = "amount";
    amount.textContent = `${t.type === "income" ? "+" : "−"}${money(t.amount)}`;
    const action = document.createElement("td");
    const del = document.createElement("button");
    del.className = "delete-btn";
    del.type = "button";
    del.textContent = "×";
    del.title = "Delete transaction";
    del.setAttribute("aria-label", `Delete ${t.description}`);
    del.addEventListener("click", () => deleteTransaction(t.id));
    action.appendChild(del);
    [description, category, date, type, amount, action].forEach(cell => tr.appendChild(cell));
    $("transactionList").appendChild(tr);
  });
}

function openForm() {
  editingId = null;
  $("transactionForm").reset();
  $("formTitle").textContent = "Add transaction";
  $("date").value = new Date().toISOString().slice(0, 10);
  $("formError").textContent = "";
  $("modalBackdrop").classList.add("show");
  $("modalBackdrop").setAttribute("aria-hidden", "false");
  $("description").focus();
}
function closeForm() {
  $("modalBackdrop").classList.remove("show");
  $("modalBackdrop").setAttribute("aria-hidden", "true");
}
function deleteTransaction(id) {
  if (!confirm("Delete this transaction?")) return;
  transactions = transactions.filter(t => t.id !== id);
  saveData();
  render();
}

$("transactionForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const description = $("description").value.trim();
  const amount = Number($("amount").value);
  if (!description || !Number.isFinite(amount) || amount <= 0 || !$("date").value) {
    $("formError").textContent = "Please enter a description, a valid amount and a date.";
    return;
  }
  const item = {
    id: editingId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    description, amount, type: $("type").value,
    category: $("category").value, date: $("date").value,
    createdAt: Date.now()
  };
  transactions.push(item);
  saveData();
  render();
  closeForm();
});

$("openFormBtn").addEventListener("click", openForm);
$("emptyAddBtn").addEventListener("click", openForm);
$("closeFormBtn").addEventListener("click", closeForm);
$("cancelBtn").addEventListener("click", closeForm);
$("modalBackdrop").addEventListener("click", e => { if (e.target === $("modalBackdrop")) closeForm(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeForm(); });
$("searchInput").addEventListener("input", render);
$("typeFilter").addEventListener("change", render);

$("exportBtn").addEventListener("click", () => {
  if (!transactions.length) { alert("There are no transactions to export yet."); return; }
  const rows = [["Description", "Amount (INR)", "Type", "Category", "Date"],
    ...transactions.map(t => [t.description, t.amount, t.type, t.category, t.date])];
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], {type: "text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "paisatrack-transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
});

$("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const dark = document.body.classList.contains("dark");
  $("themeToggle").textContent = dark ? "☀" : "☾";
  localStorage.setItem("paisatrack_theme", dark ? "dark" : "light");
});
if (localStorage.getItem("paisatrack_theme") === "dark") {
  document.body.classList.add("dark");
  $("themeToggle").textContent = "☀";
}
$("today").textContent = new Date().toLocaleDateString("en-IN", {weekday:"short", day:"numeric", month:"short", year:"numeric"});
render();
