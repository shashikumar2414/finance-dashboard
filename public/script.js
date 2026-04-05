const STORAGE_KEY = "financeApp_users";
const CATEGORY_OPTIONS = [
  "Salary",
  "Shopping",
  "Food",
  "Needs",
  "Petrol",
  "Rent",
  "Bills",
  "Entertainment",
  "Travel",
  "Health",
  "Other",
];
const DEFAULT_TRANSACTIONS = [
  { id: 1, date: "2026-04-01", category: "Food", amount: 500, type: "Expense" },
  { id: 2, date: "2026-04-02", category: "Salary", amount: 50000, type: "Income" },
  { id: 3, date: "2026-04-03", category: "Travel", amount: 2000, type: "Expense" },
  { id: 4, date: "2026-03-15", category: "Freelance", amount: 10000, type: "Income" },
  { id: 5, date: "2026-03-20", category: "Rent", amount: 15000, type: "Expense" },
];

let currentUser = null;
let currentUserTransactions = [];
let isAdminMode = false;
let balanceChart = null;
let spendingChart = null;

function getAllUsers() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : { users: {} };
}

function saveAllUsers(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function createUser(username) {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return false;

  const data = getAllUsers();
  if (data.users[normalized]) {
    return false; // already exists
  }

  data.users[normalized] = { transactions: [...DEFAULT_TRANSACTIONS], isAdmin: false };
  console.log(`📝 User '${normalized}' created with ${DEFAULT_TRANSACTIONS.length} default transactions`);
  saveAllUsers(data);
  return true;
}

function getUserData(username) {
  const data = getAllUsers();
  return data.users[username] || { transactions: [], isAdmin: false };
}

function saveUserData(username, userData) {
  const data = getAllUsers();
  data.users[username] = userData;
  saveAllUsers(data);
}

function populateUserSelector() {
  const selector = document.getElementById("userSelector");
  const data = getAllUsers();

  selector.innerHTML = '<option value="" disabled>Select user</option>';
  Object.keys(data.users)
    .sort()
    .forEach((username) => {
      const option = document.createElement("option");
      option.value = username;
      option.textContent = username;
      selector.appendChild(option);
    });
}

function loadUserData(username) {
  if (!username) {
    clearDashboardState();
    return;
  }

  currentUser = username;
  const userData = getUserData(username);
  currentUserTransactions = userData.transactions || [];
  isAdminMode = userData.isAdmin;

  console.log(`✅ Loaded user '${username}' with ${currentUserTransactions.length} transactions`);
  console.log(`   Transactions data:`, currentUserTransactions);

  document.getElementById("userDisplay").textContent = username;
  document.getElementById("adminToggle").checked = isAdminMode;
  document.getElementById("adminLabel").textContent = isAdminMode ? "Admin" : "User";

  renderTransactions(userData.transactions.map((item) => ({ ...item, isEditing: false })));
  updateSummary();
  updateCharts();
  updateUI();
}

function switchUser(username) {
  if (!username) {
    currentUser = null;
    clearDashboardState();
    return;
  }

  document.getElementById("userSelector").value = username;
  loadUserData(username);
}

function promptAddUser() {
  const rawUsername = prompt("Enter username");
  if (rawUsername === null) return;

  const username = rawUsername.trim().toLowerCase();
  if (!username) {
    alert("Please enter a username");
    return;
  }

  if (!createUser(username)) {
    alert("Username already exists");
    return;
  }

  populateUserSelector();
  switchUser(username);
}

function deleteUser() {
  if (!currentUser) {
    alert("Please select a user to delete");
    return;
  }

  const confirmDelete = confirm(
    `Are you sure you want to delete this user and all their transactions?\n\nUser: ${currentUser}`
  );
  if (!confirmDelete) return;

  const data = getAllUsers();
  if (data.users[currentUser]) {
    delete data.users[currentUser];
    saveAllUsers(data);
  }

  const usernames = Object.keys(data.users).sort();

  populateUserSelector();

  if (usernames.length > 0) {
    switchUser(usernames[0]);
  } else {
    currentUser = null;
    clearDashboardState();
  }
}

function clearDashboardState() {
  currentUserTransactions = [];
  const tbody = document.querySelector("tbody");
  if (tbody) tbody.innerHTML = "";

  const tableWrapper = document.querySelector(".table-wrapper");
  if (tableWrapper) tableWrapper.style.display = "none";

  document.getElementById("userDisplay").textContent = "No user selected";
  const adminToggle = document.getElementById("adminToggle");
  if (adminToggle) adminToggle.checked = false;

  const adminLabel = document.getElementById("adminLabel");
  if (adminLabel) adminLabel.textContent = "User";

  document.getElementById("balanceValue").textContent = "Rs0";
  document.getElementById("incomeValue").textContent = "Rs0";
  document.getElementById("expenseValue").textContent = "Rs0";
  document.getElementById("topSpending").textContent = "No data available";

  if (balanceChart) {
    balanceChart.destroy();
    balanceChart = null;
  }
  if (spendingChart) {
    spendingChart.destroy();
    spendingChart = null;
  }
}

function handleLogout() {
  currentUser = null;
  isAdminMode = false;
  document.getElementById("userSelector").value = "";
  clearDashboardState();
  updateUI();
}

function handleAdminToggle() {
  const toggle = document.getElementById("adminToggle");
  isAdminMode = toggle.checked;
  document.getElementById("adminLabel").textContent = isAdminMode ? "Admin" : "User";

  if (currentUser) {
    updateLocalStorageFromTable();
  }

  updateUI();
}

function updateLocalStorageFromTable() {
  if (!currentUser) return;
  const tbody = document.querySelector("tbody");
  if (!tbody) return;

  const rows = Array.from(tbody.querySelectorAll(".transaction-row"));
  const transactions = rows.map((row) => {
    const cells = row.querySelectorAll(".view-mode");
    return {
      id: Number(row.dataset.id),
      date: cells[0].textContent,
      category: cells[1].textContent,
      amount: Number(cells[2].textContent.replace(/[^0-9.-]/g, "")),
      type: cells[3].textContent,
    };
  });

  currentUserTransactions = transactions;
  saveUserData(currentUser, { transactions, isAdmin: isAdminMode });
}

function scrollToSection(sectionId) {
  const element = document.getElementById(sectionId);
  if (element) {
    element.scrollIntoView({ behavior: "smooth" });
  }
}

function createTransactionRow(transaction) {
  const row = document.createElement("tr");
  row.classList.add("transaction-row");
  row.dataset.id = transaction.id;
  if (transaction.isEditing) {
    row.classList.add("editing");
  }

  const categoryOptions = CATEGORY_OPTIONS.map((category) => {
    const selected = category === transaction.category ? "selected" : "";
    return `<option value="${category}" ${selected}>${category}</option>`;
  }).join("");

  row.innerHTML = `
    <td>
      <span class="view-mode">${transaction.date}</span>
      <input type="date" class="edit-mode" value="${transaction.date}" />
    </td>
    <td>
      <span class="view-mode">${transaction.category}</span>
      <select class="edit-mode">${categoryOptions}</select>
    </td>
    <td>
      <span class="view-mode">Rs${Number(transaction.amount).toLocaleString()}</span>
      <input type="number" class="edit-mode" value="${transaction.amount}" min="0" />
    </td>
    <td>
      <span class="view-mode ${transaction.type.toLowerCase()}">${transaction.type}</span>
      <select class="edit-mode">
        <option value="Income" ${transaction.type === "Income" ? "selected" : ""}>Income</option>
        <option value="Expense" ${transaction.type === "Expense" ? "selected" : ""}>Expense</option>
      </select>
    </td>
    <td class="admin-only action-cell">
      <button class="action-btn edit-btn" title="Edit transaction" aria-label="Edit"><i class="fa-solid fa-pencil"></i></button>
      <button class="action-btn save-btn" title="Save transaction" aria-label="Save"><i class="fa-solid fa-floppy-disk"></i></button>
      <button class="action-btn cancel-btn" title="Cancel" aria-label="Cancel"><i class="fa-solid fa-xmark"></i></button>
      <button class="action-btn delete-btn" title="Delete transaction" aria-label="Delete"><i class="fa-solid fa-trash"></i></button>
    </td>
  `;

  return row;
}

function renderTransactions(transactions) {
  currentUserTransactions = transactions;
  const tbody = document.querySelector("tbody");
  tbody.innerHTML = "";
  transactions.forEach((transaction) => {
    tbody.appendChild(createTransactionRow(transaction));
  });

  const tableWrapper = document.querySelector(".table-wrapper");
  if (tableWrapper) tableWrapper.style.display = "";

  updateUI();
  updateSummary();
  updateCharts();
}

function getTopSpendingCategory() {
  const categories = {};
  currentUserTransactions.forEach((transaction) => {
    if (transaction.type === "Expense") {
      const amount = Number(transaction.amount) || 0;
      const category = transaction.category || "Uncategorized";
      categories[category] = (categories[category] || 0) + amount;
    }
  });

  let topCategory = null;
  let maxAmount = 0;
  for (const [cat, amt] of Object.entries(categories)) {
    if (amt > maxAmount) {
      maxAmount = amt;
      topCategory = cat;
    }
  }
  return { category: topCategory, amount: maxAmount, categories };
}

function getMonthlyComparison() {
  const months = {};

  currentUserTransactions.forEach((transaction) => {
    const dateStr = String(transaction.date || "").split("-").slice(0, 2).join("-");
    if (!dateStr) return;

    if (!months[dateStr]) {
      months[dateStr] = { income: 0, expense: 0 };
    }

    const amount = Number(transaction.amount) || 0;
    if (transaction.type === "Income") {
      months[dateStr].income += amount;
    } else if (transaction.type === "Expense") {
      months[dateStr].expense += amount;
    }
  });

  const sortedMonths = Object.keys(months).sort();
  if (sortedMonths.length < 2) {
    return null;
  }

  const currentMonth = sortedMonths[sortedMonths.length - 1];
  const previousMonth = sortedMonths[sortedMonths.length - 2];

  const currentExpense = months[currentMonth].expense;
  const previousExpense = months[previousMonth].expense;
  const difference = currentExpense - previousExpense;

  return {
    currentMonth,
    previousMonth,
    currentExpense,
    previousExpense,
    difference,
    message: difference > 0
      ? `Spending increased by ₹${Math.abs(difference).toLocaleString()} compared to last month`
      : `Spending decreased by ₹${Math.abs(difference).toLocaleString()} compared to last month`,
  };
}

function getUsefulObservations() {
  const observations = [];

  // Guard: no transactions at all
  if (!currentUserTransactions || currentUserTransactions.length === 0) {
    console.warn("⚠️ No transactions available for insights");
    observations.push("✨ No transactions recorded yet. Start tracking your finances!");
    return observations;
  }
  
  console.log(`📊 Generating insights from ${currentUserTransactions.length} transactions`);

  let totalIncome = 0;
  let totalExpenseAmount = 0;

  currentUserTransactions.forEach((transaction) => {
    const amount = Number(transaction.amount) || 0;
    if (transaction.type === "Income") {
      totalIncome += amount;
    } else if (transaction.type === "Expense") {
      totalExpenseAmount += amount;
    }
  });

  // Guard: no income or expense data
  if (totalIncome === 0 && totalExpenseAmount === 0) {
    observations.push("💡 No income or expense data available.");
    return observations;
  }

  // Income/Expense comparison
  if (totalExpenseAmount > totalIncome) {
    observations.push(`⚠️ Warning: You are spending more than you earn (₹${(totalExpenseAmount - totalIncome).toLocaleString()})`);
  } else if (totalIncome > totalExpenseAmount) {
    const savings = totalIncome - totalExpenseAmount;
    observations.push(`✅ Good: You are saving money (₹${savings.toLocaleString()})`);
  } else if (totalIncome > 0 && totalIncome === totalExpenseAmount) {
    observations.push(`⚡ Balanced: Income equals expenses (₹${totalIncome.toLocaleString()})`);
  }

  // Top spending category analysis
  const topSpending = getTopSpendingCategory();
  if (topSpending.category && totalExpenseAmount > 0) {
    const percentage = (topSpending.amount / totalExpenseAmount) * 100;
    if (percentage > 50) {
      observations.push(`💰 High spending on ${topSpending.category} (${percentage.toFixed(1)}% of expenses)`);
    } else if (percentage > 30) {
      observations.push(`${topSpending.category} is your top spending category (${percentage.toFixed(1)}%)`);
    }
  }

  // Monthly trend comparison
  const monthlyComp = getMonthlyComparison();
  if (monthlyComp) {
    observations.push(`📊 ${monthlyComp.message}`);
  }

  return observations.length > 0 ? observations : ["✨ Keep tracking your transactions to get insights!"];
}

function renderInsightsSummary() {
  const insightsList = document.getElementById("insightsList");
  if (!insightsList) {
    console.error("❌ ERROR: Insights list element with ID 'insightsList' not found in DOM");
    return;
  }

  // Debug: Log current state
  console.log("\n=== INSIGHTS RENDER CYCLE ===");
  console.log("👤 Current User:", currentUser);
  console.log("📊 Transactions:", {count: currentUserTransactions?.length || 0, data: currentUserTransactions});

  const observations = getUsefulObservations();

  console.log("💡 Generated Observations:", observations);
  console.log("✅ Rendering...", observations.length, "insights");

  // Always render something - never leave empty
  if (!observations || observations.length === 0) {
    insightsList.innerHTML = "<li>✨ No insights available yet. Add more transactions!</li>";
    console.log("⚠️ No observations generated, showing fallback message");
    return;
  }

  insightsList.innerHTML = observations
    .map((obs) => `<li>${obs}</li>`)
    .join("");
  
  console.log("✅ Insights rendered successfully to DOM");
  console.log("=== END RENDER CYCLE ===\n");
}


function updateSummary() {
  const rows = document.querySelectorAll(".transaction-row");
  let totalIncome = 0;
  let totalExpenses = 0;

  rows.forEach((row) => {
    const cells = row.querySelectorAll(".view-mode");
    if (cells.length < 4) return;
    const amount = Number(cells[2].textContent.replace(/[^0-9.-]/g, ""));
    const type = cells[3].textContent;
    if (type === "Income") totalIncome += amount;
    else totalExpenses += amount;
  });

  const balance = totalIncome - totalExpenses;
  document.getElementById("balanceValue").textContent = `Rs${balance.toLocaleString()}`;
  document.getElementById("incomeValue").textContent = `Rs${totalIncome.toLocaleString()}`;
  document.getElementById("expenseValue").textContent = `Rs${totalExpenses.toLocaleString()}`;

  // Update top spending category
  const topData = getTopSpendingCategory();
  const displayText = topData.category ? `${topData.category} - ₹${topData.amount.toLocaleString()}` : "No data available";
  document.getElementById("topSpending").textContent = displayText;
}

function updateCharts() {
  drawBalanceTrendChart();
  drawSpendingChart();
  renderInsightsSummary();
}

function updateUI() {
  document.body.classList.toggle("admin-mode", isAdminMode);
  if (!isAdminMode) {
    document.querySelectorAll(".transaction-row.editing").forEach((row) => {
      row.classList.remove("editing");
    });
  }
}

function handleAddTransaction() {
  if (!currentUser) {
    alert("Please select a user before adding a transaction.");
    return;
  }
  if (!isAdminMode) return;

  const nextId = Date.now();
  const newTransaction = {
    id: nextId,
    date: new Date().toISOString().slice(0, 10),
    category: CATEGORY_OPTIONS[0],
    amount: 0,
    type: "Expense",
    isEditing: true,
  };

  const transactions = [newTransaction, ...currentUserTransactions];

  renderTransactions(transactions);
}

function getBalanceTrendData(transactions) {
  if (!transactions || transactions.length === 0) {
    return [];
  }

  const sorted = transactions.slice().sort((a, b) => new Date(a.date) - new Date(b.date));

  let cumulativeBalance = 0;
  return sorted.map((transaction) => {
    const amount = Number(transaction.amount) || 0;
    const type = String(transaction.type).trim();

    if (type === "Income") {
      cumulativeBalance += amount;
    } else {
      cumulativeBalance -= amount;
    }

    return {
      date: transaction.date,
      balance: cumulativeBalance,
    };
  });
}

function drawBalanceTrendChart() {
  const canvas = document.getElementById("balanceTrendChart");
  if (!canvas) return;

  if (balanceChart) {
    balanceChart.destroy();
    balanceChart = null;
  }

  const trendData = getBalanceTrendData(currentUserTransactions);

  if (!trendData || trendData.length === 0) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#64748b";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("No data available", canvas.width / 2, canvas.height / 2);
    return;
  }

  balanceChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: trendData.map((d) => d.date),
      datasets: [
        {
          label: "Balance Trend",
          data: trendData.map((d) => d.balance),
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          fill: true,
          tension: 0.1,
          borderWidth: 2,
          pointRadius: 4,
          pointBackgroundColor: "#3b82f6",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointHoverRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: "#475569",
            font: { size: 12, weight: "500" },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            color: "#64748b",
            callback: function(value) {
              return "Rs" + value.toLocaleString();
            }
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
        x: {
          grid: {
            display: false,
          },
          ticks: {
            color: "#64748b",
          },
        },
      },
    },
  });
}


function drawSpendingChart() {
  const canvas = document.getElementById("spendingChart");
  if (!canvas) return;

  if (spendingChart) {
    spendingChart.destroy();
    spendingChart = null;
  }

  const categories = {};
  currentUserTransactions.forEach((transaction) => {
    if (transaction.type === "Expense") {
      const amount = Number(transaction.amount) || 0;
      const category = transaction.category;
      categories[category] = (categories[category] || 0) + amount;
    }
  });

  const keys = Object.keys(categories);
  if (!keys.length) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#64748b";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("No expense data", canvas.width / 2, canvas.height / 2);
    return;
  }

  const palette = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

  spendingChart = new Chart(canvas, {
    type: "pie",
    data: {
      labels: keys,
      datasets: [
        {
          data: keys.map((key) => categories[key]),
          backgroundColor: keys.map((_, index) => palette[index % palette.length]),
          borderColor: keys.map(() => "#ffffff"),
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#475569",
            font: { size: 12, weight: "500" },
          },
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.label + ": Rs" + context.parsed.toLocaleString();
            }
          }
        }
      },
    },
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const addUserBtn = document.getElementById("addUserBtn");
  const userSelector = document.getElementById("userSelector");
  const deleteUserBtn = document.getElementById("deleteUserBtn");
  const adminToggle = document.getElementById("adminToggle");
  const addButton = document.getElementById("addTransactionBtn");
  const tbody = document.querySelector("tbody");

  function updateAdminState() {
    document.body.classList.toggle("admin-mode", isAdminMode);
    if (!isAdminMode) {
      tbody.querySelectorAll(".transaction-row.editing").forEach((row) => row.classList.remove("editing"));
    }
  }

  addUserBtn.addEventListener("click", promptAddUser);
  userSelector.addEventListener("change", (event) => switchUser(event.target.value));
  deleteUserBtn.addEventListener("click", deleteUser);
  adminToggle.addEventListener("change", handleAdminToggle);
  addButton.addEventListener("click", handleAddTransaction);

  tbody.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    const row = button.closest(".transaction-row");
    if (!row) return;

    if (button.classList.contains("edit-btn")) {
      if (!isAdminMode) return;
      row.classList.add("editing");
      return;
    }

    if (button.classList.contains("save-btn")) {
      if (!isAdminMode) return;
      const dateInput = row.querySelector("input[type='date']");
      const categorySelect = row.querySelectorAll("select.edit-mode")[0];
      const amountInput = row.querySelector("input[type='number']");
      const typeSelect = row.querySelectorAll("select.edit-mode")[1];

      const date = dateInput.value;
      const category = categorySelect.value;
      const amount = Number(amountInput.value);
      const type = typeSelect.value;

      if (!date) {
        alert("All fields are required");
        dateInput.focus();
        return;
      }
      if (!category) {
        alert("All fields are required");
        categorySelect.focus();
        return;
      }
      if (!amount || isNaN(amount) || amount <= 0) {
        alert("All fields are required");
        amountInput.focus();
        return;
      }
      if (!type || (type !== "Income" && type !== "Expense")) {
        alert("All fields are required");
        typeSelect.focus();
        return;
      }

      const views = row.querySelectorAll(".view-mode");
      views[0].textContent = date;
      views[1].textContent = category;
      views[2].textContent = `Rs${amount.toLocaleString()}`;
      views[3].textContent = type;
      views[3].className = `view-mode ${type.toLowerCase()}`;

      row.classList.remove("editing");
      updateLocalStorageFromTable();
      updateSummary();
      updateCharts();
      return;
    }

    if (button.classList.contains("cancel-btn")) {
      if (!isAdminMode) return;
      row.classList.remove("editing");
      return;
    }

    if (button.classList.contains("delete-btn")) {
      if (!isAdminMode) return;
      if (confirm("Remove this transaction?")) {
        row.remove();
        updateLocalStorageFromTable();
        updateSummary();
        updateCharts();
      }
      return;
    }
  });

  populateUserSelector();
  const allUsers = getAllUsers();
  const usernames = Object.keys(allUsers.users).sort();
  if (usernames.length) {
    switchUser(usernames[0]);
  } else {
    clearDashboardState();
  }

  updateAdminState();
});
