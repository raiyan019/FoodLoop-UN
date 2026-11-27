import { Check } from "lucide-react";
import { sdgs } from "@/data/site";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";

export default function SDGImpact() {
  return (
    <Section id="sdg" tone="deep">
      <SectionHeading light title="Built for two of the world's biggest food problems.">
        The UN's Food and Agriculture Organization estimates that roughly a third of the food produced for people is lost
        or wasted, while hundreds of millions go hungry. FoodLoop works on both ends of that gap.
      </SectionHeading>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        {sdgs.map((sdg) => (
          <article key={sdg.number} className="flex flex-col rounded-card border border-ivory/15 bg-ivory/[0.04] p-7 sm:p-9">
            <div className="flex items-center gap-4">
              <span
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl font-display text-4xl text-white"
                style={{ backgroundColor: sdg.color }}
                aria-hidden="true"
              >
                {sdg.number}
              </span>
              <h3 className="text-3xl leading-tight text-ivory">
                <span className="sr-only">SDG {sdg.number}: </span>
                {sdg.name}
              </h3>
            </div>

            <p className="mt-6 leading-relaxed text-ivory/75">{sdg.goal}</p>

            <h4 className="mt-8 text-sm font-semibold text-ivory">How FoodLoop contributes</h4>
            <ul className="mt-4 space-y-3">
              {sdg.actions.map((action) => (
                <li key={action} className="flex gap-3 text-ivory/85">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </Section>
  );
}
