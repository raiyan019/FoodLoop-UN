// Single source of truth for sample listings (Explore, Details and the homepage's
// featured cards all read from here). Swapped for Supabase queries later.
// Photos are Unsplash URLs; replace with files in /public/images for production.
// This file must stay free of "@/" imports so scripts/check-images.mjs can load it in Node.

const photo = (id, width = 1400) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

export const categories = [
  { id: "all", label: "All" },
  { id: "prepared", label: "Prepared Meals" },
  { id: "bakery", label: "Bakery" },
  { id: "produce", label: "Fruits & Vegetables" },
  { id: "dairy", label: "Dairy" },
  { id: "packaged", label: "Packaged Food" },
];

export const sortOptions = [
  { value: "recent", label: "Recently Added" },
  { value: "deadline", label: "Pickup Deadline" },
  { value: "nearest", label: "Nearest" },
];

const categoryLabel = Object.fromEntries(categories.map((c) => [c.id, c.label]));

// pickupDay: 0 = today, 1 = tomorrow. pickupTime is 24h "HH:MM".
// distanceKm is simulated until real location support exists.
const raw = [
  {
    id: "d-1048",
    title: "Fresh Bread & Pastries",
    donor: "Marlow & Rye Bakery",
    donorType: "Bakery",
    categoryId: "bakery",
    quantityAmount: 32,
    quantityUnit: "items",
    area: "Dhanmondi",
    distanceKm: 0.8,
    pickupDay: 0,
    pickupTime: "18:30",
    listedMinutesAgo: 25,
    featured: true,
    dietary: ["Vegetarian"],
    image: photo("photo-1555507036-ab1f4038808a"),
    imageAlt: "Golden croissants and pastries on a baking tray",
    description:
      "Sourdough loaves, soft rolls and pastries from today's bake that did not sell. Everything was baked this morning and is still fresh. It is packed in paper bags and ready on the side counter.",
    pickupNote: "Collect from the side counter. Ask for the FoodLoop bag.",
    donorAbout: "A neighbourhood bakery that bakes in small batches and shares what is left at closing time.",
    donationsShared: 41,
    handling: {
      storage: "Keep at room temperature in a dry place. Freeze loaves to keep them longer.",
      allergens: "Contains gluten, dairy and eggs.",
      eatBy: "Best eaten within 24 hours.",
      packaging: "Packed in clean paper bags.",
    },
  },
  {
    id: "d-1049",
    title: "Vegetable Meal Boxes",
    donor: "Green Bowl Kitchen",
    donorType: "Restaurant",
    categoryId: "prepared",
    quantityAmount: 18,
    quantityUnit: "meals",
    area: "Mohammadpur",
    distanceKm: 2.4,
    pickupDay: 0,
    pickupTime: "17:00",
    listedMinutesAgo: 55,
    featured: true,
    dietary: ["Vegetarian"],
    image: photo("photo-1512621776951-a57141f2eefd"),
    imageAlt: "A colourful vegetarian grain bowl with fresh vegetables",
    description:
      "Eighteen freshly cooked vegetarian meal boxes: rice, a seasonal vegetable curry and lentils. Cooked this afternoon and sealed in individual containers, so they are easy to carry and share.",
    pickupNote: "Collect from the kitchen's back entrance on the lane.",
    donorAbout: "A plant-focused restaurant that cooks to order and rescues any surplus from lunch service.",
    donationsShared: 27,
    handling: {
      storage: "Keep hot, or refrigerate below 5°C. Reheat until steaming before eating.",
      allergens: "Vegetarian. Contains lentils. Prepared in a kitchen that also handles nuts.",
      eatBy: "Eat today.",
      packaging: "Sealed individual containers.",
    },
  },
  {
    id: "d-1050",
    title: "Fresh Seasonal Fruits",
    donor: "Daily Harvest Market",
    donorType: "Grocery store",
    categoryId: "produce",
    quantityAmount: 12,
    quantityUnit: "kg",
    area: "Lalmatia",
    distanceKm: 1.6,
    pickupDay: 1,
    pickupTime: "10:00",
    listedMinutesAgo: 180,
    featured: true,
    dietary: ["Vegan"],
    image: photo("photo-1610832958506-aa56368176cf"),
    imageAlt: "A crate of fresh seasonal fruit at a market",
    description:
      "Twelve kilograms of ripe seasonal fruit, mostly bananas, guavas and papaya. Some have skin blemishes that make them hard to sell, but the fruit inside is good and ready to eat.",
    pickupNote: "Ask at the produce counter at the front of the market.",
    donorAbout: "A neighbourhood market that sorts its produce daily and shares fruit and vegetables past their shelf look.",
    donationsShared: 63,
    handling: {
      storage: "Wash before eating. Refrigerate guavas and papaya; keep bananas at room temperature.",
      allergens: "No common allergens.",
      eatBy: "Best eaten within 2 to 3 days.",
      packaging: "Loose in clean crates. Bring a bag or box.",
    },
  },
  {
    id: "d-1051",
    title: "Milk & Yogurt Packs",
    donor: "Pure Dairy Corner",
    donorType: "Dairy shop",
    categoryId: "dairy",
    quantityAmount: 15,
    quantityUnit: "packs",
    area: "Dhanmondi",
    distanceKm: 1.1,
    pickupDay: 0,
    pickupTime: "19:00",
    listedMinutesAgo: 12,
    featured: false,
    dietary: ["Vegetarian"],
    image: photo("photo-1550583724-b2692b85b150"),
    imageAlt: "Glass bottles of fresh milk",
    description:
      "Fifteen sealed packs of pasteurised milk and set yogurt that are close to their best-before date. All packs are unopened and have been kept in the fridge all day.",
    pickupNote: "Collect from the chiller counter. Bring a cool bag if you can.",
    donorAbout: "A small dairy shop that supplies the neighbourhood daily and shares stock nearing its date.",
    donationsShared: 18,
    handling: {
      storage: "Keep refrigerated at 5°C or below. Use a cool bag for the journey.",
      allergens: "Contains milk.",
      eatBy: "Use by the date printed on each pack, about 2 days away.",
      packaging: "Factory-sealed, unopened packs.",
    },
  },
  {
    id: "d-1052",
    title: "Packed Lunch Meals",
    donor: "Urban Kitchen",
    donorType: "Catering kitchen",
    categoryId: "prepared",
    quantityAmount: 24,
    quantityUnit: "meals",
    area: "Mirpur",
    distanceKm: 6.2,
    pickupDay: 0,
    pickupTime: "16:30",
    listedMinutesAgo: 95,
    featured: false,
    dietary: ["Contains chicken"],
    image: photo("photo-1546069901-ba9599a7e63c"),
    imageAlt: "A packed lunch bowl with rice, protein and vegetables",
    description:
      "Twenty-four individually packed lunch boxes with rice, chicken curry and salad. They were prepared for an event that finished early, so the whole batch is untouched and still warm from the kitchen.",
    pickupNote: "Collect from the loading bay. Staff will hand over the boxes.",
    donorAbout: "A catering kitchen that prepares meals for offices and events, and shares leftovers from cancelled or smaller bookings.",
    donationsShared: 35,
    handling: {
      storage: "Keep chilled, or eat within 2 hours. Reheat thoroughly until steaming.",
      allergens: "Contains chicken. Prepared in a kitchen that also handles nuts and dairy.",
      eatBy: "Eat today.",
      packaging: "Sealed individual boxes.",
    },
  },
  {
    id: "d-1053",
    title: "Packaged Grocery Items",
    donor: "Community Grocery",
    donorType: "Grocery store",
    categoryId: "packaged",
    quantityAmount: 20,
    quantityUnit: "packs",
    area: "Mohammadpur",
    distanceKm: 2.8,
    pickupDay: 1,
    pickupTime: "12:00",
    listedMinutesAgo: 300,
    featured: false,
    dietary: ["Sealed packs"],
    image: photo("photo-1542838132-92c53300491e"),
    imageAlt: "Assorted packaged groceries on a table",
    description:
      "Twenty packs of sealed pantry items such as rice, lentils, noodles and biscuits. The outer packaging is slightly dented or misprinted, but every item is sealed and within its date.",
    pickupNote: "Collect from the customer service desk near the entrance.",
    donorAbout: "A community grocery that shares damaged-packaging stock instead of discarding it.",
    donationsShared: 52,
    handling: {
      storage: "Store in a cool, dry place. Check the date on each pack.",
      allergens: "Mixed items. Check each label for allergens.",
      eatBy: "Within the dates printed on each pack.",
      packaging: "Sealed original packaging. No opened items.",
    },
  },
];

export const listings = raw.map((item) => ({
  ...item,
  category: categoryLabel[item.categoryId],
  quantity: `${item.quantityAmount} ${item.quantityUnit}`, // display string derived from the numbers above
  isSample: true, // bundled demo data: only ever shown as a clearly labelled fallback
  source: "sample",
}));

export const areas = [...new Set(listings.map((l) => l.area))].sort();

export const getListing = (id) => listings.find((l) => l.id === id);
