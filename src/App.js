import React, { useState, useEffect } from "react";
import "./App.css";

// Default transactions template
const DEFAULT_TRANSACTIONS = [
  { id: 1, date: "2026-04-01", category: "Food", amount: 500, type: "Expense" },
  { id: 2, date: "2026-04-02", category: "Salary", amount: 50000, type: "Income" },
  { id: 3, date: "2026-04-03", category: "Travel", amount: 2000, type: "Expense" },
  { id: 4, date: "2026-03-15", category: "Freelance", amount: 10000, type: "Income" },
  { id: 5, date: "2026-03-20", category: "Rent", amount: 15000, type: "Expense" },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loginUsername, setLoginUsername] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [newTransaction, setNewTransaction] = useState({
    date: "",
    category: "",
    amount: "",
    type: "Expense",
  });

  // ========================
  // MULTI-USER PERSONALIZATION
  // ========================
  const STORAGE_KEY_PREFIX = "financeApp_user_";
  const STORAGE_USERS_KEY = "financeApp_allUsers";

  const getUserStorageKey = (username) => `${STORAGE_KEY_PREFIX}${username}`;

  const loadUserData = (username) => {
    const key = getUserStorageKey(username);
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : { transactions: DEFAULT_TRANSACTIONS, isAdmin: false };
  };

  const saveUserData = (username, data) => {
    const key = getUserStorageKey(username);
    localStorage.setItem(key, JSON.stringify(data));
  };

  const handleLogin = () => {
    if (!loginUsername.trim()) {
      alert("Please enter a username");
      return;
    }
    const userData = loadUserData(loginUsername);
    setCurrentUser(loginUsername);
    setTransactions(userData.transactions || DEFAULT_TRANSACTIONS);
    setIsAdmin(userData.isAdmin || false);
    setLoginUsername("");
  };

  const handleLogout = () => {
    if (currentUser) {
      saveUserData(currentUser, { transactions, isAdmin });
    }
    setCurrentUser(null);
    setTransactions([]);
    setIsAdmin(false);
  };

  // Save data whenever it changes
  useEffect(() => {
    if (currentUser) {
      saveUserData(currentUser, { transactions, isAdmin });
    }
  }, [transactions, isAdmin, currentUser]);

  // ========================
  // CALCULATIONS
  // ========================
  const totalIncome = transactions
    .filter((t) => t.type === "Income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === "Expense")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalBalance = totalIncome - totalExpenses;

  const filteredTransactions = transactions
    .filter((t) =>
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.type.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "date") return new Date(a.date) - new Date(b.date);
      if (sortBy === "amount") return b.amount - a.amount;
      if (sortBy === "category") return a.category.localeCompare(b.category);
      return 0;
    });

  const categorySpending = transactions
    .filter((t) => t.type === "Expense")
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const topCategory = Object.entries(categorySpending).reduce(
    (max, [cat, amt]) => (amt > max.amt ? { cat, amt } : max),
    { cat: "None", amt: 0 }
  );

  const monthlyData = transactions.reduce((acc, t) => {
    const month = t.date.slice(0, 7);
    acc[month] = acc[month] || { income: 0, expense: 0 };
    if (t.type === "Income") acc[month].income += t.amount;
    else acc[month].expense += t.amount;
    return acc;
  }, {});

  const currentMonth = "2026-04";
  const lastMonth = "2026-03";
  const currentBalance = (monthlyData[currentMonth]?.income || 0) - (monthlyData[currentMonth]?.expense || 0);
  const lastBalance = (monthlyData[lastMonth]?.income || 0) - (monthlyData[lastMonth]?.expense || 0);
  const growth = lastBalance ? ((currentBalance - lastBalance) / lastBalance * 100).toFixed(1) : 0;

  // ========================
  // HANDLERS
  // ========================
  const handleAddTransaction = () => {
    if (!newTransaction.date || !newTransaction.category || !newTransaction.amount) return;
    const id = Math.max(...transactions.map((t) => t.id), 0) + 1;
    setTransactions([...transactions, { ...newTransaction, id, amount: Number(newTransaction.amount) }]);
    setNewTransaction({ date: "", category: "", amount: "", type: "Expense" });
  };

  const handleEdit = (transaction) => {
    setEditingTransaction({ ...transaction });
  };

  const handleSave = () => {
    setTransactions(transactions.map((t) => (t.id === editingTransaction.id ? editingTransaction : t)));
    setEditingTransaction(null);
  };

  const handleCancel = () => {
    setEditingTransaction(null);
  };

  const updateEditing = (field, value) => {
    setEditingTransaction({
      ...editingTransaction,
      [field]: field === "amount" ? Number(value) : value,
    });
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this transaction?")) {
      setTransactions(transactions.filter((t) => t.id !== id));
    }
  };

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  // ========================
  // LOGIN SCREEN
  // ========================
  if (!currentUser) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h1 className="app-title">Financial Management</h1>
          <p className="subtitle">Manage your finances with ease</p>
          <div className="login-form">
            <input
              type="text"
              placeholder="Enter your username"
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleLogin()}
              className="login-input"
            />
            <button onClick={handleLogin} className="login-button">
              Login
            </button>
          </div>
          <p className="login-hint">👤 Multi-user support • Each user has their own data</p>
        </div>
      </div>
    );
  }

  // ========================
  // MAIN APP
  // ========================
  return (
    <div className="container">
      <aside className="sidebar">
        <h2 className="logo">Financial Management</h2>
        <nav>
          <ul>
            <li onClick={() => scrollToSection("dashboard")} className="active">
              📊 Dashboard
            </li>
            <li onClick={() => scrollToSection("transactions")}>
              📋 Transactions
            </li>
            <li onClick={() => scrollToSection("insights")}>
              💡 Insights
            </li>
          </ul>
        </nav>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </aside>

      <main className="main">
        <header className="topbar">
          <h1 id="dashboard">Dashboard</h1>
          <div className="topbar-right">
            <div className="user-badge">
              <span className="user-avatar">👤</span>
              <span className="username">{currentUser}</span>
            </div>

            <div className="toggle-switch">
              <input
                type="checkbox"
                id="adminToggle"
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
              />
              <label htmlFor="adminToggle" className="switch-label">
                <span className="toggle-dot"></span>
                <span className="toggle-text">{isAdmin ? "Admin" : "User"}</span>
              </label>
            </div>
          </div>
        </header>

        <section className="cards">
          <div className="card">
            <h3>Total Balance</h3>
            <p className="amount">₹{totalBalance.toLocaleString()}</p>
          </div>
          <div className="card">
            <h3>Income</h3>
            <p className="amount income-text">₹{totalIncome.toLocaleString()}</p>
          </div>
          <div className="card">
            <h3>Expenses</h3>
            <p className="amount expense-text">₹{totalExpenses.toLocaleString()}</p>
          </div>
        </section>

        <section className="charts">
          <div className="chart-box">
            <h4>Balance Trend</h4>
            <svg width="100%" height="150" className="line-chart">
              {(() => {
                const months = Object.entries(monthlyData).sort();
                const maxBalance = Math.max(...months.map(([_, d]) => d.income - d.expense), 1);
                const width = 100 / (months.length + 1);
                const points = months.map(([month, data], i) => {
                  const balance = data.income - data.expense;
                  const x = (i + 1) * width;
                  const y = 150 - (balance / maxBalance) * 130;
                  return { x, y, balance, month };
                });

                return (
                  <>
                    {/* Grid lines */}
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <line key={`grid-${pct}`} x1="40" y1={150 - (pct / 100) * 130} x2="100%" y2={150 - (pct / 100) * 130} stroke="#e2e8f0" strokeDasharray="4" />
                    ))}
                    {/* Y-axis */}
                    <line x1="40" y1="10" x2="40" y2="150" stroke="#cbd5e1" strokeWidth="2" />
                    {/* X-axis */}
                    <line x1="40" y1="150" x2="100%" y2="150" stroke="#cbd5e1" strokeWidth="2" />
                    {/* Y-axis labels */}
                    {[0, 25, 50, 75, 100].map((pct) => (
                      <text key={`label-${pct}`} x="35" y={155 - (pct / 100) * 130} fontSize="10" fill="#64748b" textAnchor="end">
                        ₹{Math.round((pct / 100) * maxBalance).toLocaleString()}
                      </text>
                    ))}
                    {/* Line path */}
                    {points.length > 0 && (
                      <polyline
                        points={points.map(p => `${p.x}% ${p.y}`).join(" ")}
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="2"
                      />
                    )}
                    {/* Data points */}
                    {points.map((point) => (
                      <g key={point.month}>
                        <circle cx={`${point.x}%`} cy={point.y} r="4" fill="#3b82f6" />
                        <text x={`${point.x}%`} y="165" fontSize="11" fill="#64748b" textAnchor="middle">
                          {point.month}
                        </text>
                        <title>{`${point.month}: ₹${point.balance.toLocaleString()}`}</title>
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
          <div className="chart-box">
            <h4>Spending Breakdown</h4>
            <div className="simple-chart">
              {Object.entries(categorySpending).map(([cat, amt]) => (
                <div key={cat} className="bar" style={{ height: `${amt / 100}px` }}>
                  {cat}: ₹{amt.toLocaleString()}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="transactions" id="transactions">
          <div className="section-header">
            <h2>Transactions</h2>
            <div className="controls">
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                <option value="date">Sort by Date</option>
                <option value="amount">Sort by Amount</option>
                <option value="category">Sort by Category</option>
              </select>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Type</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map((t) => (
                <tr key={t.id}>
                  <td>
                    {editingTransaction && editingTransaction.id === t.id ? (
                      <input
                        type="date"
                        value={editingTransaction.date}
                        onChange={(e) => updateEditing('date', e.target.value)}
                      />
                    ) : (
                      t.date
                    )}
                  </td>
                  <td>
                    {editingTransaction && editingTransaction.id === t.id ? (
                      <input
                        type="text"
                        value={editingTransaction.category}
                        onChange={(e) => updateEditing('category', e.target.value)}
                      />
                    ) : (
                      t.category
                    )}
                  </td>
                  <td>
                    {editingTransaction && editingTransaction.id === t.id ? (
                      <input
                        type="number"
                        value={editingTransaction.amount}
                        onChange={(e) => updateEditing('amount', e.target.value)}
                      />
                    ) : (
                      `₹${t.amount.toLocaleString()}`
                    )}
                  </td>
                  <td className={t.type.toLowerCase()}>
                    {editingTransaction && editingTransaction.id === t.id ? (
                      <select
                        value={editingTransaction.type}
                        onChange={(e) => updateEditing('type', e.target.value)}
                      >
                        <option value="Expense">Expense</option>
                        <option value="Income">Income</option>
                      </select>
                    ) : (
                      t.type
                    )}
                  </td>
                  {isAdmin && (
                    <td>
                      {editingTransaction && editingTransaction.id === t.id ? (
                        <>
                          <button
                            onClick={handleSave}
                            className="btn-save"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancel}
                            className="btn-cancel"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEdit(t)}
                            className="btn-edit"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(t.id)}
                            className="btn-delete"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {filteredTransactions.length === 0 && (
            <p className="no-data">No transactions found.</p>
          )}
          {isAdmin && (
            <div className="add-form">
              <input
                type="date"
                value={newTransaction.date}
                onChange={(e) =>
                  setNewTransaction({ ...newTransaction, date: e.target.value })
                }
              />
              <input
                type="text"
                placeholder="Category"
                value={newTransaction.category}
                onChange={(e) =>
                  setNewTransaction({
                    ...newTransaction,
                    category: e.target.value,
                  })
                }
              />
              <input
                type="number"
                placeholder="Amount"
                value={newTransaction.amount}
                onChange={(e) =>
                  setNewTransaction({ ...newTransaction, amount: e.target.value })
                }
              />
              <select
                value={newTransaction.type}
                onChange={(e) =>
                  setNewTransaction({ ...newTransaction, type: e.target.value })
                }
              >
                <option value="Expense">Expense</option>
                <option value="Income">Income</option>
              </select>
              <button onClick={handleAddTransaction} className="btn-add">
                + Add Transaction
              </button>
            </div>
          )}
        </section>

        <section className="insights" id="insights">
          <div className="insight-box">
            <h3>🏆 Top Spending</h3>
            <p>
              {topCategory.cat} - ₹{topCategory.amt.toLocaleString()}
            </p>
          </div>
          <div className="insight-box">
            <h3>📈 Monthly Growth</h3>
            <p>{growth}% from last month</p>
          </div>
        </section>
      </main>
    </div>
  );
}