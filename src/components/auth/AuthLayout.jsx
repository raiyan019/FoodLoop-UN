import { Check } from "lucide-react";
import Container from "@/components/ui/Container";

const points = [
  "Donors list surplus food in minutes.",
  "Receivers find what's ready to collect nearby.",
  "Every pickup keeps a meal out of the bin.",
];

/** Shared frame for login, register and password pages: editorial panel on desktop, form card always. */
export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <Container className="py-10 md:py-16">
      <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
        <aside
          data-surface="dark"
          className="hidden flex-col justify-between rounded-panel bg-forest p-10 text-ivory lg:col-span-5 lg:flex"
        >
          <p className="font-display text-[2.75rem] leading-[1.02] tracking-[-0.02em]">Good food deserves another chance.</p>
          <ul className="mt-10 space-y-4">
            {points.map((point) => (
              <li key={point} className="flex gap-3 text-ivory/85">
                <Check className="mt-1 h-4 w-4 shrink-0 text-fresh" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </aside>

        <div className="lg:col-span-7">
          <div className="mx-auto max-w-xl rounded-card border border-forest/10 bg-white p-6 sm:p-10">
            <h1 className="text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] tracking-[-0.02em] text-forest">{title}</h1>
            {subtitle && <p className="mt-3 leading-relaxed text-ink/70">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
          {footer && <div className="mx-auto mt-6 max-w-xl text-center text-ink/75">{footer}</div>}
        </div>
      </div>
    </Container>
  );
}
