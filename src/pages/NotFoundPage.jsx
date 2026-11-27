import { usePageTitle } from "@/hooks/usePageTitle";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

export default function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <Container className="py-24 md:py-36">
      <h1 className="max-w-3xl text-5xl leading-[1.02] text-forest sm:text-7xl">We couldn't find that page.</h1>
      <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/70">
        The link may be old or mistyped. Head back home and pick up from there.
      </p>
      <Button to="/" className="mt-10">
        Back to home
      </Button>
    </Container>
  );
}
