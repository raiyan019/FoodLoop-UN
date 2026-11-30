// Converts between database rows and the shapes the UI already uses. Pure (no React, no "@/" imports),
// so it is unit-tested in Node. This is the ONLY place that knows about both worlds, which is how the
// existing Explore / Details components keep working unchanged on real data.
import { categories } from "../data/listings.js";
import { units } from "../data/units.js";
import { formatQuantity } from "./donationUtils.js";

const CATEGORY_LABEL = { ...Object.fromEntries(categories.map((c) => [c.id, c.label])), other: "Other" };

const STORAGE_TEXT = {
  room: "Store at room temperature.",
  refrigerated: "Keep refrigerated.",
  frozen: "Keep frozen.",
};

const pad = (n) => String(n).padStart(2, "0");
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const blankToNull = (s) => {
  const t = String(s ?? "").trim();
  return t === "" ? null : t;
};

/** Columns fetched for listings. Deliberately has no address column: none exists on `donations`. */
export const DONATION_COLUMNS =
  "id, donor_id, title, description, category, quantity, unit, image_url, public_area, pickup_date, " +
  "pickup_deadline, storage_condition, allergens, pickup_instructions, receiver_preference, status, quantity_reserved, created_at";

/**
 * database row (+ optional donor profile) -> the listing shape used by ListingCard, the details page, etc.
 * Fields the database does not store (distance, dietary tags, "about the donor") are left empty/null,
 * never invented. The UI hides what is empty.
 */
export function mapDonationRow(row, { donor = null, now = new Date() } = {}) {
  const deadline = new Date(row.pickup_deadline);
  const org = donor?.organization_name?.trim();

  // What is still open to request: the total minus what approved requests already hold.
  const total = Number(row.quantity);
  const reserved = Number(row.quantity_reserved ?? 0);
  const remaining = Math.max(0, total - reserved);

  return {
    id: row.id,
    isSample: false,
    source: "live",
    donorId: row.donor_id,
    title: row.title,
    donor: org || donor?.full_name?.trim() || "FoodLoop donor",
    donorType: org ? "Organisation" : "Individual donor",
    donorAbout: "",
    donationsShared: null,
    categoryId: row.category,
    category: CATEGORY_LABEL[row.category] ?? "Other",
    quantityTotal: total,
    quantityReserved: reserved,
    quantityAmount: remaining,
    quantityUnit: row.unit,
    quantity: formatQuantity(remaining, row.unit, units),
    area: row.public_area,
    distanceKm: null,
    pickupAt: deadline.toISOString(),
    pickupDay: Math.round((startOfDay(deadline) - startOfDay(now)) / 86400000),
    pickupTime: `${pad(deadline.getHours())}:${pad(deadline.getMinutes())}`,
    listedMinutesAgo: Math.max(0, Math.round((now - new Date(row.created_at)) / 60000)),
    createdAt: row.created_at,
    status: row.status,
    featured: false,
    dietary: [],
    image: row.image_url || null,
    imageAlt: `Photo of ${row.title}`,
    description: row.description,
    pickupNote: row.pickup_instructions || "",
    receiverPreference: row.receiver_preference,
    handling: {
      storage: STORAGE_TEXT[row.storage_condition] ?? "",
      allergens: row.allergens || "",
      eatBy: "",
      packaging: "",
    },
  };
}

/** A "live" listing whose pickup time has passed is shown as expired even if nothing has marked it yet. */
export function effectiveStatus(listing, now = new Date()) {
  if (listing.status === "available" && new Date(listing.pickupAt) <= now) return "expired";
  return listing.status;
}

/** Can the donor still edit this? (Mirrors the database rule: only while available, and not past its deadline.) */
export const isEditable = (listing, now = new Date()) => effectiveStatus(listing, now) === "available";
/** Can the donor still cancel it? (Database allows cancelling available or reserved donations.) */
export const isCancellable = (listing) => listing.status === "available" || listing.status === "reserved";

/** form values -> arguments for the create_donation() database function. */
export function toCreateParams(values, imageUrl) {
  return {
    p_title: values.title.trim(),
    p_description: values.description.trim(),
    p_category: values.category,
    p_quantity: Number(values.quantity),
    p_unit: values.unit,
    p_image_url: imageUrl ?? null,
    p_public_area: values.area.trim(),
    p_pickup_date: values.date,
    // The donor typed a local date and time; send the exact moment so every viewer sees the same deadline.
    p_pickup_deadline: new Date(`${values.date}T${values.time}`).toISOString(),
    p_storage_condition: values.storage,
    p_allergens: blankToNull(values.allergens),
    p_pickup_instructions: blankToNull(values.instructions),
    p_receiver_preference: values.receiverPreference || "anyone",
    p_exact_pickup_address: values.address.trim(),
    p_private_instructions: blankToNull(values.privateInstructions),
  };
}

/** Same arguments for update_donation(); the image is not editable, so there is no image parameter. */
export function toUpdateParams(id, values) {
  const { p_image_url: _unused, ...rest } = toCreateParams(values, null);
  return { p_id: id, ...rest };
}

/** database row (+ private row) -> the donate/edit form's values. */
export function rowToFormValues(row, privateRow) {
  const d = new Date(row.pickup_deadline);
  return {
    title: row.title,
    category: row.category,
    quantity: String(Number(row.quantity)),
    unit: row.unit,
    description: row.description,
    area: row.public_area,
    address: privateRow?.exact_pickup_address ?? "",
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    storage: row.storage_condition,
    instructions: row.pickup_instructions ?? "",
    allergens: row.allergens ?? "",
    privateInstructions: privateRow?.additional_private_instructions ?? "",
    receiverPreference: row.receiver_preference ?? "anyone",
    // The checklist is a declaration made when publishing; editing keeps it satisfied.
    confirm: { suitable: true, accurate: true, allergens: true },
  };
}
