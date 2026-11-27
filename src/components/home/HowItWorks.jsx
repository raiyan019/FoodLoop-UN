import { steps } from "@/data/site";
import Section from "@/components/ui/Section";
import SectionHeading from "@/components/ui/SectionHeading";

/** A true sequence, so numbered markers are meaningful here. */
export default function HowItWorks() {
  return (
    <Section id="how-it-works" tone="white" containerClassName="grid gap-14 lg:grid-cols-12 lg:gap-16">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-32">
          <SectionHeading title="From surplus to supper in three steps">
            No warehouses, no waiting lists. FoodLoop keeps the loop short so food gets there while it is still good.
          </SectionHeading>
        </div>
      </div>

      <ol className="lg:col-span-7">
        {steps.map((step, i) => (
          <li key={step.title} className="relative flex gap-6 pb-12 last:pb-0 sm:gap-8">
            {/* Connector line between steps */}
            {i < steps.length - 1 && (
              <span className="absolute left-[1.4rem] top-14 h-[calc(100%-3.5rem)] w-px bg-forest/20" aria-hidden="true" />
            )}
            <span
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest font-display text-2xl text-ivory"
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <div className="pt-0.5">
              <p className="text-sm font-semibold text-forest/85">
                <span className="sr-only">Step {i + 1}, for </span>
                {step.who}
              </p>
              <h3 className="mt-1 text-[2rem] leading-tight text-forest sm:text-4xl">{step.title}</h3>
              <p className="mt-3 max-w-lg text-lg leading-relaxed text-ink/70">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
