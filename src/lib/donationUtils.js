// Pure validation + formatting for the Donate form. No React, no "@/" imports (tested in Node).
import { formatTime } from "./listingUtils.js";

export const FIELD_ORDER = [
  "title", "category", "quantity", "unit", "description",
  "area", "address", "date", "time", "storage", "confirm",
];

export const LIMITS = { title: 80, description: 600, area: 60, address: 160, allergens: 200, instructions: 300, privateInstructions: 300 };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n) => String(n).padStart(2, "0");
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const emptyDonation = () => ({
  title: "", category: "", quantity: "", unit: "", description: "",
  area: "", address: "", date: "", time: "", storage: "",
  instructions: "", allergens: "",
  privateInstructions: "", receiverPreference: "anyone",
  confirm: { suitable: false, accurate: false, allergens: false },
});

/** Returns { fieldName: "message" } for every invalid field; {} when the form is valid. */
export function validateDonation(v, now = new Date()) {
  const e = {};
  const title = v.title.trim();
  if (!title) e.title = "Enter a name for the food.";
  else if (title.length < 3) e.title = "Use at least 3 characters.";

  if (!v.category) e.category = "Choose a category.";

  const qty = Number(v.quantity);
  if (!String(v.quantity).trim()) e.quantity = "Enter how much you have.";
  else if (!Number.isFinite(qty) || qty <= 0) e.quantity = "Enter a number greater than 0.";
  else if (qty > 100000) e.quantity = "That looks too large. Please check the number.";

  if (!v.unit) e.unit = "Choose a unit.";

  const description = v.description.trim();
  if (!description) e.description = "Describe the food so people know what to expect.";
  else if (description.length < 20) e.description = "Add a little more detail (at least 20 characters).";

  if (!v.area.trim()) e.area = "Enter the area or neighbourhood.";
  if (!v.address.trim()) e.address = "Enter the pickup address.";
  else if (v.address.trim().length < 5) e.address = "Enter a fuller address.";

  const today = toISODate(now);
  if (!v.date) e.date = "Choose a pickup date.";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date)) e.date = "Enter a valid date.";
  else if (v.date < today) e.date = "Choose today or a later date.";

  if (!v.time) e.time = "Choose a pickup deadline time.";
  else if (v.date === today && v.time <= toTime(now)) e.time = "That time has already passed today.";

  if (!v.storage) e.storage = "Choose how the food should be stored.";

  if (!Object.values(v.confirm).every(Boolean)) e.confirm = "Please tick all three statements to publish.";
  return e;
}

/** "Today, 6:30 PM" / "Tomorrow, 10:00 AM" / "Sat, 5 Dec, 6:30 PM". Empty string until both are set. */
export function formatDeadline(date, time, now = new Date()) {
  if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  let day;
  if (date === toISODate(now)) day = "Today";
  else if (date === toISODate(tomorrow)) day = "Tomorrow";
  else {
    const [y, m, d] = date.split("-").map(Number);
    day = `${WEEKDAYS[new Date(y, m - 1, d).getDay()]}, ${d} ${MONTHS[m - 1]}`;
  }
  return `${day}, ${formatTime(time)}`;
}

/** "32 pieces", "1 kilogram". Empty string until a number is entered. */
export function formatQuantity(quantity, unit, units) {
  const q = String(quantity).trim();
  if (!q) return "";
  const u = units.find((x) => x.value === unit);
  if (!u) return q;
  return `${q} ${Number(q) === 1 ? u.singular : u.value}`;
}

/** Example deadline ~3 hours from now, rounded up to the next half hour. For the demo "Fill with example" button. */
export function exampleDeadline(now = new Date()) {
  const t = new Date(now.getTime() + 3 * 3600 * 1000);
  const mins = t.getMinutes();
  t.setMinutes(mins === 0 ? 0 : mins <= 30 ? 30 : 60, 0, 0);
  return { date: toISODate(t), time: toTime(t) };
}
