import { impactStats } from "@/data/site";
import Section from "@/components/ui/Section";
import CountUp from "./CountUp";

// Cell borders for the 2x2 ledger on >=sm (single column below). Explicit per cell, no cleverness.
const cellClass = [
  "pt-0 sm:pl-0",
  "border-t sm:border-l sm:border-t-0 sm:pt-0",
  "border-t sm:pl-0",
  "border-t sm:border-l",
];

export default function ImpactStats() {
  return (
    <Section id="impact" tone="forest" containerClassName="grid gap-14 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-5">
        <h2 className="text-[2.5rem] leading-[1.05] text-ivory sm:text-5xl lg:text-[3.5rem]">
          Every listing is a meal that stays on a plate.
        </h2>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-ivory/75">
          Surplus is usually discovered at closing time and gone by morning. FoodLoop closes that gap, one pickup at a
          time.
        </p>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:col-span-7">
        {impactStats.map((stat, i) => (
          <li key={stat.label} className={`border-ivory/20 py-8 sm:px-8 ${cellClass[i]}`}>
            <p className="font-display text-6xl leading-none text-fresh sm:text-7xl">
              <CountUp to={stat.value} suffix={stat.suffix} />
            </p>
            <p className="mt-4 text-lg font-semibold text-ivory">{stat.label}</p>
            <p className="mt-1 text-sm text-ivory/65">{stat.note}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
