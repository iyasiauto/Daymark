export const CATEGORIES = ["All habits", "Health", "Mindfulness", "Learning", "Productivity", "Other"];

export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function weekDates(date = new Date()) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return day;
  });
}

export function currentStreak(completions, today = new Date()) {
  const done = new Set(completions);
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!done.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (done.has(dateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function toggleCompletion(habit, key = dateKey()) {
  const completions = new Set(habit.completions || []);
  completions.has(key) ? completions.delete(key) : completions.add(key);
  return { ...habit, completions: [...completions].sort() };
}

export function weeklyCompleted(habits, dates = weekDates()) {
  const keys = new Set(dates.map(dateKey));
  return habits.reduce((total, habit) => total + (habit.completions || []).filter((key) => keys.has(key)).length, 0);
}
