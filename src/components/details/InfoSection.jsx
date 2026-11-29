import { cn } from "@/lib/cn";

/** Titled content block for the details page's left column, separated by a hairline. */
export default function InfoSection({ id, title, children, className }) {
  return (
    <section
      aria-labelledby={id}
      className={cn("border-t border-forest/10 pt-10 first:border-t-0 first:pt-0", className)}
    >
      <h2 id={id} className="text-3xl leading-tight text-forest sm:text-4xl">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}
