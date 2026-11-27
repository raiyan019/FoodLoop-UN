// Run with:  node scripts/check-images.mjs
// Checks that every sample-data photo URL actually loads, so you can swap any dead ones.
import { listings } from "../src/data/listings.js";

const extra = [
  ["Hero", "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1400&q=80"],
  ["AI panel", "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=600&q=80"],
];
const targets = [...listings.map((l) => [l.title, l.image]), ...extra];

let failed = 0;
for (const [name, url] of targets) {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow" });
    const ok = res.ok && (res.headers.get("content-type") ?? "").startsWith("image/");
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"} ${res.status}  ${name}`);
  } catch (err) {
    failed++;
    console.log(`FAIL ---  ${name}  (${err.message})`);
  }
}
console.log(failed ? `\n${failed} image(s) need replacing.` : "\nAll images load.");
