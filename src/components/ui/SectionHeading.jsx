import { cn } from "@/lib/cn";

/** h2 + optional supporting paragraph. Pass `light` on dark sections. */
export default function SectionHeading({ title, children, light = false, className, titleClassName }) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <h2
        className={cn(
          "text-[2.5rem] leading-[1.05] sm:text-5xl lg:text-[3.5rem]",
          light ? "text-ivory" : "text-forest",
          titleClassName,
        )}
      >
        {title}
      </h2>
      {children && (
        <p className={cn("mt-5 text-lg leading-relaxed", light ? "text-ivory/75" : "text-ink/70")}>{children}</p>
      )}
    </div>
  );
}
