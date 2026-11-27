import { usePageTitle } from "@/hooks/usePageTitle";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

/**
 * Temporary stand-in for pages not built yet, so navigation never dead-ends.
 * Each route in App.jsx swaps this for its real page as we build it.
 */
export default function ComingSoonPage({ title }) {
  usePageTitle(title);
  return (
    <Container className="py-24 md:py-36">
      <h1 className="max-w-3xl text-5xl leading-[1.02] text-forest sm:text-7xl">{title}</h1>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/70">
        This page is next on the build list. For now, the homepage shows where FoodLoop is heading.
      </p>
      <Button to="/" className="mt-10">
        Back to home
      </Button>
    </Container>
  );
}
