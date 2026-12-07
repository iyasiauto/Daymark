import { CATEGORIES, currentStreak, dateKey, toggleCompletion, weekDates, weeklyCompleted } from "./habits.js";

const STORAGE_KEY = "daymark-habits-v1";
const THEME_KEY = "daymark-theme-v1";
const today = new Date();
const todayKey = dateKey(today);
let habits = loadHabits();
let activeCategory = "All habits";
let toastTimer;

function setTheme(theme) {
  const selected = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = selected;
  document.documentElement.style.colorScheme = selected;
  el("theme-select").value = selected;
}

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((h) => h && typeof h.id === "string" && typeof h.name === "string" && CATEGORIES.includes(h.category) && Array.isArray(h.completions)) : [];
  } catch { return []; }
}

function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(habits)); }
function el(id) { return document.getElementById(id); }
function escapeHTML(value) { return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
function dateLabel(date, options) { return new Intl.DateTimeFormat(undefined, options).format(date); }

function render() {
  const filtered = activeCategory === "All habits" ? habits : habits.filter((h) => h.category === activeCategory);
  el("habit-count").textContent = habits.length;
  el("today-date").textContent = dateLabel(today, { weekday: "short", month: "short", day: "numeric" });
  el("filters").innerHTML = CATEGORIES.map((category) => `<button class="filter-chip ${category === activeCategory ? "selected" : ""}" data-category="${category}" aria-pressed="${category === activeCategory}">${category}${category === "All habits" ? `<span>${habits.length}</span>` : ""}</button>`).join("");
  el("habit-list").innerHTML = filtered.map((habit) => habitCard(habit)).join("");
  if (habits.length && filtered.length === 0) el("habit-list").innerHTML = `<div class="no-matches">No habits in ${activeCategory} yet.</div>`;
  el("habit-list").classList.toggle("hidden", filtered.length === 0);
  el("empty-state").classList.toggle("hidden", habits.length !== 0);
  el("filters").classList.toggle("hidden", habits.length === 0);
  renderWeek();
}

function habitCard(habit) {
  const done = habit.completions.includes(todayKey);
  const streak = currentStreak(habit.completions, today);
  const dates = weekDates(today);
  const dots = dates.map((day) => {
    const key = dateKey(day);
    const label = dateLabel(day, { weekday: "long", month: "long", day: "numeric" });
    return `<span class="day-dot ${habit.completions.includes(key) ? "complete" : ""} ${key === todayKey ? "is-today" : ""}" title="${label}${habit.completions.includes(key) ? " · Completed" : ""}" aria-label="${label}${habit.completions.includes(key) ? ", completed" : ""}"></span>`;
  }).join("");
  return `<article class="habit-card ${done ? "is-done" : ""}"><button class="complete-button ${done ? "checked" : ""}" data-complete="${habit.id}" aria-label="${done ? "Mark " + escapeHTML(habit.name) + " incomplete" : "Complete " + escapeHTML(habit.name)} today" aria-pressed="${done}">${done ? "✓" : ""}</button><div class="habit-main"><div class="habit-title-row"><h3>${escapeHTML(habit.name)}</h3><span class="category-tag tag-${habit.category.toLowerCase()}">${habit.category}</span></div><div class="habit-meta"><span class="streak-icon">♨</span><strong>${streak}</strong> day streak <span class="meta-divider">·</span><span class="weekly-dots" aria-label="This week's completions">${dots}</span></div></div><button class="delete-button" data-delete="${habit.id}" aria-label="Delete ${escapeHTML(habit.name)}" title="Delete habit">×</button></article>`;
}

function renderWeek() {
  const days = weekDates(today);
  const completed = weeklyCompleted(habits, days);
  const total = habits.length * 7;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  el("week-total").textContent = completed;
  el("week-meter-fill").style.width = `${percent}%`;
  el("week-caption").textContent = total ? `${percent}% of your weekly goal` : "Add a habit to start your week";
  el("week-range").textContent = `${dateLabel(days[0], { month: "short", day: "numeric" })} – ${dateLabel(days[6], { month: "short", day: "numeric" })}`;
  el("week-grid").innerHTML = `<div class="grid-head"><span class="grid-label">HABIT</span>${days.map((day) => `<span class="day-heading ${dateKey(day) === todayKey ? "today-heading" : ""}"><b>${dateLabel(day, { weekday: "short" }).slice(0, 2)}</b><small>${day.getDate()}</small></span>`).join("")}</div>${habits.length ? habits.map((habit) => `<div class="grid-row"><span class="grid-label" title="${escapeHTML(habit.name)}">${escapeHTML(habit.name)}</span>${days.map((day) => `<span class="grid-cell ${habit.completions.includes(dateKey(day)) ? "done" : ""} ${dateKey(day) === todayKey ? "today-cell" : ""}">${habit.completions.includes(dateKey(day)) ? "✓" : ""}</span>`).join("")}</div>`).join("") : `<div class="grid-empty">Your weekly progress will appear here once you add a habit.</div>`}`;
  el("weekly-summary").textContent = total ? `${completed} of ${total} possible check-ins` : "No habits added yet";
}

function showToast(message) {
  const toast = el("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

function openForm() { el("habit-form").classList.remove("hidden"); el("habit-name").focus(); }
function closeForm() { el("habit-form").reset(); el("habit-form").classList.add("hidden"); }

el("show-form").addEventListener("click", openForm);
el("empty-add").addEventListener("click", openForm);
el("cancel-form").addEventListener("click", closeForm);
setTheme(localStorage.getItem(THEME_KEY) || "light");
el("theme-select").addEventListener("change", (event) => {
  setTheme(event.target.value);
  localStorage.setItem(THEME_KEY, event.target.value);
});
el("habit-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = el("habit-name").value.trim();
  if (!name) return;
  habits.unshift({ id: crypto.randomUUID(), name, category: el("habit-category").value, completions: [] });
  save(); closeForm(); render(); showToast("Habit added to your routine");
});

el("filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  render();
});

el("habit-list").addEventListener("click", (event) => {
  const completeButton = event.target.closest("[data-complete]");
  if (completeButton) {
    const habit = habits.find((h) => h.id === completeButton.dataset.complete);
    habits = habits.map((h) => h.id === habit.id ? toggleCompletion(h, todayKey) : h);
    save(); render(); showToast(habits.find((h) => h.id === habit.id).completions.includes(todayKey) ? "Nice work — day marked complete" : "Today's check-in was removed");
    return;
  }
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    const habit = habits.find((h) => h.id === deleteButton.dataset.delete);
    habits = habits.filter((h) => h.id !== deleteButton.dataset.delete);
    save(); render(); showToast(`“${habit.name}” was deleted`);
  }
});

render();
