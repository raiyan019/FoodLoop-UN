import { cn } from "@/lib/cn";
import Container from "./Container";

const tones = {
  ivory: "bg-ivory text-ink",
  white: "bg-white text-ink",
  forest: "bg-forest text-ivory",
  deep: "bg-forest-deep text-ivory",
};

/**
 * Page section with shared vertical rhythm.
 * Dark tones set data-surface="dark" so focus rings flip to ivory (see index.css).
 */
export default function Section({ id, tone = "ivory", className, containerClassName, children, ...props }) {
  const dark = tone === "forest" || tone === "deep";
  return (
    <section
      id={id}
      data-surface={dark ? "dark" : undefined}
      className={cn("scroll-mt-20 py-20 md:py-28", tones[tone], className)}
      {...props}
    >
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
