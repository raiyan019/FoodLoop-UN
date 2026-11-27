import { cn } from "@/lib/cn";

/** White card with a numbered serif marker (same language as the homepage steps). */
export default function FormSection({ number, title, description, tone = "white", children, className, ...props }) {
  return (
    <section
      aria-labelledby={`section-${number}`}
      className={cn(
        "rounded-card border p-6 sm:p-8",
        tone === "accent" ? "border-citrus/50 bg-citrus/[0.12]" : "border-forest/10 bg-white",
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest font-display text-xl text-ivory"
          aria-hidden="true"
        >
          {number}
        </span>
        <div className="pt-0.5">
          <h2 id={`section-${number}`} className="text-[1.75rem] leading-tight text-forest sm:text-3xl">
            {title}
          </h2>
          {description && <p className="mt-1.5 max-w-xl leading-relaxed text-ink/70">{description}</p>}
        </div>
      </div>
      <div className="mt-7">{children}</div>
    </section>
  );
}
