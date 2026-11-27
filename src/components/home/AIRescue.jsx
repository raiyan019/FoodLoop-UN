import { Clock, MapPin, Sparkles, Users } from "lucide-react";
import { aiFeatures } from "@/data/site";
import FoodImage from "@/components/ui/FoodImage";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";

const details = [
  { label: "Item", value: "Roasted vegetable trays" },
  { label: "Amount", value: "About 20 portions" },
  { label: "Best before", value: "Eat within 24 hours" },
  { label: "Dietary", value: "Vegan" },
];

/** Static illustration of a planned feature. Intentionally not interactive. */
export default function AIRescue() {
  return (
    <Section id="ai-rescue" tone="ivory" containerClassName="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-6">
        <SectionHeading title="Snap a photo. FoodLoop does the paperwork.">
          AI takes the effort out of donating, so a busy kitchen can list surplus in the time it takes to close up.
        </SectionHeading>

        <ul className="mt-10 space-y-7">
          {aiFeatures.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest/8 text-forest">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-sans text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-1 max-w-md leading-relaxed text-ink/70">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="lg:col-span-6">
        <div
          className="rounded-panel border border-forest/10 bg-white p-5 shadow-lift sm:p-7"
          role="group"
          aria-label="Illustration: a listing drafted by AI from a photo"
        >
          <p className="flex items-center gap-2 text-sm font-semibold text-forest">
            <Sparkles className="h-4 w-4 text-citrus" aria-hidden="true" />
            Drafted from your photo
          </p>

          <div className="mt-5 flex gap-5">
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-card bg-sand sm:h-36 sm:w-36">
              <FoodImage
                src="https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=600&q=80"
                alt="A plate of roasted vegetables"
                className="h-full w-full"
              />
            </div>
            <dl className="min-w-0 flex-1 divide-y divide-forest/10 text-sm">
              {details.map(({ label, value }) => (
                <div key={label} className="flex justify-between gap-3 py-2 first:pt-0 last:pb-0">
                  <dt className="text-ink/65">{label}</dt>
                  <dd className="text-right font-semibold text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 rounded-card bg-citrus/20 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Users className="h-4 w-4" aria-hidden="true" />
              Best match
            </p>
            <p className="mt-2 font-display text-[1.75rem] leading-tight text-ink">Eastside Community Kitchen</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink/75">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                1.2 km away
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" aria-hidden="true" />
                Can collect within 40 minutes
              </span>
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-ink/65">Illustration with sample data.</p>
      </div>
    </Section>
  );
}
