import { Camera, Route, Sparkles } from "lucide-react";

// Navbar order from the brief. "Impact" scrolls to the impact section on the home page.
export const navLinks = [
  { label: "Home", to: "/", end: true },
  { label: "Explore Food", to: "/explore" },
  { label: "Donate Food", to: "/donate" },
  { label: "Impact", to: "/#impact" },
  { label: "Login", to: "/login" },
];

export const impactStats = [
  { value: 48200, label: "meals rescued", note: "Eaten instead of binned" },
  { value: 19, suffix: " t", label: "of food kept from landfill", note: "Tonnes, and counting" },
  { value: 1240, label: "active donors", note: "Kitchens, shops and households" },
  { value: 126, label: "receiving organisations", note: "Charities, shelters and fridges" },
];

export const steps = [
  {
    title: "List what's left",
    who: "Donors",
    body: "Restaurants, shops and households add what they can't use: a photo, the quantity and a window for collection. It takes a couple of minutes.",
  },
  {
    title: "Get matched nearby",
    who: "FoodLoop",
    body: "Listings reach people and organisations close enough to collect before the food turns, starting with whatever is closest to its limit.",
  },
  {
    title: "Collect and share",
    who: "Collectors",
    body: "Pick it up, share it with the people you feed, and the donor gets a confirmation that it found a home.",
  },
];

export const aiFeatures = [
  {
    icon: Camera,
    title: "Listings from a photo",
    body: "Point your camera at the surplus. FoodLoop drafts the title, quantity and dietary notes for you to confirm.",
  },
  {
    icon: Route,
    title: "Matches that fit the clock",
    body: "Food is offered first to collectors who can realistically reach it before the pickup window closes.",
  },
  {
    icon: Sparkles,
    title: "Freshness guidance",
    body: "Clear best-before and storage advice travels with every listing, so everyone knows what is safe to share.",
  },
];

export const sdgs = [
  {
    number: 2,
    color: "#DDA63A",
    name: "Zero Hunger",
    goal: "End hunger, achieve food security and improved nutrition, and promote sustainable agriculture.",
    actions: [
      "Moves good food to people and organisations that need it, the same day.",
      "Gives charities and community fridges a steady, local supply.",
    ],
  },
  {
    number: 12,
    color: "#BF8B2E",
    name: "Responsible Consumption and Production",
    goal: "Ensure sustainable consumption and production patterns, including halving per-capita food waste at retail and consumer level by 2030 (target 12.3).",
    actions: [
      "Keeps edible surplus out of the bin at the point it appears.",
      "Makes the size of the problem visible to every donor.",
    ],
  },
];
