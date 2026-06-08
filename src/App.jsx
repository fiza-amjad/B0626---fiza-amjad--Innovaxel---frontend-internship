// =====================================================
// EXPENSE TRACKER - Simple & Easy to Explain Version
// Stack: React + Recharts + localStorage
// =====================================================

import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ─────────────────────────────────────────────────────
// 1. FIXED DATA (never changes, defined outside component)
// ─────────────────────────────────────────────────────

const CATEGORIES = ["Food", "Transport", "Utilities", "Health", "Shopping", "Entertainment", "Other"];

// One color per category — used in badges and pie chart
const COLORS = ["#f97316","#3b82f6","#10b981","#f59e0b","#8b5cf6","#ec4899","#6366f1"];

// ─────────────────────────────────────────────────────
// 2. HELPER FUNCTIONS
// ─────────────────────────────────────────────────────

// Load saved expenses from browser storage
function loadFromStorage() {
  const saved = localStorage.getItem("my_expenses");
  if (saved) {
    return JSON.parse(saved); // string → JS array
  }
  return []; // nothing saved yet
}

// Save expenses to browser storage
function saveToStorage(list) {
  localStorage.setItem("my_expenses", JSON.stringify(list)); // array → string
}

// Show amount as: ₨2,200
function formatMoney(amount) {
  return "₨" + Number(amount).toLocaleString();
}

// Get today as "2026-06-08" — used as default date in form
function getToday() {
  return new Date().toISOString().split("T")[0];
}

// Simple unique ID using current timestamp
function makeId() {
  return Date.now().toString();
}

// ─────────────────────────────────────────────────────
// 3. MAIN APP COMPONENT
// ─────────────────────────────────────────────────────

export default function App() {

  // ── ALL STATE VARIABLES ──────────────────────────────

  const [expenses, setExpenses]           = useState(loadFromStorage); // all expenses
  const [showForm, setShowForm]           = useState(false);           // show/hide form modal
  const [editingExpense, setEditingExpense] = useState(null);          // null = adding, object = editing
  const [activeTab, setActiveTab]         = useState("list");          // "list" or "summary"
  const [searchText, setSearchText]       = useState("");              // search box value
  const [filterCategory, setFilterCategory] = useState("All");        // category filter

  // Form fields — all in one object
  const [form, setForm] = useState({
    title: "", amount: "", category: "Food", date: getToday(), notes: "",
  });

  // Validation error messages
  const [errors, setErrors] = useState({});

  // ── AUTO-SAVE TO LOCALSTORAGE ────────────────────────
  // Runs every time 'expenses' array changes
  useEffect(() => {
    saveToStorage(expenses);
  }, [expenses]);

  // ── FORM HANDLERS ────────────────────────────────────

  // Called on every input change — updates that one field
  function handleInputChange(field, value) {
    setForm({ ...form, [field]: value });
    setErrors({ ...errors, [field]: "" }); // clear error for this field
  }

  // Check all fields before saving
  function validateForm() {
    const newErrors = {};
    if (!form.title.trim())              newErrors.title  = "Title is required";
    if (!form.amount || Number(form.amount) <= 0) newErrors.amount = "Enter a valid amount greater than 0";
    if (!form.date)                      newErrors.date   = "Date is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0; // true = no errors
  }

  // Open form to ADD
  function openAddForm() {
    setEditingExpense(null);
    setForm({ title: "", amount: "", category: "Food", date: getToday(), notes: "" });
    setErrors({});
    setShowForm(true);
  }

  // Open form to EDIT — pre-fill with existing data
  function openEditForm(expense) {
    setEditingExpense(expense);
    setForm({
      title:    expense.title,
      amount:   expense.amount,
      category: expense.category,
      date:     expense.date,
      notes:    expense.notes,
    });
    setErrors({});
    setShowForm(true);
  }

  // Close form
  function closeForm() {
    setShowForm(false);
    setEditingExpense(null);
    setErrors({});
  }

  // ── SAVE (Add or Update) ─────────────────────────────

  function handleSave() {
    if (!validateForm()) return; // stop if errors exist

    if (editingExpense) {
      // UPDATE: go through all expenses, replace the matching one
      const updated = expenses.map((exp) => {
        if (exp.id === editingExpense.id) {
          return { ...form, amount: Number(form.amount), id: exp.id };
        }
        return exp;
      });
      setExpenses(updated);
    } else {
      // ADD: build new expense object and put it at the top
      const newExpense = {
        id:       makeId(),
        title:    form.title,
        amount:   Number(form.amount),
        category: form.category,
        date:     form.date,
        notes:    form.notes,
      };
      setExpenses([newExpense, ...expenses]);
    }

    closeForm();
  }

  // ── DELETE ───────────────────────────────────────────

  function handleDelete(id) {
    const ok = window.confirm("Delete this expense?");
    if (!ok) return;
    const remaining = expenses.filter((exp) => exp.id !== id);
    setExpenses(remaining);
  }

  // ── FILTERING ────────────────────────────────────────

  function getFilteredList() {
    let list = [...expenses];

    // Filter by category
    if (filterCategory !== "All") {
      list = list.filter((exp) => exp.category === filterCategory);
    }

    // Filter by search text
    if (searchText.trim() !== "") {
      list = list.filter((exp) =>
        exp.title.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    // Sort newest date first
    list.sort((a, b) => b.date.localeCompare(a.date));

    return list;
  }

  // ── SUMMARY DATA ─────────────────────────────────────

  function getTotalSpent() {
    return expenses.reduce((sum, exp) => sum + exp.amount, 0);
  }

  // Group by category for pie chart
  function getCategoryData() {
    const groups = {};
    expenses.forEach((exp) => {
      if (groups[exp.category]) {
        groups[exp.category] += exp.amount;
      } else {
        groups[exp.category] = exp.amount;
      }
    });
    // Recharts needs: [{ name: "Food", value: 5000 }, ...]
    return Object.entries(groups).map(([name, value]) => ({ name, value }));
  }

  const filteredList  = getFilteredList();
  const categoryData  = getCategoryData();

  // ─────────────────────────────────────────────────────
  // 4. RENDER
  // ─────────────────────────────────────────────────────

  return (
    <div style={S.page}>

      {/* ── HEADER ── */}
      <div style={S.header}>
        <h1 style={S.logo}>💰 Xpense Tracker</h1>
        <button style={S.addBtn} onClick={openAddForm}>+ Add Expense</button>
      </div>

      {/* ── TABS ── */}
      <div style={S.tabs}>
        <button style={activeTab === "list"    ? S.tabOn : S.tabOff} onClick={() => setActiveTab("list")}>📋 Expenses</button>
        <button style={activeTab === "summary" ? S.tabOn : S.tabOff} onClick={() => setActiveTab("summary")}>📊 Summary</button>
      </div>

      {/* ══════════════════════════════════════════════ */}
      {/* EXPENSES TAB                                  */}
      {/* ══════════════════════════════════════════════ */}
      {activeTab === "list" && (
        <div>

          {/* Search + Category Filter */}
          <div style={S.filterRow}>
            <input
              placeholder="Search by title..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={S.input}
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              style={S.input}
            >
              <option>All</option>
              {CATEGORIES.map((cat) => <option key={cat}>{cat}</option>)}
            </select>
          </div>

          {/* Empty state */}
          {filteredList.length === 0 && (
            <div style={S.emptyBox}>
              <p>No expenses found. Add one to get started!</p>
            </div>
          )}

          {/* Expense Cards */}
          {filteredList.map((exp) => (
            <div key={exp.id} style={S.card}>

              {/* Left: info */}
              <div style={{ flex: 1 }}>
                <div style={S.cardTitle}>{exp.title}</div>
                <div style={{ display:"flex", gap:8, alignItems:"center", marginTop:5 }}>
                  {/* Colored category badge */}
                  <span style={{ ...S.badge, background: COLORS[CATEGORIES.indexOf(exp.category)] }}>
                    {exp.category}
                  </span>
                  <span style={S.cardDate}>{exp.date}</span>
                </div>
                {exp.notes && <div style={S.cardNotes}>{exp.notes}</div>}
              </div>

              {/* Right: amount + buttons */}
              <div style={{ textAlign:"right" }}>
                <div style={S.cardAmount}>{formatMoney(exp.amount)}</div>
                <div style={{ display:"flex", gap:6, marginTop:8 }}>
                  <button style={S.editBtn}   onClick={() => openEditForm(exp)}>Edit</button>
                  <button style={S.deleteBtn} onClick={() => handleDelete(exp.id)}>Delete</button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* SUMMARY TAB                                   */}
      {/* ══════════════════════════════════════════════ */}
      {activeTab === "summary" && (
        <div>

          {/* Total spent card */}
          <div style={S.totalCard}>
            <div style={S.totalLabel}>Total Spent</div>
            <div style={S.totalAmount}>{formatMoney(getTotalSpent())}</div>
            <div style={{ color:"#64748b", fontSize:13 }}>{expenses.length} transactions</div>
          </div>

          {/* Pie Chart */}
          {categoryData.length === 0 ? (
            <div style={S.emptyBox}><p>No data yet.</p></div>
          ) : (
            <div style={S.chartBox}>
              <h3 style={{ margin:"0 0 16px", color:"#e2e8f0" }}>Spending by Category</h3>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%" cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(value)} />
                </PieChart>
              </ResponsiveContainer>

              {/* Category list under chart */}
              <div style={{ marginTop:16, borderTop:"1px solid rgba(255,255,255,.06)", paddingTop:12 }}>
                {categoryData.map((item, index) => (
                  <div key={item.name} style={S.breakRow}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{ width:10, height:10, borderRadius:"50%", background: COLORS[index % COLORS.length] }} />
                      <span style={{ color:"#cbd5e1" }}>{item.name}</span>
                    </div>
                    <span style={{ color:"#f97316", fontWeight:700 }}>{formatMoney(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* FORM MODAL (Add / Edit)                       */}
      {/* ══════════════════════════════════════════════ */}
      {showForm && (
        // Dark overlay — clicking it closes the modal
        <div style={S.overlay} onClick={closeForm}>

          {/* Modal box — stopPropagation stops overlay click from firing */}
          <div style={S.modal} onClick={(e) => e.stopPropagation()}>

            <h2 style={{ margin:"0 0 20px", color:"#e2e8f0" }}>
              {editingExpense ? "Edit Expense" : "Add New Expense"}
            </h2>

            {/* Title input */}
            <label style={S.label}>Title *</label>
            <input
              style={{ ...S.input, borderColor: errors.title ? "red" : "rgba(255,255,255,.1)" }}
              placeholder="e.g. Dinner with friends"
              value={form.title}
              onChange={(e) => handleInputChange("title", e.target.value)}
            />
            {errors.title && <p style={S.errorText}>{errors.title}</p>}

            {/* Amount input */}
            <label style={S.label}>Amount (PKR) *</label>
            <input
              style={{ ...S.input, borderColor: errors.amount ? "red" : "rgba(255,255,255,.1)" }}
              type="number" min="0" placeholder="e.g. 2200"
              value={form.amount}
              onChange={(e) => handleInputChange("amount", e.target.value)}
            />
            {errors.amount && <p style={S.errorText}>{errors.amount}</p>}

            {/* Category dropdown */}
            <label style={S.label}>Category</label>
            <select
              style={S.input}
              value={form.category}
              onChange={(e) => handleInputChange("category", e.target.value)}
            >
              {CATEGORIES.map((cat) => <option key={cat}>{cat}</option>)}
            </select>

            {/* Date input */}
            <label style={S.label}>Date *</label>
            <input
              style={{ ...S.input, borderColor: errors.date ? "red" : "rgba(255,255,255,.1)" }}
              type="date"
              value={form.date}
              onChange={(e) => handleInputChange("date", e.target.value)}
            />
            {errors.date && <p style={S.errorText}>{errors.date}</p>}

            {/* Notes textarea */}
            <label style={S.label}>Notes (optional)</label>
            <textarea
              style={{ ...S.input, height:70, resize:"vertical" }}
              placeholder="Extra details..."
              value={form.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
            />

            {/* Action buttons */}
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:20 }}>
              <button style={S.cancelBtn} onClick={closeForm}>Cancel</button>
              <button style={S.saveBtn}   onClick={handleSave}>
                {editingExpense ? "Save Changes" : "Add Expense"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

// ─────────────────────────────────────────────────────
// 5. STYLES (plain JS objects — no CSS file needed)
// ─────────────────────────────────────────────────────

const S = {
  page:       { minHeight:"100vh", background:"#0f0f1a", color:"#e2e8f0", fontFamily:"Arial,sans-serif", maxWidth:700, margin:"0 auto", paddingBottom:40 },
  header:     { display:"flex", justifyContent:"space-between", alignItems:"center", padding:"20px", borderBottom:"1px solid rgba(255,255,255,.08)", marginBottom:20 },
  logo:       { margin:0, fontSize:22, color:"#f97316" },
  addBtn:     { padding:"10px 20px", background:"#f97316", color:"#fff", border:"none", borderRadius:8, fontSize:14, fontWeight:700, cursor:"pointer" },
  tabs:       { display:"flex", gap:8, padding:"0 20px", marginBottom:20 },
  tabOn:      { padding:"8px 20px", background:"#f97316", color:"#fff",    border:"none", borderRadius:8, cursor:"pointer", fontSize:14, fontWeight:700 },
  tabOff:     { padding:"8px 20px", background:"rgba(255,255,255,.06)", color:"#94a3b8", border:"none", borderRadius:8, cursor:"pointer", fontSize:14, fontWeight:600 },
  filterRow:  { display:"flex", gap:10, padding:"0 20px", marginBottom:16, flexWrap:"wrap" },
  input:      { flex:1, padding:"10px 14px", background:"#1e1e2e", border:"1px solid rgba(255,255,255,.1)", borderRadius:8, color:"#e2e8f0", fontSize:14, outline:"none", width:"100%", boxSizing:"border-box", fontFamily:"inherit", marginBottom:4 },
  emptyBox:   { textAlign:"center", padding:"48px 20px", color:"#475569", fontSize:15 },
  card:       { display:"flex", justifyContent:"space-between", alignItems:"flex-start", background:"#1e1e2e", border:"1px solid rgba(255,255,255,.06)", borderRadius:12, padding:"16px 18px", margin:"0 20px 10px", gap:12 },
  cardTitle:  { fontWeight:700, fontSize:15 },
  badge:      { padding:"2px 10px", borderRadius:20, fontSize:11, fontWeight:700, color:"#fff" },
  cardDate:   { fontSize:12, color:"#64748b" },
  cardNotes:  { fontSize:12, color:"#475569", marginTop:4 },
  cardAmount: { fontSize:17, fontWeight:800, color:"#f97316" },
  editBtn:    { padding:"5px 12px", background:"transparent", border:"1px solid rgba(255,255,255,.15)", color:"#94a3b8", borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:600 },
  deleteBtn:  { padding:"5px 12px", background:"rgba(239,68,68,.15)", border:"none", color:"#f87171", borderRadius:6, cursor:"pointer", fontSize:12, fontWeight:600 },
  totalCard:  { background:"#1e1e2e", border:"1px solid rgba(255,255,255,.06)", borderRadius:14, padding:28, margin:"0 20px 16px", textAlign:"center" },
  totalLabel: { fontSize:13, color:"#64748b", fontWeight:600, textTransform:"uppercase", letterSpacing:".05em", marginBottom:8 },
  totalAmount:{ fontSize:36, fontWeight:800, color:"#f97316", marginBottom:6 },
  chartBox:   { background:"#1e1e2e", border:"1px solid rgba(255,255,255,.06)", borderRadius:14, padding:24, margin:"0 20px" },
  breakRow:   { display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:"1px solid rgba(255,255,255,.04)", fontSize:14 },
  overlay:    { position:"fixed", inset:0, background:"rgba(0,0,0,.6)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999, padding:16 },
  modal:      { background:"#1e1e2e", borderRadius:16, padding:28, width:"100%", maxWidth:460, border:"1px solid rgba(255,255,255,.08)", maxHeight:"90vh", overflowY:"auto" },
  label:      { display:"block", fontSize:12, fontWeight:700, color:"#94a3b8", marginBottom:6, marginTop:14, textTransform:"uppercase", letterSpacing:".05em" },
  errorText:  { margin:"2px 0 0", fontSize:12, color:"#ef4444" },
  cancelBtn:  { padding:"10px 20px", background:"transparent", border:"1px solid rgba(255,255,255,.15)", color:"#94a3b8", borderRadius:8, cursor:"pointer", fontSize:14, fontWeight:600 },
  saveBtn:    { padding:"10px 24px", background:"#f97316", border:"none", color:"#fff", borderRadius:8, cursor:"pointer", fontSize:14, fontWeight:700 },
};
