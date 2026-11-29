import { CircleAlert, LoaderCircle, LockKeyhole } from "lucide-react";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

/** Full-page placeholder while the session or profile loads. */
export function AuthLoading() {
  return (
    <Container className="flex min-h-[50vh] items-center justify-center py-24">
      <p role="status" className="flex items-center gap-3 text-ink/70">
        <LoaderCircle className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
        Checking your account&hellip;
      </p>
    </Container>
  );
}

/** Shown when Supabase isn't configured. Users get plain language; developers also get the fix. */
export function AuthUnavailable({ inline = false }) {
  const body = (
    <>
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/8 text-forest">
        <LockKeyhole className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-3xl leading-tight text-forest">Accounts aren&apos;t available right now</h2>
      <p className="mt-3 max-w-md leading-relaxed text-ink/75">
        Logging in and signing up are temporarily unavailable. You can still browse the site, and please try again soon.
      </p>
      {import.meta.env.DEV && (
        <p className="mt-5 max-w-md rounded-xl bg-citrus/20 p-4 text-sm leading-relaxed text-ink/85">
          <strong>Developer note (only shown in development):</strong> Supabase isn&apos;t connected. Copy{" "}
          <code>.env.example</code> to <code>.env</code>, add your project URL and publishable key, then restart{" "}
          <code>npm run dev</code>. See <code>supabase/README.md</code>.
        </p>
      )}
      <Button to="/" variant="outline" className="mt-7">
        Back to home
      </Button>
    </>
  );
  return inline ? <div>{body}</div> : <Container className="py-24 md:py-32">{body}</Container>;
}

/** Signed in, but the profile could not be loaded. */
export function ProfileLoadError({ onRetry, onSignOut }) {
  return (
    <Container className="py-24 md:py-32">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/8 text-forest">
        <CircleAlert className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 max-w-2xl text-4xl leading-tight text-forest sm:text-5xl">We couldn&apos;t load your account</h1>
      <p className="mt-4 max-w-lg leading-relaxed text-ink/75">
        This is usually temporary. Try again, or log out and back in.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button onClick={onRetry}>Try again</Button>
        <Button variant="outline" onClick={onSignOut}>
          Log out
        </Button>
      </div>
    </Container>
  );
}

/** Signed in, but this page is for a different account type. */
export function NoAccess() {
  return (
    <Container className="py-24 md:py-32">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-forest/8 text-forest">
        <LockKeyhole className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-5 max-w-2xl text-4xl leading-tight text-forest sm:text-5xl">This page isn&apos;t available for your account</h1>
      <p className="mt-4 max-w-lg leading-relaxed text-ink/75">It&apos;s meant for a different account type.</p>
      <Button to="/dashboard" className="mt-8">
        Go to your dashboard
      </Button>
    </Container>
  );
}
