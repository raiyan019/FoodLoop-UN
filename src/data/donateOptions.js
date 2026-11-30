import { Snowflake, Sun, Thermometer } from "lucide-react";
import { categories, listings } from "./listings";

// Same category ids as Explore, plus "Other" (donors need it; Explore filters don't).
export const donateCategories = [
  ...categories.filter((c) => c.id !== "all"),
  { id: "other", label: "Other" },
];

export { units } from "./units";

// Who may request a donation (stored as donations.receiver_preference).
export const receiverPreferences = [
  { value: "anyone", label: "Anyone" },
  { value: "individuals", label: "Individuals only" },
  { value: "organizations", label: "Organisations only" },
];

export const storageOptions = [
  { value: "room", label: "Room temperature", icon: Sun },
  { value: "refrigerated", label: "Refrigerated", icon: Thermometer },
  { value: "frozen", label: "Frozen", icon: Snowflake },
];

export const confirmations = [
  { key: "suitable", label: "Food is suitable for donation to the best of my knowledge." },
  { key: "accurate", label: "I have provided accurate storage information." },
  { key: "allergens", label: "I have disclosed relevant allergen information if known." },
];

// Preview fallback: reuse the existing sample photo for the chosen category.
export function fallbackImageFor(categoryId) {
  const match = listings.find((l) => l.categoryId === categoryId) ?? listings.find((l) => l.categoryId === "packaged");
  return match.image;
}
